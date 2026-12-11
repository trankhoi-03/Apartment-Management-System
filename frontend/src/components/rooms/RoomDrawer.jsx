import { useEffect, useState, useRef, useLayoutEffect, useId } from "react";
import { createPortal } from "react-dom";
import api from "../../api/axios";
import { getDownloadFilename } from "../../utils/download";
import ContractFormModal from "./ContractFormModal";
import EditContractModal from "./EditContractModal";
import EndContractModal from "./EndContractModal";
import GenerateBillModal from "./GenerateBillModal";
import ReportIncidentModal from "./ReportIncidentModal";

const STATUS_LABEL = {
  vacant:   "Trống",
  occupied: "Đang thuê",
  inactive: "Ngừng thuê",
};


function isStayDeclarationValid(startDateStr) {
  if (!startDateStr) return false;
  const start = new Date(startDateStr);
  start.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const diffDays = Math.floor((now - start) / (1000 * 60 * 60 * 24));
  return diffDays <= 28;
}

// Số ngày từ hôm nay đến một ngày (âm = đã qua). Dùng giờ địa phương, bỏ phần giờ.
function getDaysUntil(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  const target = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800 text-right max-w-[60%]">{value}</span>
    </div>
  );
}

// Render outside the scrolling/transformed drawer to avoid clipping.
function RateHistoryPopover({ room, contract, formatDateVN }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const panelId = useId();
  const rates = contract.rate_history ?? [];
  const split = contract.electric_calc_method === "split_ratio";
  const waterLabel = room.is_water_meter ? "Nước" : "Nước cố định";
  const waterUnit = room.is_water_meter ? "đ/m³" : "đ/tháng";
  const formatRate = (value) => value == null || value === "" ? "—" : `${Number(value).toLocaleString("vi-VN")}đ`;

  useLayoutEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;
    const position = () => {
      const anchor = trigger.getBoundingClientRect();
      const drawer = trigger.closest("[data-room-drawer]");
      const bounds = drawer?.getBoundingClientRect();
      const header = drawer?.firstElementChild?.getBoundingClientRect();
      if (anchor.bottom <= (header?.bottom ?? 0) || anchor.top >= (bounds?.bottom ?? window.innerHeight) || anchor.left >= window.innerWidth) {
        setOpen(false);
        return;
      }
      const width = Math.min(340, window.innerWidth - 24);
      const leftOfDrawer = (bounds?.left ?? anchor.left) - width - 12;
      const left = leftOfDrawer >= 12 ? leftOfDrawer : Math.max(12, Math.min(anchor.right - width, window.innerWidth - width - 12));
      const top = Math.max(12, Math.min(anchor.bottom + (leftOfDrawer >= 12 ? -anchor.height : 8), window.innerHeight - panel.offsetHeight - 12));
      Object.assign(panel.style, { width: `${width}px`, left: `${left}px`, top: `${top}px`, visibility: "visible" });
    };
    position();
    panel.focus({ preventScroll: true });
    const outside = (event) => {
      if (!panel.contains(event.target) && !trigger.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        trigger.focus({ preventScroll: true });
      }
    };
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open]);

  return (
    <>
      <button ref={triggerRef} type="button" aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(value => !value)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition">
        <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 1 3 6.7M3 4v8h8M12 7v5l3 2" /></svg>
        Lịch sử
      </button>
      {open && createPortal(
        <div ref={panelRef} id={panelId} role="dialog" aria-label="Lịch sử đơn giá" tabIndex={-1}
          className="fixed z-[70] flex flex-col rounded-xl border border-gray-200 bg-white text-sm text-gray-800 shadow-xl outline-none"
          style={{ visibility: "hidden", width: "min(340px, calc(100vw - 24px))", maxHeight: "calc(100dvh - 24px)" }}>
          <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-gray-100">
            <div><h4 className="font-semibold text-gray-900">Lịch sử đơn giá</h4><p className="mt-0.5 text-xs text-gray-500">Phòng {room.room_number} · {rates.length} mốc đơn giá</p></div>
            <button type="button" aria-label="Đóng lịch sử đơn giá" onClick={() => { setOpen(false); triggerRef.current?.focus(); }} className="rounded-md px-2 text-xl leading-none text-gray-500 hover:bg-gray-100">×</button>
          </div>
          <div className="min-h-0 overflow-auto" style={{ maxHeight: "280px" }}>
            {rates.length ? (
              <table className="w-full text-xs tabular-nums">
                <thead className="sticky top-0 bg-gray-50 text-gray-500">
                  <tr><th scope="col" className="px-3 py-2 text-left font-medium">Hiệu lực từ</th><th scope="col" className="px-2 py-2 text-right font-medium">Điện</th><th scope="col" className="px-3 py-2 text-right font-medium">{waterLabel}</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rates.map(rate => (
                    <tr key={rate.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-3 py-2.5">{formatDateVN(rate.effective_from)}</td>
                      <td className="px-2 py-2.5 text-right">{split ? "Chia bill tổng" : formatRate(rate.electric_price)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right">{formatRate(room.is_water_meter ? rate.water_price : rate.default_water_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="px-4 py-5 text-center text-xs text-gray-500">Chưa có lịch sử đơn giá.</p>}
          </div>
          <p className="border-t border-gray-100 px-3 py-2.5 text-[11px] text-gray-500">{split ? "Điện: chia theo tỷ lệ (phương pháp hiện tại)" : "Điện: đ/kWh"} · Nước: {waterUnit}</p>
        </div>, document.body
      )}
    </>
  );
}

export default function RoomDrawer({ room, onClose, onEdit, onDuplicate, onDeleted, onContractChanged }) {
  const userRole = localStorage.getItem("user_role") || "staff";
  const isOwner = userRole === "owner";
  const [contract, setContract]           = useState(null);
  const [loadingContract, setLoadingContract] = useState(true);
  const [showContractForm, setShowContractForm]   = useState(false);
  const [showEditContract, setShowEditContract]   = useState(false);
  const [showEndContract, setShowEndContract]     = useState(false);
  const [showGenerateBill, setShowGenerateBill]   = useState(false);
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [houseName, setHouseName] = useState("");

  const [isMinimized, setIsMinimized] = useState(false);
  const hasOpenModal = showContractForm || showEditContract || showEndContract || showGenerateBill || showIncidentForm;
  useEffect(() => {
    console.log("[RoomDrawer] showContractForm:", showContractForm);
  }, [showContractForm]);
  const [isExporting, setIsExporting] = useState(false);
  const [showCoTenants, setShowCoTenants]  = useState(false);
  const [showFurnitures, setShowFurnitures] = useState(false);
  const [showFullEmail, setShowFullEmail] = useState(false);

  useEffect(() => {
    if (!hasOpenModal && isMinimized) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsMinimized(false);
    }
  }, [hasOpenModal, isMinimized]);

  const handleCloseDrawer = () => {
    if (hasOpenModal) {
      setIsMinimized(true); // Thu nhỏ nếu có form đang mở
    } else {
      onClose(); // Đóng hẳn nếu không có form nào
    }
  };

  function formatDateVN(dateString) {
    if (!dateString) return "—";
    
    if (dateString.includes("-")) {
      const [year, month, day] = dateString.split("-");
      const cleanDay = day.split("T")[0]; 
      return `${cleanDay}/${month}/${year}`;
    }
    
    return dateString;
  }

  const initialElectric = contract?.initial_electric_reading ?? contract?.initial_utility?.electric_old;
  const initialWater = contract?.initial_water_reading ?? contract?.initial_utility?.water_old;

  async function handleExportContract() {
    if (!contract) return;
    setIsExporting(true);
    try {
      // Trích xuất thông tin điện nước từ dữ liệu đang hiển thị trong Drawer
      const exportParams = {
        electric_price: contract.current_rate?.electric_price || 0,
        water_price: room.is_water_meter ? (contract.current_rate?.water_price || 0) : (contract.current_rate?.default_water_amount || 0),
        electric_reading: initialElectric ?? 0,
        water_reading: room.is_water_meter ? (initialWater ?? 0) : 0
      };

      const fileRes = await api.get(`/contracts/${contract.id}/export-word`, { 
        params: exportParams, 
        responseType: "blob" 
      });
      const fileName = getDownloadFilename(
        fileRes.headers["content-disposition"],
        `Hợp Đồng Phòng ${room.room_number}.docx`
      );

      
      const url = window.URL.createObjectURL(new Blob([fileRes.data], { 
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" 
      }));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName);
      document.body.appendChild(link); 
      link.click(); 
      link.parentNode.removeChild(link);
    // eslint-disable-next-line no-unused-vars
    } catch (err) {
      alert("Không thể tải file hợp đồng. Vui lòng kiểm tra lại file mẫu.");
    } finally {
      setIsExporting(false);
    }
  }

  async function loadHouseInfo() {
    if (!room) return;
    
    if (room.house?.name) {
      setHouseName(room.house.name);
      return;
    }
    if (room.house_name) {
      setHouseName(room.house_name);
      return;
    }

    if (room.house_id) {
      try {
        const res = await api.get("/houses");
        const matchedHouse = res.data.find((h) => h.id === room.house_id);
        if (matchedHouse) {
          setHouseName(matchedHouse.name);
        }
      } catch (err) {
        console.error("Không thể tải thông tin nhà trọ", err);
      }
    }
  }

  async function loadContract() {
    if (!room) return;
    setLoadingContract(true);
    setContract(null);
    try {
      const res = await api.get("/contracts");
      const active = res.data.find(
        (c) => c.room_id === room.id && c.status === "active"
      );
      
      if (active && active.tenant_id) {
        try {
          const tenantRes = await api.get(`/tenants/${active.tenant_id}`);
          active.tenant = tenantRes.data;
        } catch (err) {
          console.error("Không thể tải thông tin khách thuê", err);
        }

        try {
          const ratesRes = await api.get(`/utility-rates?room_id=${room.id}`);
          if (ratesRes.data && ratesRes.data.length > 0) {
            // Lấy bảng giá mới nhất
            const sortedRates = ratesRes.data.sort((a, b) => {
              const dateDiff = new Date(b.effective_from) - new Date(a.effective_from);
              // Nếu trùng ngày hiệu lực, ưu tiên record vừa được tạo (id lớn hơn)
              if (dateDiff === 0) {
                return b.id - a.id; 
              }
              return dateDiff;
            });
            active.current_rate = sortedRates[0];
            active.rate_history = sortedRates;
          }
        } catch (err) {
          console.error("Không thể tải bảng giá", err);
        }

        if (active.initial_electric_reading == null ||
            (room.is_water_meter && active.initial_water_reading == null)) {
          try {
            const startMonth = active.start_date.substring(0, 7);
            const utilRes = await api.get(`/utility?room_id=${room.id}`);
            active.initial_utility = utilRes.data.find(u => u.billing_month === startMonth);
          } catch (err) {
            console.error("Không thể tải số điện/nước", err);
          }
        }
      }

      setContract(active ?? null);
    } finally {
      setLoadingContract(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => {
      if (room?.id) {
        loadContract();
        loadHouseInfo();
      }
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.id]);

  async function handleDeleteRoom() {
    if (!confirm(`Xoá phòng ${room.room_number}? Hành động này không thể hoàn tác.`)) return;
    try {
      await api.delete(`/rooms/${room.id}`);
      onDeleted();
      onClose();
    } catch (err) {
      alert(err.response?.data?.detail || "Không thể xoá phòng này.");
    }
  }

  if (!room) return null;
    

  const rawFurnitures = room?.feature_and_furniture || room?.furnitures;
  const furnituresList = Array.isArray(rawFurnitures) 
    ? rawFurnitures 
    : (rawFurnitures ? rawFurnitures.split(",") : []);
  const validFurnitures = furnituresList.map(f => f.trim()).filter(Boolean);

  return (
    <>
      <div 
        className={`fixed inset-0 bg-black/30 z-50 transition-opacity duration-300 ${isMinimized ? "opacity-0 pointer-events-none" : "opacity-100"}`} 
        onClick={handleCloseDrawer} 
      />

      <div data-room-drawer className={`fixed right-0 top-0 h-full w-full max-w-sm bg-white shadow-2xl z-[60] flex flex-col overflow-y-auto transition-transform duration-300 ease-in-out ${isMinimized ? "translate-x-full" : "translate-x-0"}`}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-xl font-bold text-gray-800 truncate pr-2">
            Phòng {room.room_number}{houseName ? ` - ${houseName}` : ""}
          </h2>
          <button onClick={handleCloseDrawer} className="text-gray-400 hover:text-gray-600 text-2xl leading-none" title="Đóng / Thu gọn">
            ×
          </button>
        </div>

        <div className="p-5 pb-24 md:pb-5 space-y-6 flex-1">

          <section>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Thông tin phòng
            </h3>
            <div className="space-y-2 text-sm">
              <Row label="Trạng thái" value={STATUS_LABEL[room.status] ?? room.status} />
              <Row label="Giá cost"   value={`${room.cost_price?.toLocaleString("vi-VN")}đ/tháng`} />
              {room.area_sqm && <Row label="Diện tích" value={`${room.area_sqm} m²`} />}
              <Row label="Đồng hồ nước" value={room.is_water_meter ? "✅ Có" : "❌ Không"} />
              
              <div className="flex flex-col text-sm pt-1">
                <div className="flex justify-between items-start">
                  <span className="text-gray-500">Đặc điểm & Nội thất</span>
                  
                  {validFurnitures.length > 0 ? (
                    <div className="flex flex-col items-end gap-1.5 max-w-[65%]">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-800">{validFurnitures.length} mục</span>
                        <button 
                          onClick={() => setShowFurnitures(!showFurnitures)} 
                          className="text-gray-500 hover:text-blue-600 bg-white border border-gray-200 rounded px-1.5 py-0.5 text-[10px] font-medium leading-none transition-colors"
                        >
                          {showFurnitures ? "▲ Ẩn" : "▼ Xem"}
                        </button>
                      </div>
                      
                      {!showFurnitures && (
                        <div className="flex flex-wrap gap-1.5 justify-end mt-0.5">
                          {validFurnitures.slice(0, 2).map((f, idx) => (
                            <span key={idx} className="px-2 py-0.5 bg-gray-50 text-gray-600 text-[11px] rounded-md border border-gray-200">
                              {f}
                            </span>
                          ))}
                          {validFurnitures.length > 2 && (
                            <span className="px-2 py-0.5 bg-gray-50 text-gray-500 text-[11px] rounded-md border border-gray-200 border-dashed">
                              +{validFurnitures.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="font-medium text-gray-800 text-right max-w-[60%]">Không có</span>
                  )}
                </div>

                {showFurnitures && validFurnitures.length > 0 && (
                  <div className="mt-2.5 p-2.5 bg-gray-50 rounded-xl border border-gray-200 flex flex-wrap gap-1.5 animate-fade-in">
                    {validFurnitures.map((f, idx) => (
                      <span key={idx} className="px-2.5 py-1 bg-white text-gray-700 text-xs rounded-lg border border-gray-200 shadow-sm">
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            
            {isOwner && (
              <div className="flex gap-2 mt-4">
                <button 
                  onClick={() => {
                    onEdit(room);         
                  }}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition">
                  ✏️ Sửa
                </button>
                <button 
                  onClick={() => {
                    if (onDuplicate) {
                      onDuplicate(room);    
                    }
                  }}
                  className="flex-1 px-3 py-2 bg-blue-50 border border-blue-200 rounded-xl text-sm font-medium text-blue-700 hover:bg-blue-100 transition">
                  📋 Sao chép
                </button>
                <button 
                  onClick={handleDeleteRoom}
                  className="px-3 py-2 border border-red-200 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition">
                  🗑️ Xoá
                </button>
              </div>
            )}
            <button onClick={() => setShowIncidentForm(true)}
              className="w-full mt-2 px-3 py-2 bg-red-50 text-red-600 border border-red-100 rounded-xl text-sm font-medium hover:bg-red-100 transition flex justify-center items-center gap-2">
              ⚠️ Báo cáo sự cố
            </button>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Hợp đồng hiện tại
            </h3>

            {loadingContract ? (
              <p className="text-sm text-gray-400">Đang tải...</p>
            ) : contract ? (
              <div className="bg-blue-50 rounded-xl p-4 space-y-2 text-sm">
                <Row label="Người thuê"  value={contract.tenant?.full_name ?? "—"} />
                <Row label="SĐT"         value={contract.tenant?.phone ?? "—"} />
                {/* Custom UI cho Email để chống tràn */}
                <div className="flex flex-col pt-1">
                  <div className="flex justify-between items-start gap-4">
                    <span className="text-gray-500 shrink-0 mt-0.5">Email</span>
                    
                    {contract.tenant?.email ? (
                      <div className="flex flex-col items-end min-w-0 flex-1">
                        
                        {/* Dòng 1: Luôn hiển thị dạng bị cắt (truncate) */}
                        <div className="flex items-center justify-end gap-2 w-full">
                          <span className="font-medium text-gray-800 truncate">
                            {contract.tenant.email}
                          </span>
                          
                          {/* Nút chỉ hiện khi email dài > 20 ký tự */}
                          {contract.tenant.email.length > 20 && (
                            <button 
                              onClick={() => setShowFullEmail(!showFullEmail)} 
                              className="shrink-0 text-gray-500 hover:text-blue-600 bg-white border border-gray-200 rounded px-1.5 py-0.5 text-[10px] font-medium leading-none transition-colors"
                            >
                              {showFullEmail ? "▲ Ẩn" : "▼ Xem"}
                            </button>
                          )}
                        </div>
                        
                        {/* Dòng 2: Box hiển thị full email khi bấm Xem */}
                        {showFullEmail && contract.tenant.email.length > 20 && (
                          <div className="mt-2.5 w-full bg-gray-50 border border-gray-200 rounded-lg p-2 shadow-sm animate-fade-in flex items-center justify-between gap-2">
                            {/* Ép lề trái (text-left) bên trong box để đọc dễ hơn */}
                            <span className="text-xs font-medium text-gray-700 break-all text-left">
                              {contract.tenant.email}
                            </span>
                            
                            {/* Nút Copy */}
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(contract.tenant.email);
                                alert("Đã copy email!");
                              }}
                              className="shrink-0 text-gray-400 hover:text-blue-600 bg-white border border-gray-200 p-1.5 rounded-md transition-colors"
                              title="Copy email"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                              </svg>
                            </button>
                          </div>
                        )}
                        
                      </div>
                    ) : (
                      <span className="font-medium text-gray-800 shrink-0 mt-0.5">Chưa có</span>
                    )}
                  </div>
                </div>
                <Row label="Tiền thuê"
                  value={`${Number(contract.monthly_rent).toLocaleString("vi-VN")}đ`} />
                <Row label="Đặt cọc"
                  value={`${Number(contract.deposit).toLocaleString("vi-VN")}đ`} />
                <div className="flex flex-col">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Số người</span>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-800 text-right max-w-[60%]">{contract.num_tenants ?? "—"}</span>
                      {((contract.num_tenants > 1 && contract.co_tenants?.length > 0) || 
                        contract.temp_residence_reg || 
                        !contract.temp_residence_reg || 
                        (contract.temp_residence_dec && isStayDeclarationValid(contract.start_date))) && (
                        <button 
                          onClick={() => setShowCoTenants(!showCoTenants)} 
                          className="text-gray-500 hover:text-blue-600 bg-white border border-gray-200 rounded px-1.5 py-0.5 text-[10px] font-medium leading-none transition-colors"
                        >
                          {showCoTenants ? "▲ Ẩn" : "▼ Xem"}
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {showCoTenants && (
                    <div className="mt-2 p-3 bg-white rounded-xl border border-blue-100 shadow-sm animate-fade-in flex flex-col gap-3">
                      <div className="text-xs space-y-3">
                        {/* 1. NGƯỜI ĐẠI DIỆN */}
                        <div className="flex gap-2">
                          <span className="font-semibold text-blue-600 mt-0.5">1.</span> 
                          <div className="flex flex-col gap-1.5 flex-1">
                            <span className="text-gray-700 font-medium">
                              {contract.tenant?.full_name} <span className="text-gray-400 italic font-normal">(Đại diện)</span>
                            </span>
                            
                            {(contract.temp_residence_reg || (contract.temp_residence_dec && isStayDeclarationValid(contract.start_date))) && (
                              <div className="flex flex-wrap gap-1.5">
                                {contract.temp_residence_reg && (
                                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100/50">
                                    Tạm trú 
                                    {(contract.temp_residence_start || contract.temp_residence_expiry) && ": "}
                                    {contract.temp_residence_start && `${formatDateVN(contract.temp_residence_start)}`}
                                    {contract.temp_residence_start && contract.temp_residence_expiry && " - "}
                                    {contract.temp_residence_expiry && `${formatDateVN(contract.temp_residence_expiry)}`}
                                  </span>
                                )}
                                {!contract.temp_residence_reg && contract.temp_residence_dec && isStayDeclarationValid(contract.start_date) && (
                                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-100/50">
                                    Lưu trú
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 2. NGƯỜI Ở CÙNG */}
                        {contract.num_tenants > 1 && contract.co_tenants?.length > 0 && contract.co_tenants.map((ct, idx) => (
                          <div key={idx} className="flex gap-2 pt-2.5 border-t border-gray-100">
                            <span className="font-semibold text-blue-600 mt-0.5">{idx + 2}.</span> 
                            <div className="flex flex-col gap-1.5 flex-1">
                              <span className="text-gray-700 font-medium">{ct.full_name}</span>
                              
                              {(ct.temp_residence_reg || (ct.temp_residence_dec && isStayDeclarationValid(contract.start_date))) && (
                                <div className="flex flex-wrap gap-1.5">
                                  {ct.temp_residence_reg && (
                                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100/50">
                                      Tạm trú 
                                      {(ct.temp_residence_start || ct.temp_residence_expiry) && ": "}
                                      {ct.temp_residence_start && `${formatDateVN(ct.temp_residence_start)}`}
                                      {ct.temp_residence_start && ct.temp_residence_expiry && " - "}
                                      {ct.temp_residence_expiry && `${formatDateVN(ct.temp_residence_expiry)}`}
                                    </span>
                                  )}
                                  {!ct.temp_residence_reg && ct.temp_residence_dec && isStayDeclarationValid(contract.start_date) && (
                                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-100/50">
                                      Lưu trú
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {!contract.temp_residence_reg && (
                  <div className="mt-2.5 p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-700 animate-fade-in">
                    <span className="font-medium flex items-center gap-1.5">
                      ⚠️ Khách chưa đăng ký tạm trú!
                    </span>
                    {isOwner && (
                      <button
                        onClick={() => setShowEditContract(true)}
                        className="text-rose-700 underline font-semibold hover:text-rose-900 shrink-0 ml-2"
                      >
                        Đăng ký ngay
                      </button>
                    )}
                  </div>
                )}
                </div>
                <Row label="Số xe"       value={contract.num_vehicles ?? "—"} />
                <Row label="Bắt đầu"     value={formatDateVN(contract.start_date)} />
                {contract.end_date &&
                  <Row label="Kết thúc"  value={formatDateVN(contract.end_date)} />}
                {(() => {
                  const daysLeft = getDaysUntil(contract.end_date);
                  if (daysLeft === null || daysLeft > 7) return null;
                  const overdue = daysLeft < 0;
                  return (
                    <div className={`mt-1 p-2.5 rounded-lg text-xs leading-relaxed border ${
                      overdue ? "bg-red-50 border-red-200 text-red-700" : "bg-amber-50 border-amber-200 text-amber-800"
                    }`}>
                      {overdue
                        ? `⚠️ Hợp đồng đã quá hạn ${-daysLeft} ngày. Hãy gia hạn (Sửa HĐ) nếu khách ở tiếp, hoặc Kết thúc hợp đồng nếu khách đã trả phòng.`
                        : daysLeft === 0
                          ? "⏰ Hợp đồng hết hạn hôm nay. Nhớ chốt số điện nước và xuất bill cuối, hoặc gia hạn nếu khách ở tiếp."
                          : `⏰ Hợp đồng còn ${daysLeft} ngày. Nhớ chốt số điện nước và xuất bill cuối, hoặc gia hạn nếu khách ở tiếp.`}
                    </div>
                  );
                })()}


                {contract.current_rate && (
                  <>
                    <div className="border-t border-blue-100/60 my-2 pt-2"></div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-700">Đơn giá hiện tại</span>
                      {!isMinimized && !hasOpenModal && (
                        <RateHistoryPopover key={`${room.id}-${contract.id}`} room={room} contract={contract} formatDateVN={formatDateVN} />
                      )}
                    </div>

                    <Row 
                      label="Giá điện" 
                      value={
                        contract.electric_calc_method === "split_ratio"
                          ? "Theo hóa đơn (chia tỉ lệ)"
                          : `${Number(contract.current_rate.electric_price).toLocaleString("vi-VN")}đ/kWh`
                      } 
                    />

                    {room.is_water_meter ? (
                      <Row label="Giá nước" value={`${Number(contract.current_rate.water_price).toLocaleString("vi-VN")}đ/m³`} />
                    ) : (
                      <Row label="Nước cố định" value={`${Number(contract.current_rate.default_water_amount).toLocaleString("vi-VN")}đ/người/tháng`} />
                    )}
                  </>
                )}

                {(initialElectric != null || (room.is_water_meter && initialWater != null)) && (
                  <>
                    <div className="border-t border-blue-100/60 my-2 pt-2"></div>
                    {initialElectric != null && <Row label="Số điện ban đầu" value={`${initialElectric} kWh`} />}
                    {room.is_water_meter && initialWater != null && (
                      <Row label="Số nước ban đầu" value={`${initialWater} m³`} />
                    )}
                  </>
                )}
                  
                {contract.notes && (
                  <div className="pt-2 mt-2 border-t border-blue-100/60">
                    <span className="text-gray-500 block mb-1">Ghi chú / Nội thất:</span>
                    <span className="font-medium text-gray-800 whitespace-pre-wrap block">
                      {contract.notes}
                    </span>
                  </div>
                )}

                {isOwner && (
                  <div className="flex gap-2 pt-2">
                    <button onClick={() => setShowEditContract(true)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-white transition">
                      ✏️ Sửa HĐ
                    </button>
                    <button onClick={() => setShowEndContract(true)}
                      className="flex-1 px-3 py-2 border border-orange-300 rounded-xl text-sm font-medium text-orange-600 hover:bg-orange-50 transition">
                      🔚 Kết thúc
                    </button>
                  </div>
                )}
                {isOwner && (
                  <button 
                    onClick={handleExportContract}
                    disabled={isExporting}
                    className="w-full px-3 py-2 bg-indigo-50 border border-indigo-200 text-indigo-600 hover:bg-indigo-100 disabled:opacity-50 rounded-xl text-sm font-medium transition mt-3 flex items-center justify-center gap-2"
                  >
                    {isExporting ? "⏳ Đang tải..." : "📄 Xuất hợp đồng"}
                  </button>
                )}
                <button onClick={() => setShowGenerateBill(true)}
                  className="w-full px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition mt-1">
                  🧾 Ghi chỉ số & Tính tiền
                </button>
              </div>
            ) : (
              <div className="text-center py-6 text-gray-400">
                <p className="mb-3 text-sm">Phòng chưa có hợp đồng</p>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      console.log("[RoomDrawer] Click Thêm hợp đồng");
                      setShowContractForm(true);
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition"
                  >
                    + Thêm hợp đồng
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {isMinimized && (
        <button
          onClick={() => setIsMinimized(false)}
          className="fixed right-0 top-1/2 -translate-y-1/2 z-[100] bg-white border border-gray-200 border-r-0 rounded-l-2xl shadow-[-5px_0_20px_rgba(0,0,0,0.15)] px-2.5 py-6 flex flex-col items-center gap-3 text-blue-600 hover:bg-blue-50 transition-colors group cursor-pointer"
          title="Mở lại thông tin phòng"
        >
          {/* Icon Mũi tên */}
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          {/* Text dọc */}
          <span style={{ writingMode: 'vertical-rl' }} className="rotate-180 font-bold tracking-widest text-sm whitespace-nowrap">
            PHÒNG {room.room_number}
          </span>
        </button>
      )}

      {isOwner && showContractForm && (
        <ContractFormModal
          room={room}
          onClose={() => setShowContractForm(false)}
          onSaved={() => {
            setShowContractForm(false);
            onContractChanged();
            loadContract();
          }}
        />
      )}

      {isOwner && showEditContract && contract && (
        <EditContractModal
          key={contract.id}
          room={room}
          contract={contract}
          onClose={() => setShowEditContract(false)}
          onSaved={() => {
            setShowEditContract(false);
            onContractChanged();
            loadContract();
          }}
        />
      )}

      {isOwner && showEndContract && contract && (
        <EndContractModal
          contract={contract}
          roomNumber={room.room_number}
          onClose={() => setShowEndContract(false)}
          onEnded={() => {
            setShowEndContract(false);
            setContract(null);
            onContractChanged();
          }}
        />
      )}

      {showGenerateBill && contract && (
        <GenerateBillModal
          room={room}
          contract={contract}
          onClose={() => setShowGenerateBill(false)}
          onGenerated={() => {
            setShowGenerateBill(false);
            onContractChanged();
          }}
          // Chỉ chủ trọ mới có quyền Sửa HĐ (gia hạn) / Kết thúc hợp đồng
          onRequestEditContract={isOwner ? () => { setShowGenerateBill(false); setShowEditContract(true); } : undefined}
          onRequestEndContract={isOwner ? () => { setShowGenerateBill(false); setShowEndContract(true); } : undefined}
        />
      )}
      
      {showIncidentForm && (
        <ReportIncidentModal
          room={room}
          onClose={() => setShowIncidentForm(false)}
          onReported={() => {
            setShowIncidentForm(false);
            alert("Đã báo cáo sự cố thành công!");
          }}
        />
      )}
    </>
  );
}
