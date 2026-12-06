import { useState } from "react";
import api from "../../api/axios";
import { FormattedNumberInput } from "../rooms/ContractFormModal";


const THEME_COLORS = [
  "#EF4444", // Đỏ
  "#F97316", // Cam
  "#F59E0B", // Vàng cam
  "#EAB308", // Vàng
  "#22C55E", // Xanh lá
  "#14B8A6", // Xanh ngọc
  "#06B6D4", // Xanh cyan
  "#3B82F6", // Xanh dương
  "#6366F1", // Chàm
  "#8B5CF6", // Tím
  "#D946EF", // Hồng tím
  "#F43F5E", // Hồng đỏ
  "#64748B", // Xám
  "#111827", // Đen
];

const initialHouseForm = (house) => ({
  name: house?.name ?? "",
  address: house?.address ?? "",
  theme_color: house?.theme_color ?? "#3B82F6",
  electric_unit_price: house?.electric_unit_price == null ? "" : String(Number(house.electric_unit_price)),
  water_unit_price: house?.water_unit_price == null ? "" : String(Number(house.water_unit_price)),
  water_fixed_fee: house?.water_fixed_fee == null ? "" : String(Number(house.water_fixed_fee)),
});

export default function HouseFormModal({ house = null, onClose, onSaved }) {
  const isEditing = house != null;
  const [form, setForm] = useState(() => initialHouseForm(house));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const priceFields = ["electric_unit_price", "water_unit_price", "water_fixed_fee"];
      const payload = { ...form };
      for (const key of priceFields) {
        const raw = form[key].trim();
        if (raw === "") {
          payload[key] = null;
        } else if (!/^(?:\d+)(?:\.\d{1,2})?$/.test(raw)) {
          setError("Đơn giá phải là số không âm, tối đa 2 chữ số thập phân.");
          return;
        } else {
          payload[key] = Number(raw);
        }
      }
      if (isEditing) {
        await api.patch(`/houses/${house.id}`, payload);
      } else {
        await api.post("/houses", payload);
      }
      onSaved();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : (isEditing ? "Không thể cập nhật nhà trọ." : "Có lỗi xảy ra khi tạo nhà trọ."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-4">
      <div className="flex w-full max-w-md max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <h2 className="shrink-0 border-b border-gray-100 px-5 py-4 text-xl font-bold text-gray-800 sm:px-6">{isEditing ? "Sửa nhà trọ" : "Thêm nhà trọ mới"}</h2>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tên nhà trọ <span className="text-red-400">*</span>
            </label>
            <input 
              name="name" 
              value={form.name} 
              onChange={handleChange} 
              required
              maxLength={100}
              placeholder="vd: Nhà trọ A"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Địa chỉ <span className="text-gray-400 font-normal">(tuỳ chọn)</span>
            </label>
            <input 
              name="address" 
              value={form.address} 
              onChange={handleChange}
              placeholder="vd: 122 đường B, Quận C"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
            />
          </div>

          <div className="space-y-3 rounded-xl border border-gray-200 p-3">
            <p className="text-sm font-semibold text-gray-800">Đơn giá mặc định (tuỳ chọn)</p>
            {[
              ["electric_unit_price", "Giá điện (đ/kWh)"],
              ["water_unit_price", "Giá nước đồng hồ (đ/m³)"],
              ["water_fixed_fee", "Tiền nước cố định (đ/tháng/phòng)"],
            ].map(([name, label]) => (
              <div key={name}>
                <label className="block text-sm text-gray-700 mb-1">{label}</label>
                <FormattedNumberInput name={name}
                  value={form[name]} onChange={handleChange} placeholder="Chưa thiết lập"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}
            <p className="text-xs text-gray-500">Mức giá này chỉ dùng để gợi ý; không tự sửa giá phòng hoặc hóa đơn cũ.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Màu chủ đề <span className="text-gray-400 font-normal">(tuỳ chọn)</span>
            </label>
            <div className="flex flex-wrap gap-2.5 bg-gray-50 p-3 rounded-xl border border-gray-100">
              {THEME_COLORS.map((color) => {
                const isSelected = form.theme_color === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm({ ...form, theme_color: color })}
                    className={`w-8 h-8 rounded-full transition-all duration-200 flex items-center justify-center
                      ${isSelected ? "ring-2 ring-offset-2 ring-gray-800 scale-110 shadow-sm" : "hover:scale-110 border border-black/10"}
                    `}
                    style={{ backgroundColor: color }}
                    aria-label={`Chọn màu ${color}`}
                  >
                    {isSelected && (
                      <svg className="w-4 h-4 text-white drop-shadow-md" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Màu này sẽ giúp phân biệt các nhà trọ trên giao diện.
            </p>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>
          )}

          </div>

          <div className="flex shrink-0 gap-3 border-t border-gray-100 bg-white px-5 py-4 sm:px-6">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition">
              Huỷ
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl text-sm font-medium transition">
              {loading ? "Đang lưu..." : isEditing ? "Lưu thay đổi" : "Thêm nhà trọ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
