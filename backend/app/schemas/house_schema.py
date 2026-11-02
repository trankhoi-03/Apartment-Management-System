from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict


class HousePrices(BaseModel):
    electric_unit_price: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    water_unit_price: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    water_fixed_fee: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)


class HouseBase(HousePrices):
    name: str = Field(max_length=100)
    address: str | None = None
    theme_color: str = "#3B82F6"


class HouseCreate(HouseBase):
    pass


class HouseUpdate(HousePrices):
    name: str | None = Field(default=None, max_length=100)
    address: str | None = None
    contract_template: str | None = None
    employee_fee: float | None = None


class HouseResponse(HouseBase):
    id: int
    contract_template: str | None = None
    model_config = ConfigDict(from_attributes=True)
