import { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { sortHousesByName } from "../utils/sortHousesByName";
import RoomCard from "../components/rooms/RoomCard";
import RoomDrawer from "../components/rooms/RoomDrawer";
import RoomFormModal from "../components/rooms/RoomFormModal";
import HouseFormModal from "../components/houses/HouseFormModal";
import ContractTemplateSettings from "../components/houses/ContractTemplateSettings";


const PINNED_TAGS_KEY = "room-filter-pinned-amenities-v1";

const readTagPreference = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter((tag) => typeof tag === "string") : [];
  } catch {
    return [];
  }
};

const STATUS_TAGS = [
  { id: "status_vacant", label: "Trống" },
  { id: "status_occupied", label: "Đang thuê" },
  { id: "status_expiring", label: "Sắp hết hạn HĐ" },
];

const isRoomExpiring = (room) => {
  if (!room.computed_active_contract?.end_date) return false;
  const endDate = new Date(room.computed_active_contract.end_date);
  endDate.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
  return diffDays <= 30; 
};

export default function RoomsPage() {
  const userRole = localStorage.getItem("user_role") || "staff";
  const isOwner = userRole === "owner";

  const location = useLocation();
  const navigate = useNavigate();
  // Phòng cần mở khi được điều hướng từ Dashboard (chỉ xử lý một lần)
  const pendingRoomId = useRef(location.state?.openRoomId ?? null);
  const [highlightRoomId, setHighlightRoomId] = useState(null);
  
  const [rooms, setRooms] = useState([]);
  const [houses, setHouses] = useState([]);
  const [contracts, setContracts] = useState([]); 
  const [selectedHouse, setSelectedHouse] = useState("all");
  const [loading, setLoading] = useState(true);
  
  const [selectedTags, setSelectedTags] = useState([]);
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState("");
  const [pinnedAmenities, setPinnedAmenities] = useState(() => readTagPreference(PINNED_TAGS_KEY));
  const [catalogAmenities, setCatalogAmenities] = useState([]);
  const [deletingTag, setDeletingTag] = useState(null);

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [editingRoom, setEditingRoom] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showHouseForm, setShowHouseForm] = useState(false);
  const [editingHouse, setEditingHouse] = useState(null);
  const [showTemplateSettings, setShowTemplateSettings] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [housesRes, roomsRes, contractsRes, tagsRes] = await Promise.all([
        api.get("/houses").catch(() => ({ data: [] })),
        api.get("/rooms").catch(() => ({ data: [] })),
        api.get("/contracts").catch(() => ({ data: [] })),
        api.get("/tags/").catch(() => ({ data: [] }))
      ]);
      setHouses(housesRes.data);
      setRooms(roomsRes.data);
      setContracts(contractsRes.data);
      setCatalogAmenities(tagsRes.data.filter(t => ["furniture", "amenity", "feature"].includes(t.type)).map(t => t.name));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, []);

  // Khi dữ liệu đã tải xong: mở đúng phòng được yêu cầu từ Dashboard
  useEffect(() => {
    if (loading || pendingRoomId.current == null) return;

    const roomId = pendingRoomId.current;
    pendingRoomId.current = null;
    // Xoá state trong history để refresh/back không mở lại drawer
    navigate(location.pathname, { replace: true, state: null });

    const target = rooms.find((r) => r.id === roomId);
    if (!target) return; // phòng đã bị xoá hoặc không tồn tại

    setSelectedHouse(String(target.house_id)); // đảm bảo phòng không bị lọc mất
    setSelectedTags([]);
    setSelectedRoom({
      ...target,
      computed_house: houses.find((h) => h.id === target.house_id),
      computed_active_contract: contracts.find(
        (c) => c.room_id === target.id && c.status === "active"
      ),
    });
    setHighlightRoomId(roomId);
  }, [loading, rooms, houses, contracts, navigate, location.pathname]);

  // Cuộn tới card được highlight, rồi tắt highlight sau 2.5s
  useEffect(() => {
    if (highlightRoomId == null) return;
    const scrollTimer = setTimeout(() => {
      document
        .getElementById(`room-card-${highlightRoomId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
    const clearTimer = setTimeout(() => setHighlightRoomId(null), 2500);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [highlightRoomId]);

  function handleCardClick(room) {
    setSelectedRoom((prev) => prev?.id === room.id ? null : room);
  }

  function handleRoomSaved() {
    setShowForm(false);
    const wasEditingExisting = editingRoom && editingRoom.id;
    setEditingRoom(null);
    loadData();
    if (wasEditingExisting) {
      api.get(`/rooms/${wasEditingExisting}`).then((res) => setSelectedRoom(res.data));
    }
  }

  function handleRoomDeleted() {
    setSelectedRoom(null);
    loadData();
  }

  function handleEditRoom(room) {
    setEditingRoom(room);
    setShowForm(true);
  }

  function handleDuplicateRoom(room) {
    const duplicatedData = {
      room_number: `${room.room_number}_copy`,
      cost_price: room.cost_price,
      area_sqm: room.area_sqm,
      is_water_meter: room.is_water_meter,
      house_id: room.house_id,
      feature_and_furniture: room.feature_and_furniture || room.furnitures,
    };
    setEditingRoom(duplicatedData);
    setShowForm(true);
  }

  function handleAddRoom() {
    setEditingRoom(null);
    setShowForm(true);
  }

  async function handleDeleteHouse() {
    if (selectedHouse === "all") return;
    const houseToDelete = houses.find(h => h.id === Number(selectedHouse));
    if (!houseToDelete) return;
    if (!confirm(`Bạn có chắc chắn muốn xóa "${houseToDelete.name}"?\nLưu ý: Bạn phải xóa hết tất cả các phòng trong nhà này trước khi xóa nhà.`)) return;

    try {
      await api.delete(`/houses/${selectedHouse}`);
      alert("Đã xóa nhà trọ thành công!");
      setSelectedHouse("all"); 
      loadData(); 
    } catch (err) {
      alert(err.response?.data?.detail || "Không thể xóa nhà trọ này.");
    }
  }

  const enrichedRooms = rooms.map(room => {
    const house = houses.find(h => h.id === room.house_id);
    const activeContract = contracts.find(c => c.room_id === room.id && c.status === "active");
    return { ...room, computed_house: house, computed_active_contract: activeContract };
  });

  const activeHouse = selectedHouse === "all" ? null : houses.find((h) => String(h.id) === selectedHouse);

  const houseFilteredRooms = selectedHouse === "all"
    ? enrichedRooms
    : enrichedRooms.filter((r) => r.house_id === Number(selectedHouse));

  const uniqueAmenities = Array.from(
    new Set(
      [...houseFilteredRooms.flatMap(r => {
        const tags = Array.isArray(r.feature_and_furniture) 
          ? r.feature_and_furniture 
          : (r.furnitures || []);
        return tags.map(t => typeof t === 'string' ? t.trim() : "").filter(Boolean);
      }), ...(isOwner ? catalogAmenities : [])].filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  // Ghim tag chỉ thay đổi giao diện trên trình duyệt; không sửa dữ liệu server.
  useEffect(() => {
    localStorage.setItem(PINNED_TAGS_KEY, JSON.stringify(pinnedAmenities));
  }, [pinnedAmenities]);

  const pinnedVisibleAmenities = pinnedAmenities.filter(tag => uniqueAmenities.includes(tag));

  const togglePinnedAmenity = (tag) => {
    setPinnedAmenities(prev => prev.includes(tag)
      ? prev.filter(item => item !== tag)
      : [...prev, tag]);
  };

  const unpinAmenity = (tag) => {
    setPinnedAmenities(prev => prev.filter(item => item !== tag));
    // Không bỏ trạng thái lọc đang chọn và không tác động database.
  };

  // Xóa hoàn toàn: chỉ Owner, gọi API xóa tag khỏi danh mục và mọi phòng thuộc Owner.
  const deleteAmenityPermanently = async (tag) => {
    if (!isOwner || deletingTag) return;
    const confirmed = window.confirm(
      `Xóa hoàn toàn tag "${tag}"?\n\nTag sẽ bị gỡ khỏi tất cả phòng của tài khoản bạn và khỏi danh mục gợi ý. Hành động này không thể hoàn tác.`
    );
    if (!confirmed) return;
    setDeletingTag(tag);
    try {
      await api.post("/tags/bulk-delete", { names: [tag] });
      setPinnedAmenities(prev => prev.filter(item => item.toLocaleLowerCase() !== tag.toLocaleLowerCase()));
      setSelectedTags(prev => prev.filter(item => item.toLocaleLowerCase() !== tag.toLocaleLowerCase()));
      await loadData();
      if (selectedRoom?.id) {
        const refreshedRoom = await api.get(`/rooms/${selectedRoom.id}`);
        setSelectedRoom(refreshedRoom.data);
      }
    } catch (err) {
      alert(err.response?.data?.detail || "Không thể xóa tag. Vui lòng thử lại.");
    } finally {
      setDeletingTag(null);
    }
  };

  const toggleTag = (tagId) => {
    setSelectedTags(prev => prev.includes(tagId) ? prev.filter(t => t !== tagId) : [...prev, tagId]);
  };

  const finalDisplayedRooms = houseFilteredRooms
    .filter((r) => {
      if (selectedTags.length === 0) return true;

      const selectedStatusIds = selectedTags.filter(tag => tag.startsWith('status_'));
      const selectedFurnitureTags = selectedTags.filter(tag => !tag.startsWith('status_'));

      let isStatusMatch = true;
      if (selectedStatusIds.length > 0) {
        const roomStatusId = `status_${r.status}`;
        const hasExpiringSelected = selectedStatusIds.includes("status_expiring");
        const expiringMatch = hasExpiringSelected && isRoomExpiring(r);
        
        // Match nếu chọn trúng status gốc của phòng, HOẶC thoả điều kiện sắp hết hạn HĐ
        isStatusMatch = selectedStatusIds.includes(roomStatusId) || expiringMatch;
      }

      let isFurnitureMatch = true;
      if (selectedFurnitureTags.length > 0) {
        const roomTags = Array.isArray(r.feature_and_furniture) ? r.feature_and_furniture : (r.furnitures || []);
        const normalizedRoomTags = roomTags.map(t => typeof t === 'string' ? t.trim() : "");
        isFurnitureMatch = selectedFurnitureTags.every(tag => normalizedRoomTags.includes(tag));
      }

      return isStatusMatch && isFurnitureMatch;
    })
    .sort((a, b) => a.room_number.toString().localeCompare(b.room_number.toString(), undefined, { numeric: true, sensitivity: 'base' }));

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-4 mb-4">
        
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0 pr-2">
          <h1 className="text-2xl font-bold text-gray-800 whitespace-nowrap shrink-0">Phòng & Hợp đồng</h1>
          
          {houses.length > 0 && (
            <div className="w-full sm:flex-1 min-w-0 sm:max-w-[450px]">
              <select
                value={selectedHouse}
                onChange={(e) => setSelectedHouse(e.target.value)}
                className="w-full block px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm font-medium text-gray-700 truncate"
              >
                <option value="all">🏢 Tất cả nhà trọ</option>
                {sortHousesByName(houses).map((h) => (
                  <option key={h.id} value={h.id}>
                    🏠 {h.name} {h.address ? `- ${h.address}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full lg:w-auto">
  
          {isOwner && (
            <div className="flex flex-1 sm:flex-none items-center gap-1.5 bg-gray-100/70 p-1 rounded-xl border border-gray-100">
              <button 
                onClick={() => { setEditingHouse(null); setShowHouseForm(true); }}
                className="flex-1 sm:flex-none text-center px-3 py-1.5 bg-white hover:bg-gray-50 text-gray-700 rounded-lg text-sm font-semibold transition whitespace-nowrap shadow-sm border border-gray-200"
              >
                + Thêm nhà
              </button>
              
              {houses.length > 0 && selectedHouse !== "all" && (
                <button
                  onClick={handleDeleteHouse}
                  className="flex-1 sm:flex-none text-center px-3 py-1.5 bg-white hover:bg-red-50 text-red-600 rounded-lg text-sm font-semibold transition whitespace-nowrap shadow-sm border border-gray-200 hover:border-red-200"
                >
                  🗑️ Xóa nhà
                </button>
              )}
            </div>
          )}

          {isOwner && houses.length > 0 && (
            <button
              disabled={selectedHouse === "all"}
              onClick={() => setShowTemplateSettings(true)}
              title={selectedHouse === "all" ? "Vui lòng chọn một nhà cụ thể để cài đặt mẫu HĐ" : "Cài đặt mẫu hợp đồng cho nhà này"}
              className={`flex-1 sm:flex-none text-center px-4 py-2 rounded-xl text-sm font-semibold transition whitespace-nowrap shadow-sm border ${
                selectedHouse === "all" 
                  ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed" 
                  : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-100"
              }`}
            >
              📝 Mẫu HĐ
            </button>
          )}
          
          {isOwner && (
            <button onClick={handleAddRoom}
              className="flex-1 sm:flex-none text-center px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition whitespace-nowrap shadow-sm">
              + Thêm phòng
            </button>
          )}
        </div>
      </div>

      {activeHouse && (
        <section aria-label="Đơn giá tham khảo của nhà" className="mb-4 rounded-xl border border-gray-200 bg-white px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2">
            <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-gray-800">
              <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M10 7h.01M14 7h.01M10 11h.01M14 11h.01M10 15h.01M14 15h.01M10 21v-3h4v3" />
              </svg>
              <span>Đơn giá tham khảo · {activeHouse.name}</span>
            </h2>
            {isOwner && (
              <button
                type="button"
                onClick={() => { setEditingHouse(activeHouse); setShowHouseForm(true); }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors"
              >
                <svg aria-hidden="true" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <path d="m16 3 5 5M4 20l5-1L21 7l-4-4L5 15l-1 5Z" />
                </svg>
                Cập nhật
              </button>
            )}
          </div>

          <dl className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-gray-100 lg:gap-0">
            {[
              ["Giá điện (theo đồng hồ)", activeHouse.electric_unit_price, "đ/kWh", "M13 2 3 14h8l-1 8 11-12h-8l1-8Z"],
              ["Giá điện (chia hóa đơn tổng)", "Theo mức tiêu thụ", null, "M13 2 3 14h8l-1 8 11-12h-8l1-8Z"],
              ["Giá nước (theo đồng hồ)", activeHouse.water_unit_price, "đ/m³", "M12 3C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-12Z"],
              ["Giá nước (theo tháng)", activeHouse.water_fixed_fee, "đ/người/tháng", "M12 3C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-12Z"],
            ].map(([label, value, unit, iconPath], index) => (
              <div key={label} className={`min-w-0 ${index > 0 ? "lg:pl-4" : ""}`}>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                  <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                    <path d={iconPath} />
                  </svg>
                  {label}
                </dt>
                <dd className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  {unit === null ? (
                    <span className="text-sm font-semibold text-gray-900">{value}</span>
                  ) : value == null || value === "" ? (
                    <span className="text-sm font-medium text-gray-500">Chưa thiết lập</span>
                  ) : (
                    <>
                      <span className="text-lg font-semibold tabular-nums text-gray-900">{Number(value).toLocaleString("vi-VN")}</span>
                      <span className="text-xs text-gray-500">{unit}</span>
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <p className="flex items-start gap-1.5 text-xs text-gray-500">
            <svg aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </svg>
            Mức giá tham khảo. Mỗi phòng có thể áp dụng đơn giá riêng.
          </p>
        </section>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 flex flex-col relative z-30">
        
        <div className="flex border-b border-gray-100 overflow-x-auto scrollbar-hide">
          <button
            onClick={() => setSelectedTags([])}
            className={`px-5 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              selectedTags.length === 0
                ? "border-blue-600 text-blue-700 bg-blue-50/40"
                : "border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50"
            }`}
          >
            Tất cả phòng
          </button>

          {STATUS_TAGS.map((tag) => {
            const isSelected = selectedTags.includes(tag.id);
            return (
              <button
                key={tag.id}
                onClick={() => toggleTag(tag.id)}
                className={`px-5 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-2 ${
                  isSelected
                    ? "border-blue-600 text-blue-700 bg-blue-50/40"
                    : "border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                }`}
              >
                {tag.label}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-blue-200/70 text-blue-800' : 'bg-gray-100 text-gray-500'}`}>
                  {houseFilteredRooms.filter(r => {
                    if (tag.id === "status_expiring") return isRoomExpiring(r);
                    return r.status === tag.id.replace('status_', '');
                  }).length}
                </span>
              </button>
            );
          })}

          {pinnedVisibleAmenities.map((tag) => {
            const isSelected = selectedTags.includes(tag);
            return (
              <div key={tag} className={`group relative flex items-center border-b-2 transition-colors ${
                isSelected ? "border-blue-600 text-blue-700 bg-blue-50/40" : "border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50"
              }`}>
                <button type="button" onClick={() => toggleTag(tag)}
                  className="pl-5 pr-9 py-3.5 text-sm font-medium whitespace-nowrap">
                  {tag}
                </button>
                <button type="button" title={`Bỏ ghim ${tag} khỏi thanh lọc`}
                  aria-label={`Bỏ ghim ${tag} khỏi thanh lọc`}
                  onClick={() => unpinAmenity(tag)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 transition-opacity">
                  ×
                </button>
              </div>
            );
          })}
        </div>

        <div className="p-3 bg-white flex flex-col sm:flex-row sm:items-center gap-3">
          
          <div className="relative">
            <button
              onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-colors shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
              Bộ lọc
              <span className="text-gray-400 ml-1">+</span>
            </button>

            {isFilterDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsFilterDropdownOpen(false)}></div>
                <div className="absolute top-full left-0 mt-2 w-72 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden flex flex-col">
                  <div className="p-2 border-b border-gray-100 bg-gray-50">
                    <input 
                      type="text" 
                      placeholder="Tìm đặc điểm, nội thất..." 
                      value={tagSearch}
                      onChange={(e) => setTagSearch(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <p className="px-3 pt-2 text-xs text-gray-500">Chọn để lọc · ☆ để ghim · Xóa để gỡ tag khỏi tất cả phòng</p>
                  <div className="max-h-60 overflow-y-auto p-2 flex flex-col gap-1">
                    {uniqueAmenities
                      .filter(t => t.toLowerCase().includes(tagSearch.trim().toLowerCase()))
                      .map(tag => (
                        <div key={tag} className="flex items-center gap-2 px-2 py-2 hover:bg-blue-50 rounded-lg">
                          <label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
                            <input type="checkbox" checked={selectedTags.includes(tag)}
                              onChange={() => toggleTag(tag)} className="w-4 h-4 shrink-0 accent-blue-600" />
                            <span className="text-sm text-gray-700 truncate" title={tag}>{tag}</span>
                          </label>
                          <button type="button" onClick={() => togglePinnedAmenity(tag)}
                              title={pinnedAmenities.includes(tag) ? "Bỏ ghim" : "Ghim lên thanh lọc"}
                              className="px-2 py-1 rounded text-blue-600 hover:bg-blue-100">
                              {pinnedAmenities.includes(tag) ? "★" : "☆"}
                            </button>
                          {isOwner && (
                            <button type="button" onClick={() => deleteAmenityPermanently(tag)}
                              disabled={Boolean(deletingTag)}
                              title="Xóa hoàn toàn tag khỏi tất cả phòng của bạn"
                              className="px-2 py-1 rounded text-red-600 hover:bg-red-50 disabled:opacity-40">
                              {deletingTag === tag ? "Đang xóa..." : "Xóa"}
                            </button>
                          )}
                        </div>
                      ))}
                    {uniqueAmenities.length === 0 && (
                      <p className="text-sm text-gray-500 text-center py-4">Chưa có đặc điểm/nội thất nào.</p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {selectedTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 sm:border-l sm:border-gray-300 sm:pl-3">
              <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider hidden sm:block">Lọc theo:</span>
              {selectedTags.map(tagId => {
                const isStatus = tagId.startsWith('status_');
                const label = isStatus ? STATUS_TAGS.find(t => t.id === tagId)?.label : tagId;
                return (
                  <span key={tagId} className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-lg border border-blue-200">
                    {label}
                    {!isStatus && (
                      <button type="button" onClick={() => toggleTag(tagId)}
                        aria-label={`Bỏ lọc ${label}`}
                        className="text-blue-400 hover:text-red-500 font-bold leading-none mb-0.5">×</button>
                    )}
                  </span>
                );
              })}
              <button onClick={() => setSelectedTags([])} className="text-xs font-medium text-gray-500 hover:text-red-600 hover:underline ml-1">
                Xóa lọc
              </button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <p className="text-gray-400">Đang tải...</p>
        </div>
      ) : finalDisplayedRooms.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-4xl mb-3">🏠</p>
          <p>Không có phòng nào phù hợp với bộ lọc.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {finalDisplayedRooms.map((room) => (
            <div
              key={room.id}
              id={`room-card-${room.id}`}
              className={`rounded-2xl transition-shadow duration-500 ${
                highlightRoomId === room.id ? "ring-4 ring-orange-300 animate-pulse" : ""
              }`}
            >
              <RoomCard
                room={room}
                isOwner={isOwner}
                onClick={handleCardClick}
                onDuplicate={handleDuplicateRoom}
                isSelected={selectedRoom?.id === room.id}
              />
            </div>
          ))}
        </div>
      )}

      {selectedRoom && (
        <RoomDrawer
          room={selectedRoom}
          onClose={() => setSelectedRoom(null)}
          onEdit={handleEditRoom}
          onDuplicate={handleDuplicateRoom}
          onDeleted={handleRoomDeleted}
          onContractChanged={loadData}
        />
      )}

      {showForm && (
        <RoomFormModal
          room={editingRoom}
          houses={houses} 
          selectedHouseId={selectedHouse !== "all" ? selectedHouse : ""} 
          onClose={() => { setShowForm(false); setEditingRoom(null); }}
          onSaved={handleRoomSaved}
        />
      )}

      {showHouseForm && (
        <HouseFormModal
          house={editingHouse}
          onClose={() => { setShowHouseForm(false); setEditingHouse(null); }}
          onSaved={async () => {
            setShowHouseForm(false);
            setEditingHouse(null);
            await loadData();
          }}
        />
      )}

      {showTemplateSettings && selectedHouse !== "all" && (
        <ContractTemplateSettings
          houseId={selectedHouse}
          onClose={() => setShowTemplateSettings(false)}
        />
      )}
    </div>
  );
}