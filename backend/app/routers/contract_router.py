import io
import base64
from docx import Document
from urllib.parse import quote
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.dependencies import require_owner, get_current_user, verify_house_access, verify_house_owner
from app.core.security import decrypt_cccd
from app.core.database import get_db
from app.core.security import encrypt_cccd
from app.models.co_tenant import CoTenant
from app.models.user import User
from app.models.contract import Contract
from app.models.room import Room
from app.models.tenant import Tenant
from app.models.bill import Bill
from app.models.utility_reading import UtilityReading
from app.schemas.contract_schema import ContractCreate, ContractUpdate, ContractResponse


router = APIRouter(prefix="/contracts", tags=["contracts"])


def _authorized_contract(db: Session, contract_id: int, current_user: User, owner_only: bool = False) -> Contract:
    """Resolve Contract -> Room -> House before allowing any read/write.

    Orphan historical contracts fail closed until ownership can be established.
    """
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if contract is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy hợp đồng.")
    if contract.room_id is None:
        raise HTTPException(status_code=409, detail="Hợp đồng không còn liên kết phòng; chưa thể xác minh quyền truy cập.")
    room = db.query(Room).filter(Room.id == contract.room_id).first()
    if room is None:
        raise HTTPException(status_code=409, detail="Không xác định được nhà của hợp đồng.")
    check = verify_house_owner if owner_only else verify_house_access
    check(house_id=room.house_id, db=db, current_user=current_user)
    return contract


def _verify_tenant_available_for_owner(db: Session, tenant_id: int, current_user: User) -> None:
    """Owner marker is authoritative; existing contract links are checked too."""
    tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if tenant is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy khách thuê.")
    if tenant.owner_id is None:
        raise HTTPException(status_code=409, detail="Khách thuê chưa xác định được chủ sở hữu; cần xử lý dữ liệu.")
    if tenant.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Bạn không có quyền sử dụng hồ sơ khách thuê này.")

    contracts = db.query(Contract).filter(Contract.tenant_id == tenant_id).all()
    for contract in contracts:
        if contract.room_id is None:
            raise HTTPException(status_code=409, detail="Không xác định được chủ sở hữu của khách thuê từ hợp đồng cũ.")
        room = db.query(Room).filter(Room.id == contract.room_id).first()
        if room is None:
            raise HTTPException(status_code=409, detail="Không tìm thấy phòng của hợp đồng cũ.")
        verify_house_owner(house_id=room.house_id, db=db, current_user=current_user)


# Hàm hỗ trợ duyệt qua các đoạn văn và bảng biểu trong Word để thay thế dữ liệu
def replace_text_in_doc(doc, replacements):
    # Xử lý văn bản thường
    for p in doc.paragraphs:
        _replace_text_in_paragraph(p, replacements)
                
    # Xử lý văn bản bên trong các Bảng (Tables)
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    _replace_text_in_paragraph(p, replacements)


def _replace_text_in_paragraph(p, replacements):
    for key, val in replacements.items():
        if key in p.text:
            for run in p.runs:
                if key in run.text:
                    run.text = run.text.replace(key, str(val))
            
            if key in p.text and not any(key in r.text for r in p.runs):
                p.text = p.text.replace(key, str(val))


@router.post("", response_model=ContractResponse, status_code=status.HTTP_201_CREATED)
def create_contract(payload: ContractCreate, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    """Tạo hợp đồng mới
    3 bước validate nghiệp vụ phải làm trước khi insert:
    1. room_id tồn tại
    2. tenant_id tồn tại
    3. room đó chưa có hợp đồng active nào khác
    Sau khi tạo thành công, đồng bộ room.status -> 'occupied'."""

    room = db.query(Room).filter(Room.id == payload.room_id).first()
    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy phòng có id={payload.room_id}"
        )
    
    verify_house_owner(house_id=room.house_id, db=db, current_user=current_user)

    tenant = db.query(Tenant).filter(Tenant.id == payload.tenant_id).first()
    if tenant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy khách thuê có id={payload.tenant_id}"
        )
    
    _verify_tenant_available_for_owner(db, tenant.id, current_user)

    existing_active = (
        db.query(Contract)
        .filter(Contract.room_id == payload.room_id, Contract.status == "active")
        .first()
    )
    if existing_active is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Phòng id={payload.room_id} đang có hợp đồng active "
                f"(id={existing_active.id}). Phải kết thúc hợp đồng cũ "
                "trước khi tạo hợp đồng mới cho phòng này."
            )
        )
    
    new_contract = Contract(**payload.model_dump(exclude={"co_tenants"}), status="active")
    db.add(new_contract)
    db.flush()

    if payload.initial_electric_reading is not None:
        # Seed the current billing flow only when this room/month has no reading yet.
        water = payload.initial_water_reading if room.is_water_meter else None
        db.execute(
            insert(UtilityReading).values(
                room_id=room.id,
                billing_month=new_contract.start_date.strftime("%Y-%m"),
                electric_old=payload.initial_electric_reading,
                electric_new=payload.initial_electric_reading,
                water_old=water if water is not None else 0,
                water_new=water if water is not None else 0,
            ).on_conflict_do_nothing(index_elements=["room_id", "billing_month"])
        )

    if payload.num_tenants > 1 and payload.co_tenants:
        for ct in payload.co_tenants:
            enc_cccd = encrypt_cccd(ct.id_card_number) if ct.id_card_number else None
            new_ct = CoTenant(
                contract_id=new_contract.id,
                full_name=ct.full_name,
                id_card_number=enc_cccd,
                temp_residence_reg=ct.temp_residence_reg,
                temp_residence_start=ct.temp_residence_start,
                temp_residence_expiry=ct.temp_residence_expiry,
                temp_residence_dec=ct.temp_residence_dec,
            )
            db.add(new_ct)

    # Đồng bộ trạng thái phòng - tránh chủ trọ quên đổi status tay
    room.status = "occupied"

    db.commit()
    db.refresh(new_contract)
    return new_contract


@router.get("", response_model=list[ContractResponse])
def list_contracts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed_house_ids = [h.id for h in current_user.managed_houses]
    
    if not allowed_house_ids:
        return []
        
    # Join với bảng Room để lọc theo house_id của Room đó
    return db.query(Contract).join(Room).filter(Room.house_id.in_(allowed_house_ids)).all()


@router.get("/{contract_id}", response_model=ContractResponse)
def get_contract(contract_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return _authorized_contract(db, contract_id, current_user)


@router.patch("/{contract_id}", response_model=ContractResponse)
def update_contract(contract_id: int, payload: ContractUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if contract is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy hợp đồng có id={contract_id}"
        )
    
    _authorized_contract(db, contract_id, current_user, owner_only=True)

    update_data = payload.model_dump(exclude_unset=True)
    
    # 1. Tách mảng co_tenants ra khỏi payload
    co_tenants_data = update_data.pop("co_tenants", None)
    new_status = update_data.get("status")

    # 2. Cập nhật các trường cơ bản của hợp đồng
    for field, value in update_data.items():
        setattr(contract, field, value)

    # 3. Xử lý mã hóa CCCD cho Người ở cùng (Cho cả thêm mới và sửa)
    if co_tenants_data is not None:
        # Lấy danh sách cũ để dự phòng trường hợp không sửa CCCD
        old_co_tenants = db.query(CoTenant).filter(CoTenant.contract_id == contract_id).all()
        old_cccd_map = {ct.full_name: ct.id_card_number for ct in old_co_tenants}

        # Xóa toàn bộ danh sách cũ
        db.query(CoTenant).filter(CoTenant.contract_id == contract_id).delete()
        
        # Thêm danh sách mới
        for ct in co_tenants_data:
            cccd_input = ct.get("id_card_number")
            final_cccd_enc = None
            
            # TRƯỜNG HỢP CỦA BẠN: Nhập người mới (Karik) có kèm CCCD -> Tiến hành mã hóa
            if cccd_input and cccd_input.strip():
                final_cccd_enc = encrypt_cccd(cccd_input)
            else:
                # Nếu không nhập CCCD -> Lấy lại chuỗi mã hóa cũ đã lưu (nếu có)
                final_cccd_enc = old_cccd_map.get(ct["full_name"])

            new_ct = CoTenant(
                contract_id=contract.id,
                full_name=ct["full_name"],
                id_card_number=final_cccd_enc,
                temp_residence_reg=ct.get("temp_residence_reg", False),
                temp_residence_start=ct.get("temp_residence_start"),
                temp_residence_expiry=ct.get("temp_residence_expiry"),
                temp_residence_dec=ct.get("temp_residence_dec", False),
            )
            db.add(new_ct)

    if new_status in ("ended", "terminated"):
        room = db.query(Room).filter(Room.id == contract.room_id).first()
        if room:
            room.status = "vacant"

    db.commit()
    db.refresh(contract)
    return contract


@router.delete("/{contract_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contract(contract_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_owner)):
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if contract is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy hợp đồng có id={contract_id}"
        )
    
    _authorized_contract(db, contract_id, current_user, owner_only=True)

    has_bill = db.query(Bill).filter(Bill.contract_id == contract_id).first() is not None
    if has_bill:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Không thể xoá hợp đồng này vì còn bill liên kết (lịch sử)."
        )
    
    db.delete(contract)
    db.commit()
    return None


@router.get("/{contract_id}/export-word")
def export_contract_word(
    contract_id: int, 
    electric_price: float = 0, 
    water_price: float = 0,
    electric_reading: float = 0,
    water_reading: float = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_owner)):
    contract = _authorized_contract(db, contract_id, current_user, owner_only=True)
        
    room = contract.room
    house = room.house
    tenant = contract.tenant

    cccd_plain_text = ""
    if tenant and getattr(tenant, "id_card_number", None):
        try:
            cccd_plain_text = decrypt_cccd(tenant.id_card_number)
        except Exception:
            cccd_plain_text = "*** Lỗi giải mã ***"

    co_tenants_text = ""
    if contract.num_tenants > 1 and contract.co_tenants:
        lines = []
        for i, ct in enumerate(contract.co_tenants, 1):
            ct_cccd = "Không có"
            if ct.id_card_number:
                try:
                    ct_cccd = decrypt_cccd(ct.id_card_number)
                except Exception:
                    ct_cccd = "*** Lỗi ***"
            lines.append(f"{i}. Ông/Bà: {ct.full_name} - CCCD: {ct_cccd}")
        co_tenants_text = "\n".join(lines)
    else:
        co_tenants_text = "Không có"

    # Tạo từ điển dữ liệu thay thế an toàn
    initial_electric = contract.initial_electric_reading
    if initial_electric is None:
        initial_electric = electric_reading
    initial_water = contract.initial_water_reading
    if initial_water is None:
        initial_water = water_reading

    replacements = {
        "[NGAY_TAO]": datetime.now().strftime("%d/%m/%Y"),
        "[TEN_NHA]": getattr(house, "name", ""),
        "[DIA_CHI_NHA]": getattr(house, "address", ""),
        "[SO_PHONG]": getattr(room, "room_number", ""),
        "[TEN_CHU_NHA]": getattr(house, "owner_name", ""),
        "[TEN_KHACH]": getattr(tenant, "full_name", ""),
        "[SDT_KHACH]": getattr(tenant, "phone", ""),
        
        # Sửa thành id_card_number theo đúng data của frontend
        "[CCCD_KHACH]": cccd_plain_text, 
        
        "[GIA_THUE]": f"{int(contract.monthly_rent):,} VNĐ" if contract.monthly_rent else "0 VNĐ",
        "[TIEN_COC]": f"{int(contract.deposit):,} VNĐ" if contract.deposit else "0 VNĐ",
        
        # Sử dụng params truyền từ React lên
        "[GIA_DIEN]": f"{int(electric_price):,} VNĐ",
        "[GIA_NUOC]": f"{int(water_price):,} VNĐ",
        "[CHI_SO_DIEN]": str(initial_electric),
        "[CHI_SO_NUOC]": str(initial_water),
        
        "[NGAY_BAT_DAU]": contract.start_date.strftime("%d/%m/%Y") if contract.start_date else "...",
        "[NGAY_KET_THUC]": contract.end_date.strftime("%d/%m/%Y") if contract.end_date else "...",
        "[SO_NGUOI]": str(contract.num_tenants) if contract.num_tenants else "...",
        "[DANH_SACH_NGUOI_O_CUNG]": co_tenants_text,
        "[SO_XE]": str(contract.num_vehicles) if contract.num_vehicles else "...",
        "[DAC_DIEM/NOI THAT]": ", ".join(getattr(room, "feature_and_furniture", [])) if room and getattr(room, "feature_and_furniture", None) else "Không có",
    }

    template_data = getattr(house, 'contract_template', None)
    doc = None

    # Kiểm tra xem dữ liệu lưu trong DB có phải là Base64 của file ZIP/DOCX không (Bắt đầu bằng UEs)
    if template_data and template_data.startswith("UEs"):
        try:
            file_bytes = base64.b64decode(template_data)
            doc = Document(io.BytesIO(file_bytes))
        except Exception:
            raise HTTPException(status_code=500, detail="Mẫu hợp đồng gốc bị lỗi định dạng.")
    else:
        # Fallback nếu chủ trọ chưa Upload file mẫu, tạo một file trắng cơ bản
        doc = Document()
        doc.add_heading(f"HỢP ĐỒNG THUÊ PHÒNG {room.room_number if room else ''}", 0)
        doc.add_paragraph("Chủ trọ chưa cấu hình file Word mẫu. Vui lòng vào Cài đặt Mẫu Hợp đồng để Upload file .docx.")
        for key, val in replacements.items():
            doc.add_paragraph(f"{key}: {val}")

    # Chạy hàm thay thế dữ liệu
    replace_text_in_doc(doc, replacements)
        
    # Đóng gói file trả về client
    output = io.BytesIO()
    doc.save(output)
    output.seek(0)
    
    room_number_safe = room.room_number if room else "Unknown"
    encoded_file_name = quote(f"Hợp Đồng Phòng {room_number_safe}.docx")
    
    return StreamingResponse(
        output, 
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename*=utf-8''{encoded_file_name}"}
    )