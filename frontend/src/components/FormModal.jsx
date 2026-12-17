import { useEffect, useId } from "react";
import { X } from "lucide-react";

export default function FormModal({
  title, subtitle, children, onClose, onSubmit, submitLabel, submitDisabled, closeDisabled,
  submitColorClass = "bg-blue-600 hover:bg-blue-700 disabled:opacity-50",
}) {
  const headingId = useId();
  const formId = useId();

  useEffect(() => {
    function onEscape(event) {
      if (event.key === "Escape" && !closeDisabled) onClose();
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [onClose, closeDisabled]);

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/50 p-3 sm:p-6 flex items-center justify-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={headingId} className="w-full max-w-xl max-h-[calc(100dvh-24px)] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex justify-between items-start gap-3 shrink-0">
          <div>
            <h2 id={headingId} className="text-xl font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
          </div>
          <button type="button" aria-label="Đóng form" disabled={closeDisabled} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form id={formId} onSubmit={onSubmit} className="overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {children}
        </form>
        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-white flex justify-end gap-3 shrink-0">
          <button type="button" onClick={onClose} disabled={closeDisabled} className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 disabled:opacity-50">Hủy</button>
          <button type="submit" form={formId} disabled={submitDisabled} className={"px-5 py-2.5 rounded-lg text-white font-semibold text-sm " + submitColorClass}>{submitLabel}</button>
        </div>
      </div>
    </div>
  );
}
