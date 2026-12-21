import { useImperativeHandle, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { FormattedNumberInput } from "../rooms/ContractFormModal";

const monthlyServices = [
  { type: "electricity", name: "Điện", unit: "kWh" },
  { type: "water", name: "Nước", unit: "m³" },
  { type: "internet", name: "Internet" },
];

export default function MonthlyExpenseFields({ submitRef, fieldClass, labelClass, saving }) {
  const nextId = useRef(0);
  const [services, setServices] = useState(() => monthlyServices.map(service => ({ ...service, quantity: "", amount: "" })));
  const [other, setOther] = useState([]);

  function getLines() {
    const lines = [];
    for (const { type, name, unit, quantity, amount } of services) {
      if (amount === "" && quantity === "") continue;
      if (!Number.isFinite(Number(amount)) || Number(amount) <= 0 || Number(amount) > 9999999999.99 || (unit && (quantity === "" || !Number.isFinite(Number(quantity)) || Number(quantity) > 99999999.99))) {
        throw new Error("Vui lòng nhập đủ số lượng và số tiền hợp lệ cho " + name + ".");
      }
      lines.push({ expense_category: type, description: name, amount, ...(unit ? { quantity } : {}) });
    }
    for (const { description, amount } of other) {
      if (!description.trim() && amount === "") continue;
      if (!description.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0 || Number(amount) > 9999999999.99) throw new Error("Vui lòng nhập nội dung và số tiền hợp lệ cho khoản chi thêm.");
      lines.push({ expense_category: "other", description: description.trim(), amount });
    }
    if (!lines.length) throw new Error("Vui lòng nhập ít nhất một khoản chi.");
    return lines;
  }

  useImperativeHandle(submitRef, () => ({ getLines }));

  function updateService(type, field, value) {
    setServices(rows => rows.map(row => row.type === type ? { ...row, [field]: value } : row));
  }

  return <fieldset disabled={saving} className="space-y-4">
    <div>
      <span className={labelClass}>Phạm vi áp dụng</span>
      <p className="text-sm text-slate-700">Toàn nhà</p>
    </div>
    <div className="grid grid-cols-3 gap-2 pr-10 text-xs font-medium text-slate-600" aria-hidden="true">
      <span>Nội dung</span><span>Số lượng</span><span>Số tiền (đ)</span>
    </div>
    {services.map(({ type, name, unit, quantity, amount }) => <div key={type} className="grid grid-cols-3 items-center gap-2 pr-10">
      <span className="text-sm font-medium text-slate-700">{name}{unit && " (" + unit + ")"}</span>
      {unit ? <FormattedNumberInput aria-label={"Tổng số " + name.toLowerCase()} decimal className={fieldClass}
        value={quantity} onChange={event => updateService(type, "quantity", event.target.value)} /> : <span />}
      <FormattedNumberInput aria-label={"Tổng tiền " + name} decimal className={fieldClass}
        value={amount} onChange={event => updateService(type, "amount", event.target.value)} />
    </div>)}
    {other.map(({ id, description, amount }, index) => <div key={id} className="relative grid grid-cols-3 items-center gap-2 pr-10">
      <input aria-label={"Nội dung khoản chi " + (index + 1)} maxLength={250} className={fieldClass + " col-span-2"} placeholder="VD: Vệ sinh" value={description}
        onChange={event => setOther(rows => rows.map(row => row.id === id ? { ...row, description: event.target.value } : row))} />
      <FormattedNumberInput aria-label={"Số tiền khoản chi " + (index + 1)} decimal className={fieldClass} value={amount}
        onChange={event => setOther(rows => rows.map(row => row.id === id ? { ...row, amount: event.target.value } : row))} />
      <button type="button" aria-label={"Xóa khoản chi " + (index + 1)} onClick={() => setOther(other.filter(row => row.id !== id))}
        className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
    </div>)}
    <button type="button" onClick={() => setOther([...other, { id: nextId.current++, description: "", amount: "" }])}
      className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline"><Plus size={16} /> Thêm khoản chi</button>
  </fieldset>;
}
