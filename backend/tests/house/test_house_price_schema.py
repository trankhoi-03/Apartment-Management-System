"""Isolated schema tests: no database connection or production data needed."""
from decimal import Decimal
import pytest
from pydantic import ValidationError
from app.schemas.house_schema import HouseCreate, HouseUpdate, HouseResponse


def test_create_without_prices():
    item = HouseCreate(name="House A")
    assert item.electric_unit_price is None
    assert item.water_unit_price is None
    assert item.water_fixed_fee is None


def test_create_with_prices():
    item = HouseCreate(name="House A", electric_unit_price="3500", water_unit_price="16000", water_fixed_fee="120000")
    assert item.electric_unit_price == Decimal("3500")
    assert item.water_unit_price == Decimal("16000")
    assert item.water_fixed_fee == Decimal("120000")


def test_patch_one_field_only():
    item = HouseUpdate(electric_unit_price="4000")
    assert item.model_dump(exclude_unset=True) == {"electric_unit_price": Decimal("4000")}


def test_patch_explicit_null_can_clear_default():
    item = HouseUpdate(water_fixed_fee=None)
    assert item.model_dump(exclude_unset=True) == {"water_fixed_fee": None}

@pytest.mark.parametrize("key", ["electric_unit_price", "water_unit_price", "water_fixed_fee"])
def test_negative_rejected(key):
    with pytest.raises(ValidationError):
        HouseUpdate(**{key: -1})


def test_price_precision_rejected():
    with pytest.raises(ValidationError):
        HouseUpdate(electric_unit_price="3500.123")


def test_response_has_prices():
    response = HouseResponse(id=1, name="House A", electric_unit_price="3500", water_fixed_fee="120000")
    assert response.electric_unit_price == Decimal("3500")
    assert response.water_unit_price is None
    assert response.water_fixed_fee == Decimal("120000")
