"""Isolated router tests with SQLite (PostgreSQL ARRAY compiled to TEXT only for fixtures).
No production DB, no live authentication or network involved.
Run with PYTHONPATH=<backend directory> pytest -q test_priority1.py
"""
import sys, types
from pathlib import Path
from datetime import date
from decimal import Decimal
import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.sql.sqltypes import ARRAY

@compiles(ARRAY, 'sqlite')
def compile_array(element, compiler, **kw):
    return 'TEXT'

# Isolated unit/integration harness: bypass actual auth library while preserving
# the real ownership checks against user_house records.
mod = types.ModuleType('app.core.database')
mod.get_db = lambda: None
sys.modules['app.core.database'] = mod
mod = types.ModuleType('app.core.dependencies')
def access(house_id, db, current_user):
    from app.models.houses import House
    h = db.get(House, house_id)
    if h is None: raise HTTPException(404)
    if current_user not in h.managers: raise HTTPException(403)
    return h
def owner(house_id, db, current_user):
    h = access(house_id, db, current_user)
    if current_user.role != 'owner': raise HTTPException(403)
    ids={u.id for u in h.managers if u.role=='owner'}
    if ids != {current_user.id}: raise HTTPException(403)
    return h
mod.verify_house_access=access;mod.verify_house_owner=owner
mod.get_current_user=lambda:None;mod.require_owner=lambda:None
sys.modules['app.core.dependencies']=mod
for name, fn in [('app.services.pdf','generate_bill_pdf'),('app.services.gmail_service','send_bill_email')]:
    m=types.ModuleType(name); setattr(m,fn,lambda **kwargs:None);sys.modules[name]=m

from app.models import Base, User, House, Room, Tenant, Contract, Bill, UtilityReading, UtilityRate
from app.routers import utility_router as ur, utilityrate_router as rr, bill_router as br
from app.schemas.utility_schema import UtilityUpdate, UtilityReadingCreate
from app.schemas.utilityrate_schema import UtilityRateCreate
from app.schemas.bill_schema import BillEditRequest

@pytest.fixture
def ctx():
    engine=create_engine('sqlite:///:memory:')
    @event.listens_for(engine, 'connect')
    def fk(conn, record): conn.execute('PRAGMA foreign_keys=ON')
    from app.models.room import Room as _Room
    _Room.__table__.c.feature_and_furniture.default = None
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        a=User(full_name='Owner A',phone='001',password_hash='x',role='owner')
        b=User(full_name='Owner B',phone='002',password_hash='x',role='owner')
        staff=User(full_name='Staff',phone='003',password_hash='x',role='staff')
        h=House(name='H1',managers=[a,staff]);h2=House(name='H2',managers=[b])
        room=Room(room_number='101',house=h,cost_price=0,is_water_meter=True)
        room2=Room(room_number='201',house=h2,cost_price=0,is_water_meter=True)
        t=Tenant(full_name='A',phone='0900000000',owner_id=None)
        db.add_all([a,b,staff,h,h2,room,room2,t]);db.flush()
        c=Contract(room_id=room.id,tenant_id=t.id,start_date=date(2026,1,1),monthly_rent=2000000,status='active')
        db.add(c);db.flush()
        reading=UtilityReading(room_id=room.id,billing_month='2026-09',electric_old=100,electric_new=150,water_old=20,water_new=25)
        rate=UtilityRate(room_id=room.id,electric_price=3500,water_price=15000,effective_from=date(2026,1,1))
        db.add_all([reading,rate]);db.flush()
        bill=Bill(contract_id=c.id,billing_month='2026-09',rent_amount=2000000,electric_amount=175000,water_amount=75000,total_amount=2250000,electric_consumed=50,water_consumed=5,electric_unit_price=3500,water_unit_price=15000,electric_calc_method='fixed_price')
        db.add(bill);db.commit()
        yield db,a,b,staff,room,reading,rate,bill
    engine.dispose()

def code(exc):return exc.value.status_code

def test_ur05_06_07_prevent_modification_with_bill(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    for u in (a,staff):
        with pytest.raises(HTTPException) as ex:
            ur.update_utility_reading(reading.id, UtilityUpdate(electric_old=100,electric_new=170,water_old=20,water_new=25), db, u)
        assert code(ex)==409
    with pytest.raises(HTTPException) as ex:ur.delete_utility_reading(reading.id,db,a)
    assert code(ex)==409

def test_ur03_04_08_before_bill(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    db.delete(bill);db.commit()
    for u in (staff,a):
        result=ur.update_utility_reading(reading.id,UtilityUpdate(electric_old=100,electric_new=160,water_old=20,water_new=26),db,u)
        assert result.electric_new==160
    assert ur.delete_utility_reading(reading.id,db,a) is None

def test_ur09_other_owner_denied(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    with pytest.raises(HTTPException) as ex:ur.update_utility_reading(reading.id,UtilityUpdate(electric_old=100,electric_new=160,water_old=20,water_new=25),db,b)
    assert code(ex)==403

def test_rt02_duplicate_rate(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    with pytest.raises(HTTPException) as ex:rr.create_utility_rate(UtilityRateCreate(room_id=room.id,electric_price=3500,water_price=15000,effective_from=date(2026,1,1)),db,a)
    assert code(ex)==409

def test_rt03_retroactive_denied(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    with pytest.raises(HTTPException) as ex:rr.create_utility_rate(UtilityRateCreate(room_id=room.id,electric_price=4000,water_price=15000,effective_from=date(2026,8,1)),db,a)
    assert code(ex)==409

def test_rt04_future_rate_ok(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    r=rr.create_utility_rate(UtilityRateCreate(room_id=room.id,electric_price=4000,water_price=15000,effective_from=date(2026,10,1)),db,a)
    assert r.electric_price==4000

def test_rt05_delete_historical_rate_denied(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    with pytest.raises(HTTPException) as ex:rr.delete_utility_rate(rate.id,db,a)
    assert code(ex)==409

def test_rt06_delete_unused_future_rate(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    future=rr.create_utility_rate(UtilityRateCreate(room_id=room.id,electric_price=4000,water_price=15000,effective_from=date(2026,10,1)),db,a)
    assert rr.delete_utility_rate(future.id,db,a) is None

def test_rt08_cross_owner_denied(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    with pytest.raises(HTTPException) as ex:rr.delete_utility_rate(rate.id,db,b)
    assert code(ex)==403

def test_be01_edit_electric_keeps_snapshot(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    res=br.edit_bill_calculations(bill.id,BillEditRequest(electric_new=170),db,a)
    assert Decimal(str(res.electric_amount))==Decimal('245000')
    assert Decimal(str(res.electric_unit_price))==Decimal('3500')
    assert reading.electric_new==170
    assert Decimal(str(res.total_amount))==Decimal('2320000')

def test_be02_edit_water_keeps_snapshot(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    res=br.edit_bill_calculations(bill.id,BillEditRequest(water_new=28),db,a)
    assert Decimal(str(res.water_amount))==Decimal('120000')
    assert Decimal(str(res.water_unit_price))==Decimal('15000')
    assert reading.water_new==28

def test_be03_rent_edit_leaves_utilities(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    res=br.edit_bill_calculations(bill.id,BillEditRequest(rent_amount=2500000),db,a)
    assert Decimal(str(res.electric_amount))==Decimal('175000')
    assert Decimal(str(res.water_amount))==Decimal('75000')
    assert Decimal(str(res.total_amount))==Decimal('2750000')

def test_be04_split_ratio_edit(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    bill.electric_calc_method='split_ratio';bill.electric_unit_price=None;bill.electric_total_consumed=1000;bill.electric_total_cost=3000000;db.commit()
    res=br.edit_bill_calculations(bill.id,BillEditRequest(electric_new=170),db,a)
    assert Decimal(str(res.electric_amount))==Decimal('210000')

def test_legacy_bill_missing_snapshot_requires_confirmation(ctx):
    db,a,b,staff,room,reading,rate,bill=ctx
    bill.electric_unit_price=None;db.commit()
    with pytest.raises(HTTPException) as ex:br.edit_bill_calculations(bill.id,BillEditRequest(electric_new=170),db,a)
    assert code(ex)==422
