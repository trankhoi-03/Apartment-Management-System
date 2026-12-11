from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field, ConfigDict, model_validator

class TransactionInput(BaseModel):
    direction: Literal['income', 'expense']
    frequency: Literal['one_time', 'recurring']
    transaction_date: date
    amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    description: str = Field(min_length=1, max_length=250)
    house_id: int
    room_id: int | None = None

    @model_validator(mode='after')
    def validate_description(self):
        self.description = self.description.strip()
        if not self.description:
            raise ValueError('Nội dung không được để trống.')
        return self

class TransactionResponse(TransactionInput):
    model_config = ConfigDict(from_attributes=True)
    id: int
    owner_id: int
    status: Literal['pending', 'completed']
    completed_at: datetime | None = None
