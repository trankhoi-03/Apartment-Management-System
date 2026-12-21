import { useMemo, useRef, useState } from "react";
import MonthlyExpenseFields from "./MonthlyExpenseFields";
import FormModal from "../FormModal";
import { FormattedNumberInput } from "../rooms/ContractFormModal";
import VietnameseMonthPicker from "../VietnameseMonthPicker";
import api from "../../api/axios";
import { sortHousesByName } from "../../utils/sortHousesByName";
import TransactionDateInput, { parseTransactionDate } from "./TransactionDateInput";

const initialForm = () => ({
  direction: "expense",
  frequency: "recurring",
  date: new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date()),
  amount: "",
  description: "",
  houseId: "",
  scope: "house",
  roomId: "",
});

const fieldClass = "w-full border border-slate-300 bg-white rounded-lg px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500";
const labelClass = "block text-sm font-medium text-slate-700 mb-1.5";

export default function TransactionFormModal({ houses, rooms, loading, onClose, onSaved, record }) {
  const [form, setForm] = useState(() => record ? ({
    direction: record.direction, frequency: record.frequency,
    date: record.transaction_date.split("-").reverse().join("/"), amount: String(record.amount),
    description: record.description, houseId: String(record.house_id),
    quantity: record.quantity == null ? "" : String(record.quantity),
    scope: record.room_id == null ? "house" : "room",
    roomId: record.room_id == null ? "" : String(record.room_id),
  }) : initialForm());
  const monthlyExpenseRef = useRef(null);
  const [accountingMonth, setAccountingMonth] = useState(() => record?.accounting_month || "");
  const category = record?.expense_category;
  const quantityUnit = { electricity: "kWh", water: "m³" }[category];
  const monthlyExpense = !record && form.direction === "expense" && form.frequency === "recurring";
  const transactionDate = parseTransactionDate(form.date);
  const dateLabel = "Ngày bắt đầu";
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const availableRooms = useMemo(
    () => rooms.filter(room => String(room.house_id) === form.houseId),
    [rooms, form.houseId]
  );

  const update = (key, value) => {
    setError("");
    setForm(prev => ({
      ...prev,
      [key]: value,
      ...(key === "houseId" ? { roomId: "" } : {}),
      ...(key === "scope" && value === "house" ? { roomId: "" } : {}),
    }));
  };

  const submitDisabled = saving || loading || !form.houseId;

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitDisabled) return;
    if (!transactionDate) {
      setError("Vui lòng nhập ngày bắt đầu hợp lệ.");
      return;
    }
    if (monthlyExpense) {
      let lines;
      try {
        lines = monthlyExpenseRef.current.getLines();
      } catch (validationError) {
        setError(validationError.message);
        return;
      }
      setSaving(true); setError("");
      try {
        await api.post("/transactions/monthly-expenses", {
          house_id: Number(form.houseId), transaction_date: transactionDate, lines,
        });
        onSaved?.();
      } catch (err) {
        setError(typeof err.response?.data?.detail === "string" ? err.response.data.detail : "Không thể tạo các khoản chi. Vui lòng kiểm tra dữ liệu.");
      } finally { setSaving(false); }
      return;
    }
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || (!category && !Number.isSafeInteger(amount)) || amount <= 0 || (category && amount > 9999999999.99)) {
      setError("Vui lòng nhập số tiền hợp lệ."); return;
    }
    if (!form.description.trim() || !form.houseId || (form.scope === "room" && !form.roomId)) {
      setError("Vui lòng điền nội dung và chọn đầy đủ nhà/phòng áp dụng."); return;
    }
    if (quantityUnit && (form.quantity === "" || !Number.isFinite(Number(form.quantity)) || Number(form.quantity) > 99999999.99)) {
      setError("Vui lòng nhập tổng sản lượng.");
      return;
    }
    const payload = {
      direction: form.direction, frequency: form.frequency,
      transaction_date: transactionDate, amount, description: form.description.trim(),
      house_id: Number(form.houseId),
      room_id: form.scope === "room" ? Number(form.roomId) : null,
      ...(category ? { expense_category: category, quantity: quantityUnit ? form.quantity : null } : {}),
      ...(record?.status === "completed" && accountingMonth ? { accounting_month: accountingMonth } : {}),
    };
    setSaving(true); setError("");
    try {
      if (record) await api.put(`/transactions/${record.id}`, payload);
      else await api.post("/transactions", payload);
      onSaved?.();
    } catch (err) {
      setError(typeof err.response?.data?.detail === "string" ? err.response.data.detail : "Không thể lưu giao dịch. Vui lòng kiểm tra lại dữ liệu.");
    } finally { setSaving(false); }
  }

  return (
    <FormModal
      title={record ? "Sửa giao dịch" : "Thêm giao dịch"}
      subtitle="Khai báo khoản thu hoặc khoản chi của nhà trọ"
      onClose={onClose}
      onSubmit={handleSubmit}
      closeDisabled={saving}
      submitLabel={saving ? "Đang lưu..." : record ? "Lưu thay đổi" : "Tạo giao dịch"}
      submitDisabled={submitDisabled}
    >
      <fieldset disabled={saving} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label><span className={labelClass}>Loại thu / chi <span className="text-red-500">*</span></span>
          <select className={fieldClass} disabled={Boolean(category)} value={form.direction} onChange={e => update("direction", e.target.value)}><option value="income">Thu</option><option value="expense">Chi</option></select>
        </label>
        <label><span className={labelClass}>Hình thức giao dịch <span className="text-red-500">*</span></span>
          <select className={fieldClass} disabled={Boolean(category)} value={form.frequency} onChange={e => update("frequency", e.target.value)}><option value="recurring">Giao dịch hàng tháng</option><option value="one_time">Giao dịch một lần</option></select>
        </label>
      </fieldset>
      <label className="block"><span className={labelClass}>Nhà trọ <span className="text-red-500">*</span></span>
        <select className={fieldClass} required disabled={saving || loading || houses.length === 0} value={form.houseId} onChange={e => update("houseId", e.target.value)}>
          <option value="">{loading ? "Đang tải..." : houses.length ? "Chọn nhà trọ" : "Không có nhà trọ"}</option>
          {sortHousesByName(houses).map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
      </label>
      {form.houseId && <fieldset disabled={saving} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="transaction-date" className={labelClass}>{dateLabel} <span className="text-red-500">*</span></label>
            <TransactionDateInput id="transaction-date" label={dateLabel} className={fieldClass} required value={form.date} isoDate={transactionDate} onChange={(value) => update("date", value)} />
          </div>
          {record?.status === "completed" && <div>
            <label htmlFor="edit-accounting-month" className={labelClass}>Tháng ghi nhận trên Tài chính</label>
            <VietnameseMonthPicker id="edit-accounting-month" value={accountingMonth || transactionDate.slice(0, 7) || record.transaction_date.slice(0, 7)} onChange={setAccountingMonth} className={fieldClass} />
          </div>}
        </div>
        {monthlyExpense ? <MonthlyExpenseFields key={form.houseId} submitRef={monthlyExpenseRef} fieldClass={fieldClass} labelClass={labelClass} saving={saving} /> : <>
          <div className="grid grid-cols-3 items-start gap-2 text-xs font-medium text-slate-600">
            <label className={quantityUnit ? "min-w-0" : "col-span-2 min-w-0"}>
              <span className="mb-2 block">Nội dung</span>
              <input type="text" maxLength={250} className={fieldClass} placeholder="VD: Phí vệ sinh" required value={form.description} onChange={e => update("description", e.target.value)} />
            </label>
            {quantityUnit && <label className="min-w-0">
              <span className="mb-2 block">Số lượng ({quantityUnit})</span>
              <FormattedNumberInput decimal required className={fieldClass} value={form.quantity} onChange={event => update("quantity", event.target.value)} />
            </label>}
            <label className="min-w-0">
              <span className="mb-2 block">Số tiền (đ)</span>
              <FormattedNumberInput decimal className={fieldClass} required value={form.amount} onChange={e => update("amount", e.target.value)} />
            </label>
          </div>
          {category ? <div><span className={labelClass}>Phạm vi áp dụng</span><p className="text-sm text-slate-700">Toàn nhà</p></div> : <fieldset><legend className={labelClass}>Phạm vi áp dụng <span className="text-red-500">*</span></legend>
            <div className="flex flex-wrap gap-4 text-sm text-slate-700">
              <label className="inline-flex items-center gap-2"><input type="radio" name="transaction-scope" checked={form.scope === "house"} onChange={() => update("scope", "house")} /> Toàn nhà</label>
              <label className="inline-flex items-center gap-2"><input type="radio" name="transaction-scope" checked={form.scope === "room"} onChange={() => update("scope", "room")} /> Từng phòng</label>
            </div>
          </fieldset>}
          {form.scope === "room" && <label className="block"><span className={labelClass}>Phòng áp dụng <span className="text-red-500">*</span></span>
            <select className={fieldClass} required value={form.roomId} disabled={availableRooms.length === 0} onChange={e => update("roomId", e.target.value)}>
              <option value="">{availableRooms.length ? "Chọn phòng" : "Nhà này chưa có phòng"}</option>
              {availableRooms.map(room => <option key={room.id} value={room.id}>Phòng {room.room_number}</option>)}
            </select>
          </label>}
        </>}
      </fieldset>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </FormModal>
  );
}
