from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import require_owner, verify_house_owner
from app.models.monthly_house_cost import MonthlyHouseCost
from app.models.transaction import Transaction
from app.models.room import Room
from app.models.user import User
from app.schemas.transaction_schema import (
    MonthlyExpenseMonth, MonthlyExpenses, MonthlyTransactionBatch, OtherExpenseLine,
    TransactionCompletion, TransactionEdit, TransactionInput, TransactionResponse, UtilityExpense,
)

router = APIRouter(prefix='/transactions', tags=['transactions'])


def _validate_location(db: Session, user: User, payload: TransactionInput):
    verify_house_owner(house_id=payload.house_id, db=db, current_user=user)
    if payload.room_id is not None:
        room = db.query(Room).filter(Room.id == payload.room_id, Room.house_id == payload.house_id).first()
        if not room:
            raise HTTPException(422, 'Phòng không thuộc nhà trọ được chọn.')


def _owned(db: Session, user: User, transaction_id: int) -> Transaction:
    record = db.query(Transaction).filter(
        Transaction.id == transaction_id, Transaction.owner_id == user.id,
    ).with_for_update().first()
    if not record:
        raise HTTPException(404, 'Không tìm thấy giao dịch.')
    verify_house_owner(house_id=record.house_id, db=db, current_user=user)
    return record


@router.get('', response_model=list[TransactionResponse])
def list_transactions(db: Session = Depends(get_db), user: User = Depends(require_owner)):
    # Owner scope on every query, not only on writes.
    rows = db.query(Transaction).filter(Transaction.owner_id == user.id).order_by(Transaction.transaction_date.desc(), Transaction.id.desc()).all()
    # Fail closed on any ambiguous/changed house ownership.
    for row in rows:
        verify_house_owner(house_id=row.house_id, db=db, current_user=user)
    return rows


@router.get("/monthly-expenses/{house_id}", response_model=MonthlyExpenses)
def get_monthly_expenses(
    house_id: int, month: MonthlyExpenseMonth,
    db: Session = Depends(get_db), user: User = Depends(require_owner),
):
    verify_house_owner(house_id=house_id, db=db, current_user=user)
    cost = db.query(MonthlyHouseCost).filter_by(house_id=house_id, month=month).first()
    if cost is None:
        return MonthlyExpenses()

    other = cost.other_expense_lines
    if other is None:
        other = []
        if cost.other_house_cost or cost.other_house_cost_reason:
            other = [OtherExpenseLine(
                description=cost.other_house_cost_reason or "Chi phí khác",
                amount=cost.other_house_cost or 0,
            )]

    return MonthlyExpenses(
        electricity=UtilityExpense(
            quantity=cost.total_electric_kwh or 0, amount=cost.total_electric_bill or 0,
        ) if cost.total_electric_kwh or cost.total_electric_bill else None,
        water=UtilityExpense(
            quantity=cost.total_water_cube or 0, amount=cost.total_water_bill or 0,
        ) if cost.total_water_cube or cost.total_water_bill else None,
        internet=cost.total_internet_cost or None,
        other=other,
    )


@router.patch("/monthly-expenses/{house_id}", status_code=204)
def save_monthly_expenses(
    house_id: int, month: MonthlyExpenseMonth, payload: MonthlyExpenses,
    db: Session = Depends(get_db), user: User = Depends(require_owner),
):
    verify_house_owner(house_id=house_id, db=db, current_user=user)
    changes = {}
    if payload.electricity is not None:
        changes["total_electric_kwh"] = payload.electricity.quantity
        changes["total_electric_bill"] = payload.electricity.amount
    if payload.water is not None:
        changes["total_water_cube"] = payload.water.quantity
        changes["total_water_bill"] = payload.water.amount
    if payload.internet is not None:
        changes["total_internet_cost"] = payload.internet
    if payload.other is not None:
        changes["other_expense_lines"] = [line.model_dump(mode="json") for line in payload.other]
        changes["other_house_cost"] = sum(line.amount for line in payload.other)
        reasons = dict.fromkeys(line.description for line in payload.other)
        changes["other_house_cost_reason"] = ", ".join(reasons)[:255] or None
    if changes:
        statement = insert(MonthlyHouseCost).values(house_id=house_id, month=month, **changes)
        db.execute(statement.on_conflict_do_update(constraint="uq_house_month_cost", set_=changes))
        db.commit()
    return Response(status_code=204)


@router.post('', response_model=TransactionResponse, status_code=201)
def create_transaction(payload: TransactionInput, db: Session = Depends(get_db), user: User = Depends(require_owner)):
    _validate_location(db, user, payload)
    record = Transaction(owner_id=user.id, **payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.post("/monthly-expenses", response_model=list[TransactionResponse], status_code=201)
def create_monthly_transactions(
    payload: MonthlyTransactionBatch, db: Session = Depends(get_db), user: User = Depends(require_owner),
):
    verify_house_owner(house_id=payload.house_id, db=db, current_user=user)
    records = [Transaction(
        owner_id=user.id, house_id=payload.house_id, direction="expense", frequency="recurring",
        transaction_date=payload.transaction_date, **line.model_dump(),
    ) for line in payload.lines]
    db.add_all(records)
    db.commit()
    return records


def _commit_transaction(db: Session):
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        if getattr(getattr(error.orig, "diag", None), "constraint_name", None) == "uq_completed_utility_house_month":
            raise HTTPException(409, "Dịch vụ này đã có giao dịch hoàn tất trong tháng ghi nhận. Hãy sửa giao dịch đã ghi nhận.") from error
        raise


@router.put('/{transaction_id}', response_model=TransactionResponse)
def edit_transaction(transaction_id: int, payload: TransactionEdit, db: Session = Depends(get_db), user: User = Depends(require_owner)):
    record = _owned(db, user, transaction_id)
    # Doanh thu đã hoàn tất (kể cả Thu thủ công) là bất biến.
    # Chỉ cho phép sửa khoản Chi thủ công đã hoàn tất.
    if record.status == 'completed':
        if record.direction != 'expense':
            raise HTTPException(409, 'Không sửa được giao dịch Thu đã hoàn tất.')
        if payload.direction != 'expense':
            raise HTTPException(409, 'Không thể đổi giao dịch Chi đã hoàn tất thành Thu.')
    _validate_location(db, user, payload)
    if payload.expense_category != record.expense_category:
        raise HTTPException(422, "Không thể đổi danh mục của giao dịch đã tạo.")
    if record.status == "completed" and payload.accounting_month is not None:
        record.accounting_month = payload.accounting_month
    for key, value in payload.model_dump(exclude={"accounting_month"}).items():
        setattr(record, key, value)
    _commit_transaction(db)
    db.refresh(record)
    return record


@router.patch('/{transaction_id}/complete', response_model=TransactionResponse)
def complete_transaction(
    transaction_id: int, payload: TransactionCompletion | None = None,
    db: Session = Depends(get_db), user: User = Depends(require_owner),
):
    record = _owned(db, user, transaction_id)
    if record.status != 'pending':
        raise HTTPException(409, 'Giao dịch đã được hoàn tất.')
    record.status = 'completed'
    record.completed_at = datetime.now(timezone.utc)
    record.accounting_month = (payload.accounting_month if payload else None) or record.transaction_date.isoformat()[:7]
    _commit_transaction(db)
    db.refresh(record)
    return record


@router.delete('/{transaction_id}', status_code=204)
def delete_transaction(transaction_id: int, db: Session = Depends(get_db), user: User = Depends(require_owner)):
    record = _owned(db, user, transaction_id)
    # Chỉ khoản Chi thủ công đã hoàn tất được xóa;
    # khoản Thu hoàn tất bị khóa để tránh thay đổi doanh thu đã ghi nhận.
    if record.status == 'completed' and record.direction != 'expense':
        raise HTTPException(409, 'Không xóa được giao dịch Thu đã hoàn tất.')
    db.delete(record)
    db.commit()
    return Response(status_code=204)
