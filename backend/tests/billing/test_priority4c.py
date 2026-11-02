"""Priority 4C regression: historical bills must not change when Contract,
House defaults, or UtilityRate changes. Uses existing billing/conftest.py fixtures.
No changes to application code.
"""
from datetime import date
from decimal import Decimal

import pytest
from app.models.utility_rate import UtilityRate


def _snapshot(bill):
    return {
        "rent_amount": Decimal(str(bill.rent_amount)),
        "electric_amount": Decimal(str(bill.electric_amount)),
        "water_amount": Decimal(str(bill.water_amount)),
        "total_amount": Decimal(str(bill.total_amount)),
        "electric_unit_price": None if bill.electric_unit_price is None else Decimal(str(bill.electric_unit_price)),
        "water_unit_price": None if bill.water_unit_price is None else Decimal(str(bill.water_unit_price)),
        "electric_calc_method": bill.electric_calc_method,
    }


def _generate(generate, db):
    response = generate()
    assert response.status_code == 201, response.text
    from app.models.bill import Bill
    bill = db.get(Bill, response.json()["id"])
    assert bill is not None
    return bill


def test_4c01_contract_rent_changes_do_not_rewrite_existing_bill(generate, db, setup):
    bill = _generate(generate, db)
    previous = _snapshot(bill)
    contract = setup["fixed"]["contract"]
    contract.monthly_rent = 6300000
    contract.service_fee = 95000
    contract.notes = "Updated after bill was issued"
    db.commit()
    db.refresh(bill)
    assert _snapshot(bill) == previous


def test_4c02_future_utility_rate_does_not_rewrite_existing_bill(generate, db, setup):
    bill = _generate(generate, db)
    previous = _snapshot(bill)
    room = setup["fixed"]["room"]
    db.add(UtilityRate(room_id=room.id, effective_from=date(2026, 11, 1),
                       electric_price=4600, water_price=22000))
    db.commit()
    db.refresh(bill)
    assert _snapshot(bill) == previous


def test_4c03_editing_reading_uses_bill_snapshot_not_new_rate(generate, client, db, setup):
    bill = _generate(generate, db)
    room = setup["fixed"]["room"]
    db.add(UtilityRate(room_id=room.id, effective_from=date(2026, 11, 1),
                       electric_price=4900, water_price=27000))
    db.commit()
    response = client.patch(f"/bills/{bill.id}/edit", json={"electric_new": 125, "water_new": 56})
    assert response.status_code == 200, response.text
    data = response.json()
    assert float(data["electric_unit_price"]) == pytest.approx(3500)
    assert float(data["water_unit_price"]) == pytest.approx(16000)
    assert float(data["electric_amount"]) == pytest.approx(87500)
    assert float(data["water_amount"]) == pytest.approx(96000)


def test_4c04_split_ratio_bill_not_rewritten_when_contract_method_changes(generate, db, setup):
    response = generate("split")
    assert response.status_code == 201, response.text
    from app.models.bill import Bill
    bill = db.get(Bill, response.json()["id"])
    previous = _snapshot(bill)
    contract = setup["split"]["contract"]
    contract.electric_calc_method = "fixed_price"
    db.commit()
    db.refresh(bill)
    assert _snapshot(bill) == previous
    assert bill.electric_total_cost is not None


def test_4c05_no_meter_bill_stays_fixed_after_contract_change(generate, db, setup):
    response = generate("no_meter")
    assert response.status_code == 201, response.text
    from app.models.bill import Bill
    bill = db.get(Bill, response.json()["id"])
    previous = _snapshot(bill)
    setup["no_meter"]["contract"].monthly_rent = 7000000
    db.commit()
    db.refresh(bill)
    assert _snapshot(bill) == previous
    assert float(bill.water_amount) == pytest.approx(120000)


def test_4c06_house_reference_price_does_not_change_existing_bill(generate, db, setup):
    bill = _generate(generate, db)
    previous = _snapshot(bill)
    house = setup["fixed"]["room"].house
    for column, value in [("electric_unit_price", 5500),
                          ("water_unit_price", 28000), ("water_fixed_fee", 150000)]:
        if not hasattr(house, column):
            pytest.skip("House price defaults are not present in this checkout")
        setattr(house, column, value)
    db.commit()
    db.refresh(bill)
    assert _snapshot(bill) == previous
