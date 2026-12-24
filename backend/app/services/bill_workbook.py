from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from io import BytesIO
from zipfile import BadZipFile, ZipFile

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.utils.exceptions import InvalidFileException

MAX_UPLOAD = 2 * 1024 * 1024
MAX_EXPANDED = 24 * 1024 * 1024
MAX_ROWS = 1000
MONTH_PATTERN = r"^[0-9]{4}-(0[1-9]|1[0-2])$"
BILL_SHEET = "Nhập hóa đơn"
SETTINGS_SHEET = BILL_SHEET
TABLE_HEADER_ROW = 12
MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
COLUMNS = {
    "room_number": "Phòng", "electric_calc_method": "Cách tính điện",
    "bill_status": "Trạng thái", "water_meter_status": "Đồng hồ nước",
    "electric_old": "Chỉ số điện cũ (tham khảo)", "electric_new": "Chỉ số điện mới",
    "water_old": "Chỉ số nước cũ (tham khảo)", "water_new": "Chỉ số nước mới",
    "service_fee": "Phí dịch vụ", "cleaning_fee": "Phí vệ sinh", "internet_fee": "Phí internet",
    "additional_fee": "Phí phát sinh", "additional_fee_reason": "Lý do phát sinh",
    "discount_amount": "Tiền giảm trừ", "discount_reason": "Nội dung giảm trừ",
}
READ_ONLY = {"room_number", "electric_calc_method", "bill_status", "water_meter_status", "electric_old", "water_old"}
INPUTS = tuple(key for key in COLUMNS if key not in READ_ONLY)
ELECTRIC_TOTAL_CONSUMED = "Tổng điện tiêu thụ của nhà (kWh)"
ELECTRIC_TOTAL_COST = "Tổng tiền hóa đơn điện của nhà (đ)"
MONEY_LIMIT = Decimal("9999999999.99")

@dataclass
class WorkbookRow:
    line: int
    values: dict

class WorkbookError(ValueError):
    def __init__(self, message, column=None):
        super().__init__(message)
        self.column = column

def is_blank(value):
    return value is None or isinstance(value, str) and not value.strip()

def number(value, column, *, required=False, money=False):
    if is_blank(value):
        if required: raise WorkbookError("Vui lòng nhập số.", column)
        return None
    try:
        result = Decimal(str(value))
        limit = MONEY_LIMIT if money else Decimal("1e15")
        if not result.is_finite() or not 0 <= result <= limit or money and result != result.quantize(Decimal("0.01")):
            raise InvalidOperation
    except InvalidOperation:
        raise WorkbookError("Nhập số tiền không âm, tối đa 2 chữ số thập phân." if money else "Nhập số không âm hợp lệ.", column) from None
    return result

def optional_text(value, column):
    if is_blank(value): return None
    value = str(value).strip()
    if len(value) > 255 or "\x00" in value: raise WorkbookError("Nội dung tối đa 255 ký tự.", column)
    return value

def make_template(house_name, billing_month, rows):
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = BILL_SHEET
    metadata = [("Nhà", house_name), ("Kỳ hóa đơn", billing_month), (ELECTRIC_TOTAL_CONSUMED, None), (ELECTRIC_TOTAL_COST, None),
                ("Hướng dẫn", "Nhập chỉ số mới và phí ở ô màu vàng. Các cột cách tính, trạng thái, đồng hồ nước và chỉ số cũ chỉ để tham khảo."),
                (None, "Phòng có đồng hồ nước ghi Có đồng hồ. Phòng không có đồng hồ ghi Không có đồng hồ và để trống chỉ số nước."),
                (None, "Đơn giá cố định dùng đơn giá phòng. Chia hóa đơn tổng dùng hai giá trị tổng phía trên."),
                (None, "Phòng đã có hóa đơn được loại khỏi mẫu. Có thể nhập bổ sung phòng còn thiếu vào file cũ.")]
    for row in metadata: sheet.append(row)
    while sheet.max_row < TABLE_HEADER_ROW - 1: sheet.append((None, None))
    for index, label in enumerate(COLUMNS.values(), 1): sheet.cell(TABLE_HEADER_ROW, index, label).font = Font(bold=True, color="FFFFFF")
    for index in range(1, len(COLUMNS) + 1): sheet.cell(TABLE_HEADER_ROW, index).fill = PatternFill("solid", fgColor="1D4ED8")
    for room, old, metered, method, status in rows:
        values = [room, method, status, "Có đồng hồ" if metered else "Không có đồng hồ", old.get("electric_old"), None, old.get("water_old") if metered else None]
        values.extend([None] * 7)
        sheet.append(values)
        for index, key in enumerate(COLUMNS, 1):
            sheet.cell(sheet.max_row, index).fill = PatternFill("solid", fgColor="E2E8F0" if key in READ_ONLY or key == "water_new" and not metered else "FFF7D6")
        sheet.cell(sheet.max_row, 1).number_format = "@"
    sheet.freeze_panes = f"A{TABLE_HEADER_ROW + 1}"
    sheet.auto_filter.ref = f"A{TABLE_HEADER_ROW}:{get_column_letter(len(COLUMNS))}{sheet.max_row}"
    for index in range(1, len(COLUMNS) + 1): sheet.column_dimensions[get_column_letter(index)].width = 20
    sheet.column_dimensions["A"].width = 26
    output = BytesIO(); workbook.save(output); output.seek(0); return output

def _cell_value(cell, column):
    if cell.data_type in {"f", "e"}: raise WorkbookError("Hãy nhập giá trị trực tiếp vào ô.", column)
    return cell.value

def read_workbook(contents, house_name, billing_month, display_month=None):
    try:
        with ZipFile(BytesIO(contents)) as archive:
            if len(archive.infolist()) > 200 or sum(item.file_size for item in archive.infolist()) > MAX_EXPANDED: raise WorkbookError("Tệp Excel vượt quá dung lượng xử lý.")
        workbook = load_workbook(BytesIO(contents), read_only=True, keep_links=False)
        try: return _read_one_sheet(workbook, house_name, display_month or billing_month)
        finally: workbook.close()
    except (BadZipFile, InvalidFileException, KeyError, OSError, RuntimeError, TypeError, IndexError):
        raise WorkbookError("Tệp Excel không hợp lệ.") from None

def _read_one_sheet(workbook, house_name, billing_month):
    if BILL_SHEET not in workbook: raise WorkbookError(f"Tệp thiếu sheet {BILL_SHEET}.")
    sheet = workbook[BILL_SHEET]
    metadata = list(sheet.iter_rows(min_row=1, max_row=4, max_col=2))
    expected = (("Nhà", str(house_name)), ("Kỳ hóa đơn", billing_month))
    actual = tuple((row[0].value, str(row[1].value).strip() if row[1].value is not None else "") for row in metadata[:2])
    if actual != expected: raise WorkbookError("Tên nhà hoặc kỳ hóa đơn trong tệp khác với lựa chọn.")
    totals = {"electric_total_consumed": _cell_value(metadata[2][1], ELECTRIC_TOTAL_CONSUMED), "electric_total_cost": _cell_value(metadata[3][1], ELECTRIC_TOTAL_COST)}
    sheet.reset_dimensions(); rows_iter = sheet.iter_rows(max_col=50); headers = None; header_line = None
    for line, row in enumerate(rows_iter, 1):
        values = [cell.value for cell in row]
        if all(label in values for label in COLUMNS.values()): headers, header_line = values, line; break
    if headers is None: raise WorkbookError("Không tìm thấy bảng dữ liệu phòng trong sheet.")
    positions = {key: headers.index(label) for key, label in COLUMNS.items()}; rows = []; errors = []
    for line, row in enumerate(rows_iter, header_line + 1):
        if line > header_line + MAX_ROWS: raise WorkbookError("Mẫu vượt quá số dòng cho phép.")
        if all(is_blank(row[positions[key]].value) for key in INPUTS): continue
        try: rows.append(WorkbookRow(line, {key: _cell_value(row[positions[key]], label) for key, label in COLUMNS.items()}))
        except WorkbookError as error: errors.append({"row": line, "column": error.column, "message": str(error)})
    return rows, totals, errors
