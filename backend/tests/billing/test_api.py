"""End-to-end FastAPI route contract + isolated DB regression suite."""
import pytest
from app.models.bill import Bill
from app.models.contract import Contract
from app.models.utility_rate import UtilityRate
from app.routers.report_router import get_house_financial_report
from datetime import date


def assert_money(data, **expected):
    for field,value in expected.items(): assert float(data[field]) == pytest.approx(value), (field,data[field],value)

def test_same_room_handover_has_separate_contract_invoices(client, db, setup):
    row = setup["fixed"]
    original = row["contract"]
    room = row["room"]
    period = "2026-10"
    closing = client.post("/bills/generate", json={
        "contract_id": original.id, "billing_month": period, "end_contract": True,
        "rent_amount": 2500000, "service_fee": 50000, "cleaning_fee": 40000, "internet_fee": 60000,
        "readings": {"electric_old": 1929, "electric_new": 2038, "water_old": 50, "water_new": 55},
    })
    assert closing.status_code == 201, closing.text
    old_bill = closing.json()
    assert_money(old_bill, rent_amount=2500000, electric_consumed=109, water_consumed=5,
                 service_fee=50000, cleaning_fee=40000, internet_fee=60000, total_amount=3111500)
    assert db.get(Contract, original.id).status == "ended"

    current = Contract(room_id=room.id, tenant_id=original.tenant_id, start_date=date(2026, 10, 20),
                       monthly_rent=5000000, status="active", initial_electric_reading=2038,
                       initial_water_reading=55)
    db.add(current)
    db.commit()
    assert client.get("/bills/missing-electric-price", params={"contract_id": current.id}).json() == []
    assert client.get("/bills/missing-electric-price", params={"room_id": room.id}).json() == []
    assert client.get("/bills/missing-electric-price", params={"contract_id": original.id}).json()[0]["id"] == old_bill["id"]
    assert client.get("/bills/missing-electric-price", params={"contract_id": current.id},
                      headers={"x-test-user": "cross"}).status_code == 403

    db.add(UtilityRate(room_id=room.id, electric_price=4000, water_price=18000,
                       effective_from=date(2026, 10, 20)))
    db.commit()

    defaults = client.get("/bills/reading-defaults", params={
        "room_id": room.id, "contract_id": current.id, "billing_month": period,
    })
    assert defaults.json() == {"electric_old": 2038, "water_old": 55}
    payload = {"contract_id": current.id, "billing_month": period, "rent_amount": 5000000,
               "service_fee": 70000, "cleaning_fee": 45000, "internet_fee": 80000,
               "readings": {"electric_old": 2038, "electric_new": 2060, "water_old": 55, "water_new": 58}}
    result = client.post("/bills/generate", json=payload)
    assert result.status_code == 201, result.text
    new_bill = result.json()
    assert new_bill["contract_id"] != old_bill["contract_id"]
    assert new_bill["billing_month"] == old_bill["billing_month"] == period
    assert_money(new_bill, rent_amount=5000000, electric_consumed=22, water_consumed=3,
                 electric_unit_price=4000, water_unit_price=18000, service_fee=70000,
                 cleaning_fee=45000, internet_fee=80000, total_amount=5337000)
    assert [bill["id"] for bill in client.get("/bills/missing-electric-price", params={"contract_id": current.id}).json()] == [new_bill["id"]]
    edited = client.patch(f'/bills/{new_bill["id"]}/edit', json={"electric_new": 2063})
    assert edited.status_code == 200, edited.text
    assert_money(edited.json(), rent_amount=5000000, electric_amount=100000, water_amount=54000)

    owner = setup["users"]["owner"]
    assert get_house_financial_report(room.house_id, period, db, owner).rent_tab.total == 7500000
    moved = client.patch(f'/bills/{new_bill["id"]}/edit', json={"billing_month": "2026-11"})
    assert moved.status_code == 200, moved.text
    assert moved.json() == {**edited.json(), "billing_month": "2026-11"}
    assert moved.json()["service_month"] == period
    assert get_house_financial_report(room.house_id, period, db, owner).rent_tab.total == 2500000
    assert get_house_financial_report(room.house_id, "2026-11", db, owner).rent_tab.total == 5000000
    assert client.get(f'/bills/{old_bill["id"]}').json() == old_bill
    assert client.get(f'/bills/{old_bill["id"]}/utility-reading').json()["electric_new"] == 2038
    assert client.get("/bills/reading-defaults", params={"room_id": room.id}).json()["electric_old"] == 2063
    assert client.get("/bills/reading-defaults", params={
        "room_id": room.id, "contract_id": current.id, "billing_month": "2026-11",
    }).json()["electric_old"] == 2063
    db.refresh(row["reading"])
    assert row["reading"].electric_new == 120
    invoices = client.get("/bills", params={"contract_id": current.id}).json()
    assert len(invoices) == 1
    assert {bill["billing_month"] for bill in invoices} == {"2026-11"}
    assert sum(bill["rent_amount"] for bill in invoices) == 5000000


def test_closing_invoice_is_atomic_and_owner_only(client, db, setup):
    contract = setup["split"]["contract"]
    payload = {"contract_id": contract.id, "billing_month": "2026-10", "end_contract": True,
               "electric_calc_method": "split_ratio", "readings": {"electric_old": 100, "electric_new": 120}}
    assert client.post("/bills/generate", json=payload, headers={"x-test-user": "staff"}).status_code == 403
    assert client.post("/bills/generate", json=payload).status_code == 422
    db.refresh(contract)
    assert contract.status == "active"
    assert db.query(Bill).filter_by(contract_id=contract.id).count() == 0


def test_historical_rent_only_invoice_remains_readable_without_affecting_new_bill(client, db, setup):
    row = setup["no_meter"]
    historic = make_bill(db, row)
    historic.rent_only = True
    historic.service_month = historic.billing_month
    db.commit()
    response = client.get(f"/bills/{historic.id}")
    assert response.status_code == 200
    assert response.json()["rent_only"] is True
    assert client.post("/bills/generate", json={
        "contract_id": historic.contract_id, "billing_month": historic.billing_month, "rent_only": True,
    }).status_code == 422
    assert client.get("/bills/missing-electric-price", params={"contract_id": historic.contract_id}).json() == []
    result = client.post("/bills/generate", json={
        "contract_id": historic.contract_id, "billing_month": historic.billing_month, "rent_amount": 3000000,
        "fixed_water_amount": 0, "readings": {"electric_old": 120, "electric_new": 120},
    })
    assert result.status_code == 201, result.text
    assert result.json()["rent_only"] is False
    assert_money(result.json(), total_amount=3000000, electric_amount=0, water_amount=0)


def test_legacy_bill_and_new_contract_bill_in_same_room_and_month(client, db, setup):
    row = setup["ended"]
    historical = make_bill(db, row, status="paid")
    historical_url = f"/bills/{historical.id}"
    before = client.get(historical_url).json()
    old_reading = client.get(f"{historical_url}/utility-reading").json()
    assert before["service_month"] is None
    assert old_reading == {"electric_new": 120, "water_new": 55}

    old_contract = row["contract"]
    current = Contract(room_id=old_contract.room_id, tenant_id=old_contract.tenant_id,
                       start_date=date(2026, 10, 20), monthly_rent=3000000, status="active",
                       initial_electric_reading=120, initial_water_reading=55)
    db.add(current)
    db.commit()
    result = client.post("/bills/generate", json={
        "contract_id": current.id, "billing_month": historical.billing_month,
        "readings": {"electric_old": 120, "electric_new": 137, "water_old": 55, "water_new": 59},
    })
    assert result.status_code == 201, result.text
    new_bill_url = f'/bills/{result.json()["id"]}'
    edited = client.patch(f"{new_bill_url}/edit", json={"electric_new": 139})
    assert edited.status_code == 200, edited.text
    assert_money(edited.json(), electric_consumed=19, water_consumed=4, rent_amount=3000000)
    assert client.get(historical_url).json() == before
    assert client.get(f"{historical_url}/utility-reading").json() == old_reading

    owner = setup["users"]["owner"]
    report = get_house_financial_report(row["room"].house_id, historical.billing_month, db, owner)
    assert report.rent_tab.total == 8000000


def test_editing_shared_legacy_reading_isolates_only_the_edited_bill(client, db, setup):
    row = setup["fixed"]
    original = make_bill(db, row, status="paid")
    other = make_bill(db, row, status="sent")
    original_url, other_url = f"/bills/{original.id}", f"/bills/{other.id}"
    before = client.get(other_url).json()
    response = client.patch(f"{original_url}/edit", json={"electric_new": 129, "water_new": 56})
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "paid"
    assert_money(response.json(), electric_amount=101500, water_amount=96000, total_amount=5247500)
    assert client.get(f"{original_url}/utility-reading").json() == {"electric_new": 129, "water_new": 56}
    assert client.get(f"{other_url}/utility-reading").json() == {"electric_new": 120, "water_new": 55}
    assert client.get(other_url).json() == before
    db.refresh(row["reading"])
    assert (row["reading"].electric_new, row["reading"].water_new) == (120, 55)


def test_B01_fixed_snapshot(generate):
    r=generate('fixed');assert r.status_code==201,r.text
    assert_money(r.json(),electric_amount=70000,water_amount=80000,electric_unit_price=3500,water_unit_price=16000)

def test_B02_snapshot_survives_new_rate(generate,client,setup,db):
    r=generate('fixed');assert r.status_code==201,r.text
    db.add(UtilityRate(room_id=setup['fixed']['room'].id,electric_price=0,water_price=0,effective_from=date(2026,10,20)));db.commit()
    r=client.patch(f'/bills/{r.json()["id"]}/edit',json={'electric_new':125,'water_new':56})
    assert r.status_code==200,r.text
    assert_money(r.json(),electric_amount=87500,water_amount=96000,electric_unit_price=3500,water_unit_price=16000)

def test_B03_ended_contract_bill_edit(client,setup,db):
    x=setup['ended'];b=make_bill(db,x,ended=True)
    r=client.patch(f'/bills/{b.id}/edit',json={'electric_new':125,'water_new':56})
    assert r.status_code==200,r.text
    assert_money(r.json(),electric_amount=87500,water_amount=96000)

def make_bill(db,x,legacy=False,ended=False,method='fixed_price',status='pending'):
    b=Bill(contract_id=x['contract'].id,billing_month='2026-10',rent_amount=5000000,electric_amount=70000,water_amount=80000 if x['room'].is_water_meter else 120000,service_fee=50000,cleaning_fee=0,internet_fee=0,additional_fee=0,discount_amount=0,total_amount=5200000,electric_consumed=20,water_consumed=5 if x['room'].is_water_meter else 0,status=status,electric_calc_method=method,electric_total_consumed=100 if method=='split_ratio' else None,electric_total_cost=350000 if method=='split_ratio' else None,electric_unit_price=None if legacy or method=='split_ratio' else 3500,water_unit_price=None if legacy or not x['room'].is_water_meter else 16000)
    db.add(b);db.commit();return b

def test_B04_legacy_requires_price(client,setup,db):
    b=make_bill(db,setup['fixed'],legacy=True)
    r=client.patch(f'/bills/{b.id}/edit',json={'electric_new':125,'water_new':56})
    assert r.status_code==422,r.text
    db.refresh(b);assert b.electric_unit_price is None

def test_B05_legacy_confirm(client,setup,db):
    b=make_bill(db,setup['fixed'],legacy=True)
    r=client.patch(f'/bills/{b.id}/edit',json={'electric_new':125,'water_new':56,'electric_unit_price':3500,'water_unit_price':16000})
    assert r.status_code==200,r.text
    assert_money(r.json(),electric_amount=87500,water_amount=96000)
    r=client.patch(f'/bills/{b.id}/edit',json={'electric_new':130,'water_new':57})
    assert r.status_code==200,r.text

def test_B06_intentional_zero(client,setup,db):
    b=make_bill(db,setup['fixed'],legacy=True)
    r=client.patch(f'/bills/{b.id}/edit',json={'electric_unit_price':0,'water_unit_price':0})
    assert r.status_code==200,r.text
    assert_money(r.json(),electric_amount=0,water_amount=0)

def test_B07_cannot_overwrite_snapshot(client,setup,db):
    b=make_bill(db,setup['fixed'])
    r=client.patch(f'/bills/{b.id}/edit',json={'electric_unit_price':4000})
    assert r.status_code==409,r.text
    db.refresh(b);assert float(b.electric_unit_price)==3500

def test_B08_no_meter_fixed_water(generate,client):
    r=generate('no_meter');assert r.status_code==201,r.text
    assert_money(r.json(),water_amount=120000,water_consumed=0)
    r=client.patch(f'/bills/{r.json()["id"]}/edit',json={'electric_new':125,'default_water_amount':130000})
    assert r.status_code==200,r.text
    assert_money(r.json(),water_amount=130000,water_consumed=0)

def test_B09_split_ratio(generate,client):
    r=generate('split');assert r.status_code==201,r.text
    assert_money(r.json(),electric_amount=70000,water_amount=80000)
    r=client.patch(f'/bills/{r.json()["id"]}/edit',json={'electric_new':130})
    assert r.status_code==200,r.text
    assert_money(r.json(),electric_amount=105000)

def test_B10_split_invalid_total(generate,client):
    r=generate('split');assert r.status_code==201,r.text
    r=client.patch(f'/bills/{r.json()["id"]}/edit',json={'electric_total_consumed':0})
    assert r.status_code==422,r.text

def test_B11_fixed_to_split(generate,client):
    r=generate('fixed');assert r.status_code==201,r.text
    r=client.patch(f'/bills/{r.json()["id"]}/edit',json={'electric_calc_method':'split_ratio','electric_total_consumed':100,'electric_total_cost':350000,'electric_new':130})
    assert r.status_code==200,r.text
    assert_money(r.json(),electric_amount=105000)

def test_B12_split_to_fixed_requires_confirm(generate,client):
    r=generate('split');assert r.status_code==201,r.text
    bill_id=r.json()['id']
    r=client.patch(f'/bills/{bill_id}/edit',json={'electric_calc_method':'fixed_price'})
    assert r.status_code==422,r.text
    r=client.patch(f'/bills/{bill_id}/edit',json={'electric_calc_method':'fixed_price','electric_unit_price':3500})
    assert r.status_code==200,r.text

def test_B13_paid_bill_edit_preserves_status(client,setup,db):
    b=make_bill(db,setup['fixed'],status='paid')
    r=client.patch(f'/bills/{b.id}/edit',json={'electric_new':125})
    assert r.status_code==200,r.text
    assert r.json()['status']=='paid'

def test_B14_cross_owner_edit(client,setup,db):
    b=make_bill(db,setup['cross'])
    assert client.patch(f'/bills/{b.id}/edit',json={'electric_new':125}).status_code==403

def test_B15_staff_cannot_edit(client,setup,db):
    b=make_bill(db,setup['fixed'])
    assert client.patch(f'/bills/{b.id}/edit',json={'electric_new':125},headers={'x-test-user':'staff'}).status_code==403

def test_B16_water_below_old(client,setup,db):
    b=make_bill(db,setup['fixed']);r=client.patch(f'/bills/{b.id}/edit',json={'water_new':40})
    assert r.status_code==400,r.text

def test_B17_month_move(client,setup,db):
    b=make_bill(db,setup['fixed']);r=client.patch(f'/bills/{b.id}/edit',json={'billing_month':'2026-12'})
    assert r.status_code==200,r.text
    assert r.json()['billing_month']=='2026-12'

def test_B18_other_bill_not_modified(client,setup,db):
    one=make_bill(db,setup['fixed']);other=make_bill(db,setup['cross'])
    before=client.get(f'/bills/{other.id}',headers={'x-test-user':'cross'}).json()
    r=client.patch(f'/bills/{one.id}/edit',json={'electric_new':125})
    assert r.status_code==200,r.text
    after=client.get(f'/bills/{other.id}',headers={'x-test-user':'cross'}).json()
    assert before==after

@pytest.mark.parametrize('case,method,path,user,expected',[
 ('BA01','get','/bills','owner',200),('BA02','get','/bills','staff',200),
 ('BA03','get','/bills/{cross}','owner',403),('BA04','get','/bills/{own}','staff',200),
 ('BA05','get','/bills/{cross}/utility-reading','staff',403),
 ('BA06','post','/bills/generate','owner',403),('BA07','post','/bills/generate','staff',403),
 ('BA08','post','/bills/generate','staff',201),
 ('BA09','patch','/bills/{cross}','owner',403),('BA10','patch','/bills/{own}','staff',403),
 ('BA11','patch','/bills/{cross}/edit','owner',403),('BA12','patch','/bills/{own}/edit','staff',403),
 ('BA13','delete','/bills/{cross}','owner',403),('BA14','post','/bills/{cross}/send','owner',403),
])
def test_authorization(case,method,path,user,expected,client,setup,db):
    own=make_bill(db,setup['fixed']);cross=make_bill(db,setup['cross'])
    path=path.format(own=own.id,cross=cross.id)
    payload=None
    if '/generate' in path:
        c=setup['cross']['contract'] if case in ('BA06','BA07') else setup['split']['contract']
        payload={'contract_id':c.id,'billing_month':'2026-10','electric_calc_method':'split_ratio' if case=='BA08' else 'fixed_price'}
        if case=='BA08':payload.update(electric_total_consumed=100,electric_total_cost=350000)
    elif method=='patch':payload={'status':'paid'} if path.endswith(str(own.id)) or path.endswith(str(cross.id)) else {'electric_new':125}
    r=getattr(client,method)(path,headers={'x-test-user':user},**({'json':payload} if payload else {}))
    assert r.status_code==expected,(case,r.status_code,r.text)
    if case=='BA01': assert all(x['contract_id']!=cross.contract_id for x in r.json())
    if case=='BA02': assert all(x['contract_id']!=cross.contract_id for x in r.json())
