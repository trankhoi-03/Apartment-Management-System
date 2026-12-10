import { useEffect, useState, useCallback, useRef } from "react";
import api from "../api/axios";
import EditBillModal from "../components/rooms/EditBillModal";

const STATUS_CONFIG = {
  pending: { label: "Chưa gửi",       color: "bg-orange-100 text-orange-700" },
  sent:    { label: "Đã gửi",         color: "bg-blue-100 text-blue-700"    },
  paid:    { label: "Đã thanh toán",  color: "bg-green-100 text-green-700"  },
};

// Đánh trọng số cho trạng thái để sort: số nhỏ hơn sẽ nằm trên
const STATUS_ORDER = {
  pending: 1,
  sent: 2,
  paid: 3
};

const FILTERS = [
  { key: "all",     label: "Tất cả"           },
  { key: "unpaid",  label: "Chưa thanh toán"  },
  { key: "overdue", label: "Quá hạn"          },
  { key: "paid",    label: "Đã thanh toán"    },
];


function matches(bill, filter) {
  if (filter === "paid")   return bill.status === "paid";
  if (filter === "unpaid") return bill.status !== "paid";
  if (filter === "overdue") {
    if (bill.status === "paid") return false; // Đã trả thì không tính là quá hạn
    if (!bill.due_date) return false;
    
    // So sánh hạn thanh toán (cuối ngày) với ngày hiện tại (đầu ngày)
    const dueDate = new Date(bill.due_date);
    dueDate.setHours(23, 59, 59, 999);
    const now = new Date();
    
    return dueDate < now;
  }
  return true;
}

function formatBillingMonth(monthStr) {
  if (!monthStr) return "";
  if (monthStr.includes("-")) {
    const parts = monthStr.split("-");
    if (parts.length >= 2) {
      return `${parts[1]}/${parts[0]}`; 
    }
  }
  return monthStr;
}

function VietnameseMonthPicker({ value, onChange, className }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const currentYear = value ? parseInt(value.split('-')[0], 10) : new Date().getFullYear();
  const currentMonth = value ? parseInt(value.split('-')[1], 10) : new Date().getMonth() + 1;
  
  const [viewYear, setViewYear] = useState(currentYear);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMonthSelect = (month) => {
    const monthStr = String(month).padStart(2, "0");
    onChange(`${viewYear}-${monthStr}`);
    setIsOpen(false); 
  };

  return (
    <div className="relative inline-block w-full sm:w-auto text-left" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          setViewYear(currentYear); 
          setIsOpen(!isOpen);
        }}
        className={`${className} flex items-center justify-between gap-3 min-w-[200px] hover:border-blue-400 transition-colors`}
      >
        <span>📅 Tháng {String(currentMonth).padStart(2, "0")} năm {currentYear}</span>
        <svg className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-2 w-[280px] p-4 bg-white border border-gray-200 rounded-2xl shadow-xl left-0 origin-top animate-fade-in">
          
          <div className="flex items-center justify-between mb-4 bg-gray-50 rounded-xl p-1 border border-gray-100">
            <button type="button" onClick={() => setViewYear(viewYear - 1)} className="p-2 hover:bg-white hover:shadow-sm rounded-lg text-gray-600 transition">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <span className="font-bold text-gray-800 text-sm tracking-wide">NĂM {viewYear}</span>
            <button type="button" onClick={() => setViewYear(viewYear + 1)} className="p-2 hover:bg-white hover:shadow-sm rounded-lg text-gray-600 transition">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[...Array(12)].map((_, index) => {
              const monthNum = index + 1;
              const isSelected = currentYear === viewYear && currentMonth === monthNum;
              return (
                <button
                  key={monthNum}
                  type="button"
                  onClick={() => handleMonthSelect(monthNum)}
                  className={`py-2.5 text-sm font-semibold rounded-xl transition-all
                    ${isSelected 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-200 ring-2 ring-blue-600 ring-offset-1' 
                      : 'bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-700 border border-gray-100 hover:border-blue-200'
                    }`}
                >
                  Tháng {monthNum}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function BillCard({ bill, onMarkPaid, onSendEmail, sendingId, onEdit, userRole }) {
  const cfg = STATUS_CONFIG[bill.status] ?? STATUS_CONFIG.pending;
  const [showDiscountReason, setShowDiscountReason] = useState(false);

  const roomNumber = bill.computed_room?.room_number;
  const tenantName = bill.computed_tenant?.full_name;
  const houseName = bill.computed_house?.name;

  let daysInfo = "";
  const contractRent = bill.computed_contract?.monthly_rent;
  const actualRent = Number(bill.rent_amount);
  
  if (contractRent && actualRent > 0 && actualRent < contractRent) {
    try {
      const [year, month] = bill.billing_month.split("-").map(Number);
      const daysInMonth = new Date(year, month, 0).getDate();
      const rentPerDay = contractRent / daysInMonth;
      const inferredDays = Math.round(actualRent / rentPerDay);
      
      if (inferredDays > 0 && inferredDays < daysInMonth) {
        daysInfo = ` (Ở ${inferredDays} ngày)`;
      }
    } catch (e) {
      console.error("Lỗi khi tính toán số ngày ở", e);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition flex flex-col h-full relative overflow-hidden">
      <div className="flex justify-between items-start mb-3">
        <div className="flex flex-col items-start w-full">
          <div className="flex justify-between w-full items-start">
            <div>
              {/* Nhãn Hóa đơn kết thúc hợp đồng */}
              {bill.isFinalBill && (
                <span className="inline-block bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wide mb-1.5">
                  Hóa đơn kết thúc HĐ
                </span>
              )}
              <p className="text-xs text-gray-400 mb-0.5">
                {bill.rent_only ? "Thu trước tiền phòng tháng" : "Tháng"} {formatBillingMonth(bill.billing_month)}
              </p>
              <h3 className="font-bold text-gray-800">
                {roomNumber ? `Phòng ${roomNumber}` : `HĐ #${bill.contract_id}`}
              </h3>
            </div>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 ${cfg.color}`}>
              {cfg.label}
            </span>
          </div>

          {houseName && (
            <p className="text-xs font-medium text-blue-600 mt-0.5 mb-1">
              🏢 {houseName}
            </p>
          )}

          <p className="text-sm text-gray-500">
            {tenantName ?? "—"}
          </p>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-3 space-y-1 text-sm text-gray-600 flex-1 mt-1">
        <div className="flex justify-between">
          <span>Tiền thuê<span className="text-gray-400 font-medium ml-1 text-xs">{daysInfo}</span></span>
          <span>{Number(bill.rent_amount).toLocaleString("vi-VN")}đ</span>
        </div>
        
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0">
            Điện ({bill.electric_consumed} kWh) {bill.electric_calc_method === "fixed_price" && bill.electric_unit_price != null && <span className="text-xs text-gray-400">{Number(bill.electric_unit_price).toLocaleString("vi-VN")}đ/kWh</span>}
          </span>
          <span className="shrink-0">{Number(bill.electric_amount).toLocaleString("vi-VN")}đ</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>
            Nước {bill.water_consumed > 0 ? `(${bill.water_consumed} m³)` : "(cố định)"}{" "}
            <span className="text-xs text-gray-400">
              {bill.water_unit_price != null ? Number(bill.water_unit_price).toLocaleString("vi-VN") + "đ/m³" : Number(bill.water_amount).toLocaleString("vi-VN") + "đ/tháng"}
            </span>
          </span>
          <span className="shrink-0">{Number(bill.water_amount).toLocaleString("vi-VN")}đ</span>
        </div>
        
        {Number(bill.service_fee) > 0 && (
          <div className="flex justify-between">
            <span>Phí dịch vụ</span>
            <span>{Number(bill.service_fee).toLocaleString("vi-VN")}đ</span>
          </div>
        )}
        
        {Number(bill.cleaning_fee) > 0 && (
          <div className="flex justify-between">
            <span>Phí vệ sinh</span>
            <span>{Number(bill.cleaning_fee).toLocaleString("vi-VN")}đ</span>
          </div>
        )}

        {Number(bill.internet_fee) > 0 && (
          <div className="flex justify-between">
            <span>Phí internet</span>
            <span>{Number(bill.internet_fee).toLocaleString("vi-VN")}đ</span>
          </div>
        )}

        {Number(bill.additional_fee) > 0 && (
          <div className="flex justify-between items-start text-red-600">
            <span className="pr-4">
              Phát sinh {bill.additional_fee_reason ? `(${bill.additional_fee_reason})` : ""}
            </span>
            <span className="whitespace-nowrap font-medium">
              {Number(bill.additional_fee).toLocaleString("vi-VN")}đ
            </span>
          </div>
        )}

        {Number(bill.discount_amount) > 0 && (
          <div className="flex flex-col pt-0.5 text-green-600 font-medium">
            <div className="flex justify-between items-start gap-3">
              <div className="flex flex-col min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="shrink-0">Giảm trừ</span>
                  
                  {bill.discount_reason && (
                     <button 
                       onClick={() => setShowDiscountReason(!showDiscountReason)} 
                       className="shrink-0 text-green-600 hover:text-green-800 bg-green-50 border border-green-200 rounded px-1.5 py-0.5 text-[10px] font-bold leading-none transition-colors"
                     >
                       {showDiscountReason ? "▲ Ẩn" : "▼ Xem"}
                     </button>
                  )}
                </div>
                
                {showDiscountReason && bill.discount_reason && (
                  <span className="text-xs font-normal mt-1 opacity-90 break-words pr-2">
                    ({bill.discount_reason})
                  </span>
                )}
              </div>
              <span className="shrink-0">
                -{Number(bill.discount_amount).toLocaleString("vi-VN")}đ
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-between font-bold text-gray-800 border-t border-gray-100 pt-2 mt-1">
          <span>Tổng cộng</span>
          <span className="text-blue-600">
            {Number(bill.total_amount).toLocaleString("vi-VN")}đ
          </span>
        </div>
        {bill.due_date && (
          <div className="flex justify-between items-start mb-2 bg-amber-50/50 p-1.5 rounded-lg border border-amber-100/50">
            <span className="text-amber-800 font-medium">Hạn thanh toán</span>
            <span className="text-red-600 font-bold whitespace-nowrap">
              {new Date(bill.due_date).toLocaleDateString("vi-VN")}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100">
        {bill.status === "pending" && (
          <div className="flex gap-2">
            {userRole === "owner" && 
              <button
                onClick={() => onEdit(bill)}
                className="flex-1 px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition flex items-center justify-center gap-1.5"
              >
                ✏️ Sửa
              </button>
            }
            <button
              onClick={() => onSendEmail(bill)}
              disabled={sendingId === bill.id}
              className={`${userRole === "owner" ? "flex-[2]" : "w-full"} px-3 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl text-sm font-medium transition flex items-center justify-center gap-2`}
            >
              {sendingId === bill.id ? "⏳ Đang gửi..." : "📧 Gửi Email"}
            </button>
          </div>
        )}

        {/* TRẠNG THÁI: ĐÃ GỬI (SENT) */}
        {bill.status === "sent" && (
          <div className="flex flex-col gap-2.5">
            {/* Nút hành động chính - Full width */}
            <button
              onClick={() => onMarkPaid(bill)}
              className="w-full px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-medium transition flex items-center justify-center gap-2 shadow-sm"
            >
              ✅ Xác nhận đã thanh toán
            </button>
            
            {/* 2 nút hành động phụ - Chia đôi */}
            <div className="flex gap-2">
              {userRole === "owner" && 
                <button
                  onClick={() => onEdit(bill)}
                  className="flex-1 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition flex items-center justify-center gap-1.5"
                >
                  ✏️ Sửa
                </button>
              }
              <button
                onClick={() => onSendEmail(bill)}
                disabled={sendingId === bill.id}
                className="flex-1 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 disabled:opacity-50 rounded-xl text-sm font-medium transition flex items-center justify-center gap-1.5"
              >
                {sendingId === bill.id ? "⏳ Đang gửi..." : "📧 Gửi lại"}
              </button>
            </div>
          </div>
        )}

        {/* TRẠNG THÁI: ĐÃ THANH TOÁN (PAID) */}
        {bill.status === "paid" && (
          <div className="flex flex-col gap-2.5">
            {/* Dòng trạng thái - Full width */}
            <div className="w-full px-4 py-2.5 bg-gray-50 text-gray-500 border border-gray-100 rounded-xl text-sm font-medium text-center flex items-center justify-center">
              Hóa đơn đã hoàn tất
            </div>
            
            {/* 2 nút hành động phụ - Chia đôi */}
            <div className="flex gap-2">
              {userRole === "owner" && 
                <button
                  onClick={() => onEdit(bill)}
                  className="flex-1 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition flex items-center justify-center gap-1.5"
                >
                  ✏️ Sửa
                </button>
              }
              <button
                onClick={() => onSendEmail(bill)}
                disabled={sendingId === bill.id}
                className="flex-1 px-3 py-2 bg-white hover:bg-blue-50 text-blue-600 border border-blue-200 disabled:opacity-50 rounded-xl text-sm font-medium transition flex items-center justify-center gap-1.5"
              >
                {sendingId === bill.id ? "⏳ Đang gửi..." : "📧 Gửi lại"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BillsPage() {
  const [bills, setBills]         = useState([]);
  const [houses, setHouses]       = useState([]); 
  const [rooms, setRooms]         = useState([]); 
  const [contracts, setContracts] = useState([]); 
  const [tenants, setTenants]     = useState([]); 
  
  const [selectedHouse, setSelectedHouse] = useState("all"); 
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState("all");
  const [sendingId, setSendingId] = useState(null);
  const [editingBill, setEditingBill] = useState(null);

  const [isSendingBulk, setIsSendingBulk] = useState(false);

  const userRole = localStorage.getItem("user_role");
  
  const loadBills = useCallback(async () => {
    setLoading(true);
    try {
      const [housesRes, billsRes, roomsRes, contractsRes, tenantsRes] = await Promise.all([
        api.get("/houses").catch(() => ({ data: [] })),
        api.get("/bills").catch(() => ({ data: [] })),
        api.get("/rooms").catch(() => ({ data: [] })),
        api.get("/contracts").catch(() => ({ data: [] })),
        api.get("/tenants").catch(() => ({ data: [] }))
      ]);
      setHouses(housesRes.data);
      setBills(billsRes.data);
      setRooms(roomsRes.data);
      setContracts(contractsRes.data);
      setTenants(tenantsRes.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadBills();
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enrichedBills = bills.map(bill => {
    const contract = contracts.find(c => c.id === bill.contract_id) || bill.contract;
    const room = rooms.find(r => r.id === contract?.room_id) || contract?.room;
    const tenant = tenants.find(t => t.id === contract?.tenant_id) || contract?.tenant;
    const house = houses.find(h => h.id === room?.house_id);

    // Xác định xem đây có phải là hóa đơn cuối cùng của hợp đồng đã kết thúc hay không
    const isEnded = contract?.status === "ended" || contract?.status === "terminated";
    // Nếu hợp đồng đã kết thúc và không tìm thấy bill nào của contract này có ID lớn hơn (tức đây là bill mới nhất)
    const isFinalBill = isEnded && !bills.some(b => b.contract_id === contract?.id && b.id > bill.id);

    return {
      ...bill,
      computed_contract: contract,
      computed_room: room,
      computed_tenant: tenant,
      computed_house: house,
      isFinalBill
    };
  });

  async function handleSendEmail(bill) {
    if (!confirm(`Bạn muốn gửi bill tháng ${formatBillingMonth(bill.billing_month)} qua email cho phòng ${bill.computed_room?.room_number ?? bill.contract_id}?`)) return;
    setSendingId(bill.id);
    try {
      await api.post(`/bills/${bill.id}/send`);
      setBills((prev) => prev.map((b) => b.id === bill.id ? { ...b, status: "sent" } : b));
      alert("Đã gửi email thành công!");
    } catch (err) {
      alert(err.response?.data?.detail || "Gửi email thất bại.");
    } finally {
      setSendingId(null);
    }
  }
  
  async function handleSendBulkEmail(pendingBillsList) {
    if (!confirm(`Bạn có chắc chắn muốn gửi email cho ${pendingBillsList.length} hoá đơn chưa gửi?`)) return;
    
    setIsSendingBulk(true);
    let successCount = 0;
    let failCount = 0;

    for (const bill of pendingBillsList) {
      try {
        await api.post(`/bills/${bill.id}/send`);
        
        // Chỉ đổi status thành "sent" ở UI nếu bill đang là "pending"
        setBills((prev) => prev.map((b) => {
          if (b.id === bill.id && b.status === "pending") {
            return { ...b, status: "sent" };
          }
          return b;
        }));
        
        successCount++;
      } catch (err) {
        failCount++;
        console.error(`Gửi email cho phòng ${bill.computed_room?.room_number} thất bại:`, err);
      }
    }

    setIsSendingBulk(false);
    
    if (failCount === 0) {
      alert(`Đã gửi thành công toàn bộ ${successCount} hoá đơn!`);
    } else {
      alert(`Hoàn tất: Đã gửi ${successCount} hoá đơn. Thất bại ${failCount} hoá đơn.`);
    }
  }

  async function handleMarkPaid(bill) {
    if (!confirm(`Xác nhận đã nhận tiền cho phòng ${bill.computed_room?.room_number ?? bill.contract_id} tháng ${formatBillingMonth(bill.billing_month)}?`)) return;
    try {
      await api.patch(`/bills/${bill.id}`, { status: "paid" });
      setBills((prev) => prev.map((b) => b.id === bill.id ? { ...b, status: "paid" } : b));
    } catch (err) {
      alert(err.response?.data?.detail || "Có lỗi xảy ra.");
    }
  }

  const monthFilteredBills = enrichedBills.filter(
    (b) => b.billing_month === selectedMonth
  );

  const houseFilteredBills = selectedHouse === "all" 
    ? monthFilteredBills 
    : monthFilteredBills.filter((b) => b.computed_room?.house_id === Number(selectedHouse));

  const finalDisplayedBills = houseFilteredBills
    .filter((b) => matches(b, filter))
    .sort((a, b) => {
       const orderA = STATUS_ORDER[a.status] || 99;
       const orderB = STATUS_ORDER[b.status] || 99;
       
       if (orderA !== orderB) {
           return orderA - orderB;
       }
       
       const roomA = String(a.computed_room?.room_number || "");
       const roomB = String(b.computed_room?.room_number || "");
       return roomA.localeCompare(roomB, undefined, { numeric: true, sensitivity: 'base' });
    });

  const totalUnpaid = finalDisplayedBills
    .filter((b) => b.status !== "paid")
    .reduce((sum, b) => sum + Number(b.total_amount), 0);

  // "Gửi tất cả" chỉ gửi các hoá đơn có trạng thái "Chưa gửi" trong danh sách đang hiển thị.
  // Không còn hoá đơn nào "Chưa gửi" (tất cả đã gửi hoặc đã thanh toán) thì nút được ẩn.
  const sendableBills = finalDisplayedBills.filter((b) => b.status === "pending");

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-gray-400 text-lg">Đang tải...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
          <h1 className="text-2xl font-bold text-gray-800">Hoá đơn</h1>
          {houses.length > 0 && (
            <select
              value={selectedHouse}
              onChange={(e) => setSelectedHouse(e.target.value)}
              className="w-full sm:w-auto px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm font-medium text-gray-700"
            >
              <option value="all">🏢 Tất cả nhà trọ</option>
              {houses.map((h) => (
                <option key={h.id} value={h.id}>
                  🏠 {h.name} {h.address ? `- ${h.address}` : ""}
                </option>
              ))}
            </select>
          )}
          <VietnameseMonthPicker 
            value={selectedMonth} 
            onChange={setSelectedMonth} 
            className="w-full sm:w-auto px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm font-medium text-gray-700" 
          />
        </div>
      </div>

      {totalUnpaid > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl px-5 py-4 mb-6 mt-4">
          <p className="text-sm text-yellow-700">
            💰 Tổng tiền chưa thu: <span className="font-bold text-lg">{totalUnpaid.toLocaleString("vi-VN")}đ</span>
            {" "}({finalDisplayedBills.filter((b) => b.status !== "paid").length} bill)
          </p>
        </div>
      )}

    
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex flex-nowrap sm:flex-wrap gap-2 w-full md:w-auto overflow-x-auto scrollbar-hide">
          {FILTERS.map((f) => {
            const count = houseFilteredBills.filter((b) => matches(b, f.key)).length;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`flex-1 sm:flex-none flex items-center justify-center px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition whitespace-nowrap
                  ${filter === f.key ? "bg-blue-600 text-white shadow-sm" : "bg-white border border-gray-200 text-gray-600 hover:border-blue-300"}`}
              >
                {f.label}
                <span className={`ml-1.5 text-[10px] sm:text-xs px-1.5 py-0.5 rounded-full ${filter === f.key ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {sendableBills.length > 0 && (
          <button
            onClick={() => handleSendBulkEmail(sendableBills)}
            disabled={isSendingBulk || sendingId !== null}
            className="w-full md:w-auto justify-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl text-sm font-bold transition flex items-center gap-2 shadow-sm whitespace-nowrap"
          >
            {isSendingBulk ? "⏳ Đang gửi hàng loạt..." : `🚀 Gửi tất cả (${sendableBills.length} email)`}
          </button>
        )}
      </div>

    
      {finalDisplayedBills.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-4xl mb-3">🧾</p>
          <p>Không có hoá đơn nào{filter !== "all" ? " trong mục này" : ""}.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {finalDisplayedBills.map((bill) => (
            <BillCard 
              key={bill.id} 
              bill={bill} 
              onMarkPaid={handleMarkPaid} 
              onSendEmail={handleSendEmail} 
              sendingId={sendingId} 
              onEdit={setEditingBill} 
              userRole={userRole}
            />
          ))}
        </div>
      )}
      
      {editingBill && (
        <EditBillModal
          bill={editingBill}
          onClose={() => setEditingBill(null)}
          onSaved={() => {
            setEditingBill(null);
            loadBills(); 
          }}
        />
      )}
    </div>
  );
}
