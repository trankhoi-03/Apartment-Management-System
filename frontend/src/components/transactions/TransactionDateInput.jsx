import { useRef } from "react";
import { CalendarDays } from "lucide-react";

// eslint-disable-next-line react-refresh/only-export-components
export function parseTransactionDate(value) {
  if (!/^[0-9]{2}\/[0-9]{2}\/[0-9]{4}$/.test(value)) return "";
  const isoDate = value.split("/").reverse().join("-");
  const date = new Date(isoDate);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === isoDate && !isoDate.startsWith("0000-")
    ? isoDate
    : "";
}

export default function TransactionDateInput({ id, label, value, onChange, isoDate, min, max, required, className = "w-36 max-w-full border border-slate-200 rounded-lg pl-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-200" }) {
  const calendarRef = useRef(null);
  const invalidDate = value.length === 10 && !isoDate;

  function handleTextChange(event) {
    const digits = event.target.value.replace(/[^0-9]/g, "").slice(0, 8);
    onChange([digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/"));
  }

  return (
    <div className="relative min-w-0">
      <input
        id={id}
        type="text"
        required={required}
        inputMode="numeric"
        placeholder="dd/mm/yyyy"
        aria-label={label}
        aria-invalid={invalidDate}
        value={value}
        onChange={handleTextChange}
        className={className + " pr-9 aria-invalid:border-red-500"}
      />
      <button
        type="button"
        aria-label={"Chọn " + label.toLowerCase()}
        onClick={() => calendarRef.current.showPicker?.()}
        className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-500 hover:text-blue-600"
      >
        <CalendarDays size={16} aria-hidden="true" />
      </button>
      <input
        ref={calendarRef}
        type="date"
        value={isoDate}
        min={min || undefined}
        max={max || undefined}
        onChange={(event) => onChange(event.target.value ? event.target.value.split("-").reverse().join("/") : "")}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0"
      />
    </div>
  );
}
