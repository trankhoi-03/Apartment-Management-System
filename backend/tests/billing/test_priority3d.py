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
from app.routers.contract_router import router as contract_router
from app.routers.utilityrate_router import router as utilityrate_router


@pytest.fixture()
def contract_client(db, setup):
    app = FastAPI()
    app.include_router(contract_router)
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
