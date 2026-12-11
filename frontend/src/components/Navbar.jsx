import { NavLink, useNavigate } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/",        label: "Tổng quan",  icon: "📊" },
  { to: "/rooms",   label: "Phòng & HĐ", icon: "🚪" },
  { to: "/tenants", label: "Người thuê", icon: "👥" },
  { to: "/bills",   label: "Hoá đơn",    icon: "🧾" },
  { to: "/incidents", label: "Sự cố",    icon: "⚠️" },
  { to: "/staffs",  label: "Nhân viên",  icon: "👨‍💼", ownerOnly: true },
  { to: "/transactions", label: "Giao dịch", icon: "💳", ownerOnly: true },
  { to: "/finance", label: "Tài chính",  icon: "💰", ownerOnly: true },
];

export default function Navbar() {
  const navigate = useNavigate();
  const userRole = localStorage.getItem("user_role") || "staff"; 
  const isOwner = userRole === "owner";
  
  // Lấy tên người dùng từ localStorage, nếu chưa có thì hiển thị mặc định
  const userName = localStorage.getItem("full_name") || (isOwner ? "Chủ trọ" : "Nhân viên");


  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_role");
    localStorage.removeItem("full_name"); // Xoá tên khi đăng xuất
    navigate("/login");
  }

  return (
    <>
      {/* GIAO DIỆN DESKTOP */}
      <nav className="hidden md:flex bg-white border-b border-gray-200 sticky top-0 z-50 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div className="max-w-7xl mx-auto px-4 flex items-center h-14 w-full">

          {/* Logo App */}
          <span className="font-extrabold text-blue-600 text-xl whitespace-nowrap mr-8 shrink-0">
            🏠 Phòng trọ
          </span>

          {/* Cụm Navigation Links */}
          <div className="flex items-center gap-1.5 overflow-hidden">
            {NAV_ITEMS.map((item) => {
              if (item.ownerOnly && !isOwner) return null;
              
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap transition-all duration-200
                     ${isActive
                       ? "bg-blue-50 text-blue-700 shadow-sm border border-blue-100/50"
                       : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"}`
                  }
                >
                  {item.label}
                </NavLink>
              );
            })}
          </div>

          <div className="flex items-center gap-4 shrink-0 ml-auto pl-4">
            
            {/* Đường phân cách mờ */}
            <div className="h-5 w-px bg-gray-200"></div>

            {/* Thông tin User (Hiển thị hàng ngang) */}
            <div className="flex items-center gap-1.5 text-sm whitespace-nowrap">
              <span className="text-gray-500 font-medium">Xin chào,</span>
              <strong className="text-gray-800">{userName}</strong>
            </div>

            {/* Nút Đăng xuất */}
            <button
              onClick={handleLogout}
              className="text-sm font-semibold text-gray-500 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-all whitespace-nowrap flex items-center gap-1.5"
            >
              Đăng xuất
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>

        </div>
      </nav>

      {/* MOBILE HEADER */}
      <header className="md:hidden bg-white border-b border-gray-100 sticky top-0 z-40 flex justify-between items-center px-4 h-14">
        <div className="flex flex-col justify-center">
          <span className="font-bold text-blue-600 text-base leading-tight whitespace-nowrap">
            🏠 Phòng trọ
          </span>
          {/* HIỂN THỊ TÊN USER TRÊN MOBILE */}
          <span className="text-[10px] text-gray-500 leading-tight">
            Chào, <strong className="text-gray-700">{userName}</strong>
          </span>
        </div>
        
        <div className="flex items-center gap-1">
          <button
            onClick={handleLogout}
            className="text-sm text-gray-500 hover:text-red-500 px-2.5 py-1.5 rounded-lg transition whitespace-nowrap"
          >
            Đăng xuất
          </button>
        </div>
      </header>

      {/* MOBILE BOTTOM NAV */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white shadow-[0_-2px_10px_rgba(0,0,0,0.05)] z-50 border-t border-gray-200 pb-safe">
        <div className="flex justify-around items-center h-16 px-1">
          {NAV_ITEMS.map((item) => {
            if (item.ownerOnly && !isOwner) return null;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center w-full h-full space-y-1 transition ${
                    isActive ? "text-blue-600" : "text-gray-400 hover:text-gray-600"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`text-xl ${isActive ? "scale-110" : "scale-100"} transition-transform`}>
                      {item.icon}
                    </span>
                    <span className="text-[10px] font-medium whitespace-nowrap text-center">
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
}