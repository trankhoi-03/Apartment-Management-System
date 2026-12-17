import { useMemo, useState } from "react";
import FormModal from "../FormModal";
import api from "../../api/axios";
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
    scope: record.room_id == null ? "house" : "room",
    roomId: record.room_id == null ? "" : String(record.room_id),
  }) : initialForm());
  const transactionDate = parseTransactionDate(form.date);
  const dateLabel = form.frequency === "recurring" ? "Ngày bắt đầu" : "Ngày giao dịch";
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

  async function handleSubmit(event) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!transactionDate || !Number.isSafeInteger(amount) || amount <= 0) {
      setError("Vui lòng nhập ngày và số tiền nguyên dương hợp lệ."); return;
    }
    if (!form.description.trim() || !form.houseId || (form.scope === "room" && !form.roomId)) {
      setError("Vui lòng điền nội dung và chọn đầy đủ nhà/phòng áp dụng."); return;
    }
    const payload = {
      direction: form.direction, frequency: form.frequency,
      transaction_date: transactionDate, amount, description: form.description.trim(),
      house_id: Number(form.houseId),
      room_id: form.scope === "room" ? Number(form.roomId) : null,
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
      submitLabel={saving ? "Đang lưu..." : record ? "Lưu thay đổi" : "Tạo giao dịch"}
      submitDisabled={saving || loading}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label><span className={labelClass}>Loại thu / chi <span className="text-red-500">*</span></span>
          <select className={fieldClass} value={form.direction} onChange={e => update("direction", e.target.value)}><option value="income">Thu</option><option value="expense">Chi</option></select>
        </label>
        <label><span className={labelClass}>Hình thức giao dịch <span className="text-red-500">*</span></span>
          <select className={fieldClass} value={form.frequency} onChange={e => update("frequency", e.target.value)}><option value="recurring">Giao dịch hàng tháng</option><option value="one_time">Giao dịch một lần</option></select>
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="transaction-date" className={labelClass}>{dateLabel} <span className="text-red-500">*</span></label>
          <TransactionDateInput id="transaction-date" label={dateLabel} className={fieldClass} required value={form.date} isoDate={transactionDate} onChange={(value) => update("date", value)} />
        </div>
        <label><span className={labelClass}>Số tiền (VNĐ) <span className="text-red-500">*</span></span>
          <input type="number" inputMode="numeric" min="1" step="1" className={fieldClass} placeholder="VD: 150000" required value={form.amount} onChange={e => update("amount", e.target.value)} />
        </label>
      </div>
      <label className="block"><span className={labelClass}>Nội dung <span className="text-red-500">*</span></span>
        <input type="text" maxLength={250} className={fieldClass} placeholder="VD: Phí Internet tháng, chi phí vệ sinh..." required value={form.description} onChange={e => update("description", e.target.value)} />
      </label>
      <label className="block"><span className={labelClass}>Nhà trọ <span className="text-red-500">*</span></span>
        <select className={fieldClass} required disabled={loading || houses.length === 0} value={form.houseId} onChange={e => update("houseId", e.target.value)}>
          <option value="">{loading ? "Đang tải..." : houses.length ? "Chọn nhà trọ" : "Không có nhà trọ"}</option>
          {houses.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
      </label>
      <fieldset><legend className={labelClass}>Phạm vi áp dụng <span className="text-red-500">*</span></legend>
        <div className="flex flex-wrap gap-4 text-sm text-slate-700">
          <label className="inline-flex items-center gap-2"><input type="radio" name="transaction-scope" checked={form.scope === "house"} onChange={() => update("scope", "house")} /> Toàn nhà</label>
          <label className="inline-flex items-center gap-2"><input type="radio" name="transaction-scope" checked={form.scope === "room"} onChange={() => update("scope", "room")} /> Từng phòng</label>
        </div>
      </fieldset>
      {form.scope === "room" && <label className="block"><span className={labelClass}>Phòng áp dụng <span className="text-red-500">*</span></span>
        <select className={fieldClass} required value={form.roomId} disabled={!form.houseId || availableRooms.length === 0} onChange={e => update("roomId", e.target.value)}>
          <option value="">{!form.houseId ? "Chọn nhà trọ trước" : availableRooms.length ? "Chọn phòng" : "Nhà này chưa có phòng"}</option>
          {availableRooms.map(room => <option key={room.id} value={room.id}>Phòng {room.room_number}</option>)}
        </select>
      </label>}
      {form.frequency === "recurring" && <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800">Giao dịch lặp lại: lưu cấu hình cho khoản thu/chi này. Chưa tự động tạo giao dịch cho các tháng tiếp theo.</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </FormModal>
  );
}
