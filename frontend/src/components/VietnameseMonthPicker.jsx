import { useEffect, useRef, useState } from "react";

export default function VietnameseMonthPicker({
  id,
  align = "left",
  value,
  onChange,
  className = "w-full sm:w-auto px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm font-medium text-gray-700",
  allowAll = false,
  allLabel = "📅 Tất cả các tháng",
  placement = "bottom",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const isAll = value === "all";
  const currentYear = !isAll && value ? parseInt(value.split('-')[0], 10) : new Date().getFullYear();
  const currentMonth = !isAll && value ? parseInt(value.split('-')[1], 10) : new Date().getMonth() + 1;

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

  const positionClass = placement === "top"
    ? "bottom-full mb-2 origin-bottom"
    : "top-full mt-2 origin-top";

  const alignmentClass = align === "right" ? "right-0" : "right-0 sm:right-auto sm:left-0";

  return (
    <div className="relative inline-block w-full sm:w-auto text-left" ref={containerRef}>
      <button
        id={id}
        type="button"
        aria-expanded={isOpen}
        onClick={() => {
          setViewYear(currentYear);
          setIsOpen(!isOpen);
        }}
        className={`${className} flex items-center justify-between gap-2 hover:border-blue-400 transition-colors`}
      >
        <span className="truncate">
          {isAll ? allLabel : `📅 Tháng ${String(currentMonth).padStart(2, "0")} năm ${currentYear}`}
        </span>
        <svg
          className={`w-4 h-4 text-gray-500 shrink-0 transition-transform duration-200 ${
            (placement === "top" ? !isOpen : isOpen) ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className={`absolute z-[80] w-[280px] p-4 bg-white border border-gray-200 rounded-2xl shadow-2xl max-w-[calc(100vw-2rem)] animate-fade-in ${alignmentClass} ${positionClass}`}>
          {allowAll && (
            <button
              type="button"
              onClick={() => {
                onChange("all");
                setIsOpen(false);
              }}
              className={`w-full py-2 mb-3 text-xs font-semibold rounded-xl transition border ${
                isAll
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-gray-50 text-gray-700 hover:bg-blue-50 border-gray-200"
              }`}
            >
              {allLabel}
            </button>
          )}

          <div className="flex items-center justify-between mb-3 bg-gray-50 rounded-xl p-1 border border-gray-100">
            <button type="button" onClick={() => setViewYear(viewYear - 1)} className="p-1.5 hover:bg-white hover:shadow-sm rounded-lg text-gray-600 transition">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <span className="font-bold text-gray-800 text-xs tracking-wider">NĂM {viewYear}</span>
            <button type="button" onClick={() => setViewYear(viewYear + 1)} className="p-1.5 hover:bg-white hover:shadow-sm rounded-lg text-gray-600 transition">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {[...Array(12)].map((_, index) => {
              const monthNum = index + 1;
              const isSelected = !isAll && currentYear === viewYear && currentMonth === monthNum;
              return (
                <button
                  key={monthNum}
                  type="button"
                  onClick={() => handleMonthSelect(monthNum)}
                  className={`py-2 text-xs font-semibold rounded-xl transition-all
                    ${isSelected
                      ? 'bg-blue-600 text-white shadow-sm ring-2 ring-blue-600 ring-offset-1'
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
