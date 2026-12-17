import { useState } from "react";
import api from "../../api/axios";
import { sortHousesByName } from "../../utils/sortHousesByName";
import FormModal from "../FormModal";

const fieldClass = "w-full border border-slate-300 bg-white rounded-lg px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 disabled:bg-slate-50";
const labelClass = "block text-sm font-medium text-slate-700 mb-1.5";

export default function IncidentReportFormModal({
  houses = [], rooms = [], initialHouseId = "", locationsError = false, onClose, onReported,
}) {
  const [houseId, setHouseId] = useState(() =>
    houses.some((house) => String(house.id) === initialHouseId) ? initialHouseId : ""
  );
  const [roomId, setRoomId] = useState("");
  const [description, setDescription] = useState("");
  const [handlerInfo, setHandlerInfo] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const availableRooms = rooms.filter((option) => String(option.house_id) === houseId);
  const selectedRoom = availableRooms.find((option) => String(option.id) === roomId);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving || locationsError) return;
    if (!selectedRoom) {
      setError("Vui lòng chọn nhà trọ và phòng.");
      return;
    }
    if (!description.trim()) {
      setError("Vui lòng nhập mô tả sự cố.");
      return;
    }

    setError("");
    setSaving(true);
    let incident;
    try {
      const response = await api.post("/incidents", {
        room_id: selectedRoom.id,
        description: description.trim(),
        handler_info: handlerInfo,
        status: "received",
      });
      incident = response.data;
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Lỗi khi báo cáo sự cố.");
      return;
    } finally {
      setSaving(false);
    }
    onReported(incident);
  }

  return (
    <FormModal
      title="Báo cáo sự cố"
      onClose={onClose}
      onSubmit={handleSubmit}
      submitLabel={saving ? "Đang gửi..." : "Báo cáo"}
      submitDisabled={saving || locationsError || !selectedRoom}
      submitColorClass="bg-red-600 enabled:hover:bg-red-700 disabled:bg-red-300"
      closeDisabled={saving}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label>
          <span className={labelClass}>Nhà trọ <span className="text-red-500">*</span></span>
          <select
            className={fieldClass}
            required
            disabled={saving || locationsError || houses.length === 0}
            value={houseId}
            onChange={(event) => {
              setHouseId(event.target.value);
              setRoomId("");
              setError("");
            }}
          >
            <option value="">{houses.length ? "Chọn nhà trọ" : "Không có nhà trọ"}</option>
            {sortHousesByName(houses).map((house) => (
              <option key={house.id} value={house.id}>{house.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span className={labelClass}>Phòng <span className="text-red-500">*</span></span>
          <select
            className={fieldClass}
            required
            disabled={saving || locationsError || availableRooms.length === 0}
            value={roomId}
            onChange={(event) => {
              setRoomId(event.target.value);
              setError("");
            }}
          >
            <option value="">{!houseId ? "Chọn nhà trọ trước" : availableRooms.length ? "Chọn phòng" : "Nhà này chưa có phòng"}</option>
            {availableRooms.map((option) => (
              <option key={option.id} value={option.id}>Phòng {option.room_number}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className={labelClass}>Mô tả sự cố / Hư hỏng <span className="text-red-500">*</span></span>
        <textarea
          required
          disabled={saving}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            setError("");
          }}
          placeholder="Ví dụ: Vỡ ống nước nhà vệ sinh, hỏng bóng đèn..."
          rows={4}
          className={`${fieldClass} resize-none`}
        />
      </label>

      <label className="block">
        <span className={labelClass}>Thông tin bên xử lý (Tùy chọn)</span>
        <input
          type="text"
          disabled={saving}
          maxLength={255}
          value={handlerInfo}
          onChange={(event) => setHandlerInfo(event.target.value)}
          placeholder="Ví dụ: Thợ điện bên A, thợ nước bên B..."
          className={fieldClass}
        />
      </label>

      {locationsError && <p role="alert" className="text-sm text-red-600">Không tải được danh sách nhà trọ và phòng. Vui lòng tải lại trang.</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </FormModal>
  );
}
