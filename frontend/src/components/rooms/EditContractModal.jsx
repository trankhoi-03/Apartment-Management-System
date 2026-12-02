import { useState, useEffect } from "react";
import api from "../../api/axios";

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

const INPUT = `w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm
               focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white`;

function Section({ title, children }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

import { useRef } from "react";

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
    if (selectedDate) onChange({ target: { name, value: selectedDate } });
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

function NumericInput({ name, value, onChange, min, placeholder, required, className }) {
  const handleInputChange = (e) => {
    let cleanValue = e.target.value.replace(/\D/g, "");
    if (min !== undefined && cleanValue !== "" && Number(cleanValue) < min) cleanValue = String(min);
    onChange({ target: { name, value: cleanValue, type: "text" } });
  };

  return (
    <input type="text" name={name} value={value ?? ""} onChange={handleInputChange} placeholder={placeholder} required={required} className={className} inputMode="numeric" autoComplete="off" />
  );
}

// Các ngày có thể bỏ trống; ngày đã nhập phải đúng chuẩn YYYY-MM-DD.
function optionalDate(value, label) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new Error(`${label}: vui lòng nhập ngày hợp lệ (dd/mm/yyyy).`);
  }
  const [year, month, day] = raw.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new Error(`${label}: ngày không tồn tại.`);
  }
  return raw;
}

// Giá trị Numeric của PostgreSQL có thể là "3000000.00".
// Form nhập VND nguyên nên chuẩn hóa trước khi hiển thị.
const normalizeMoney = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? String(Math.round(number)) : "";
};

export default function EditContractModal({ contract, room, onClose, onSaved }) {
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const [submitStep, setSubmitStep] = useState("");
  const [utilityId, setUtilityId] = useState(null);
  const initialUtilityRef = useRef(null); // Mốc chỉ số đã tải, để không PUT khi không sửa
  const [utilityForm, setUtilityForm] = useState({ electric_reading: "", water_reading: "" });
  const isWaterMeter = room?.is_water_meter ?? contract?.room?.is_water_meter;

  const [tenant, setTenant] = useState({ full_name: "", phone: "", email: ""});

  const [contractForm, setContractForm] = useState({
    monthly_rent: "", service_fee: "", cleaning_fee: "", internet_fee: "", deposit: "", start_date: "", end_date: "", payment_day: "",
    electric_calc_method: "fixed_price", num_tenants: 1, num_vehicles: 0, temp_residence_reg: false, temp_residence_start: "", temp_residence_expiry: "", temp_residence_dec: false, co_tenants: [], notes: "",
  });

  const [rateForm, setRateForm] = useState({
    electric_price: "", water_price: "", default_water_amount: "",
    effective_from: new Date().toISOString().slice(0, 10), 
    updateRate: false,  
  });

  useEffect(() => {
    const fetchInitialUtility = () => {
      if (!contract?.start_date || !contract?.room_id) return;
      const startMonth = contract.start_date.slice(0, 7);
      
      api.get(`/utility?room_id=${contract.room_id}`).then((res) => {
        const initialUtil = res.data.find(u => u.billing_month === startMonth);
        if (initialUtil) {
          const initial = {
            electric_reading: initialUtil.electric_old ?? "",
            water_reading: initialUtil.water_old ?? "",
          };
          initialUtilityRef.current = { id: initialUtil.id, ...initial };
          setUtilityId(initialUtil.id);
          setUtilityForm(initial);
        } else {
          initialUtilityRef.current = null;
          setUtilityId(null);
        }
      }).catch(err => console.error(err));
    };

    Promise.resolve().then(fetchInitialUtility);
  }, [contract?.id, contract?.start_date, contract?.room_id]);

  function handleUtilityChange(e) {
    const { name, value } = e.target;
    setUtilityForm((f) => ({ ...f, [name]: value }));
  }

  useEffect(() => {
    const syncContractData = () => {
      if (!contract) return;
      
      setTenant({
        full_name:      contract.tenant?.full_name      ?? "",
        phone:          contract.tenant?.phone          ?? "",
        email:          contract.tenant?.email          ?? "",
      });
      
      setContractForm({
        monthly_rent:       normalizeMoney(contract.monthly_rent),
        service_fee:        normalizeMoney(contract.service_fee),
        cleaning_fee:       normalizeMoney(contract.cleaning_fee), 
        internet_fee:       normalizeMoney(contract.internet_fee), 
        deposit:            normalizeMoney(contract.deposit),
        electric_calc_method: contract.electric_calc_method || "fixed_price",
        start_date:         contract.start_date         ?? "",
        end_date:           contract.end_date           ?? "",
        payment_day:        contract.payment_day        ?? "",
        num_tenants:        contract.num_tenants        ?? 1,
        num_vehicles:       contract.num_vehicles       ?? 0,
        temp_residence_reg: contract.temp_residence_reg ?? false,
        temp_residence_start: contract.temp_residence_start ?? "", 
        temp_residence_expiry: contract.temp_residence_expiry ?? "",
        temp_residence_dec: contract.temp_residence_dec ?? false,
        co_tenants:         contract.co_tenants         ? [...contract.co_tenants] : [],
        notes:              contract.notes              ?? "",
      });
    };

    Promise.resolve().then(syncContractData);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contract?.id]);

  useEffect(() => {
    const extraTenants = Math.max(0, (Number(contractForm.num_tenants) || 1) - 1);
    
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setContractForm(prev => {
      const currentCoTenants = prev.co_tenants || [];
      if (currentCoTenants.length === extraTenants) return prev;
      
      const newCoTenants = [...currentCoTenants];
      while (newCoTenants.length < extraTenants) {
        newCoTenants.push({ 
          full_name: "", 
          id_card_number: "",
          temp_residence_reg: false,
          temp_residence_start: "",
          temp_residence_expiry: "",
          temp_residence_dec: false
        });
      }
      // Trim the array if num_tenants decreased
      if (newCoTenants.length > extraTenants) {
        newCoTenants.length = extraTenants;
      }
      return { ...prev, co_tenants: newCoTenants };
    });
  }, [contractForm.num_tenants]);

  function handleCoTenantChange(index, field, value) {
    setContractForm(prev => {
      const newCoTenants = [...prev.co_tenants];
      newCoTenants[index] = { ...newCoTenants[index], [field]: value };
      return { ...prev, co_tenants: newCoTenants };
    });
  }

  function handleTenantChange(e) {
    const { name, value } = e.target;
    setTenant((f) => ({ ...f, [name]: value }));
  }

  function handleContractChange(e) {
    const { name, value, type, checked } = e.target;
    setContractForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  }

  function handleRateChange(e) {
    const { name, value, type, checked } = e.target;
    setRateForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Kiểm tra trước khi gọi API để tránh cập nhật tenant rồi mới phát hiện ngày sai.
      const fullName = tenant.full_name.trim();
      const phone = tenant.phone.trim();
      if (!fullName || !phone) {
        throw new Error("Họ tên và Số điện thoại là hai trường bắt buộc.");
      }
      if (!/^(0|\+84)[35789]\d{8}$/.test(phone)) {
        throw new Error("Số điện thoại không đúng định dạng Việt Nam (03/05/07/08/09 hoặc +84 tương ứng).");
      }
      const startDate = optionalDate(contractForm.start_date, "Ngày bắt đầu")
        || contract.start_date;
      if (!startDate) throw new Error("Hợp đồng thiếu ngày bắt đầu.");
      const endDate = optionalDate(contractForm.end_date, "Ngày kết thúc");
      if (endDate && endDate <= startDate) {
        throw new Error("Ngày kết thúc phải sau ngày bắt đầu.");
      }
      const residenceStart = contractForm.temp_residence_reg
        ? optionalDate(contractForm.temp_residence_start, "Ngày đăng ký tạm trú") : null;
      const residenceExpiry = contractForm.temp_residence_reg
        ? optionalDate(contractForm.temp_residence_expiry, "Thời hạn tạm trú") : null;
      const coTenantsPayload = contractForm.co_tenants
        .filter(ct => ct.full_name?.trim())
        .map(ct => ({
          full_name: ct.full_name.trim(),
          id_card_number: ct.id_card_number?.trim() || null,
          temp_residence_reg: Boolean(ct.temp_residence_reg),
          temp_residence_start: ct.temp_residence_reg
            ? optionalDate(ct.temp_residence_start, `Ngày tạm trú của ${ct.full_name}`) : null,
          temp_residence_expiry: ct.temp_residence_reg
            ? optionalDate(ct.temp_residence_expiry, `Hạn tạm trú của ${ct.full_name}`) : null,
          temp_residence_dec: Boolean(ct.temp_residence_dec),
        }));
      const effectiveDate = rateForm.updateRate
        ? optionalDate(rateForm.effective_from, "Ngày hiệu lực đơn giá") || startDate
        : null;

      // Validate đơn giá trước mọi API, tránh Tenant/Contract đã lưu rồi mới báo lỗi.
      let ratePayload = null;
      if (rateForm.updateRate) {
        const electricPriceRaw = String(rateForm.electric_price).trim();
        const waterPriceRaw = String(rateForm.water_price).trim();
        const defaultWaterRaw = String(rateForm.default_water_amount).trim();

        if (
          contractForm.electric_calc_method === "fixed_price" &&
          false && electricPriceRaw === ""
        ) {
          throw new Error(
            "Vui lòng nhập giá điện mới trước khi cập nhật đơn giá."
          );
        }

        if (isWaterMeter && false && waterPriceRaw === "") {
          throw new Error(
            "Vui lòng nhập giá nước mới trước khi cập nhật đơn giá."
          );
        }

        if (!isWaterMeter && false && defaultWaterRaw === "") {
          throw new Error(
            "Vui lòng nhập tiền nước cố định mới."
          );
        }

        // Khi dùng split_ratio, giá điện cố định không được sử dụng.
        const electricPrice =
          contractForm.electric_calc_method === "split_ratio"
            ? 0
            : Number(electricPriceRaw);

        ratePayload = {
          room_id: contract.room_id,
          electric_price: electricPrice,
          ...(isWaterMeter && waterPriceRaw !== ""
            ? { water_price: Number(waterPriceRaw) }
            : {}),
          ...(!isWaterMeter && defaultWaterRaw !== ""
            ? { default_water_amount: Number(defaultWaterRaw) }
            : {}),
          effective_from: effectiveDate,
        };
        if (electricPriceRaw === "" || contractForm.electric_calc_method === "split_ratio") delete ratePayload.electric_price;
        if (Object.keys(ratePayload).length === 2) ratePayload = null;
      }

      // 4A.3: kiểm tra thay đổi chỉ số trước mọi API PATCH/POST.
      // So sánh theo giá trị số để "100" và 100 được xem là bằng nhau.
      const initialUtility = initialUtilityRef.current;
      const utilityChanged = Boolean(
        utilityId && initialUtility && initialUtility.id === utilityId && (
          Number(utilityForm.electric_reading) !== Number(initialUtility.electric_reading) ||
          (isWaterMeter && Number(utilityForm.water_reading) !== Number(initialUtility.water_reading))
        )
      );
      if (utilityChanged && (
        String(utilityForm.electric_reading).trim() === "" ||
        (isWaterMeter && String(utilityForm.water_reading).trim() === "")
      )) {
        throw new Error("Vui lòng nhập đầy đủ chỉ số điện/nước ban đầu khi chỉnh sửa.");
      }

      const tenantPayload = {};
      if (fullName !== contract.tenant?.full_name) tenantPayload.full_name = fullName;
      if (tenant.email.trim() !== (contract.tenant?.email || "")) {
        tenantPayload.email = tenant.email.trim() || null;
      }

      const isPhoneChanged = phone !== contract.tenant?.phone;
      if (isPhoneChanged) tenantPayload.phone = phone;
     
      if (Object.keys(tenantPayload).length > 0) {
        setSubmitStep("Đang cập nhật người thuê...");
        try {
          await api.patch(`/tenants/${contract.tenant_id}`, tenantPayload);
        } catch (err) {
          const detail = err.response?.data?.detail;
          if (detail === "PHONE_UPDATE_CONFIRM_REQUIRED") {
            const isConfirmed = window.confirm(
              "⚠️ CẢNH BÁO BẢO MẬT\n\nKhách thuê này đang có hợp đồng hoạt động.\n\nBạn có CHẮC CHẮN khách thuê đã MẤT số điện thoại cũ và muốn đổi sang số mới không?"
            );
            if (isConfirmed) {
              setSubmitStep("Đang ghi đè số điện thoại mới...");
              await api.patch(`/tenants/${contract.tenant_id}`, { ...tenantPayload, force_update_phone: true });
            } else {
              setLoading(false); setSubmitStep(""); return;
            }
          } else { throw err; }
        }
      }

      // PATCH đúng nghĩa: chỉ gửi các trường thay đổi; không tác động CoTenant nếu không sửa.
      const currentContract = {
        start_date: startDate,
        monthly_rent: Number(contractForm.monthly_rent) || 0,
        service_fee: Number(contractForm.service_fee) || 0,
        cleaning_fee: Number(contractForm.cleaning_fee) || 0,
        internet_fee: Number(contractForm.internet_fee) || 0,
        deposit: Number(contractForm.deposit) || 0,
        electric_calc_method: contractForm.electric_calc_method,
        payment_day: contractForm.payment_day === "" ? (contract.payment_day ?? 5) : Number(contractForm.payment_day),
        num_tenants: Number(contractForm.num_tenants) || 1,
        num_vehicles: Number(contractForm.num_vehicles) || 0,
        temp_residence_reg: Boolean(contractForm.temp_residence_reg),
        temp_residence_start: residenceStart,
        temp_residence_expiry: residenceExpiry,
        temp_residence_dec: Boolean(contractForm.temp_residence_dec),
        notes: contractForm.notes?.trim() || null,
        end_date: endDate,
      };
      const contractPayload = {};
      const moneyFields = new Set(["monthly_rent", "service_fee", "cleaning_fee", "internet_fee", "deposit"]);
      for (const [key, value] of Object.entries(currentContract)) {
        const previous = contract[key];
        const changed = moneyFields.has(key)
          ? value !== (Number(previous) || 0)
          : key === "notes"
            ? value !== (previous?.trim() || null)
            : value !== (previous ?? (typeof value === "boolean" ? false : null));
        if (changed) contractPayload[key] = value;
      }

      // Backend PATCH đang xóa và tạo lại CoTenant nếu nhận key này.
      // So sánh các trường mà form thực sự quản lý, không so sánh id/metadata.
      const normalizeCoTenants = (items) => (items || [])
        .filter(ct => ct.full_name?.trim())
        .map(ct => ({
          full_name: ct.full_name.trim(),
          id_card_number: ct.id_card_number?.trim() || null,
          temp_residence_reg: Boolean(ct.temp_residence_reg),
          temp_residence_start: ct.temp_residence_reg ? (ct.temp_residence_start || null) : null,
          temp_residence_expiry: ct.temp_residence_reg ? (ct.temp_residence_expiry || null) : null,
          temp_residence_dec: Boolean(ct.temp_residence_dec),
        }));
      if (JSON.stringify(normalizeCoTenants(coTenantsPayload)) !==
          JSON.stringify(normalizeCoTenants(contract.co_tenants))) {
        contractPayload.co_tenants = coTenantsPayload;
      }

      if (Object.keys(contractPayload).length > 0) {
        setSubmitStep("Đang cập nhật hợp đồng...");
        await api.patch(`/contracts/${contract.id}`, contractPayload);
      }

      if (ratePayload) {
        setSubmitStep("Đang lưu đơn giá mới...");
        let repairBillId = null;
        let missingBills = [];
        if (
          ratePayload.electric_price !== undefined ||
          ratePayload.water_price !== undefined ||
          ratePayload.default_water_amount !== undefined
        ) {
          const missingBillsRes = await api.get("/bills/missing-electric-price", { params: { room_id: contract.room_id } });
          missingBills = missingBillsRes.data || [];
          if (false) { // Legacy branch intentionally disabled; selection is handled below by billing month.
            const summary = missingBills.map((bill) =>
              "#" + bill.id + " - tháng " + bill.billing_month + " - giá cũ " +
              Number(bill.electric_unit_price ?? 0).toLocaleString("vi-VN") +
              " đ/kWh - tiền điện " + Number(bill.electric_amount ?? 0).toLocaleString("vi-VN") +
              " đ - " + bill.status
            ).join("\n");
            const selected = window.prompt(
              "Chọn bill cần điều chỉnh đơn giá điện:\n" + summary +
              "\n\nNhập ID bill muốn sửa, hoặc để trống nếu chỉ cập nhật bảng giá:",
              missingBills.length === 1 ? String(missingBills[0].id) : ""
            );
            if (selected?.trim()) {
              const selectedId = Number(selected.trim());
              if (!missingBills.some((bill) => bill.id === selectedId)) {
                throw new Error("ID bill được chọn không nằm trong danh sách bill lỗi của phòng.");
              }
              repairBillId = selectedId;
            }
          }
        }
        if (missingBills.length > 0) {
          const billSummary = missingBills.map((bill, index) =>
            (index + 1) + ". Tháng " + bill.billing_month + " - giá cũ " +
            Number(bill.electric_unit_price ?? 0).toLocaleString("vi-VN") +
            " đ/kWh - tiền điện " + Number(bill.electric_amount ?? 0).toLocaleString("vi-VN") +
            " đ - nước " + Number(bill.water_unit_price ?? 0).toLocaleString("vi-VN") +
            " đ/m³ - tiền nước " + Number(bill.water_amount ?? 0).toLocaleString("vi-VN") +
            " đ - " + bill.status
          ).join("\n");
          const selectedMonth = window.prompt(
            "Chọn kỳ hóa đơn cần điều chỉnh đơn giá điện:\n" + billSummary +
            "\n\nNhập tháng muốn điều chỉnh, ví dụ 11/2026 hoặc 2026-11. Để trống nếu chỉ cập nhật bảng giá:",
            missingBills.length === 1 ? missingBills[0].billing_month : ""
          );
          if (selectedMonth?.trim()) {
            const normalizedMonth = selectedMonth.trim().replace(/^(\d{1,2})\/(\d{4})$/, (_, month, year) =>
              year + "-" + month.padStart(2, "0")
            );
            const selectedBill = missingBills.find((bill) => bill.billing_month === normalizedMonth);
            if (!selectedBill) {
              throw new Error("Không tìm thấy hóa đơn của kỳ đã chọn. Vui lòng nhập đúng tháng hiển thị trong danh sách.");
            }
            repairBillId = selectedBill.id;
          }
        }
        await api.post("/utility-rates", {
          ...ratePayload,
          ...(repairBillId ? { repair_bill_id: repairBillId } : {}),
        });
      }

      // Chỉ PUT khi Owner thực sự sửa mốc ban đầu; không chạm dữ liệu đã có Bill nếu không đổi.
      if (utilityChanged) {
        setSubmitStep("Đang cập nhật số điện/nước ban đầu...");
        await api.put(`/utility/${utilityId}`, {
          electric_old: Number(utilityForm.electric_reading),
          electric_new: Number(utilityForm.electric_reading),
          ...(isWaterMeter ? { water_old: Number(utilityForm.water_reading), water_new: Number(utilityForm.water_reading) } : {})
        });
      }

      onSaved();
    } catch (err) {
      const detail = err.response?.data?.detail;
      console.error("Không thể lưu hợp đồng:", err.response?.status, detail || err);
      if (Array.isArray(detail)) {
        setError(detail.map(item => `${item.loc?.join(".") || "Dữ liệu"}: ${item.msg}`).join(" | "));
      } else {
        setError(typeof detail === "string" ? detail : (err.message || "Có lỗi xảy ra. Vui lòng kiểm tra lại."));
      }
    } finally {
      setLoading(false);
      setSubmitStep("");
    }
  }

  if (!contract) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col">

        <div className="p-5 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-xl font-bold text-gray-800">Sửa hợp đồng</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Phòng {contract.room?.room_number} — {contract.tenant?.full_name}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-5 space-y-6">

          <Section title="Thông tin người thuê">
            <Field label="Họ tên *"><input name="full_name" value={tenant.full_name} onChange={handleTenantChange} required className={INPUT} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Số điện thoại" hint="Nhập số điện thoại mới nếu muốn đổi."><input name="phone" value={tenant.phone} onChange={handleTenantChange} required className={INPUT} /></Field>
              <Field label="Email"><input name="email" type="email" value={tenant.email} onChange={handleTenantChange} placeholder="—" className={INPUT} /></Field>
            </div>
          </Section>

          <Section title="Thông tin hợp đồng">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ngày bắt đầu" required><VNDateInput name="start_date" value={contractForm.start_date} onChange={handleContractChange} /></Field>
              <Field label="Ngày kết thúc"><VNDateInput name="end_date" value={contractForm.end_date} onChange={handleContractChange} /></Field>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tiền thuê (đ/tháng)"><FormattedNumberInput name="monthly_rent" value={contractForm.monthly_rent} onChange={handleContractChange} className={INPUT} /></Field>
              <Field label="Tiền đặt cọc (đ)"><FormattedNumberInput name="deposit" value={contractForm.deposit} onChange={handleContractChange} className={INPUT} /></Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Phí dịch vụ (đ/tháng)"><FormattedNumberInput name="service_fee" value={contractForm.service_fee} onChange={handleContractChange} placeholder="0" className={INPUT} /></Field>
              <Field label="Phí vệ sinh (đ/tháng)"><FormattedNumberInput name="cleaning_fee" value={contractForm.cleaning_fee} onChange={handleContractChange} placeholder="0" className={INPUT} /></Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Phí internet (đ/tháng)"><FormattedNumberInput name="internet_fee" value={contractForm.internet_fee} onChange={handleContractChange} placeholder="0" className={INPUT} /></Field>
              <Field label="Hạn thanh toán (Ngày)" hint="Nhập ngày khách thuê phải đóng tiền hàng tháng (VD: 5 là ngày 5 hàng tháng)"><NumericInput name="payment_day" min={1} max={31} value={contractForm.payment_day} onChange={handleContractChange} className={INPUT} /></Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Số người thuê"><NumericInput name="num_tenants" min={1} value={contractForm.num_tenants} onChange={handleContractChange} className={INPUT} /></Field>
              <Field label="Số lượng xe"><NumericInput name="num_vehicles" min={0} value={contractForm.num_vehicles} onChange={handleContractChange} className={INPUT} /></Field>
            </div>
            <div className="flex flex-col gap-3 mt-2 p-3 bg-gray-50 rounded-xl border border-gray-100">
              <p className="text-xs font-semibold text-blue-600 uppercase">Đăng ký cho người đại diện</p>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input name="temp_residence_reg" type="checkbox" checked={contractForm.temp_residence_reg} onChange={handleContractChange} className="w-4 h-4 rounded accent-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Đăng ký tạm trú</span>
                </label>
                
                <label className="flex items-center gap-3 cursor-pointer">
                  <input name="temp_residence_dec" type="checkbox" checked={contractForm.temp_residence_dec} onChange={handleContractChange} className="w-4 h-4 rounded accent-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Đăng ký lưu trú</span>
                </label>
              </div>

              {contractForm.temp_residence_reg && (
                <div className="pt-3 border-t border-gray-200 mt-2 animate-fade-in grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Ngày đăng ký tạm trú">
                    <VNDateInput name="temp_residence_start" onChange={handleContractChange} value={contractForm.temp_residence_start} />
                  </Field>
                  <Field label="Thời hạn (Đến ngày)">
                    <VNDateInput name="temp_residence_expiry" onChange={handleContractChange} value={contractForm.temp_residence_expiry} />
                  </Field>
                </div>
              )}
            </div>
            {contractForm.num_tenants > 1 && contractForm.co_tenants?.length > 0 && (
              <div className="mt-4 p-4 bg-blue-50/50 border border-blue-100 rounded-xl space-y-5 animate-fade-in">
                <h4 className="text-sm font-bold text-blue-800">Thông tin người ở cùng</h4>
                {contractForm.co_tenants.map((ct, idx) => (
                  <div key={idx} className="space-y-3 pb-4 border-b border-blue-100/60 last:border-0 last:pb-0">
                    <p className="text-xs font-semibold text-blue-600 uppercase">Người thứ {idx + 2}</p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Field label="Họ tên">
                        <input value={ct.full_name} onChange={(e) => handleCoTenantChange(idx, 'full_name', e.target.value)} placeholder="Nguyễn Văn B" className={INPUT} />
                      </Field>
                      <Field label="CCCD">
                        <input value={ct.id_card_number} onChange={(e) => handleCoTenantChange(idx, 'id_card_number', e.target.value)} placeholder="Nhập 12 số..." maxLength={12} className={INPUT} />
                      </Field>
                    </div>

                    <div className="flex flex-col gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="grid grid-cols-2 gap-3">
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={ct.temp_residence_reg || false} 
                            onChange={(e) => handleCoTenantChange(idx, 'temp_residence_reg', e.target.checked)} 
                            className="w-4 h-4 rounded accent-blue-600" 
                          />
                          <span className="text-sm font-medium text-gray-700">Đăng ký tạm trú</span>
                        </label>

                        <label className="flex items-center gap-3 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={ct.temp_residence_dec || false} 
                            onChange={(e) => handleCoTenantChange(idx, 'temp_residence_dec', e.target.checked)} 
                            className="w-4 h-4 rounded accent-blue-600" 
                          />
                          <span className="text-sm font-medium text-gray-700">Đăng ký lưu trú</span>
                        </label>
                      </div>

                      {ct.temp_residence_reg && (
                        <div className="pt-3 border-t border-gray-200 mt-2 animate-fade-in">
                          <div className="flex justify-end mb-3">
                            <button 
                              type="button"
                              onClick={() => {
                                handleCoTenantChange(idx, 'temp_residence_start', contractForm.temp_residence_start);
                                handleCoTenantChange(idx, 'temp_residence_expiry', contractForm.temp_residence_expiry);
                              }}
                              className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
                            >
                              🔄 Gắn cùng ngày với người đại diện
                            </button>
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Field label="Ngày đăng ký tạm trú">
                              <VNDateInput 
                                name={`ct_start_${idx}`} 
                                value={ct.temp_residence_start} 
                                onChange={(e) => handleCoTenantChange(idx, 'temp_residence_start', e.target.value)} 
                              />
                            </Field>
                            <Field label="Thời hạn (Đến ngày)">
                              <VNDateInput 
                                name={`ct_expiry_${idx}`} 
                                value={ct.temp_residence_expiry} 
                                onChange={(e) => handleCoTenantChange(idx, 'temp_residence_expiry', e.target.value)} 
                              />
                            </Field>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            )}
            
          </Section>

          {utilityId && (
            <Section title="Số điện / nước ban đầu">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Số điện ban đầu (kWh)"><NumericInput name="electric_reading" min={0} value={utilityForm.electric_reading} onChange={handleUtilityChange} className={INPUT} /></Field>
                {isWaterMeter && <Field label="Số nước ban đầu (m³)"><NumericInput name="water_reading" min={0} value={utilityForm.water_reading} onChange={handleUtilityChange} className={INPUT} /></Field>}
              </div>
              <p className="text-xs text-gray-400">Chỉ số này ghi nhận mốc bắt đầu của hợp đồng. Cần sửa nếu số điện/nước ban đầu bị nhập sai.</p>
            </Section>
          )}

          <Section title="Đơn giá điện / nước">
            {/* Lựa chọn phương thức tính tiền điện */}
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-2 mb-3">
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Phương thức tính tiền điện của hợp đồng
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setContractForm(f => ({ ...f, electric_calc_method: "fixed_price" }))}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition flex items-center justify-between ${
                    contractForm.electric_calc_method === "fixed_price"
                      ? "border-blue-500 bg-blue-50/70 text-blue-700 font-semibold shadow-sm"
                      : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span>⚡ Đơn giá cố định</span>
                  {contractForm.electric_calc_method === "fixed_price" && <span className="text-blue-600 text-sm">✓</span>}
                </button>

                <button
                  type="button"
                  onClick={() => setContractForm(f => ({ ...f, electric_calc_method: "split_ratio" }))}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition flex items-center justify-between ${
                    contractForm.electric_calc_method === "split_ratio"
                      ? "border-blue-500 bg-blue-50/70 text-blue-700 font-semibold shadow-sm"
                      : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span>📊 Chia theo bill tổng</span>
                  {contractForm.electric_calc_method === "split_ratio" && <span className="text-blue-600 text-sm">✓</span>}
                </button>
              </div>

              {contractForm.electric_calc_method === "split_ratio" && (
                <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200/60 mt-1">
                  ℹ️ Hợp đồng này tính điện theo tỉ lệ chia hóa đơn tổng của EVN khi xuất bill hàng tháng.
                </p>
              )}
            </div>

            {/* Checkbox cập nhật đơn giá mới */}
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                name="updateRate"
                type="checkbox"
                checked={rateForm.updateRate}
                onChange={handleRateChange}
                className="w-4 h-4 rounded accent-blue-600"
              />
              <span className="text-sm text-gray-700 font-medium">Cập nhật đơn giá mới</span>
            </label>

            {rateForm.updateRate && (
              <div className="space-y-3 pl-1 mt-3">
                <p className="text-xs text-gray-400">
                  Giá cũ vẫn được giữ lại để đối chiếu lịch sử. Giá mới sẽ áp dụng từ ngày hiệu lực trở đi.
                </p>
                <Field label="Ngày hiệu lực" hint="Ngày bắt đầu áp dụng đơn giá mới">
                  <VNDateInput name="effective_from" value={rateForm.effective_from} onChange={handleRateChange} className={INPUT} />
                </Field>

                {contractForm.electric_calc_method === "fixed_price" && (
                  <Field label="Giá điện mới (đ/kWh)">
                    <FormattedNumberInput
                      name="electric_price"
                      value={rateForm.electric_price}
                      onChange={handleRateChange}
                      placeholder="vd: 3,500"
                      className={INPUT}
                    />
                  </Field>
                )}

                {isWaterMeter ? (
                  <Field label="Giá nước mới (đ/m³)">
                    <FormattedNumberInput
                      name="water_price"
                      value={rateForm.water_price}
                      onChange={handleRateChange}
                      placeholder="vd: 15,000"
                      className={INPUT}
                    />
                  </Field>
                ) : (
                  <Field label="Tiền nước cố định mới (đ/tháng)">
                    <FormattedNumberInput
                      name="default_water_amount"
                      value={rateForm.default_water_amount}
                      onChange={handleRateChange}
                      placeholder="vd: 20,000"
                      className={INPUT}
                    />
                  </Field>
                )}
              </div>
            )}
          </Section>

          <Section title="Ghi chú">
            <Field label="Ghi chú hợp đồng / Nội thất" hint="Ghi chú lại tình trạng nội thất hoặc các thoả thuận riêng...">
              <textarea 
                name="notes" 
                value={contractForm.notes} 
                onChange={handleContractChange} 
                placeholder="VD: Khách không lấy nệm, xin nợ cọc 1 tuần..." 
                rows={4} 
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white resize-y" 
              />
            </Field>
          </Section>

          {error && <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl">{error}</p>}
        </form>

        <div className="p-5 border-t border-gray-100 flex-shrink-0 flex gap-3">
          <button type="button" onClick={onClose} disabled={loading} className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition">Huỷ</button>
          <button disabled={loading} onClick={(e) => { e.currentTarget.closest(".fixed").querySelector("form").requestSubmit(); }} className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl text-sm font-medium transition">{loading ? (submitStep || "Đang lưu...") : "Lưu thay đổi"}</button>
        </div>
      </div>
    </div>
  );
}
