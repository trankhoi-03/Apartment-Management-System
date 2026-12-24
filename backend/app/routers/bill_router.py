import calendar
import re
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from urllib.parse import quote
from decimal import Decimal, ROUND_HALF_UP
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse
from pydantic import ValidationError
from sqlalchemy import and_, func, or_
from sqlalchemy.exc import DataError
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import require_owner, get_current_user, verify_house_access, verify_house_owner
from app.models.contract import Contract
from app.models.utility_reading import UtilityReading
from app.models.utility_rate import UtilityRate
from app.models.bill import Bill
from app.models.room import Room
from app.models.houses import House
from app.models.user import User
from app.schemas.bill_schema import BillGenerateRequest, BillUpdate, BillResponse, BillEditRequest
from app.services import bill_workbook
from app.services.pdf import generate_bill_pdf
from app.services.gmail_service import send_bill_email

router = APIRouter(prefix="/bills", tags=["bills"])


def _check_contract_access(db: Session, contract: Contract, user: User, owner_only: bool = False) -> None:
    if contract is None or contract.room_id is None:
        raise HTTPException(status_code=409, detail="Không xác định được phòng của hợp đồng.")
    room = db.query(Room).filter(Room.id == contract.room_id).first()
    if room is None:
        raise HTTPException(status_code=409, detail="Không xác định được nhà của hợp đồng.")
    checker = verify_house_owner if owner_only else verify_house_access
    checker(house_id=room.house_id, db=db, current_user=user)


def _check_bill_access(db: Session, bill: Bill, user: User, owner_only: bool = False) -> None:
    _check_contract_access(db, bill.contract, user, owner_only=owner_only)



def _billing_month_to_last_date(billing_month: str) -> date:
    year, month = billing_month.split("-")
    year, month = int(year), int(month)
    last_day = calendar.monthrange(year, month)[1]
    return date(year, month, last_day)


def _legacy_reading(db: Session, room_id: int, month: str) -> UtilityReading | None:
    return db.query(UtilityReading).filter_by(room_id=room_id, billing_month=month).first()


def _reading_for_bill(db: Session, bill: Bill) -> Bill | UtilityReading | None:
    if bill.rent_only:
        return None
    if bill.electric_old is not None:
        return bill
    return _legacy_reading(db, bill.contract.room_id, bill.billing_month)


@router.get("/reading-defaults")
def get_reading_defaults(
    room_id: int,
    contract_id: int | None = None,
    billing_month: str | None = Query(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    room = db.get(Room, room_id)
    if room is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy phòng.")
    verify_house_access(room.house_id, db, current_user)
    if contract_id is None:
        bills = db.query(Bill).join(Contract).filter(Contract.room_id == room.id, Bill.rent_only.is_(False))
        readings = db.query(UtilityReading).filter(UtilityReading.room_id == room.id)
        period = func.coalesce(Bill.service_month, Bill.billing_month)
        latest = bills.filter(Bill.electric_new.is_not(None)).order_by(period.desc(), Bill.id.desc()).first()
        legacy = readings.order_by(UtilityReading.billing_month.desc()).first()
        selected = latest if latest and (legacy is None or (latest.service_month or latest.billing_month) >= legacy.billing_month) else legacy
        return {"electric_old": selected.electric_new if selected else 0,
                "water_old": selected.water_new if selected else 0}

    contract = db.get(Contract, contract_id)
    if contract is None or contract.room_id != room.id:
        raise HTTPException(status_code=404, detail="Không tìm thấy hợp đồng của phòng.")
    if billing_month is None:
        raise HTTPException(status_code=422, detail="Vui lòng chọn tháng hóa đơn.")
    return _contract_reading_defaults(db, room, contract, billing_month)


def _contract_reading_defaults(db: Session, room: Room, contract: Contract, billing_month: str):
    bills = db.query(Bill).join(Contract).filter(Contract.room_id == room.id, Bill.rent_only.is_(False))
    readings = db.query(UtilityReading).filter(UtilityReading.room_id == room.id)

    period = func.coalesce(Bill.service_month, Bill.billing_month)
    previous = bills.filter(Bill.contract_id == contract.id, period < billing_month).order_by(
        period.desc(), Bill.id.desc()
    ).first()
    previous_reading = _reading_for_bill(db, previous) if previous else None
    electric = previous_reading.electric_new if previous_reading else contract.initial_electric_reading
    water = previous_reading.water_new if previous_reading else contract.initial_water_reading

    # Legacy contracts can still use manually entered room readings or their original move-in record.
    if electric is None or (room.is_water_meter and water is None):
        exact = readings.filter(UtilityReading.billing_month == billing_month).first()
        claimed = bills.filter(Bill.billing_month == billing_month, Bill.contract_id != contract.id).first()
        earlier = readings.filter(UtilityReading.billing_month < billing_month).order_by(UtilityReading.billing_month.desc()).first()
        if exact and claimed is None:
            fallback_electric, fallback_water = exact.electric_old, exact.water_old
        else:
            fallback = exact if exact and claimed else earlier
            fallback_electric = fallback.electric_new if fallback else None
            fallback_water = fallback.water_new if fallback else None
        electric = fallback_electric if electric is None else electric
        water = fallback_water if water is None else water
    return {"electric_old": electric, "water_old": water if room.is_water_meter else None}


@router.post("/generate", response_model=BillResponse, status_code=status.HTTP_201_CREATED)
def generate_bill(payload: BillGenerateRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):

    # Bước 1: Lấy Contract, kiểm tra active
    contract = db.query(Contract).filter(Contract.id == payload.contract_id).with_for_update().first()
    if contract is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy hợp đồng có id={payload.contract_id}",
        )
    _check_contract_access(db, contract, current_user, owner_only=payload.end_contract)
    new_bill = _build_bill(db, contract, payload)
    db.add(new_bill)
    if payload.end_contract:
        contract.status = "ended"
        if payload.end_reason:
            contract.end_reason = payload.end_reason
        contract.room.status = "vacant"
    db.commit()
    db.refresh(new_bill)
    return new_bill


def _billing_rate(db: Session, room_id: int, billing_month: str) -> UtilityRate:
    # Bước 3: Lấy UtilityRate đúng thời điểm (point-in-time lookup)
    billing_month_end = _billing_month_to_last_date(billing_month)
    rate = (
        db.query(UtilityRate)
        .filter(
            UtilityRate.room_id == room_id,
            UtilityRate.effective_from <= billing_month_end,
        )
        .order_by(UtilityRate.effective_from.desc(), UtilityRate.id.desc())
        .first()
    )
    if rate is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                f"Chưa có đơn giá điện/nước áp dụng cho phòng id={room_id} "
                f"tại thời điểm tháng {billing_month}. "
                "Hãy khai báo đơn giá trước."
            ),
        )

    return rate


def _build_bill(
    db: Session, contract: Contract, payload: BillGenerateRequest, rate: UtilityRate | None = None,
) -> Bill:
    if contract.status != "active":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Hợp đồng id={payload.contract_id} đang ở trạng thái "
                f"'{contract.status}', không phải 'active'. Không thể xuất bill."
            ),
        )

    room = contract.room
    reading = payload.readings
    if reading is None:
        reading = _legacy_reading(db, room.id, payload.billing_month)
        if reading is None:
            raise HTTPException(status_code=404, detail="Chưa có chỉ số điện/nước cho kỳ hóa đơn.")
        if db.query(Bill).join(Contract).filter(
            Contract.room_id == room.id, Bill.contract_id != contract.id,
            Bill.billing_month == payload.billing_month, Bill.rent_only.is_(False),
            Bill.electric_old.is_(None),
        ).first():
            raise HTTPException(status_code=409, detail="Kỳ này cần nhập chỉ số riêng của hợp đồng.")

    if rate is None:
        rate = _billing_rate(db, contract.room_id, payload.billing_month)

    # Bước 4: Tính toán
    electric_consumed = Decimal(str(reading.electric_new)) - Decimal(str(reading.electric_old))
    if electric_consumed < 0:
        raise HTTPException(status_code=400, detail="Chỉ số điện mới không thể nhỏ hơn chỉ số cũ.")

    if payload.electric_calc_method == "split_ratio":
        # Validate dữ liệu đầu vào cho cách 2
        if not payload.electric_total_consumed or payload.electric_total_consumed <= 0:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Tổng số kWh của hóa đơn tổng phải lớn hơn 0 khi chọn cách tính chia tỉ lệ."
            )
        if payload.electric_total_cost is None or payload.electric_total_cost < 0:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Tổng số tiền của hóa đơn tổng không hợp lệ."
            )

        total_consumed = Decimal(str(payload.electric_total_consumed))
        total_cost = Decimal(str(payload.electric_total_cost))

        # Công thức cách 2: (số điện phòng / số điện tổng) * tổng tiền
        electric_amount = round((electric_consumed / total_consumed) * total_cost, 2)
    else:
        # Cách 1: Cố định theo đơn giá
        electric_amount = electric_consumed * rate.electric_price

    if room.is_water_meter:
        water_consumed = Decimal(str(reading.water_new)) - Decimal(str(reading.water_old))
        if water_consumed < 0:
            raise HTTPException(status_code=400, detail="Chỉ số nước mới không thể nhỏ hơn chỉ số cũ.")
        water_amount = water_consumed * rate.water_price
    else:
        # Nếu chủ trọ nhập mức nước riêng cho kỳ này, dùng mức đó.
        # Không ghi đè UtilityRate; Bill.water_amount chính là snapshot của kỳ.
        if payload.fixed_water_amount is not None:
            water_amount = Decimal(str(payload.fixed_water_amount))
        else:
            if rate.default_water_amount is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Phòng id={contract.room_id} không có đồng hồ nước nhưng "
                        f"UtilityRate id={rate.id} chưa có default_water_amount. "
                        "Hãy cập nhật đơn giá trước hoặc nhập tiền nước cố định."
                    ),
                )
            water_amount = Decimal(str(rate.default_water_amount))
        water_consumed = Decimal("0")

    rent_amount = Decimal(str(payload.rent_amount)) if payload.rent_amount is not None else contract.monthly_rent

    total_amount = (
        rent_amount 
        - Decimal(str(payload.discount_amount))
        + electric_amount 
        + water_amount 
        + Decimal(str(payload.service_fee)) 
        + Decimal(str(payload.cleaning_fee)) 
        + Decimal(str(payload.internet_fee)) 
        + Decimal(str(payload.additional_fee))
    )

    if total_amount < 0:
        total_amount = Decimal("0")

    has_snapshot = payload.readings is not None
    new_bill = Bill(
        contract_id=payload.contract_id,
        billing_month=payload.billing_month,
        due_date=payload.due_date,
        service_month=payload.billing_month if has_snapshot else None,
        electric_old=reading.electric_old if has_snapshot else None,
        electric_new=reading.electric_new if has_snapshot else None,
        water_old=(reading.water_old if room.is_water_meter else 0) if has_snapshot else None,
        water_new=(reading.water_new if room.is_water_meter else 0) if has_snapshot else None,
        rent_amount=rent_amount,
        discount_amount=payload.discount_amount,
        discount_reason=payload.discount_reason,
        electric_amount=electric_amount,
        water_amount=water_amount,
        service_fee=payload.service_fee,
        cleaning_fee=payload.cleaning_fee,
        internet_fee=payload.internet_fee, 
        additional_fee=payload.additional_fee,
        additional_fee_reason=payload.additional_fee_reason,
        total_amount=total_amount,
        electric_unit_price=rate.electric_price if payload.electric_calc_method == "fixed_price" else None,
        water_unit_price=rate.water_price if room.is_water_meter else None,
        electric_consumed=float(electric_consumed),
        water_consumed=float(water_consumed),
        status="pending",
        electric_calc_method=payload.electric_calc_method,
        electric_total_consumed=payload.electric_total_consumed if payload.electric_calc_method == "split_ratio" else None,
        electric_total_cost=payload.electric_total_cost if payload.electric_calc_method == "split_ratio" else None,
    )
    return new_bill


def _import_month_end(billing_month):
    if billing_month[:4] in {"0000", "9999"}:
        raise HTTPException(status_code=422, detail="Năm hóa đơn không hợp lệ.")
    return _billing_month_to_last_date(billing_month)


def _existing_monthly_bills(db: Session, contract_ids, billing_month: str):
    return {
        contract_id for (contract_id,) in db.query(Bill.contract_id).filter(
            Bill.contract_id.in_(contract_ids), Bill.rent_only.is_(False),
            func.coalesce(Bill.service_month, Bill.billing_month) == billing_month,
        )
    }


def _monthly_contract_terms(contract: Contract, month_end: date, first_bill: bool):
    period = month_end.replace(day=1)
    start = contract.start_date
    if start > month_end:
        raise bill_workbook.WorkbookError("Hợp đồng chưa bắt đầu trong kỳ này.")
    if contract.end_date:
        end = contract.end_date
        if end < period or (end.month == period.month and end.year == period.year and end.day <= start.day):
            raise bill_workbook.WorkbookError("Kỳ đã quá hạn hợp đồng. Vui lòng kiểm tra hợp đồng và lập hóa đơn riêng.")
    payment_day = contract.payment_day or 5
    rent = Decimal(str(contract.monthly_rent))
    due_date = period.replace(day=min(payment_day, month_end.day))
    if start >= period:
        if first_bill:
            extra_days = month_end.day - start.day if start.day > payment_day else payment_day - start.day
            if extra_days > 0:
                extra = (rent * extra_days / month_end.day).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
                rent = rent + extra if start.day > payment_day else extra
        if due_date < start or (first_bill and start.day > payment_day):
            next_period = date(period.year + int(period.month == 12), period.month % 12 + 1, 1)
            due_date = next_period.replace(day=min(payment_day, calendar.monthrange(next_period.year, next_period.month)[1]))
    return rent, due_date


@router.get("/excel/template")
def download_bill_template(
    house_id: int, billing_month: str = Query(pattern=bill_workbook.MONTH_PATTERN),
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user),
):
    house = verify_house_access(house_id, db, current_user)
    month_end = _import_month_end(billing_month)
    contracts = db.query(Contract).join(Room).options(joinedload(Contract.room)).filter(
        Room.house_id == house_id, Contract.status == "active", Contract.start_date <= month_end,
    ).order_by(Room.room_number, Contract.id).limit(bill_workbook.MAX_ROWS + 1).all()
    if len(contracts) > bill_workbook.MAX_ROWS:
        raise HTTPException(status_code=422, detail=f"Mỗi mẫu hỗ trợ tối đa {bill_workbook.MAX_ROWS} phòng.")
    existing = _existing_monthly_bills(db, [contract.id for contract in contracts], billing_month)
    rows = [
        (contract.room.room_number,
         _contract_reading_defaults(db, contract.room, contract, billing_month), contract.room.is_water_meter,
         "Chia hóa đơn tổng" if contract.electric_calc_method == "split_ratio" else "Đơn giá cố định",
         "Đã có hóa đơn" if contract.id in existing else "Chưa tạo hóa đơn")
        for contract in contracts
    ]
    if not rows:
        raise HTTPException(status_code=422, detail="Không có hợp đồng đang hiệu lực cần lập hóa đơn cho kỳ này.")
    download_date = datetime.now(timezone(timedelta(hours=7))).strftime("%d-%m-%Y")
    house_name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "-", house.name).strip(" .") or "Nhà trọ"
    filename = quote(f"Mẫu hóa đơn {download_date} {house_name}.xlsx")
    return StreamingResponse(
        bill_workbook.make_template(house.name, f"{billing_month[5:7]}-{billing_month[:4]}", rows),
        media_type=bill_workbook.MEDIA_TYPE,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{filename}"},
    )


def _import_bill_payload(db, contract, billing_month, month_end, values, totals, rate, first_bill):
    column = bill_workbook.COLUMNS
    room = contract.room
    old = _contract_reading_defaults(db, room, contract, billing_month)
    readings = {}
    for utility in ("electric", "water") if room.is_water_meter else ("electric",):
        old_key, new_key = f"{utility}_old", f"{utility}_new"
        previous = old[old_key]
        if previous is None:
            raise bill_workbook.WorkbookError("Hệ thống chưa có chỉ số cũ cho kỳ này.", column[old_key])
        reading = bill_workbook.number(values[new_key], column[new_key], required=True)
        if reading < Decimal(str(previous)):
            raise bill_workbook.WorkbookError("Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ.", column[new_key])
        readings.update({old_key: previous, new_key: reading})
    if not room.is_water_meter and not bill_workbook.is_blank(values["water_new"]):
        raise bill_workbook.WorkbookError("Phòng tính tiền nước cố định. Hãy để trống ô này.", column["water_new"])

    fees = {}
    for key in ("service_fee", "cleaning_fee", "internet_fee", "additional_fee", "discount_amount"):
        amount = bill_workbook.number(values[key], column[key], money=True)
        fees[key] = (getattr(contract, key, 0) or 0) if amount is None else amount
    for key in ("additional_fee_reason", "discount_reason"):
        fees[key] = bill_workbook.optional_text(values[key], column[key])
    rent, due_date = _monthly_contract_terms(contract, month_end, first_bill)
    fixed_water = None
    if not room.is_water_meter and rate.default_water_amount is not None:
        fixed_water = rate.default_water_amount * contract.num_tenants
    return BillGenerateRequest(
        contract_id=contract.id, billing_month=billing_month, readings=readings, due_date=due_date,
        rent_amount=rent, fixed_water_amount=fixed_water, electric_calc_method=contract.electric_calc_method,
        **(totals if contract.electric_calc_method == "split_ratio" else {}), **fees,
    )


@router.post("/excel/import")
def import_bill_excel(
    house_id: int, billing_month: str = Query(pattern=bill_workbook.MONTH_PATTERN),
    file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user),
):
    verify_house_access(house_id, db, current_user)
    if not (file.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(status_code=422, detail="Vui lòng tải lên tệp Excel .xlsx.")
    contents = file.file.read(bill_workbook.MAX_UPLOAD + 1)
    if len(contents) > bill_workbook.MAX_UPLOAD:
        raise HTTPException(status_code=413, detail="Tệp Excel tối đa 2 MB.")
    try:
        house_name = db.get(House, house_id).name
        rows, totals, errors = bill_workbook.read_workbook(contents, house_name, billing_month, f"{billing_month[5:7]}-{billing_month[:4]}")
    except bill_workbook.WorkbookError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    if not rows and not errors:
        raise HTTPException(status_code=422, detail="Tệp chưa có dòng chỉ số hoặc phí đã nhập.")

    column = bill_workbook.COLUMNS["room_number"]
    month_end = _import_month_end(billing_month)
    rows_by_room = {}
    for row in rows:
        value = row.values["room_number"]
        room_number = str(value) if not bill_workbook.is_blank(value) else ""
        if not room_number or room_number in rows_by_room:
            message = "Phòng xuất hiện nhiều lần trong tệp." if room_number else "Vui lòng nhập số phòng."
            errors.append({"row": row.line, "column": column, "message": message})
            continue
        rows_by_room[room_number] = row

    monthly_contracts = db.query(Bill.contract_id).filter(
        Bill.rent_only.is_(False), func.coalesce(Bill.service_month, Bill.billing_month) == billing_month,
    )
    # Keep the same lock order as the single-bill flow and overlapping imports.
    contracts = db.query(Contract).join(Room).filter(
        Room.house_id == house_id, Room.room_number.in_(rows_by_room),
        or_(and_(Contract.status == "active", Contract.start_date <= month_end), Contract.id.in_(monthly_contracts)),
    ).order_by(Contract.id).with_for_update(of=Contract).all()
    contracts_by_room = defaultdict(list)
    for contract in contracts:
        contracts_by_room[contract.room.room_number].append(contract)
    contract_ids = [contract.id for contract in contracts]
    existing = _existing_monthly_bills(db, contract_ids, billing_month)
    billed = {contract_id for (contract_id,) in db.query(Bill.contract_id).filter(
        Bill.contract_id.in_(contract_ids), Bill.rent_only.is_(False),
        func.coalesce(Bill.service_month, Bill.billing_month) < billing_month,
    ).distinct()}
    skipped, new_bills = [], []
    split_consumed = Decimal("0")
    for room_number, row in rows_by_room.items():
        try:
            candidates = contracts_by_room[room_number]
            legacy_id = row.values.get("legacy_contract_id")
            if legacy_id is not None:
                candidates = [contract for contract in candidates if str(contract.id) == str(legacy_id)]
            active = [contract for contract in candidates if contract.status == "active" and contract.start_date <= month_end]
            if len(active) > 1:
                raise bill_workbook.WorkbookError("Phòng có nhiều hợp đồng đang hiệu lực. Vui lòng kiểm tra hợp đồng.", column)
            if not active:
                if any(contract.id in existing for contract in candidates):
                    skipped.append({"row": row.line, "room": room_number})
                    continue
                raise bill_workbook.WorkbookError("Không tìm thấy hợp đồng hiệu lực cho phòng trong nhà và kỳ đã chọn.", column)
            contract = active[0]
            contract_id = contract.id
            if contract_id in existing:
                skipped.append({"row": row.line, "room": room_number})
                continue
            split = {}
            if contract.electric_calc_method == "split_ratio":
                split = {
                    "electric_total_consumed": bill_workbook.number(totals["electric_total_consumed"], bill_workbook.ELECTRIC_TOTAL_CONSUMED, required=True),
                    "electric_total_cost": bill_workbook.number(totals["electric_total_cost"], bill_workbook.ELECTRIC_TOTAL_COST, required=True, money=True),
                }
                if split["electric_total_consumed"] == 0:
                    raise bill_workbook.WorkbookError("Tổng điện tiêu thụ phải lớn hơn 0.", bill_workbook.ELECTRIC_TOTAL_CONSUMED)
            rate = _billing_rate(db, contract.room_id, billing_month)
            payload = _import_bill_payload(db, contract, billing_month, month_end, row.values, split, rate, contract_id not in billed)
            bill = _build_bill(db, contract, payload, rate)
            if any(amount > bill_workbook.MONEY_LIMIT for amount in (
                bill.rent_amount, bill.electric_amount, bill.water_amount, bill.total_amount,
            )):
                raise bill_workbook.WorkbookError("Số tiền trên hóa đơn vượt quá giới hạn lưu trữ.")
            if split:
                split_consumed += Decimal(str(bill.electric_consumed))
            new_bills.append(bill)
        except bill_workbook.WorkbookError as exc:
            errors.append({"row": row.line, "column": exc.column, "message": str(exc)})
        except HTTPException as exc:
            errors.append({"row": row.line, "column": None, "message": exc.detail})
        except ValidationError:
            errors.append({"row": row.line, "column": None, "message": "Thông tin chỉ số hoặc số tiền không hợp lệ."})

    if errors:
        db.rollback()
        raise HTTPException(status_code=422, detail={"errors": sorted(errors, key=lambda item: item["row"]), "skipped": skipped})
    if split_consumed and split_consumed > Decimal(str(totals["electric_total_consumed"])):
        db.rollback()
        raise HTTPException(status_code=422, detail="Tổng chỉ số điện tiêu thụ của các phòng chia tiền điện vượt tổng điện tiêu thụ của nhà.")
    if new_bills:
        db.add_all(new_bills)
        try:
            db.commit()
        except DataError as exc:
            db.rollback()
            raise HTTPException(status_code=422, detail="Có dữ liệu vượt giới hạn lưu trữ. Chưa tạo hóa đơn nào.") from exc
    return {"created": len(new_bills), "skipped": skipped}


@router.get("", response_model=list[BillResponse])
def list_bills(
    contract_id: int | None = None, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed_house_ids = [h.id for h in current_user.managed_houses]
    if not allowed_house_ids:
        return []

    query = db.query(Bill).join(Contract).join(Room).filter(Room.house_id.in_(allowed_house_ids))
    
    if contract_id is not None:
        query = query.filter(Bill.contract_id == contract_id)
        
    return query.order_by(Bill.billing_month.desc()).all()


@router.get("/missing-electric-price")
def list_adjustable_electric_bills(
    room_id: int | None = None,
    contract_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_owner),
):
    if contract_id is not None:
        contract = db.get(Contract, contract_id)
    else:
        # Older clients provide a room. Resolve its current contract to avoid exposing previous bills.
        contract = db.query(Contract).filter_by(room_id=room_id, status="active").first() if room_id else None
        if contract is None:
            room = db.get(Room, room_id) if room_id else None
            if room is None:
                raise HTTPException(status_code=404, detail="Không tìm thấy phòng hoặc hợp đồng.")
            verify_house_owner(room.house_id, db, current_user)
            return []
    if contract is None or (room_id is not None and contract.room_id != room_id):
        raise HTTPException(status_code=404, detail="Không tìm thấy hợp đồng của phòng.")
    _check_contract_access(db, contract, current_user, owner_only=True)
    bills = db.query(Bill).filter_by(contract_id=contract.id, rent_only=False).order_by(
        Bill.billing_month.desc(), Bill.id.desc()
    ).all()
    return [
        {
            "id": bill.id,
            "billing_month": bill.billing_month,
            "service_month": bill.service_month,
            "status": bill.status,
            "electric_consumed": bill.electric_consumed,
            "electric_unit_price": bill.electric_unit_price,
            "electric_amount": bill.electric_amount,
            "water_unit_price": bill.water_unit_price,
            "water_amount": bill.water_amount,
            "water_consumed": bill.water_consumed,
            "total_amount": bill.total_amount,
        }
        for bill in bills
    ]


@router.get("/{bill_id}", response_model=BillResponse)
def get_bill(bill_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if bill is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy bill có id={bill_id}",
        )
    _check_bill_access(db, bill, current_user)
    return bill


@router.patch("/{bill_id}", response_model=BillResponse)
def update_bill_status(bill_id: int, payload: BillUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if bill is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy bill có id={bill_id}",
        )

    _check_bill_access(db, bill, current_user, owner_only=True)
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(bill, field, value)

    db.commit()
    db.refresh(bill)
    return bill


@router.get("/{bill_id}/utility-reading")
def get_bill_utility_reading(bill_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Không tìm thấy bill.")
    
    _check_bill_access(db, bill, current_user)
    reading = _reading_for_bill(db, bill)

    if not reading:
        return {"electric_new": 0, "water_new": 0}
        
    return {
        "electric_new": reading.electric_new,
        "water_new": reading.water_new
    }


@router.patch("/{bill_id}/edit", response_model=BillResponse)
def edit_bill_calculations(bill_id: int, payload: BillEditRequest, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    bill = db.query(Bill).filter(Bill.id == bill_id).with_for_update().first()
    if bill is None:
        raise HTTPException(status_code=404, detail=f"Không tìm thấy bill id={bill_id}")
    _check_bill_access(db, bill, current_user, owner_only=True)
    db.query(Contract.id).filter(Contract.id == bill.contract_id).with_for_update().one()
    if bill.status not in ("pending", "sent", "paid"):
        raise HTTPException(status_code=422, detail=f"Hóa đơn đang ở trạng thái '{bill.status}', không thể sửa.")

    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        return bill  # PATCH {} là no-op, không tính lại hóa đơn.

    contract = bill.contract
    room = contract.room
    reading = _reading_for_bill(db, bill)
    if bill.rent_only:
        utility_fields = {"electric_new", "water_new", "default_water_amount", "electric_unit_price",
                          "water_unit_price", "electric_calc_method", "electric_total_consumed", "electric_total_cost"}
        service_fields = {"service_fee", "cleaning_fee", "internet_fee", "additional_fee"}
        if any(changes.get(field) is not None for field in utility_fields) or any(changes.get(field) for field in service_fields):
            raise HTTPException(status_code=422, detail="Hóa đơn thu trước chỉ ghi nhận tiền phòng.")
        if changes.get("rent_amount") == 0:
            raise HTTPException(status_code=422, detail="Tiền phòng thu trước phải lớn hơn 0.")
    elif reading is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy số điện/nước gốc của hóa đơn.")

    def dec(value):
        return Decimal(str(value))

    def changed(field, existing):
        value = changes.get(field)
        return field in changes and value is not None and dec(value) != dec(existing)

    month = changes.get("billing_month")
    month_changed = month is not None and month != bill.billing_month
    if month_changed:
        if not isinstance(month, str) or len(month) != 7 or month[4] != "-" or not month[:4].isdigit() or not month[5:].isdigit() or not 1 <= int(month[5:]) <= 12:
            raise HTTPException(status_code=422, detail="Tháng hóa đơn không hợp lệ (YYYY-MM).")
        if bill.service_month is None and db.query(Bill).filter(
            Bill.contract_id == bill.contract_id, Bill.id != bill.id,
            func.coalesce(Bill.service_month, Bill.billing_month) == month,
        ).first():
            raise HTTPException(status_code=409, detail="Hợp đồng đã có hóa đơn trong tháng được chọn.")
        if isinstance(reading, UtilityReading):
            if _legacy_reading(db, room.id, month):
                raise HTTPException(status_code=409, detail=f"Phòng đã có chốt điện/nước cho tháng {month}.")
            shared = db.query(Bill).join(Contract).filter(
                Bill.id != bill.id, Contract.room_id == room.id, Bill.billing_month == bill.billing_month,
                Bill.rent_only.is_(False), Bill.electric_old.is_(None),
            ).first()
            if shared:
                raise HTTPException(status_code=409, detail="Không thể dời tháng vì chỉ số cũ đang dùng chung.")

    if reading is not None:
        calc_method = changes.get("electric_calc_method") or bill.electric_calc_method or "fixed_price"
        if calc_method not in ("fixed_price", "split_ratio"):
            raise HTTPException(status_code=422, detail="Phương thức tính tiền điện không hợp lệ.")

        electric_new = changes.get("electric_new")
        electric_new = reading.electric_new if electric_new is None else electric_new
        water_new = changes.get("water_new")
        water_new = reading.water_new if water_new is None else water_new
        if dec(electric_new) < dec(reading.electric_old):
            raise HTTPException(status_code=400, detail="Số điện mới không được nhỏ hơn số điện cũ.")
        if room.is_water_meter and dec(water_new) < dec(reading.water_old):
            raise HTTPException(status_code=400, detail="Số nước mới không được nhỏ hơn số nước cũ.")

        method_changed = calc_method != bill.electric_calc_method
        electric_changed = (
            changed("electric_new", reading.electric_new) or method_changed or
            (calc_method == "split_ratio" and (
                (changes.get("electric_total_consumed") is not None and dec(changes["electric_total_consumed"]) != dec(bill.electric_total_consumed or 0)) or
                (changes.get("electric_total_cost") is not None and dec(changes["electric_total_cost"]) != dec(bill.electric_total_cost or 0))
            )) or (bill.electric_unit_price is None and changes.get("electric_unit_price") is not None and calc_method == "fixed_price")
        )
        water_changed = (
            (room.is_water_meter and (changed("water_new", reading.water_new) or (bill.water_unit_price is None and changes.get("water_unit_price") is not None)))
            or (not room.is_water_meter and changed("default_water_amount", bill.water_amount))
        )

        # Giá snapshot là bất biến sau khi chốt (kể cả nếu không tính lại).
        if bill.electric_unit_price is not None and changes.get("electric_unit_price") is not None and dec(changes["electric_unit_price"]) != dec(bill.electric_unit_price):
            raise HTTPException(status_code=409, detail="Hóa đơn đã chốt đơn giá điện.")
        if bill.water_unit_price is not None and changes.get("water_unit_price") is not None and dec(changes["water_unit_price"]) != dec(bill.water_unit_price):
            raise HTTPException(status_code=409, detail="Hóa đơn đã chốt đơn giá nước.")

        electric_amount = dec(bill.electric_amount)
        electric_consumed = dec(bill.electric_consumed)
        water_amount = dec(bill.water_amount)
        water_consumed = dec(bill.water_consumed)

        if isinstance(reading, UtilityReading) and (electric_changed or (water_changed and room.is_water_meter)):
            shared = db.query(Bill).join(Contract).filter(
                Bill.id != bill.id, Contract.room_id == room.id, Bill.billing_month == bill.billing_month,
                Bill.rent_only.is_(False), Bill.electric_old.is_(None),
            ).first()
            if shared:
                bill.electric_old, bill.electric_new = reading.electric_old, reading.electric_new
                bill.water_old, bill.water_new = reading.water_old, reading.water_new
                reading = bill

        if electric_changed:
            electric_consumed = dec(electric_new) - dec(reading.electric_old)
            if calc_method == "split_ratio":
                tot_kwh = changes.get("electric_total_consumed")
                tot_cost = changes.get("electric_total_cost")
                tot_kwh = bill.electric_total_consumed if tot_kwh is None else tot_kwh
                tot_cost = bill.electric_total_cost if tot_cost is None else tot_cost
                if tot_kwh is None or dec(tot_kwh) <= 0 or tot_cost is None or dec(tot_cost) < 0:
                    raise HTTPException(status_code=422, detail="Tổng điện và tổng tiền của bill tổng không hợp lệ.")
                electric_amount = round(electric_consumed / dec(tot_kwh) * dec(tot_cost), 2)
                bill.electric_total_consumed = float(tot_kwh)
                bill.electric_total_cost = dec(tot_cost)
            else:
                if bill.electric_unit_price is None:
                    price = changes.get("electric_unit_price")
                    if price is None:
                        raise HTTPException(status_code=422, detail="Bill cũ chưa lưu đơn giá điện; hãy xác nhận đơn giá.")
                    bill.electric_unit_price = dec(price)
                electric_amount = electric_consumed * dec(bill.electric_unit_price)
                bill.electric_total_consumed = None
                bill.electric_total_cost = None
            bill.electric_calc_method = calc_method
            reading.electric_new = float(electric_new)
            bill.electric_consumed = float(electric_consumed)
            bill.electric_amount = electric_amount

        if water_changed:
            if room.is_water_meter:
                water_consumed = dec(water_new) - dec(reading.water_old)
                if bill.water_unit_price is None:
                    price = changes.get("water_unit_price")
                    if price is None:
                        raise HTTPException(status_code=422, detail="Bill cũ chưa lưu đơn giá nước; hãy xác nhận đơn giá.")
                    bill.water_unit_price = dec(price)
                water_amount = water_consumed * dec(bill.water_unit_price)
                reading.water_new = float(water_new)
            else:
                water_consumed = dec(0)
                water_amount = dec(changes["default_water_amount"])
            bill.water_consumed = float(water_consumed)
            bill.water_amount = water_amount

    numeric_fields = ("rent_amount", "service_fee", "cleaning_fee", "internet_fee", "additional_fee", "discount_amount")
    for name in numeric_fields:
        value = changes.get(name)
        if value is not None and dec(value) != dec(getattr(bill, name) or 0):
            setattr(bill, name, dec(value))
    for name in ("additional_fee_reason", "discount_reason", "due_date"):
        if name in changes and changes[name] != getattr(bill, name):
            setattr(bill, name, changes[name])

    if month_changed:
        if isinstance(reading, UtilityReading):
            reading.billing_month = month
        bill.billing_month = month
        bill.pdf_url = None

    # Tính lại tổng từ các thành phần lưu trên bill; không thay thế thành phần chưa sửa.
    new_total = (dec(bill.rent_amount) - dec(bill.discount_amount or 0) +
                 dec(bill.electric_amount) + dec(bill.water_amount) +
                 dec(bill.service_fee or 0) + dec(bill.cleaning_fee or 0) +
                 dec(bill.internet_fee or 0) + dec(bill.additional_fee or 0))
    new_total = max(dec(0), new_total)
    if new_total != dec(bill.total_amount):
        bill.total_amount = new_total

    try:
        if db.is_modified(bill) or (reading is not None and db.is_modified(reading)):
            db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Lỗi khi lưu dữ liệu: {exc}")
    db.refresh(bill)
    return bill


@router.post("/{bill_id}/send", response_model=BillResponse)
def send_bill(bill_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    bill = (
        db.query(Bill)
        .options(
            joinedload(Bill.contract).joinedload(Contract.room).joinedload(Room.house),
            joinedload(Bill.contract).joinedload(Contract.tenant),
        )
        .filter(Bill.id == bill_id)
        .first()
    )
    if bill is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy bill có id={bill_id}",
        )
    _check_bill_access(db, bill, current_user)
    if bill.status not in ["pending", "sent", "paid"]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Không thể gửi email cho bill ở trạng thái '{bill.status}'."
            ),
        )

    tenant = bill.contract.tenant
    if not tenant.email:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Tenant '{tenant.full_name}' chưa có email. "
                "Cập nhật email tenant trước khi gửi bill."
            ),
        )

    # Sinh PDF
    try:
        pdf_path = generate_bill_pdf(bill=bill, contract=bill.contract)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Lỗi khi sinh PDF: {str(e)}",
        )

    # Định dạng hạn thanh toán để gửi vào email
    formatted_due_date = bill.due_date.strftime("%d/%m/%Y") if getattr(bill, "due_date", None) else None

    # Gửi email kèm thông tin phòng và nhà
    try:
        send_bill_email(
            to_email=tenant.email,
            tenant_name=tenant.full_name,
            billing_month=bill.billing_month,
            total_amount=float(bill.total_amount),
            pdf_path=pdf_path,
            room_number=bill.contract.room.room_number,
            house_name=bill.contract.room.house.name,
            due_date=formatted_due_date 
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Sinh PDF thành công nhưng gửi email thất bại: {str(e)}",
        )

    # Cập nhật bill sau khi gửi thành công
    bill.pdf_url = pdf_path
    
    # Chỉ chuyển thành "sent" nếu hóa đơn là mới. Không làm mất trạng thái "paid" của khách.
    if bill.status == "pending":
        bill.status = "sent"
        
    db.commit()
    db.refresh(bill)
    return bill


@router.delete("/{bill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bill(bill_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if bill is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy bill có id={bill_id}",
        )

    _check_bill_access(db, bill, current_user, owner_only=True)
    db.delete(bill)
    db.commit()
    return None
