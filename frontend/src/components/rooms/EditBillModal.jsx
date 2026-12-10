import { useState, useEffect, useRef } from "react";
import api from "../../api/axios";

function FormattedNumberInput({ name, value, onChange, placeholder, required, className }) {
  const formatNumber = (val) => {
    if (val === null || val === undefined || val === "") return "";
    const numericValue = val.toString().replace(/\D/g, "");
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleInputChange = (e) => {
    const rawValue = e.target.value.replace(/\D/g, "");
    onChange({ target: { name, value: rawValue, type: "text" } });
  };

  return (
    <input type="text" name={name} value={formatNumber(value)} onChange={handleInputChange} placeholder={placeholder} required={required} className={className} inputMode="numeric" />
  );
}

// Component chọn tháng
function NumericInput({ name, value, onChange, min, max, placeholder, required, className }) {
  const handleInputChange = (e) => {
    let cleanValue = e.target.value.replace(/\D/g, "");
    if (min !== undefined && cleanValue !== "" && Number(cleanValue) < min) cleanValue = String(min);
    if (max !== undefined && cleanValue !== "" && Number(cleanValue) > max) cleanValue = String(max);
    onChange({ target: { name, value: cleanValue, type: "text" } });
  };

  return (
    <input type="text" name={name} value={value ?? ""} onChange={handleInputChange} placeholder={placeholder} required={required} className={className} inputMode="numeric" autoComplete="off" />
  );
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
        <div className="absolute z-50 mt-2 w-[280px] p-4 bg-white border border-gray-200 rounded-2xl shadow-xl left-0 sm:right-0 origin-top animate-fade-in">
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

// Hàm format tháng từ YYYY-MM sang MM/YYYY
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
const INPUT = `w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white`;

// eslint-disable-next-line no-unused-vars
function VNDateInput({ name, value, onChange, required, className }) {
  const hiddenDateInputRef = useRef(null);

  const toDisplay = (val) => {
    if (!val) return "";
    if (val.includes("-")) {
      const parts = val.split("-");
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return val;
  };

  const toStandard = (val) => {
    if (!val) return "";
    const parts = val.split("/");
    if (parts.length === 3 && parts[2].length === 4) {
      return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
    }
    return val;
  };

  const handleTextChange = (e) => {
    let raw = e.target.value.replace(/\D/g, ""); 
    if (raw.length > 8) raw = raw.slice(0, 8);

    let formatted = raw;
    if (raw.length > 4) {
      formatted = `${raw.slice(0, 2)}/${raw.slice(2, 4)}/${raw.slice(4)}`;
    } else if (raw.length > 2) {
      formatted = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    }

    const standardValue = formatted.length === 10 ? toStandard(formatted) : formatted;
    onChange({ target: { name, value: standardValue } });
  };

  const handleCalendarPick = (e) => {
    const selectedDate = e.target.value; 
    if (selectedDate) {
      onChange({ target: { name, value: selectedDate } });
    }
  };

  const openCalendar = () => {
    if (hiddenDateInputRef.current) {
      if (typeof hiddenDateInputRef.current.showPicker === "function") {
        hiddenDateInputRef.current.showPicker();
      } else {
        hiddenDateInputRef.current.focus();
      }
    }
  };

  return (
    <div className="relative flex items-center">
      <input type="text" name={name} value={toDisplay(value)} onChange={handleTextChange} placeholder="dd/mm/yyyy" maxLength={10} required={required} className={`${INPUT} pr-10`} />
      <button type="button" onClick={openCalendar} className="absolute right-2.5 text-gray-400 hover:text-blue-600 focus:outline-none p-1" tabIndex={-1} title="Chọn ngày">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.7} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </button>
      <input ref={hiddenDateInputRef} type="date" value={value && value.includes("-") ? value : ""} onChange={handleCalendarPick} tabIndex={-1} className="absolute opacity-0 pointer-events-none w-0 h-0 bottom-0 right-0" />
    </div>
  );
}

export default function EditBillModal({ bill, onClose, onSaved }) {
  const [billingMonth, setBillingMonth] = useState("");
  const initialFormRef = useRef(null);
  const [readingLoaded, setReadingLoaded] = useState(false);
  
  const [form, setForm] = useState({
    rent_amount: "",
    electric_new: "",
    water_new: "",
    default_water_amount: "",
    electric_unit_price: "",
    water_unit_price: "",
    service_fee: "",
    cleaning_fee: "",            
    internet_fee: "",           
    additional_fee: "",          
    additional_fee_reason: "",
    discount_amount: "",
    discount_reason: "",
    electric_calc_method: "fixed_price",
    electric_total_consumed: "",
    electric_total_cost: "",
    due_date: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // States dành cho chức năng điều chỉnh tiền phòng
  const [isAdjustingRent, setIsAdjustingRent] = useState(false);
  const [isComboBill, setIsComboBill] = useState(false);
  const [daysStayed, setDaysStayed] = useState("");
  const [originalRent, setOriginalRent] = useState("");

  useEffect(() => {
    const syncDataToForm = async () => { 
      if (bill) {
        setReadingLoaded(false);
        setError("");
        initialFormRef.current = null;
        let initialElectric = "";
        let initialWater = "";
        
        try {
          if (!bill.rent_only) {
            const res = await api.get(`/bills/${bill.id}/utility-reading`);
            initialElectric = res.data.electric_new;
            initialWater = res.data.water_new;
          }
        } catch (error) {
            console.error("Không lấy được số điện nước cũ", error);
            const detail = error.response?.data?.detail;
            setError(typeof detail === "string"
              ? detail
              : "Không thể tải chỉ số điện/nước. Vui lòng đóng và mở lại hóa đơn.");
            setReadingLoaded(false);
            initialFormRef.current = null;
            return;
        }

        const currentBillingMonth = bill.billing_month || "";
        setBillingMonth(currentBillingMonth);

        const initialForm = {
          rent_amount: bill.rent_amount ?? "",
          electric_new: initialElectric, 
          water_new: initialWater,       
          default_water_amount: bill.default_water_amount ?? bill.water_amount ?? "",
          electric_unit_price: bill.electric_unit_price ?? "",
          water_unit_price: bill.water_unit_price ?? "", 
          service_fee: bill.service_fee ?? 0,
          cleaning_fee: bill.cleaning_fee ?? 0, 
          internet_fee: bill.internet_fee ?? 0, 
          additional_fee: bill.additional_fee ?? 0,
          additional_fee_reason: bill.additional_fee_reason ?? "",
          discount_amount: bill.discount_amount ?? 0,
          discount_reason: bill.discount_reason ?? "",
          electric_calc_method: bill.electric_calc_method || bill.computed_contract?.electric_calc_method || "fixed_price",
          electric_total_consumed: bill.electric_total_consumed ? String(bill.electric_total_consumed) : "",
          electric_total_cost: bill.electric_total_cost ? String(bill.electric_total_cost) : "",
          due_date: bill.due_date ? bill.due_date.slice(0, 10) : "",
        };
        initialFormRef.current = { ...initialForm, billing_month: currentBillingMonth };
        setForm(initialForm);
        setReadingLoaded(true);
        
        // REVERSE-CALCULATION: Tự động nhận diện Hóa đơn gộp/Tiền lẻ
        const contractRent = bill.computed_contract?.monthly_rent;
        const actualRent = Number(bill.rent_amount);

        if (contractRent && actualRent !== contractRent) {
            const [year, month] = currentBillingMonth.split("-").map(Number);
            if (year && month) {
                const daysInMonth = new Date(year, month, 0).getDate();
                const rentPerDay = contractRent / daysInMonth;

                setIsAdjustingRent(true);
                setOriginalRent(String(contractRent));

                if (actualRent > contractRent) {
                    setIsComboBill(true);
                    const inferredDays = Math.round((actualRent - contractRent) / rentPerDay);
                    setDaysStayed(String(inferredDays));
                } else {
                    setIsComboBill(false);
                    const inferredDays = Math.round(actualRent / rentPerDay);
                    setDaysStayed(String(inferredDays));
                }
            }
        } else {
            setIsAdjustingRent(false);
            setIsComboBill(false);
            setDaysStayed("");
            setOriginalRent(String(contractRent || actualRent));
        }
      }
    };

    syncDataToForm(); 
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bill?.id]);

  // Logic tự động tính tiền phòng (Hỗ trợ Hóa Đơn Gộp)
  useEffect(() => {
    if (!isAdjustingRent || !billingMonth) return;
    
    const [year, month] = billingMonth.split("-").map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const days = Number(daysStayed);
    const baseRent = Number(originalRent) || 0;
    
    if (daysStayed !== "" && days >= 0 && days <= daysInMonth) {
      let adjusted = Math.round((baseRent / daysInMonth) * days);
      if (isComboBill) {
          adjusted += baseRent;
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm(f => ({ ...f, rent_amount: String(adjusted) }));
    } else if (daysStayed === "") {
      setForm(f => ({ ...f, rent_amount: String(baseRent) }));
    }
  }, [isAdjustingRent, daysStayed, isComboBill, billingMonth, originalRent]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const original = initialFormRef.current;
    if (!readingLoaded || !original) {
      setError("Chưa tải xong dữ liệu chỉ số điện/nước. Vui lòng mở lại hóa đơn.");
      return;
    }

    const payload = {};
    const modified = (key, current = form[key]) => String(current ?? "") !== String(original[key] ?? "");
    const putNumber = (key) => {
      if (modified(key)) {
        if (form[key] === "") throw new Error(`Vui lòng nhập giá trị hợp lệ cho ${key}.`);
        payload[key] = Number(form[key]);
      }
    };
    try {
      if (billingMonth !== original.billing_month) payload.billing_month = billingMonth;
      if (modified("due_date")) payload.due_date = form.due_date || null;
      for (const key of ["rent_amount", "service_fee", "cleaning_fee", "internet_fee", "additional_fee", "discount_amount"]) {
        putNumber(key);
      }
      for (const key of ["additional_fee_reason", "discount_reason"]) {
        if (modified(key)) payload[key] = form[key].trim() || null;
      }
      if (!bill.rent_only) {
        if (modified("electric_calc_method")) payload.electric_calc_method = form.electric_calc_method;
        putNumber("electric_new");
        if (isWaterMeter) putNumber("water_new");
        else putNumber("default_water_amount");

        const electricTouched = ["electric_new", "electric_calc_method"].some(k => k in payload);
        const waterTouched = isWaterMeter ? "water_new" in payload : "default_water_amount" in payload;

        if (form.electric_calc_method === "split_ratio") {
          putNumber("electric_total_consumed");
          putNumber("electric_total_cost");
          if (electricTouched || "electric_total_consumed" in payload || "electric_total_cost" in payload) {
            if (Number(form.electric_total_consumed) <= 0 || form.electric_total_consumed === "") {
              throw new Error("Tổng kWh điện phải lớn hơn 0.");
            }
            if (form.electric_total_cost === "" || Number(form.electric_total_cost) < 0) {
              throw new Error("Tổng tiền điện không hợp lệ.");
            }
          }
        }
        // Giá lịch sử chỉ được xác nhận khi cần tính lại điện/nước, không bắt ép khi sửa phí khác.
        if (form.electric_calc_method === "fixed_price" && bill.electric_unit_price == null && electricTouched) {
          if (form.electric_unit_price === "") throw new Error("Vui lòng xác nhận đơn giá điện lịch sử.");
          payload.electric_unit_price = Number(form.electric_unit_price);
        }
        if (isWaterMeter && bill.water_unit_price == null && waterTouched) {
          if (form.water_unit_price === "") throw new Error("Vui lòng xác nhận đơn giá nước lịch sử.");
          payload.water_unit_price = Number(form.water_unit_price);
        }
        // Cho phép xác nhận giá lịch sử dù chỉ số không đổi, nếu người dùng thực sự nhập giá.
        if (form.electric_calc_method === "fixed_price" && bill.electric_unit_price == null && modified("electric_unit_price")) {
          payload.electric_unit_price = Number(form.electric_unit_price);
        }
        if (isWaterMeter && bill.water_unit_price == null && modified("water_unit_price")) {
          payload.water_unit_price = Number(form.water_unit_price);
        }
      }
      if (Object.keys(payload).length === 0) {
        onClose();
        return;
      }
      setLoading(true);
      await api.patch(`/bills/${bill.id}/edit`, payload);
      onSaved();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : err.message || "Có lỗi xảy ra khi sửa hóa đơn.");
    } finally {
      setLoading(false);
    }
  }

  if (!bill) return null;

  const isWaterMeter = bill.computed_room?.is_water_meter !== false;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] px-4 py-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg flex flex-col my-auto">
        <div className="p-6 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-xl font-bold text-gray-800 mb-1">{bill.rent_only ? "Sửa hóa đơn thu trước tiền phòng" : "Sửa hóa đơn"}</h2>
          <p className="text-sm text-gray-500">
            Tháng {formatBillingMonth(billingMonth)} — {bill.computed_room?.room_number ? `Phòng ${bill.computed_room.room_number}` : `HĐ #${bill.contract_id}`}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 space-y-5 max-h-[70vh]">
          
          {/* 0. Tháng xuất bill */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tháng ghi nhận hóa đơn
            </label>
            <VietnameseMonthPicker 
              value={billingMonth} 
              onChange={setBillingMonth}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white hover:border-blue-400"
            />
            {bill.service_month && (
              <p className="text-xs text-gray-500 mt-1">Kỳ sử dụng {formatBillingMonth(bill.service_month)}. Đổi tháng sẽ chuyển hóa đơn sang tháng báo cáo được chọn.</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Hạn thanh toán <span className="text-red-500"></span>
            </label>
            <VNDateInput 
              name="due_date"
              value={form.due_date}
              onChange={handleChange}
            />
          </div>

          {/* 1. Tiền thuê nhà & Chức năng Điều chỉnh */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tiền thuê nhà (đ) <span className="text-red-500"></span>
            </label>
            <FormattedNumberInput 
              name="rent_amount" 
              value={form.rent_amount} 
              onChange={handleChange} 
              placeholder="Nhập tiền thuê nhà..." 
              className={`w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${isAdjustingRent ? 'bg-gray-100 pointer-events-none opacity-80' : ''}`} 
            />
            
            <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-xl">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAdjustingRent}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsAdjustingRent(checked);
                    if (checked) {
                      setOriginalRent(String(bill.computed_contract?.monthly_rent || form.rent_amount));
                    } else {
                      setForm(f => ({ ...f, rent_amount: originalRent }));
                      setDaysStayed("");
                      setIsComboBill(false);
                    }
                  }}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">Điều chỉnh tiền phòng theo ngày ở</span>
              </label>
              
              {isAdjustingRent && (
                <div className="mt-3 pt-3 border-t border-gray-200 animate-fade-in">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Số ngày ở lẻ (của tháng hiện tại)</label>
                  <NumericInput name="daysStayed" min={0} max={31} value={daysStayed} onChange={(e) => setDaysStayed(e.target.value)} placeholder="vd: 10" className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />

                  <label className="flex items-center gap-2 mt-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isComboBill}
                      onChange={(e) => setIsComboBill(e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">Hóa đơn gộp (Thu lẻ tháng này + Trọn tháng sau)</span>
                  </label>

                  {daysStayed !== "" && billingMonth && originalRent && (
                    <div className="mt-3 bg-white p-2.5 border border-gray-200 rounded-lg shadow-sm">
                      <p className="text-[11px] text-gray-500 leading-relaxed">
                        Tháng {billingMonth.split("-")[1]} có <strong>{new Date(billingMonth.split("-")[0], billingMonth.split("-")[1], 0).getDate()}</strong> ngày.
                        <br />
                        Tiền lẻ ({daysStayed} ngày): ({Number(originalRent).toLocaleString("vi-VN")}đ / {new Date(billingMonth.split("-")[0], billingMonth.split("-")[1], 0).getDate()}) × {daysStayed} = <strong className="text-blue-600 font-semibold">{Math.round((Number(originalRent) / new Date(billingMonth.split("-")[0], billingMonth.split("-")[1], 0).getDate()) * Number(daysStayed)).toLocaleString("vi-VN")}đ</strong>
                        {isComboBill && (
                          <>
                            <br />
                            Tiền trọ tháng sau: <strong className="text-blue-600 font-semibold">{Number(originalRent).toLocaleString("vi-VN")}đ</strong>
                            <br />
                            Tổng cộng: <strong className="text-blue-600 font-semibold">{(Math.round((Number(originalRent) / new Date(billingMonth.split("-")[0], billingMonth.split("-")[1], 0).getDate()) * Number(daysStayed)) + Number(originalRent)).toLocaleString("vi-VN")}đ</strong>
                          </>
                        )}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {!bill.rent_only && <>
          {/* 2. Điện / Nước */}
          <div className="space-y-4 pt-2 border-t border-gray-100">
            {/* Header Điện kèm Tab chuyển đổi phương thức tính */}
            <div className="p-3 bg-gray-50/80 rounded-2xl border border-gray-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                  <span>⚡</span> Phương thức tính tiền điện
                </label>
                
                <div className="hidden">
                  <button
                    type="button"
                    onClick={() => setForm(f => ({ ...f, electric_calc_method: "fixed_price" }))}
                    className={`px-2.5 py-1 rounded-md transition font-medium ${
                      form.electric_calc_method === "fixed_price"
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Đơn giá cố định
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm(f => ({ ...f, electric_calc_method: "split_ratio" }))}
                    className={`px-2.5 py-1 rounded-md transition font-medium ${
                      form.electric_calc_method === "split_ratio"
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Chia hóa đơn tổng
                  </button>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-white text-blue-700 shadow-sm text-xs font-medium">
                  {form.electric_calc_method === "split_ratio" ? "Chia hóa đơn tổng" : "Đơn giá cố định"}
                </span>
              </div>

              {form.electric_calc_method === "fixed_price" && (
                <div className="mt-3">
                  <label className="block text-xs text-gray-600 mb-1">Đơn giá điện áp dụng cho hóa đơn (đ/kWh)</label>
                  {bill.electric_unit_price == null ? (
                    <>
                      <FormattedNumberInput name="electric_unit_price" value={form.electric_unit_price} onChange={handleChange} className={INPUT} placeholder="Nhập giá đã thỏa thuận của kỳ này" />
                      <p className="text-xs text-amber-700 mt-1">Hóa đơn lịch sử thiếu đơn giá. Hãy kiểm tra hợp đồng/chứng từ trước khi xác nhận, kể cả khi giá là 0.</p>
                    </>
                  ) : <p className="text-sm text-gray-700">{Number(bill.electric_unit_price).toLocaleString("vi-VN")} đ/kWh (đã chốt)</p>}
                </div>
              )}

              {/* Chỉ số điện mới của phòng */}
              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Số điện mới của phòng (kWh) <span className="text-red-500">*</span>
                </label>
                <NumericInput name="electric_new" min={0} value={form.electric_new} onChange={handleChange} placeholder="Nhập số điện chốt mới..." required className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
              </div>

              {/* Nhập số liệu hóa đơn tổng nếu chọn split_ratio */}
              {form.electric_calc_method === "split_ratio" && (
                <div className="pt-3 border-t border-gray-200 space-y-3 animate-fade-in">
                  <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide flex items-center gap-1">
                    <span>📊</span> Thông tin hóa đơn điện tổng (EVN)
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Tổng kWh cả nhà <span className="text-red-500"></span>
                      </label>
                      <FormattedNumberInput
                        name="electric_total_consumed"
                        value={form.electric_total_consumed}
                        onChange={handleChange}
                        placeholder="vd: 800"
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Tổng tiền hóa đơn tổng (đ) <span className="text-red-500"></span>
                      </label>
                      <FormattedNumberInput
                        name="electric_total_cost"
                        value={form.electric_total_cost}
                        onChange={handleChange}
                        placeholder="vd: 2,500,000"
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Khối nhập Nước */}
            <div>
              {isWaterMeter ? (
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Đơn giá nước áp dụng cho hóa đơn (đ/m³)</label>
                  {bill.water_unit_price == null ? (
                    <>
                      <FormattedNumberInput name="water_unit_price" value={form.water_unit_price} onChange={handleChange} className={INPUT} placeholder="Nhập giá nước của kỳ này" />
                      <p className="text-xs text-amber-700 mt-1 mb-2">Hóa đơn lịch sử chưa lưu đơn giá nước; xác nhận theo hợp đồng cũ.</p>
                    </>
                  ) : <p className="text-sm text-gray-700 mb-2">{Number(bill.water_unit_price).toLocaleString("vi-VN")} đ/m³ (đã chốt)</p>}
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    💧 Số nước mới (m³) <span className="text-red-500">*</span>
                  </label>
                  <NumericInput name="water_new" min={0} value={form.water_new} onChange={handleChange} placeholder="Nhập số khối..." required className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">💧 Tiền nước cố định (đ)</label>
                  <FormattedNumberInput 
                    name="default_water_amount" 
                    value={form.default_water_amount} 
                    onChange={handleChange} 
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" 
                  />
                </div>
              )}
            </div>
          </div>
          
          {/* 3. Các loại phí dịch vụ */}
          <div className="pt-2 border-t border-gray-100">
            <p className="text-sm font-semibold text-gray-700 mb-3">Các loại phí dịch vụ</p>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Phí dịch vụ (đ)</label>
                <FormattedNumberInput name="service_fee" value={form.service_fee} onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Phí vệ sinh (đ)</label>
                <FormattedNumberInput name="cleaning_fee" value={form.cleaning_fee} onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Phí internet (đ)</label>
                <FormattedNumberInput name="internet_fee" value={form.internet_fee} onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Phí phát sinh (đ)</label>
                <FormattedNumberInput name="additional_fee" value={form.additional_fee} onChange={handleChange} placeholder="0" className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Lý do phát sinh</label>
              <input 
                name="additional_fee_reason" 
                value={form.additional_fee_reason} 
                onChange={handleChange} 
                placeholder="vd: Sửa ống nước" 
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
              />
            </div>
          </div>

          </>}

          {/* 4. Giảm trừ */}
          <div className="mt-5 pt-3 border-t border-gray-100">
            <p className="text-sm font-semibold text-gray-700 mb-3">Giảm trừ</p>
            
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-500 mb-1">Chi phí giảm trừ (đ)</label>
              <FormattedNumberInput 
                name="discount_amount" 
                value={form.discount_amount} 
                onChange={handleChange} 
                placeholder="0" 
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Nội dung giảm trừ</label>
              <input 
                name="discount_reason" 
                type="text" 
                value={form.discount_reason} 
                onChange={handleChange} 
                placeholder="vd: Hỗ trợ sinh viên, Khuyến mãi..." 
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
        </form>

        <div className="p-5 border-t border-gray-100 flex-shrink-0 flex gap-3">
          <button type="button" onClick={onClose} disabled={loading} className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition">Huỷ</button>
          <button disabled={loading} onClick={(e) => { e.currentTarget.closest(".fixed").querySelector("form").requestSubmit(); }} className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl text-sm font-medium transition">{loading ? "Đang tính lại..." : "Cập nhật hóa đơn"}</button>
        </div>
      </div>
    </div>
  );
}
