from datetime import date, datetime, timedelta, timezone
from io import BytesIO
from urllib.parse import unquote

import pytest
from openpyxl import load_workbook

from app.models.bill import Bill
from app.models.contract import Contract
from app.models.utility_rate import UtilityRate
from app.services.bill_workbook import BILL_SHEET, SETTINGS_SHEET, COLUMNS

MONTH = "2026-11"


def template(client, setup, *, user="owner"):
    house_id = setup["fixed"]["room"].house_id
    response = client.get("/bills/excel/template", params={"house_id": house_id, "billing_month": MONTH},
                          headers={"x-test-user": user})
    assert response.status_code == 200, response.text
    return load_workbook(BytesIO(response.content))


def set_row(workbook, setup, key, **values):
    sheet = workbook[BILL_SHEET]
    room_number = setup[key]["room"].room_number
    line = next(row[0].row for row in sheet.iter_rows(min_row=13) if row[0].value == room_number)
    for name, value in values.items():
        sheet.cell(line, list(COLUMNS).index(name) + 1).value = value
    return line


def upload(client, setup, workbook, *, user="owner", month=MONTH):
    output = BytesIO()
    workbook.save(output)
    return client.post("/bills/excel/import",
                       params={"house_id": setup["fixed"]["room"].house_id, "billing_month": month},
                       files={"file": ("readings.xlsx", output.getvalue())}, headers={"x-test-user": user})


def test_import_owner_defaults_overrides_split_water_and_retry(client, setup, db):
    contract = setup["fixed"]["contract"]
    contract.service_fee = 50000
    contract.cleaning_fee = 30000
    contract.internet_fee = 100000
    setup["no_meter"]["contract"].num_tenants = 2
    db.add(UtilityRate(room_id=setup["fixed"]["room"].id, electric_price=9000, water_price=90000,
                       effective_from=date(2026, 12, 1)))
    db.commit()
    workbook = template(client, setup)
    sheet = workbook[BILL_SHEET]
    assert {row[0].value for row in sheet.iter_rows(min_row=13)} == {
        setup[key]["room"].room_number for key in ("fixed", "no_meter", "split")
    }
    set_row(workbook, setup, "fixed", electric_old=999, electric_new=130, water_old=999, water_new=57,
            cleaning_fee=0, internet_fee=150000, additional_fee=100000, additional_fee_reason="Sửa khóa",
            discount_amount=50000, discount_reason="Hỗ trợ tháng này")
    set_row(workbook, setup, "no_meter", electric_new=125)
    set_row(workbook, setup, "split", electric_new=140, water_new=55)
    workbook[SETTINGS_SHEET]["B3"] = 100
    workbook[SETTINGS_SHEET]["B4"] = 400000
    response = upload(client, setup, workbook)
    assert response.status_code == 200, response.text
    assert response.json() == {"created": 3, "skipped": []}
    bills = {bill.contract_id: bill for bill in db.query(Bill).all()}
    fixed = bills[contract.id]
    assert (fixed.electric_old, fixed.water_old) == (120, 55)
    assert (fixed.electric_amount, fixed.water_amount, fixed.total_amount) == (35000, 32000, 5317000)
    assert (fixed.service_fee, fixed.cleaning_fee, fixed.internet_fee) == (50000, 0, 150000)
    assert fixed.additional_fee_reason == "Sửa khóa"
    assert fixed.discount_reason == "Hỗ trợ tháng này"
    assert fixed.status == "pending"
    assert fixed.due_date == date(2026, 11, 1)
    assert bills[setup["no_meter"]["contract"].id].water_amount == 240000
    assert bills[setup["split"]["contract"].id].electric_amount == 80000
    response = upload(client, setup, workbook)
    assert response.status_code == 200, response.text
    assert response.json()["created"] == 0
    assert len(response.json()["skipped"]) == 3
    assert db.query(Bill).count() == 3


@pytest.mark.parametrize("field,value", [("electric_new", 110), ("water_new", None),
                                         ("service_fee", "abc"), ("discount_amount", -1),
                                         ("additional_fee_reason", "x" * 256), ("electric_new", "=1+130")])
def test_invalid_row_rolls_back_other_valid_rows(client, setup, db, field, value):
    workbook = template(client, setup)
    set_row(workbook, setup, "no_meter", electric_new=130)
    set_row(workbook, setup, "fixed", electric_new=130, water_new=57)
    line = set_row(workbook, setup, "fixed", **{field: value})
    response = upload(client, setup, workbook)
    assert response.status_code == 422, response.text
    assert response.json()["detail"]["errors"][0]["row"] == line
    assert response.json()["detail"]["errors"][0]["column"] == COLUMNS[field]
    assert db.query(Bill).count() == 0


def test_staff_and_cross_owner(client, setup, db):
    workbook = template(client, setup, user="staff")
    set_row(workbook, setup, "fixed", electric_new=130, water_new=56)
    assert upload(client, setup, workbook, user="cross").status_code == 403
    assert upload(client, setup, workbook, user="missing").status_code == 401
    assert upload(client, setup, workbook, month="2026-12").status_code == 422
    line = set_row(workbook, setup, "fixed", room_number=setup["cross"]["room"].room_number)
    response = upload(client, setup, workbook, user="staff")
    assert response.status_code == 422, response.text
    assert response.json()["detail"]["errors"][0]["row"] == line
    assert db.query(Bill).count() == 0
    workbook[BILL_SHEET].cell(line, 1).value = setup["fixed"]["room"].room_number
    response = upload(client, setup, workbook, user="staff")
    assert response.status_code == 200, response.text
    assert response.json()["created"] == 1


def test_missing_electric_totals_and_duplicate_rows(client, setup, db):
    workbook = template(client, setup)
    set_row(workbook, setup, "split", electric_new=140, water_new=55)
    assert upload(client, setup, workbook).status_code == 422
    workbook[SETTINGS_SHEET]["B3"] = 100
    workbook[SETTINGS_SHEET]["B4"] = 400000
    sheet = workbook[BILL_SHEET]
    row = next(row for row in sheet.iter_rows(min_row=13) if row[0].value == setup["split"]["room"].room_number)
    sheet.append([cell.value for cell in row])
    assert upload(client, setup, workbook).status_code == 422
    assert db.query(Bill).count() == 0


def test_import_after_financial_month_move(client, setup, db):
    contract = setup["fixed"]["contract"]
    response = client.post("/bills/generate", json={
        "contract_id": contract.id, "billing_month": "2026-10",
        "readings": {"electric_old": 100, "electric_new": 120, "water_old": 50, "water_new": 55},
    })
    assert response.status_code == 201, response.text
    bill_id = response.json()["id"]
    response = client.patch(f"/bills/{bill_id}/edit", json={"billing_month": MONTH})
    assert response.status_code == 200, response.text
    workbook = template(client, setup)
    set_row(workbook, setup, "fixed", electric_new=135, water_new=57)
    response = upload(client, setup, workbook)
    assert response.status_code == 200, response.text
    assert response.json()["created"] == 1
    bills = db.query(Bill).filter_by(contract_id=contract.id).order_by(Bill.id).all()
    assert [bill.service_month for bill in bills] == ["2026-10", MONTH]
    assert [bill.billing_month for bill in bills] == [MONTH, MONTH]
    assert bills[1].electric_old == 120


def test_import_first_month_follows_payment_day_and_prorated_rent(client, setup, db):
    contract = setup["fixed"]["contract"]
    contract.start_date = date(2026, 11, 11)
    contract.payment_day = 5
    contract.initial_electric_reading = 125
    contract.initial_water_reading = 56
    db.commit()
    workbook = template(client, setup)
    set_row(workbook, setup, "fixed", electric_new=130, water_new=57)
    response = upload(client, setup, workbook)
    assert response.status_code == 200, response.text
    bill = db.query(Bill).filter_by(contract_id=contract.id).one()
    assert bill.due_date == date(2026, 12, 5)
    assert bill.rent_amount == 8166667
    assert bill.electric_old == 125


def test_invalid_template_and_unauthorized_download(client, setup, db):
    params = {"house_id": setup["fixed"]["room"].house_id, "billing_month": MONTH}
    assert client.get("/bills/excel/template", params=params, headers={"x-test-user": "cross"}).status_code == 403
    assert client.get("/bills/excel/template", params=params, headers={"x-test-user": "missing"}).status_code == 401
    response = client.post("/bills/excel/import", params=params, files={"file": ("bad.xlsx", b"bad")})
    assert response.status_code == 422
    assert db.query(Bill).count() == 0



def test_template_has_room_column_and_dated_house_filename(client, setup, db):
    room = setup["fixed"]["room"]
    room.house.name = "Nhà Ánh Dương / A"
    room.room_number = "001"
    db.commit()
    def now():
        return datetime.now(timezone(timedelta(hours=7))).strftime("%d-%m-%Y")

    before = now()
    response = client.get("/bills/excel/template", params={"house_id": room.house_id, "billing_month": MONTH})
    assert response.status_code == 200, response.text
    filename = unquote(response.headers["content-disposition"].split("''", 1)[1])
    assert filename in {f"Mẫu hóa đơn {day} Nhà Ánh Dương - A.xlsx" for day in (before, now())}
    workbook = load_workbook(BytesIO(response.content))
    sheet = workbook[BILL_SHEET]
    assert [cell.value for cell in sheet[12]] == list(COLUMNS.values())
    assert sheet["A1"].value == "Phòng"
    assert sheet["A13"].value == "001"
    set_row(workbook, setup, "fixed", electric_new=130, water_new=56)
    assert upload(client, setup, workbook).json()["created"] == 1


def test_import_legacy_template_and_reject_ambiguous_room(client, setup, db):
    workbook = template(client, setup)
    line = set_row(workbook, setup, "fixed", electric_new=130, water_new=56)
    sheet = workbook[BILL_SHEET]
    contract = setup["fixed"]["contract"]
    db.add(Contract(room_id=contract.room_id, tenant_id=contract.tenant_id, start_date=date(2026, 11, 1),
                    monthly_rent=5000000, status="active"))
    db.commit()
    response = upload(client, setup, workbook)
    assert response.status_code == 422
    assert response.json()["detail"]["errors"][0]["column"] == COLUMNS["room_number"]
    assert db.query(Bill).count() == 0
    sheet.insert_cols(1)
    sheet["A1"] = "Mã hợp đồng"
    sheet.cell(line, 1).value = contract.id
    response = upload(client, setup, workbook)
    assert response.status_code == 200, response.text
    assert db.query(Bill).one().contract_id == contract.id
