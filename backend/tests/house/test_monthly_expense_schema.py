from decimal import Decimal

import pytest
from pydantic import TypeAdapter, ValidationError

from app.schemas.transaction_schema import MonthlyExpenseMonth, MonthlyExpenses


def test_electricity_update_leaves_other_categories_unspecified():
    expense = MonthlyExpenses(electricity={"quantity": "21.75", "amount": "78000"})

    assert expense.electricity.quantity == Decimal("21.75")
    assert expense.electricity.amount == Decimal("78000")
    assert expense.water is expense.internet is expense.other is None


def test_other_expenses_preserve_line_amounts_and_allow_clearing():
    expense = MonthlyExpenses(other=[
        {"description": " Vệ sinh ", "amount": "45000"},
        {"description": " Bảo trì ", "amount": "125000.50"},
    ])

    assert [line.description for line in expense.other] == ["Vệ sinh", "Bảo trì"]
    assert sum(line.amount for line in expense.other) == Decimal("170000.50")
    assert MonthlyExpenses(other=[]).other == []


@pytest.mark.parametrize("data", [
    {"water": {"quantity": "1.001", "amount": "1"}},
    {"electricity": {"amount": "1"}},
    {"internet": "-1"},
    {"other": [{"description": " ", "amount": "1"}]},
    {"other": [{"description": "A", "amount": "9999999999.99"}, {"description": "B", "amount": "1"}]},
])
def test_invalid_expenses_are_rejected(data):
    with pytest.raises(ValidationError):
        MonthlyExpenses.model_validate(data)


@pytest.mark.parametrize("month", ["2026-00", "2026-13", "2026-1", "2026-01-01"])
def test_invalid_months_are_rejected(month):
    with pytest.raises(ValidationError):
        TypeAdapter(MonthlyExpenseMonth).validate_python(month)
