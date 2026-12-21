from datetime import date, datetime, timezone
from decimal import Decimal
from sqlalchemy import Date, DateTime, ForeignKey, Numeric, String, CheckConstraint, Index, text
from sqlalchemy.orm import Mapped, mapped_column
from .base import Base

class Transaction(Base):
    __tablename__ = "transactions"
    __table_args__ = (
        CheckConstraint("direction IN ('income', 'expense')", name="ck_transaction_direction"),
        CheckConstraint("frequency IN ('one_time', 'recurring')", name="ck_transaction_frequency"),
        CheckConstraint("status IN ('pending', 'completed')", name="ck_transaction_status"),
        CheckConstraint("amount > 0", name="ck_transaction_positive_amount"),
        Index(
            "uq_completed_utility_house_month", "house_id", "accounting_month", "expense_category",
            unique=True,
            postgresql_where=text("status = 'completed' AND expense_category IN ('electricity', 'water', 'internet')"),
        ),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    house_id: Mapped[int] = mapped_column(ForeignKey("houses.id", ondelete="RESTRICT"), nullable=False, index=True)
    room_id: Mapped[int | None] = mapped_column(ForeignKey("rooms.id", ondelete="RESTRICT"), nullable=True)
    direction: Mapped[str] = mapped_column(String(12), nullable=False)
    frequency: Mapped[str] = mapped_column(String(12), nullable=False, default="one_time")
    transaction_date: Mapped[date] = mapped_column(Date, nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    description: Mapped[str] = mapped_column(String(250), nullable=False)
    status: Mapped[str] = mapped_column(String(12), nullable=False, default="pending")
    accounting_month: Mapped[str | None] = mapped_column(String(7), nullable=True)
    expense_category: Mapped[str | None] = mapped_column(String(12), nullable=True)
    quantity: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)