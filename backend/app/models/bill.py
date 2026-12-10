from sqlalchemy import Boolean, Date, Float, ForeignKey, Numeric, String, false
from sqlalchemy.orm import Mapped, mapped_column, relationship
from typing import TYPE_CHECKING
from datetime import date
from .base import Base

if TYPE_CHECKING:
    from .contract import Contract


class Bill(Base):
    __tablename__ = "bills"

    id: Mapped[int] = mapped_column(primary_key=True)

    contract_id: Mapped[int] = mapped_column(
        ForeignKey("contracts.id", ondelete="RESTRICT"), nullable=False
    )

    billing_month: Mapped[str] = mapped_column(String(7), nullable=False)

    service_month: Mapped[str | None] = mapped_column(String(7), nullable=True)
    # Historical records from the retired rent-only workflow.
    rent_only: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=false())
    electric_old: Mapped[float | None] = mapped_column(Float, nullable=True)
    electric_new: Mapped[float | None] = mapped_column(Float, nullable=True)
    water_old: Mapped[float | None] = mapped_column(Float, nullable=True)
    water_new: Mapped[float | None] = mapped_column(Float, nullable=True)

    rent_amount: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    discount_amount: Mapped[float] = mapped_column(Numeric(12, 2), default=0)
    discount_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    electric_amount: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    water_amount: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    service_fee: Mapped[float] = mapped_column(Numeric(12, 2), default=0)
    cleaning_fee: Mapped[float] = mapped_column(Numeric(12, 2), default=0) 
    internet_fee: Mapped[float] = mapped_column(Numeric(12, 2), default=0)
    additional_fee: Mapped[float] = mapped_column(Numeric(12, 2), default=0)
    additional_fee_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    total_amount: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    electric_consumed: Mapped[float] = mapped_column(Float, nullable=False)
    water_consumed: Mapped[float] = mapped_column(Float, nullable=False)

    status: Mapped[str] = mapped_column(String(20), default="pending")
    # pending = chưa gửi, sent = đã gửi mail, paid = đã thanh toán

    pdf_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    electric_calc_method: Mapped[str] = mapped_column(
        String(20), default="fixed_price", nullable=False
    )  # "fixed_price" (cách 1) hoặc "split_ratio" (cách 2)
    electric_total_consumed: Mapped[float | None] = mapped_column(Float, nullable=True)  
    electric_total_cost: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)

    # Snapshot đơn giá khi lập bill; NULL nghĩa là bill cũ chưa có đơn giá được xác nhận.
    electric_unit_price: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    water_unit_price: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)

    contract: Mapped["Contract"] = relationship(back_populates="bills")