from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from datetime import date
from decimal import Decimal
import calendar

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_owner, verify_house_access, verify_house_owner
from app.models.user import User
from app.models.room import Room
from app.models.utility_rate import UtilityRate
from app.models.bill import Bill
from app.models.contract import Contract
from app.schemas.utilityrate_schema import UtilityRateCreate, UtilityRateResponse

router = APIRouter(prefix="/utility-rates", tags=["utility-rates"])


def _room_permission(db: Session, room_id: int, user: User, owner_only: bool = False):
    room = db.query(Room).filter(Room.id == room_id).first()
    if room is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy phòng.")
    checker = verify_house_owner if owner_only else verify_house_access
    checker(house_id=room.house_id, db=db, current_user=user)
    return room



def _month_end(value: str) -> date:
    year, month = map(int, value.split("-"))
    return date(year, month, calendar.monthrange(year, month)[1])


def _billed_months_for_room(db: Session, room_id: int, contract_id: int | None = None) -> list[str]:
    bills = db.query(func.coalesce(Bill.service_month, Bill.billing_month)).join(
        Contract, Bill.contract_id == Contract.id
    ).filter(Contract.room_id == room_id, Bill.rent_only.is_(False))
    if contract_id is not None:
        bills = bills.filter(Bill.contract_id == contract_id)
    return [row[0] for row in bills.distinct().all()]


def _rate_used_by_bill(db: Session, rate: UtilityRate) -> bool:
    rates = db.query(UtilityRate).filter(
        UtilityRate.room_id == rate.room_id
    ).order_by(UtilityRate.effective_from.desc(), UtilityRate.id.desc()).all()
    for month in _billed_months_for_room(db, rate.room_id):
        last_day = _month_end(month)
        selected = next((r for r in rates if r.effective_from <= last_day), None)
        if selected is not None and selected.id == rate.id:
            return True
    return False


@router.post("", response_model=UtilityRateResponse, status_code=status.HTTP_201_CREATED)
def create_utility_rate(payload: UtilityRateCreate, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    room = db.query(Room).filter(Room.id == payload.room_id).first()
    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy phòng có id={payload.room_id}",
        )

    _room_permission(db, payload.room_id, current_user, owner_only=True)
    contract = db.get(Contract, payload.contract_id) if payload.contract_id is not None else None
    if payload.contract_id is not None and (contract is None or contract.room_id != room.id):
        raise HTTPException(status_code=404, detail="Không tìm thấy hợp đồng của phòng.")
    provided = payload.model_fields_set
    if not any(field in provided for field in ("electric_price", "water_price", "default_water_amount")):
        raise HTTPException(status_code=422, detail="Hãy nhập ít nhất một đơn giá hoặc tiền nước cần cập nhật.")
    if not room.is_water_meter and "water_price" in provided:
        raise HTTPException(status_code=422, detail="Phòng không có đồng hồ nước nên không nhận đơn giá nước theo m³.")
    if room.is_water_meter and "default_water_amount" in provided:
        raise HTTPException(status_code=422, detail="Phòng có đồng hồ nước nên không nhận tiền nước cố định.")

    repair_bill = None
    existing_rate = db.query(UtilityRate).filter(
        UtilityRate.room_id == payload.room_id,
        UtilityRate.effective_from == payload.effective_from,
    ).first()
    if payload.repair_bill_id is not None:
        candidates = db.query(Bill).join(Contract, Bill.contract_id == Contract.id).filter(
            Bill.id == payload.repair_bill_id, Contract.room_id == room.id, Bill.rent_only.is_(False),
        )
        if contract is not None:
            candidates = candidates.filter(Bill.contract_id == contract.id, Bill.status.in_(("pending", "sent")))
        repair_bill = candidates.first()
        if repair_bill is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy bill cần sửa của phòng này.")
        if repair_bill.electric_calc_method != "fixed_price" and "electric_price" in provided:
            raise HTTPException(status_code=409, detail="Chỉ có thể cập nhật bill dùng phương thức tính theo đơn giá cố định.")
    elif existing_rate is not None:
        raise HTTPException(status_code=409, detail="Đã có đơn giá cho phòng vào ngày hiệu lực này.")

    # Tạo rate mới theo kiểu partial update: field không được gửi sẽ kế thừa
    # từ đơn giá gần nhất trước ngày hiệu lực, không bị đổi thành 0/null.
    previous_rate = db.query(UtilityRate).filter(
        UtilityRate.room_id == payload.room_id,
        UtilityRate.effective_from <= payload.effective_from,
    ).order_by(
        UtilityRate.effective_from.desc(), UtilityRate.id.desc()
    ).first()

    if existing_rate is None and previous_rate is None:
        if not room.is_water_meter and "default_water_amount" not in provided:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Phòng id={payload.room_id} chưa có đơn giá trước ngày hiệu lực. "
                    "Vui lòng nhập default_water_amount lần đầu."
                ),
            )
        if room.is_water_meter and "water_price" not in provided:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Phòng id={payload.room_id} chưa có đơn giá trước ngày hiệu lực. "
                    "Vui lòng nhập water_price lần đầu."
                ),
            )

    # Không cho hồi tố chung; ngoại lệ chỉ dành cho đúng bill lỗi đã được Owner chọn.
    if repair_bill is None and contract and (contract.status != "active" or payload.effective_from < contract.start_date):
        raise HTTPException(status_code=409, detail="Ngày hiệu lực phải thuộc hợp đồng đang thuê.")
    if repair_bill is None and any(payload.effective_from <= _month_end(m) for m in _billed_months_for_room(db, room.id, payload.contract_id)):
        raise HTTPException(
            status_code=409,
            detail="Ngày hiệu lực trùng hoặc trước kỳ đã phát hành hóa đơn. Không thể thêm đơn giá hồi tố.",
        )

    if existing_rate is None:
        rate = UtilityRate(
            room_id=payload.room_id,
            electric_price=(
                payload.electric_price
                if "electric_price" in provided
                else previous_rate.electric_price
            ),
            water_price=(
                payload.water_price
                if "water_price" in provided
                else previous_rate.water_price
            ) if room.is_water_meter else 0,
            default_water_amount=(
                payload.default_water_amount
                if "default_water_amount" in provided
                else previous_rate.default_water_amount
            ) if not room.is_water_meter else None,
            effective_from=payload.effective_from,
        )
        db.add(rate)
    else:
        rate = existing_rate
    if "electric_price" in provided:
        rate.electric_price = payload.electric_price
    if "water_price" in provided:
        rate.water_price = payload.water_price
    if "default_water_amount" in provided:
        rate.default_water_amount = payload.default_water_amount
    try:
        db.flush()
        if repair_bill is not None:
            if "electric_price" in provided:
                new_electric_price = Decimal(str(payload.electric_price))
                repair_bill.electric_unit_price = new_electric_price
                repair_bill.electric_amount = Decimal(str(repair_bill.electric_consumed)) * new_electric_price
            if "water_price" in provided:
                new_water_price = Decimal(str(payload.water_price))
                repair_bill.water_unit_price = new_water_price
                repair_bill.water_amount = Decimal(str(repair_bill.water_consumed)) * new_water_price
            if "default_water_amount" in provided:
                repair_bill.water_consumed = 0
                repair_bill.water_amount = Decimal(str(payload.default_water_amount))
            repair_bill.total_amount = max(
                0,
                repair_bill.rent_amount - repair_bill.discount_amount
                + repair_bill.electric_amount + repair_bill.water_amount
                + repair_bill.service_fee + repair_bill.cleaning_fee
                + repair_bill.internet_fee + repair_bill.additional_fee,
            )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Đơn giá trùng hoặc vi phạm ràng buộc dữ liệu.")
    db.refresh(rate)
    return rate


@router.get("", response_model=list[UtilityRateResponse])
def list_utility_rates(room_id: int | None = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    allowed_house_ids = [h.id for h in current_user.managed_houses]
    if room_id is not None:
        _room_permission(db, room_id, current_user)
        return db.query(UtilityRate).filter(UtilityRate.room_id == room_id).order_by(UtilityRate.effective_from.desc()).all()
    if not allowed_house_ids:
        return []
    query = db.query(UtilityRate).join(Room, UtilityRate.room_id == Room.id).filter(Room.house_id.in_(allowed_house_ids))
    return query.order_by(UtilityRate.effective_from.desc()).all()


@router.get("/{rate_id}", response_model=UtilityRateResponse)
def get_utility_rate(rate_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    rate = db.query(UtilityRate).filter(UtilityRate.id == rate_id).first()
    if rate is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy đơn giá có id={rate_id}",
        )
    _room_permission(db, rate.room_id, current_user)
    return rate


@router.delete("/{rate_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_utility_rate(rate_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    rate = db.query(UtilityRate).filter(UtilityRate.id == rate_id).first()
    if rate is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy đơn giá có id={rate_id}",
        )

    _room_permission(db, rate.room_id, current_user, owner_only=True)
    if _rate_used_by_bill(db, rate):
        raise HTTPException(
            status_code=409,
            detail="Đơn giá đã được dùng cho hóa đơn. Không thể xóa lịch sử đơn giá này.",
        )
    db.delete(rate)
    db.commit()
    return None
