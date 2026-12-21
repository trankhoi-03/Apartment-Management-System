from decimal import Decimal

import pytest
from pydantic import ValidationError

from app.schemas.transaction_schema import MonthlyTransactionBatch, TransactionCompletion, TransactionInput


def create_batch(*lines):
    return MonthlyTransactionBatch(house_id=5, transaction_date="2026-11-28", lines=list(lines))


def test_create_only_the_provider_invoice_that_has_arrived():
    batch = create_batch({"expense_category": "water", "description": "Nước", "amount": "45000", "quantity": "3.25"})
    assert len(batch.lines) == 1
    assert batch.lines[0].quantity == Decimal("3.25")
    assert batch.lines[0].amount == Decimal("45000")


def test_batch_rejects_duplicate_service_but_allows_several_other_expenses():
    internet = {"expense_category": "internet", "description": "Internet", "amount": 120000}
    other = {"expense_category": "other", "description": "Vệ sinh", "amount": 50000}
    assert len(create_batch(internet, other, other).lines) == 3
    with pytest.raises(ValidationError):
        create_batch(internet, internet)


@pytest.mark.parametrize(("category", "quantity"), [("electricity", None), ("water", "-1"), ("internet", "3")])
def test_reject_invalid_provider_invoice_quantity(category, quantity):
    with pytest.raises(ValidationError):
        create_batch({"expense_category": category, "description": "Dịch vụ", "amount": 100, "quantity": quantity})


def test_provider_expense_cannot_be_assigned_to_a_room():
    with pytest.raises(ValidationError):
        TransactionInput(direction="expense", frequency="recurring", transaction_date="2026-11-20",
                         description="Internet", amount=100, house_id=5, room_id=2, expense_category="internet")


def test_completion_accepts_an_independent_month_and_supports_legacy_calls():
    assert TransactionCompletion(accounting_month="2026-11").accounting_month == "2026-11"
    assert TransactionCompletion().accounting_month is None
    with pytest.raises(ValidationError):
        TransactionCompletion(accounting_month="2026-13")
