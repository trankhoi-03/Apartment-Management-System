from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import require_owner, verify_house_owner
from app.models.transaction import Transaction
from app.models.room import Room
from app.models.user import User
from app.schemas.transaction_schema import TransactionInput, TransactionResponse

router = APIRouter(prefix='/transactions', tags=['transactions'])


def _validate_location(db: Session, user: User, payload: TransactionInput):
    verify_house_owner(house_id=payload.house_id, db=db, current_user=user)
    if payload.room_id is not None:
        room = db.query(Room).filter(Room.id == payload.room_id, Room.house_id == payload.house_id).first()
        if not room:
            raise HTTPException(422, 'Phòng không thuộc nhà trọ được chọn.')


def _owned(db: Session, user: User, transaction_id: int) -> Transaction:
    record = db.query(Transaction).filter(Transaction.id == transaction_id, Transaction.owner_id == user.id).first()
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


@router.post('', response_model=TransactionResponse, status_code=201)
def create_transaction(payload: TransactionInput, db: Session = Depends(get_db), user: User = Depends(require_owner)):
    _validate_location(db, user, payload)
    record = Transaction(owner_id=user.id, **payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.put('/{transaction_id}', response_model=TransactionResponse)
def edit_transaction(transaction_id: int, payload: TransactionInput, db: Session = Depends(get_db), user: User = Depends(require_owner)):
    record = _owned(db, user, transaction_id)
    # Doanh thu đã hoàn tất (kể cả Thu thủ công) là bất biến.
    # Chỉ cho phép sửa khoản Chi thủ công đã hoàn tất.
    if record.status == 'completed':
        if record.direction != 'expense':
            raise HTTPException(409, 'Không sửa được giao dịch Thu đã hoàn tất.')
        if payload.direction != 'expense':
            raise HTTPException(409, 'Không thể đổi giao dịch Chi đã hoàn tất thành Thu.')
    _validate_location(db, user, payload)
    for key, value in payload.model_dump().items():
        setattr(record, key, value)
    db.commit()
    db.refresh(record)
    return record


@router.patch('/{transaction_id}/complete', response_model=TransactionResponse)
def complete_transaction(transaction_id: int, db: Session = Depends(get_db), user: User = Depends(require_owner)):
    record = _owned(db, user, transaction_id)
    if record.status != 'pending':
        raise HTTPException(409, 'Giao dịch đã được hoàn tất.')
    record.status = 'completed'
    record.completed_at = datetime.now(timezone.utc)
    db.commit()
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
