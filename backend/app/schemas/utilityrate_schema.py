from datetime import date
from pydantic import BaseModel, Field, ConfigDict


class UtilityRateBase(BaseModel):
    room_id: int
    electric_price: float = Field(ge=0) 
    water_price: float = Field(ge=0, default=0)
    default_water_amount: float | None = Field(default=None, ge=0)
    effective_from: date


class UtilityRateCreate(UtilityRateBase):
    electric_price: float | None = Field(default=None, ge=0)
    water_price: float | None = Field(default=None, ge=0)
    default_water_amount: float | None = Field(default=None, ge=0)
    # Chỉ dùng để chỉ định bill mà Owner muốn điều chỉnh snapshot đơn giá.
    # Trường này không được lưu vào utility_rates.
    repair_bill_id: int | None = None
    contract_id: int | None = None


class UtilityRateResponse(UtilityRateBase):
    id: int

    model_config = ConfigDict(from_attributes=True)
