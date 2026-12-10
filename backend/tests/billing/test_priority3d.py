"""3D regression tests — add to existing backend/tests/billing test suite.

Uses existing local PostgreSQL *_test fixture/transactions in tests/billing/conftest.py.
DO NOT run against a production database.
"""
from datetime import date
from fastapi import FastAPI, Header, HTTPException
from fastapi.testclient import TestClient
import pytest

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.room import Room
from app.models.tenant import Tenant
from app.models.contract import Contract
from app.models.utility_rate import UtilityRate
from app.models.utility_reading import UtilityReading
from app.models.bill import Bill
from app.routers.contract_router import router as contract_router
from app.routers.bill_router import router as bill_router
from app.routers.utilityrate_router import router as utilityrate_router


@pytest.fixture()
def contract_client(db, setup):
    app = FastAPI()
    app.include_router(contract_router)
    app.include_router(bill_router)
    app.include_router(utilityrate_router)

    def override_db():
        yield db

    def override_user(x_test_user: str = Header(default="owner")):
        user = setup["users"].get(x_test_user)
        if user is None:
            raise HTTPException(status_code=401, detail="Unknown test user")
        return user

    app.dependency_overrides[get_db] = override_db
    app.dependency_overrides[get_current_user] = override_user
    with TestClient(app) as result:
        yield result
    app.dependency_overrides.clear()


def fresh_contract_entities(db, setup):
    owner = setup["users"]["owner"]
    house = setup["fixed"]["room"].house
    room = Room(room_number="3D-NEW", house_id=house.id, cost_price=0,
                is_water_meter=True, status="vacant")
    tenant = Tenant(full_name="3D Tenant", phone="0912345678", owner_id=owner.id)
    db.add_all([room, tenant]); db.flush()
    return room, tenant


def test_3d01_create_contract_with_existing_endpoint(contract_client, db, setup):
    room, tenant = fresh_contract_entities(db, setup)
    res = contract_client.post("/contracts", json={
        "room_id": room.id, "tenant_id": tenant.id,
        "start_date": "2026-11-02", "monthly_rent": 0,
        "electric_calc_method": "fixed_price",
    })
    assert res.status_code == 201, res.text
    assert res.json()["tenant"]["phone"] == "0912345678"
    db.refresh(room)
    assert room.status == "occupied"
    assert res.json()["id"] is not None


def test_3d02_duplicate_active_contract_rejected(contract_client, db, setup):
    room, tenant = fresh_contract_entities(db, setup)
    body = {"room_id": room.id, "tenant_id": tenant.id,
            "start_date": "2026-11-02", "monthly_rent": 0}
    first = contract_client.post("/contracts", json=body)
    assert first.status_code == 201, first.text
    count_before = db.query(Contract).filter(Contract.room_id == room.id).count()
    second = contract_client.post("/contracts", json=body)
    assert second.status_code == 409, second.text
    assert db.query(Contract).filter(Contract.room_id == room.id).count() == count_before


def test_3d03_staff_cannot_create_contract(contract_client, db, setup):
    room, tenant = fresh_contract_entities(db, setup)
    res = contract_client.post("/contracts", headers={"x-test-user": "staff"}, json={
        "room_id": room.id, "tenant_id": tenant.id, "start_date": "2026-11-02"})
    assert res.status_code == 403, res.text
    assert db.query(Contract).filter(Contract.room_id == room.id).count() == 0


def test_3d04_other_owner_cannot_create_contract(contract_client, db, setup):
    room, tenant = fresh_contract_entities(db, setup)
    res = contract_client.post("/contracts", headers={"x-test-user": "cross"}, json={
        "room_id": room.id, "tenant_id": tenant.id, "start_date": "2026-11-02"})
    assert res.status_code == 403, res.text
    assert db.query(Contract).filter(Contract.room_id == room.id).count() == 0


def test_3d05_rate_same_day_duplicate_rejected(contract_client, db, setup):
    room = setup["fixed"]["room"]
    existing = db.query(UtilityRate).filter(UtilityRate.room_id == room.id).count()
    res = contract_client.post("/utility-rates", json={
        "room_id": room.id, "effective_from": "2026-10-01",
        "electric_price": 4000, "water_price": 15000,
    })
    assert res.status_code == 409, res.text
    assert db.query(UtilityRate).filter(UtilityRate.room_id == room.id).count() == existing


def test_3d06_rate_retroactive_to_billed_month_denied(contract_client, db, setup):
    # Reuse a generated bill; test protects historical billing months.
    from app.models.bill import Bill
    row = setup["fixed"]
    bill = Bill(contract_id=row["contract"].id, billing_month="2026-10",
                rent_amount=0, electric_amount=0, water_amount=0,
                service_fee=0, cleaning_fee=0, internet_fee=0,
                additional_fee=0, discount_amount=0, total_amount=0,
                electric_consumed=0, water_consumed=0, status="pending")
    db.add(bill); db.commit()
    res = contract_client.post("/utility-rates", json={
        "room_id": row["room"].id, "effective_from": "2026-10-15",
        "electric_price": 4000, "water_price": 15000,
    })
    assert res.status_code == 409, res.text


@pytest.mark.parametrize("bill_status", ["pending", "sent", "paid"])
def test_3d08_selected_missing_price_bill_is_repaired(contract_client, db, setup, bill_status):
    row = setup["fixed"]
    broken = Bill(
        contract_id=row["contract"].id, billing_month="2026-12",
        rent_amount=5000000, electric_amount=0, water_amount=80000,
        service_fee=50000, cleaning_fee=0, internet_fee=0,
        additional_fee=0, discount_amount=0, total_amount=5130000,
        electric_consumed=20, water_consumed=5, status=bill_status,
        electric_calc_method="fixed_price", electric_unit_price=0,
        water_unit_price=16000,
    )
    db.add(broken)
    db.commit()

    res = contract_client.post("/utility-rates", json={
        "room_id": row["room"].id, "effective_from": "2026-12-01",
        "electric_price": 3500, "water_price": 16000,
        "repair_bill_id": broken.id,
    })
    assert res.status_code == 201, res.text
    db.refresh(broken)
    assert float(broken.electric_unit_price) == 3500
    assert float(broken.electric_amount) == 70000
    assert float(broken.total_amount) == 5200000
    assert broken.status == bill_status


def test_3d09_missing_price_endpoint_and_non_selected_bill_are_isolated(contract_client, db, setup):
    row = setup["fixed"]
    broken = Bill(
        contract_id=row["contract"].id, billing_month="2026-12",
        rent_amount=5000000, electric_amount=0, water_amount=80000,
        service_fee=0, cleaning_fee=0, internet_fee=0,
        additional_fee=0, discount_amount=0, total_amount=5080000,
        electric_consumed=20, water_consumed=5, status="sent",
        electric_calc_method="fixed_price", electric_unit_price=0,
        water_unit_price=16000,
    )
    valid = Bill(
        contract_id=row["contract"].id, billing_month="2027-01",
        rent_amount=5000000, electric_amount=70000, water_amount=80000,
        service_fee=0, cleaning_fee=0, internet_fee=0,
        additional_fee=0, discount_amount=0, total_amount=5150000,
        electric_consumed=20, water_consumed=5, status="paid",
        electric_calc_method="fixed_price", electric_unit_price=3500,
        water_unit_price=16000,
    )
    db.add_all([broken, valid])
    db.commit()

    found = contract_client.get("/bills/missing-electric-price", params={"room_id": row["room"].id})
    assert found.status_code == 200, found.text
    assert {item["id"] for item in found.json()} == {broken.id, valid.id}

    res = contract_client.post("/utility-rates", json={
        "room_id": row["room"].id, "effective_from": "2027-02-01",
        "electric_price": 4000, "water_price": 16000,
        "repair_bill_id": broken.id,
    })
    assert res.status_code == 201, res.text
    db.refresh(valid)
    assert float(valid.electric_unit_price) == 3500
    assert float(valid.electric_amount) == 70000


def test_3d10_repair_updates_existing_zero_rate_instead_of_creating_duplicate(contract_client, db, setup):
    row = setup["no_meter"]
    broken_rate = UtilityRate(
        room_id=row["room"].id, electric_price=0, water_price=0,
        default_water_amount=120000, effective_from=date(2026, 11, 30),
    )
    broken_bill = Bill(
        contract_id=row["contract"].id, billing_month="2026-12",
        rent_amount=5000000, electric_amount=0, water_amount=120000,
        service_fee=0, cleaning_fee=0, internet_fee=0,
        additional_fee=0, discount_amount=0, total_amount=5120000,
        electric_consumed=15, water_consumed=0, status="paid",
        electric_calc_method="fixed_price", electric_unit_price=0,
        water_unit_price=None,
    )
    db.add_all([broken_rate, broken_bill])
    db.commit()
    rate_count = db.query(UtilityRate).filter(UtilityRate.room_id == row["room"].id).count()

    res = contract_client.post("/utility-rates", json={
        "room_id": row["room"].id, "effective_from": "2026-11-30",
        "electric_price": 3800,
        "default_water_amount": 120000, "repair_bill_id": broken_bill.id,
    })

    assert res.status_code == 201, res.text
    db.refresh(broken_rate)
    db.refresh(broken_bill)
    assert db.query(UtilityRate).filter(UtilityRate.room_id == row["room"].id).count() == rate_count
    assert broken_rate.id == res.json()["id"]
    assert float(broken_rate.electric_price) == 3800
    assert float(broken_bill.electric_unit_price) == 3800
    assert float(broken_bill.electric_amount) == 57000
    assert float(broken_bill.total_amount) == 5177000


def test_3d11_repair_selected_bill_with_existing_nonzero_price(contract_client, db, setup):
    row = setup["fixed"]
    rate = UtilityRate(
        room_id=row["room"].id, electric_price=3500, water_price=16000,
        effective_from=date(2026, 11, 1),
    )
    bill = Bill(
        contract_id=row["contract"].id, billing_month="2026-11",
        rent_amount=5000000, electric_amount=52500, water_amount=80000,
        service_fee=0, cleaning_fee=0, internet_fee=0,
        additional_fee=0, discount_amount=0, total_amount=5132500,
        electric_consumed=15, water_consumed=5, status="sent",
        electric_calc_method="fixed_price", electric_unit_price=3500,
        water_unit_price=16000,
    )
    db.add_all([rate, bill])
    db.commit()

    res = contract_client.post("/utility-rates", json={
        "room_id": row["room"].id, "effective_from": "2026-11-01",
        "electric_price": 3800, "water_price": 16000,
        "repair_bill_id": bill.id,
    })

    assert res.status_code == 201, res.text
    db.refresh(rate)
    db.refresh(bill)
    assert float(rate.electric_price) == 3800
    assert float(bill.electric_unit_price) == 3800
    assert float(bill.electric_amount) == 57000
    assert float(bill.total_amount) == 5137000
    assert bill.status == "sent"


def test_3d12_partial_water_price_repair_keeps_electric_snapshot(contract_client, db, setup):
    row = setup["fixed"]
    rate = UtilityRate(room_id=row["room"].id, electric_price=3500, water_price=15000, effective_from=date(2026, 11, 1))
    bill = Bill(
        contract_id=row["contract"].id, billing_month="2026-11",
        rent_amount=5000000, electric_amount=52500, water_amount=75000,
        service_fee=0, cleaning_fee=0, internet_fee=0, additional_fee=0,
        discount_amount=0, total_amount=5127500, electric_consumed=15,
        water_consumed=5, status="paid", electric_calc_method="fixed_price",
        electric_unit_price=3500, water_unit_price=15000,
    )
    db.add_all([rate, bill]); db.commit()

    res = contract_client.post("/utility-rates", json={
        "room_id": row["room"].id, "effective_from": "2026-11-01",
        "water_price": 16000, "repair_bill_id": bill.id,
    })

    assert res.status_code == 201, res.text
    db.refresh(rate); db.refresh(bill)
    assert float(rate.electric_price) == 3500
    assert float(rate.water_price) == 16000
    assert float(bill.electric_unit_price) == 3500
    assert float(bill.electric_amount) == 52500
    assert float(bill.water_unit_price) == 16000
    assert float(bill.water_amount) == 80000
    assert float(bill.total_amount) == 5000000 + 52500 + 80000
    assert bill.status == "paid"


def test_3d13_partial_fixed_water_repair_for_room_without_meter(contract_client, db, setup):
    row = setup["no_meter"]
    rate = UtilityRate(room_id=row["room"].id, electric_price=3500, water_price=0, default_water_amount=120000, effective_from=date(2026, 11, 1))
    bill = Bill(
        contract_id=row["contract"].id, billing_month="2026-11",
        rent_amount=5000000, electric_amount=52500, water_amount=120000,
        service_fee=0, cleaning_fee=0, internet_fee=0, additional_fee=0,
        discount_amount=0, total_amount=5172500, electric_consumed=15,
        water_consumed=0, status="pending", electric_calc_method="fixed_price",
        electric_unit_price=3500, water_unit_price=None,
    )
    db.add_all([rate, bill]); db.commit()

    res = contract_client.post("/utility-rates", json={
        "room_id": row["room"].id, "effective_from": "2026-11-01",
        "default_water_amount": 130000, "repair_bill_id": bill.id,
    })

    assert res.status_code == 201, res.text
    db.refresh(rate); db.refresh(bill)
    assert float(rate.electric_price) == 3500
    assert float(rate.default_water_amount) == 130000
    assert float(bill.electric_amount) == 52500
    assert float(bill.water_amount) == 130000
    assert float(bill.water_consumed) == 0


def test_3d07_existing_contract_and_rate_unmodified_by_house_reference(db, setup):
    # Regression invariant: changing the suggested House price must NOT mutate
    # an existing room's rate or contract. No automatic propagation is called.
    row = setup["fixed"]
    original_rate = (row["rate"].electric_price, row["rate"].water_price)
    contract_id = row["contract"].id
    # Simulate a new House reference price if columns are available.
    house = row["room"].house
    if not hasattr(house, "electric_unit_price"):
        pytest.skip("House default columns not installed in this test checkout")
    house.electric_unit_price = 4500
    db.commit()
    db.refresh(row["rate"])
    assert (row["rate"].electric_price, row["rate"].water_price) == original_rate
    assert row["contract"].id == contract_id


def test_rate_update_from_new_contract_cannot_repair_previous_contract_bill(contract_client, db, setup, generate):
    row = setup["fixed"]
    result = generate()
    assert result.status_code == 201, result.text
    historical = result.json()
    row["contract"].status = "ended"
    current = Contract(room_id=row["room"].id, tenant_id=row["contract"].tenant_id,
                       start_date=date(2026, 10, 20), monthly_rent=1000000, status="active")
    db.add(current)
    db.commit()
    rate = {"room_id": row["room"].id, "contract_id": current.id, "electric_price": 4100,
            "effective_from": "2026-10-20"}
    rejected = contract_client.post("/utility-rates", json={**rate, "repair_bill_id": historical["id"]})
    assert rejected.status_code == 404, rejected.text
    next_rate = contract_client.post("/utility-rates", json=rate)
    assert next_rate.status_code == 201, next_rate.text
    assert contract_client.get(f'/bills/{historical["id"]}').json() == historical


def test_contract_handover_reading_is_independent_of_previous_bill(contract_client, db, setup, generate):
    previous = setup["fixed"]
    bill = generate()
    assert bill.status_code == 201, bill.text
    old_contract = previous["contract"]
    old_contract.status = "ended"
    _, tenant = fresh_contract_entities(db, setup)

    response = contract_client.post("/contracts", json={
        "room_id": previous["room"].id,
        "tenant_id": tenant.id,
        "start_date": "2026-10-20",
        "initial_electric_reading": 123,
        "initial_water_reading": 57,
    })
    assert response.status_code == 201, response.text
    contract_id = response.json()["id"]
    assert response.json()["initial_electric_reading"] == 123
    assert response.json()["initial_water_reading"] == 57

    response = contract_client.patch(f"/contracts/{contract_id}", json={"initial_electric_reading": 124})
    assert response.status_code == 200, response.text
    loaded = contract_client.get(f"/contracts/{contract_id}").json()
    assert loaded["initial_electric_reading"] == 124
    assert loaded["initial_water_reading"] == 57

    reading = previous["reading"]
    db.refresh(reading)
    assert (reading.electric_old, reading.electric_new, reading.water_old, reading.water_new) == (100, 120, 50, 55)
    old_bill = db.get(Bill, bill.json()["id"])
    assert old_bill.electric_consumed == 20
    assert old_bill.water_consumed == 5
    assert float(old_bill.total_amount) == bill.json()["total_amount"]
    assert old_contract.initial_electric_reading is None


def test_contract_reading_at_zero_seeds_month_for_existing_billing_flow(contract_client, db, setup):
    room, tenant = fresh_contract_entities(db, setup)
    response = contract_client.post("/contracts", json={
        "room_id": room.id,
        "tenant_id": tenant.id,
        "start_date": "2026-12-01",
        "initial_electric_reading": 0,
        "initial_water_reading": 32.5,
    })
    assert response.status_code == 201, response.text
    assert response.json()["initial_electric_reading"] == 0
    reading = db.query(UtilityReading).filter_by(room_id=room.id, billing_month="2026-12").one()
    assert (reading.electric_old, reading.electric_new, reading.water_old, reading.water_new) == (0, 0, 32.5, 32.5)


@pytest.mark.parametrize(("user", "value", "status"), [
    ("unknown", 12, 401),
    ("staff", 12, 403),
    ("cross", 12, 403),
    ("owner", -1, 422),
    ("owner", "NaN", 422),
])
def test_contract_reading_patch_requires_owner_and_valid_reading(contract_client, setup, user, value, status):
    contract = setup["fixed"]["contract"]
    response = contract_client.patch(f"/contracts/{contract.id}", headers={"x-test-user": user},
                                     json={"initial_electric_reading": value})
    assert response.status_code == status, response.text
    assert contract.initial_electric_reading is None
