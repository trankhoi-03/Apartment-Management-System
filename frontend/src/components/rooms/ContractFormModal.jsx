import { useState, useEffect, useRef } from "react";
import api from "../../api/axios";
import { getDownloadFilename } from "../../utils/download";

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

function Field({ label, required, hint, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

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

// Decimal từ PostgreSQL có thể được serialize thành chuỗi "4000.00".
// FormattedNumberInput hiện chỉ hỗ trợ số VND nguyên, nên chuẩn hóa trước.
// eslint-disable-next-line react-refresh/only-export-components
export function normalizeHousePrice(value) {
  if (value === null || value === undefined || value === "") return "";
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? String(Math.round(numeric)) : "";
}

export function FormattedNumberInput({ name, value, onChange, placeholder, required, className }) {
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

const INPUT = `w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm
               focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white`;

const getLocalDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const optionalDate = (value) => value?.trim() || null;

const isValidDate = (value) => {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 && parsed.getDate() === day;
};

// eslint-disable-next-line no-unused-vars
const INIT = (room) => ({
  full_name: "", phone: "", email: "", id_card_number: "",
  start_date: "", end_date: "",
  monthly_rent: "", service_fee: "", cleaning_fee: "", internet_fee: "", deposit: "",
  payment_day: 5, num_tenants: 1, num_vehicles: 0, 
  temp_residence_reg: false, temp_residence_start: "", temp_residence_expiry: "", temp_residence_dec: false, co_tenants: [],
  electric_calc_method: "fixed_price", electric_price: "", water_price: "", default_water_amount: "",
  electric_reading: "", water_reading: "",
  notes: "",
});

export default function ContractFormModal({ room, onClose, onSaved }) {
  const [form, setForm]         = useState(() => INIT(room));
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [phoneError, setPhoneError] = useState("");
  const phoneInputRef = useRef(null);
  const [submitStep, setSubmitStep] = useState("");

  const [loadingUtility, setLoadingUtility] = useState(false);
  const [houseDefaults, setHouseDefaults] = useState(null);
  const [priceLoading, setPriceLoading] = useState(true);
  const [priceLoadError, setPriceLoadError] = useState("");
  const manuallyEditedPrices = useRef(new Set());

  useEffect(() => {
    // Nếu số người thuê > 1 thì tính số người ở cùng (VD: 3 người thuê => 2 người ở cùng)
    const extraTenants = Math.max(0, (Number(form.num_tenants) || 1) - 1);
    
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(prev => {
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
          temp_residence_dec: false,
        });
      }
      if (newCoTenants.length > extraTenants) {
        newCoTenants.length = extraTenants;
      }
      return { ...prev, co_tenants: newCoTenants };
    });
  }, [form.num_tenants]);

  function handleCoTenantChange(index, field, value) {
    setForm(prev => {
      const newCoTenants = [...prev.co_tenants];
      newCoTenants[index] = { ...newCoTenants[index], [field]: value };
      return { ...prev, co_tenants: newCoTenants };
    });
  }

  useEffect(() => {
    let isMounted = true; 
    const fetchUtilityData = () => {
      setLoadingUtility(true);
      api.get(`/utility?room_id=${room.id}`)
        .then((res) => {
          if (!isMounted) return;
          if (res.data && res.data.length > 0) {
            const latestUtility = res.data.sort((a, b) => b.billing_month.localeCompare(a.billing_month))[0];
            setForm((prev) => ({ ...prev, electric_reading: latestUtility.electric_new, water_reading: latestUtility.water_new }));
          } else {
            setForm((prev) => ({ ...prev, electric_reading: 0, water_reading: 0 }));
          }
        })
        .catch(() => { if (isMounted) console.error("Không thể tải lịch sử điện nước"); })
        .finally(() => { if (isMounted) setLoadingUtility(false); });
    };

    if (room?.id) fetchUtilityData();
    return () => { isMounted = false; };
  }, [room?.id]); 

  // Tải cả lịch sử giá phòng lẫn giá mặc định nhà, không sửa dữ liệu server.
  useEffect(() => {
    if (!room?.id || !room?.house_id) return;
    let active = true;
    Promise.all([
      api.get(`/utility-rates?room_id=${room.id}`),
      api.get("/houses"),
    // eslint-disable-next-line no-unused-vars
    ]).then(([ratesRes, housesRes]) => {
      if (!active) return;
      const house = housesRes.data.find((item) => Number(item.id) === Number(room.house_id));
      setHouseDefaults(house || {});
      setPriceLoadError("");
    }).catch(() => {
      if (active) setPriceLoadError("Không tải được lịch sử giá phòng hoặc giá mặc định nhà. Vui lòng mở lại form.");
    }).finally(() => { if (active) setPriceLoading(false); });
    return () => { active = false; };
  }, [room?.id, room?.house_id]);

  // House chỉ cung cấp giá gợi ý khi tạo hợp đồng mới.
  // Không lấy giá UtilityRate cũ làm giá mặc định; lịch sử UtilityRate
  // vẫn được dùng riêng trong bước kiểm tra trùng trước khi lưu.
  // Không ghi đè các giá Owner đã trực tiếp nhập trong form.
  useEffect(() => {
    if (houseDefaults === null) return;
    const defaults = {
      electric_price: houseDefaults.electric_unit_price,
      water_price: houseDefaults.water_unit_price,
      default_water_amount: houseDefaults.water_fixed_fee,
    };
    setForm((prev) => {
      const next = { ...prev };
      for (const [key, value] of Object.entries(defaults)) {
        if (!manuallyEditedPrices.current.has(key)) next[key] = normalizeHousePrice(value);
      }
      return next;
    });
  }, [houseDefaults]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    if (["electric_price", "water_price", "default_water_amount"].includes(name)) {
      manuallyEditedPrices.current.add(name);
    }
    if (name === "phone") { setPhoneError(""); setError(""); }
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setPhoneError("");
    const phone = form.phone.trim();
    if (!/^(0|\+84)[35789]\d{8}$/.test(phone)) {
      setPhoneError("Số điện thoại không hợp lệ. Dùng 10 chữ số bắt đầu 03/05/07/08/09 hoặc dạng +84 tương ứng.");
      phoneInputRef.current?.focus();
      return;
    }
    setLoading(true);

    try {
      const contractStartDate = optionalDate(form.start_date) || getLocalDate();
      const dateFields = [
        ["Ngày bắt đầu hợp đồng", contractStartDate],
        ["Ngày kết thúc hợp đồng", form.end_date],
        ["Ngày đăng ký tạm trú", form.temp_residence_reg ? form.temp_residence_start : ""],
        ["Ngày hết hạn tạm trú", form.temp_residence_reg ? form.temp_residence_expiry : ""],
        ...form.co_tenants.flatMap((ct, idx) => ct.temp_residence_reg ? [
          [`Ngày tạm trú người thứ ${idx + 2}`, ct.temp_residence_start],
          [`Ngày hết hạn người thứ ${idx + 2}`, ct.temp_residence_expiry],
        ] : []),
      ];
      const invalidDate = dateFields.find(([, value]) => !isValidDate(value));
      if (invalidDate) {
        setError(`${invalidDate[0]} không hợp lệ. Vui lòng nhập đúng định dạng dd/mm/yyyy hoặc để trống.`);
        return;
      }
      if (form.end_date && form.end_date <= contractStartDate) {
        setError("Ngày kết thúc hợp đồng phải sau ngày bắt đầu.");
        return;
      }

      // Preflight trước khi tạo Tenant/Contract: tránh tạo dở dang vì giá/chỉ số trùng.
      if (priceLoading || priceLoadError) {
        setError(priceLoadError || "Đang tải lịch sử đơn giá. Vui lòng thử lại sau.");
        return;
      }
      setSubmitStep("Đang kiểm tra đơn giá và chỉ số hiện có...");
      const [ratesRes, readingsRes] = await Promise.all([
        api.get(`/utility-rates?room_id=${room.id}`),
        api.get(`/utility?room_id=${room.id}`),
      ]);
      const rates = ratesRes.data;
      const readings = readingsRes.data;
      const selectedElectricPrice = form.electric_calc_method === "fixed_price"
        ? (Number(form.electric_price) || 0) : 0;
      const intendedRate = {
        room_id: room.id,
        electric_price: selectedElectricPrice,
        water_price: room.is_water_meter ? (Number(form.water_price) || 0) : 0,
        default_water_amount: room.is_water_meter ? null : (Number(form.default_water_amount) || 0),
        effective_from: contractStartDate,
      };
      const sameMoney = (a, b) => Number(a ?? 0) === Number(b ?? 0);
      const sameRate = (a) =>
        sameMoney(a.electric_price, intendedRate.electric_price) &&
        sameMoney(a.water_price, intendedRate.water_price) &&
        sameMoney(a.default_water_amount, intendedRate.default_water_amount);
      const sameDayRate = rates.find((r) => r.effective_from === contractStartDate);
      if (sameDayRate && !sameRate(sameDayRate)) {
        setError("Phòng đã có đơn giá khác vào đúng ngày bắt đầu hợp đồng. Không thể ghi đè; hãy chọn ngày khác hoặc xử lý lịch sử đơn giá trước khi tạo hợp đồng.");
        return;
      }
      const currentRate = [...rates]
        .filter((r) => r.effective_from <= contractStartDate)
        .sort((a, b) => b.effective_from.localeCompare(a.effective_from) || b.id - a.id)[0];
      const shouldCreateRate = !sameDayRate && (!currentRate || !sameRate(currentRate));
      const startMonth = contractStartDate.slice(0, 7);
      const sameMonthReading = readings.find((r) => r.billing_month === startMonth);
      if (sameMonthReading && (
        !sameMoney(sameMonthReading.electric_new, form.electric_reading) ||
        (room.is_water_meter && !sameMoney(sameMonthReading.water_new, form.water_reading))
      )) {
        setError(`Tháng ${startMonth} đã có chỉ số điện/nước của phòng và khác số ban đầu bạn nhập. Hãy kiểm tra lại lịch sử chỉ số trước khi tạo hợp đồng.`);
        return;
      }
      // Nếu tháng đã có reading phù hợp, giữ nguyên; không POST trùng.
      // Nếu giá đang áp dụng giống giá xác nhận, không POST thêm UtilityRate.

      setSubmitStep("Đang kiểm tra thông tin người thuê...");
      // Dữ liệu lịch sử sai có thể làm GET /contracts thất bại.
      // Kiểm tra room trước khi POST để tránh tạo thêm hợp đồng active.
      const existingContractsRes = await api.get("/contracts");
      if (existingContractsRes.data.some(c => Number(c.room_id) === Number(room.id) && c.status === "active")) {
        setError("Phòng đã có hợp đồng đang hiệu lực. Vui lòng mở hợp đồng hiện tại để chỉnh sửa, không tạo lại.");
        return;
      }
      const existingTenantsRes = await api.get("/tenants");
      const existingTenant = existingTenantsRes.data.find(
        (t) => t.phone === phone || (form.id_card_number && t.id_card_number === form.id_card_number)
      );

      let tenantId;
      if (existingTenant) {
        tenantId = existingTenant.id;
        setSubmitStep("Đang cập nhật thông tin khách cũ...");
        await api.patch(`/tenants/${tenantId}`, {
          full_name: form.full_name,
          ...(form.email && { email: form.email }),
          ...(form.id_card_number && { id_card_number: form.id_card_number }),
        });
      } else {
        setSubmitStep("Đang tạo người thuê mới...");
        const newTenantRes = await api.post("/tenants", {
          full_name: form.full_name,
          phone,
          ...(form.email && { email: form.email }),
          ...(form.id_card_number && { id_card_number: form.id_card_number }),
        });
        tenantId = newTenantRes.data.id;
      }
      
      setSubmitStep("Đang tạo hợp đồng...");
      const contractRes = await api.post("/contracts", {
        room_id:            room.id,
        tenant_id:          tenantId,
        start_date:         contractStartDate,
        monthly_rent:       Number(form.monthly_rent) || 0,
        service_fee:        form.service_fee ? Number(form.service_fee) : 0,
        cleaning_fee:       form.cleaning_fee ? Number(form.cleaning_fee) : 0,
        internet_fee:       form.internet_fee ? Number(form.internet_fee) : 0,
        deposit:            form.deposit ? Number(form.deposit) : 0,
        electric_calc_method: form.electric_calc_method,
        num_tenants:        Number(form.num_tenants) || 1,
        num_vehicles:       Number(form.num_vehicles) || 0,
        payment_day:        form.payment_day === "" ? 5 : Number(form.payment_day),
        temp_residence_reg: form.temp_residence_reg,
        temp_residence_start: form.temp_residence_reg ? optionalDate(form.temp_residence_start) : null,
        temp_residence_expiry: form.temp_residence_reg ? optionalDate(form.temp_residence_expiry) : null,
        temp_residence_dec: form.temp_residence_dec, 
        co_tenants:         form.co_tenants
                              .filter(ct => ct.full_name.trim() !== "")
                              .map(ct => ({
                                full_name: ct.full_name,
                                id_card_number: ct.id_card_number?.trim() || null,
                                temp_residence_reg: ct.temp_residence_reg || false,
                                temp_residence_start: (ct.temp_residence_reg && ct.temp_residence_start) ? ct.temp_residence_start : null,
                                temp_residence_expiry: (ct.temp_residence_reg && ct.temp_residence_expiry) ? ct.temp_residence_expiry : null,
                                temp_residence_dec: ct.temp_residence_dec || false,
                              })),
        notes:              form.notes, 
        ...(form.end_date && { end_date: form.end_date }),
      });

      const newContractId = contractRes.data.id;

      if (shouldCreateRate) {
        setSubmitStep("Đang lưu đơn giá điện/nước...");
        await api.post("/utility-rates", intendedRate);
      }

      if (!sameMonthReading) {
        setSubmitStep("Đang lưu số điện/nước ban đầu...");
        await api.post("/utility", {
          room_id: room.id,
          billing_month: startMonth,
          electric_old: Number(form.electric_reading),
          electric_new: Number(form.electric_reading),
          water_old: room.is_water_meter ? Number(form.water_reading) : 0,
          water_new: room.is_water_meter ? Number(form.water_reading) : 0,
        });
      }

      if (confirm("Tạo hợp đồng thành công! Bạn có muốn tải bản Word về máy để in không?")) {
        setSubmitStep("Đang tải file hợp đồng Word...");
        try {
          const exportParams = {
            electric_price: form.electric_price || 0,
            water_price: room.is_water_meter ? form.water_price : (form.default_water_amount || 0),
            electric_reading: form.electric_reading || 0,
            water_reading: room.is_water_meter ? form.water_reading : 0
          };
          const fileRes = await api.get(`/contracts/${newContractId}/export-word`, { params: exportParams, responseType: "blob" });
          const fileName = getDownloadFilename(
            fileRes.headers["content-disposition"],
            `Hợp Đồng Phòng ${room.room_number}.docx`
          );
          const url = window.URL.createObjectURL(new Blob([fileRes.data]));
          const link = document.createElement("a");
          link.href = url;
          link.setAttribute("download", fileName);
          document.body.appendChild(link); link.click(); link.parentNode.removeChild(link);
        } catch {
          alert("Không thể tải file hợp đồng. Bạn có thể xuất lại sau ở mục Quản lý phòng.");
        }
      }

      onSaved();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail) && detail.some(item => item.loc?.includes("phone"))) {
        setPhoneError("Số điện thoại không đúng định dạng Việt Nam.");
        phoneInputRef.current?.focus();
      }
      const validationMessage = Array.isArray(detail)
        ? detail.map(item => `${item.loc?.slice(1).join(".") || "Dữ liệu"}: ${item.msg}`).join("; ")
        : null;
      setError(typeof detail === "string" ? detail : (validationMessage || "Có lỗi xảy ra. Vui lòng kiểm tra lại thông tin."));
    } finally {
      setLoading(false);
      setSubmitStep("");
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">

        <div className="p-5 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-xl font-bold text-gray-800">Thêm hợp đồng</h2>
          <p className="text-sm text-gray-500 mt-0.5">Phòng {room?.room_number}</p>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-5 space-y-6">

          {/* 1. Thông tin người thuê */}
          <Section title="Thông tin người thuê">
            <Field label="Họ tên" required>
              <input name="full_name" value={form.full_name} onChange={handleChange} required placeholder="Nguyễn Văn A" className={INPUT} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Số điện thoại" required>
                <input ref={phoneInputRef} name="phone" type="tel" inputMode="tel" value={form.phone} onChange={handleChange} required placeholder="0912345678" aria-invalid={Boolean(phoneError)} className={`${INPUT} ${phoneError ? "border-red-500 focus:ring-red-500" : ""}`} />
                {phoneError && <p role="alert" className="mt-1 text-xs text-red-600">{phoneError}</p>}
              </Field>
              <Field label="Email" hint="Dùng để nhận bill hàng tháng">
                <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="example@gmail.com" className={INPUT} />
              </Field>
            </div>

            <Field 
              label="Căn cước công dân (CCCD)" 
              hint="Bắt buộc nhập chính xác. Thông tin này được bảo mật mã hóa và chỉ dùng để tạo file hợp đồng."
            >
              <input name="id_card_number" value={form.id_card_number} onChange={handleChange} placeholder="Nhập 12 số CCCD..." maxLength={12} className={INPUT} />
            </Field>
          </Section>

          {/* 2. Thông tin hợp đồng */}
          <Section title="Thông tin hợp đồng">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ngày bắt đầu" hint="Để trống sẽ lấy ngày tạo hợp đồng"><VNDateInput name="start_date" value={form.start_date} onChange={handleChange} /></Field>
              <Field label="Ngày kết thúc"><VNDateInput name="end_date" value={form.end_date} onChange={handleChange} /></Field>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tiền thuê (đ/tháng)" hint="Để trống sẽ lưu 0đ; có thể cập nhật sau">
                <FormattedNumberInput name="monthly_rent" value={form.monthly_rent} onChange={handleChange} className={INPUT} />
              </Field>
              <Field label="Tiền đặt cọc (đ)">
                <FormattedNumberInput name="deposit" value={form.deposit} onChange={handleChange} placeholder="0" className={INPUT} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Phí dịch vụ (đ/tháng)">
                <FormattedNumberInput name="service_fee" value={form.service_fee} onChange={handleChange} placeholder="0" className={INPUT} />
              </Field>
              <Field label="Phí vệ sinh (đ/tháng)">
                <FormattedNumberInput name="cleaning_fee" value={form.cleaning_fee} onChange={handleChange} placeholder="0" className={INPUT} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Phí internet (đ/tháng)">
                <FormattedNumberInput name="internet_fee" value={form.internet_fee} onChange={handleChange} placeholder="0" className={INPUT} />
              </Field>
              <Field label="Hạn thanh toán (Ngày)" hint="Nhập ngày khách thuê phải đóng tiền hàng tháng (VD: 5 là ngày 5 hàng tháng)">
                <NumericInput name="payment_day" min={1} max={31} value={form.payment_day} onChange={handleChange} className={INPUT} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Số người thuê"><NumericInput name="num_tenants" min={1} value={form.num_tenants} onChange={handleChange} className={INPUT} /></Field>
              <Field label="Số lượng xe"><NumericInput name="num_vehicles" min={0} value={form.num_vehicles} onChange={handleChange} className={INPUT} /></Field>
            </div>

            <div className="flex flex-col gap-3 mt-2 p-3 bg-gray-50 rounded-xl border border-gray-100">
              <p className="text-xs font-semibold text-blue-600 uppercase">Đăng ký cho người đại diện</p>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input name="temp_residence_reg" type="checkbox" checked={form.temp_residence_reg} onChange={handleChange} className="w-4 h-4 rounded accent-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Đăng ký tạm trú</span>
                </label>
                
                <label className="flex items-center gap-3 cursor-pointer">
                  <input name="temp_residence_dec" type="checkbox" checked={form.temp_residence_dec} onChange={handleChange} className="w-4 h-4 rounded accent-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Đăng ký lưu trú</span>
                </label>
              </div>

              {form.temp_residence_reg && (
                <div className="pt-3 border-t border-gray-200 mt-2 animate-fade-in grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Ngày đăng ký tạm trú">
                    <VNDateInput name="temp_residence_start" onChange={handleChange} value={form.temp_residence_start} />
                  </Field>
                  <Field label="Thời hạn (Đến ngày)">
                    <VNDateInput name="temp_residence_expiry" onChange={handleChange} value={form.temp_residence_expiry} />
                  </Field>
                </div>
              )}
            </div>

            {form.num_tenants > 1 && form.co_tenants?.length > 0 && (
              <div className="mt-4 p-4 bg-blue-50/50 border border-blue-100 rounded-xl space-y-5 animate-fade-in">
                <h4 className="text-sm font-bold text-blue-800">Thông tin người ở cùng</h4>
                {form.co_tenants.map((ct, idx) => (
                  <div key={idx} className="space-y-3 pb-4 border-b border-blue-100/60 last:border-0 last:pb-0">
                    <p className="text-xs font-semibold text-blue-600 uppercase">Người thứ {idx + 2}</p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Field label="Họ tên" hint="Có thể bổ sung người ở cùng sau">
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
                                handleCoTenantChange(idx, 'temp_residence_start', form.temp_residence_start);
                                handleCoTenantChange(idx, 'temp_residence_expiry', form.temp_residence_expiry);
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

          {/* 3. Đơn giá điện/nước */}
          <Section title="Đơn giá điện / nước">
            {priceLoading && <p className="text-xs text-blue-600">Đang tải đơn giá mặc định của nhà và lịch sử giá phòng...</p>}
            {priceLoadError && <p className="text-xs text-red-600" role="alert">{priceLoadError}</p>}
            {/* Lựa chọn cách tính tiền điện */}
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-2">
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Phương thức tính tiền điện
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, electric_calc_method: "fixed_price" }))}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition flex items-center justify-between ${
                    form.electric_calc_method === "fixed_price"
                      ? "border-blue-500 bg-blue-50/70 text-blue-700 font-semibold shadow-sm"
                      : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span>⚡ Đơn giá cố định</span>
                  {form.electric_calc_method === "fixed_price" && <span className="text-blue-600 text-sm">✓</span>}
                </button>

                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, electric_calc_method: "split_ratio" }))}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition flex items-center justify-between ${
                    form.electric_calc_method === "split_ratio"
                      ? "border-blue-500 bg-blue-50/70 text-blue-700 font-semibold shadow-sm"
                      : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span>📊 Chia theo hóa đơn tổng</span>
                  {form.electric_calc_method === "split_ratio" && <span className="text-blue-600 text-sm">✓</span>}
                </button>
              </div>

              {form.electric_calc_method === "split_ratio" && (
                <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200/60 mt-2">
                  ℹ️ Tiền điện hàng tháng = <b>(Số điện phòng / Tổng số điện cả nhà) × Tổng tiền hóa đơn</b>. Bạn sẽ nhập thông tin hóa đơn tổng khi xuất hóa đơn hàng tháng.
                </p>
              )}
            </div>

            {/* Các ô nhập đơn giá */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              {form.electric_calc_method === "fixed_price" ? (
                <Field label="Giá điện (đ/kWh)">
                  <FormattedNumberInput
                    name="electric_price"
                    value={form.electric_price}
                    onChange={handleChange}
                    placeholder="vd: 3,500"
                    className={INPUT}
                  />
                </Field>
              ) : (
                <Field label="Giá điện" hint="Tính theo tỉ lệ hóa đơn tổng">
                  <input
                    disabled
                    value="Theo hóa đơn EVN"
                    className={`${INPUT} bg-gray-100 text-gray-500 italic cursor-not-allowed`}
                  />
                </Field>
              )}

              {room?.is_water_meter ? (
                <Field label="Giá nước (đ/m³)">
                  <FormattedNumberInput
                    name="water_price"
                    value={form.water_price}
                    onChange={handleChange}
                    placeholder="vd: 15,000"
                    className={INPUT}
                  />
                </Field>
              ) : (
                <Field label="Tiền nước cố định (đ/tháng)" hint="Phòng không có đồng hồ">
                  <FormattedNumberInput
                    name="default_water_amount"
                    value={form.default_water_amount}
                    onChange={handleChange}
                    placeholder="vd: 20,000"
                    className={INPUT}
                  />
                </Field>
              )}
            </div>
          </Section>

          {/* 4. Số điện/nước ban đầu */}
          <Section title="Số điện / nước ban đầu">
            <Field label={<>Số điện ban đầu {loadingUtility && <span className="ml-2 text-blue-500 font-normal">(Đang tải...)</span>}</>} hint="Số chốt tự động điền, có thể chỉnh sửa">
              <NumericInput name="electric_reading" min={0} value={form.electric_reading} onChange={handleChange} className={INPUT} />
            </Field>
            {room?.is_water_meter && (
              <Field label={<>Số nước ban đầu {loadingUtility && <span className="ml-2 text-blue-500 font-normal">(Đang tải...)</span>}</>} hint="Số chốt tự động điền, có thể chỉnh sửa">
                <NumericInput name="water_reading" min={0} value={form.water_reading} onChange={handleChange} className={INPUT} />
              </Field>
            )}
          </Section>

          {/* 5. Ghi chú */}
          <Section title="Ghi chú">
            <Field label="Ghi chú hợp đồng / Nội thất" hint="Ghi chú lại tình trạng nội thất hoặc các thoả thuận riêng...">
              <textarea name="notes" value={form.notes} onChange={handleChange} placeholder="VD: Khách không lấy nệm..." rows={4} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white resize-y" />
            </Field>
          </Section>

          {error && <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl">{error}</p>}
        </form>

        <div className="p-5 border-t border-gray-100 flex-shrink-0 flex gap-3">
          <button type="button" onClick={onClose} disabled={loading} className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition">Huỷ</button>
          <button disabled={loading || priceLoading || Boolean(priceLoadError)} onClick={(e) => { e.currentTarget.closest(".fixed").querySelector("form").requestSubmit(); }} className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl text-sm font-medium transition">{loading ? (submitStep || "Đang xử lý...") : "Tạo hợp đồng"}</button>
        </div>
      </div>
    </div>
  );
}
