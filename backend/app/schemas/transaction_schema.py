from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal
from pydantic import BaseModel, Field, ConfigDict, model_validator

MonthlyExpenseMonth = Annotated[str, Field(pattern=r"^[0-9]{4}-(0[1-9]|1[0-2])$")]
ExpenseCategory = Literal["electricity", "water", "internet", "other"]


class TransactionInput(BaseModel):
    direction: Literal['income', 'expense']
    frequency: Literal['one_time', 'recurring']
    transaction_date: date
    amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    description: str = Field(min_length=1, max_length=250)
    house_id: int
    room_id: int | None = None
    expense_category: ExpenseCategory | None = None
    quantity: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)

    @model_validator(mode='after')
    def validate_description(self):
        self.description = self.description.strip()
        if not self.description:
            raise ValueError('Nội dung không được để trống.')
        return self

    @model_validator(mode="after")
    def validate_expense_category(self):
        if self.expense_category is not None:
            if self.direction != "expense" or self.frequency != "recurring" or self.room_id is not None:
                raise ValueError("Khoản chi theo danh mục phải là chi hàng tháng cho toàn nhà.")
            if self.amount > Decimal("9999999999.99"):
                raise ValueError("Số tiền vượt quá giới hạn chi phí hàng tháng.")
        if (self.quantity is not None) != (self.expense_category in ("electricity", "water")):
            raise ValueError("Chỉ Điện và Nước cần có sản lượng.")
        return self


class TransactionEdit(TransactionInput):
    accounting_month: MonthlyExpenseMonth | None = None


class TransactionCompletion(BaseModel):
    accounting_month: MonthlyExpenseMonth | None = None


class MonthlyTransactionLine(BaseModel):
    expense_category: ExpenseCategory
    description: str = Field(min_length=1, max_length=250)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    quantity: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)

    @model_validator(mode="after")
    def validate_line(self):
        self.description = self.description.strip()
        if not self.description:
            raise ValueError("Nội dung chi phí không được để trống.")
        if (self.quantity is not None) != (self.expense_category in ("electricity", "water")):
            raise ValueError("Chỉ Điện và Nước cần có sản lượng.")
        return self


class MonthlyTransactionBatch(BaseModel):
    house_id: int
    transaction_date: date
    lines: list[MonthlyTransactionLine] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_unique_services(self):
        services = [line.expense_category for line in self.lines if line.expense_category != "other"]
        if len(services) != len(set(services)):
            raise ValueError("Chỉ nhập một dòng cho mỗi dịch vụ Điện, Nước và Internet.")
        return self


class TransactionResponse(TransactionInput):
    model_config = ConfigDict(from_attributes=True)
    id: int
    owner_id: int
    status: Literal['pending', 'completed']
    completed_at: datetime | None = None
    accounting_month: MonthlyExpenseMonth | None = None


MonthlyExpenseAmount = Annotated[Decimal, Field(ge=0, max_digits=12, decimal_places=2)]


class UtilityExpense(BaseModel):
    quantity: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    amount: MonthlyExpenseAmount


class OtherExpenseLine(BaseModel):
    description: str = Field(min_length=1, max_length=255)
    amount: MonthlyExpenseAmount

    @model_validator(mode="after")
    def validate_description(self):
        self.description = self.description.strip()
        if not self.description:
            raise ValueError("Nội dung chi phí không được để trống.")
        return self


class MonthlyExpenses(BaseModel):
    electricity: UtilityExpense | None = None
    water: UtilityExpense | None = None
    internet: MonthlyExpenseAmount | None = None
    other: list[OtherExpenseLine] | None = None

    @model_validator(mode="after")
    def validate_other_total(self):
        if self.other and sum(line.amount for line in self.other) > Decimal("9999999999.99"):
            raise ValueError("Tổng chi phí khác vượt quá giới hạn cho phép.")
        return self
