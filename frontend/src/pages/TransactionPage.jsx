import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Clock3, RefreshCw, MoreHorizontal, ReceiptText } from "lucide-react";
import api from "../api/axios";
import FormModal from "../components/FormModal";
import TransactionFormModal from "../components/transactions/TransactionFormModal";
import { useNavigate } from "react-router-dom";
import VietnameseMonthPicker from "../components/VietnameseMonthPicker";
import TransactionDateInput, { parseTransactionDate } from "../components/transactions/TransactionDateInput";

const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;
const dateVN = (str) => /^\d{4}-\d{2}-\d{2}$/.test(str || '') ? str.split('-').reverse().join('/') : '—';
const monthVN = (str) => /^\d{4}-\d{2}$/.test(str || '') ? str.split('-').reverse().join('/') : str || '—';
const overdue = (date) => Boolean(date && new Date(`${date}T23:59:59`) < new Date());
const errorText = (err) => typeof err?.response?.data?.detail === 'string' ? err.response.data.detail : 'Thao tác thất bại. Vui lòng thử lại.';

export default function TransactionPage() {
  const [houses, setHouses] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [bills, setBills] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [manual, setManual] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [confirmationError, setConfirmationError] = useState("");
  const [filter, setFilter] = useState('all');
  const [modal, setModal] = useState(null); // null = closed, {} = new, {record} = edit
  const [menu, setMenu] = useState(null);
  const [completedMenu, setCompletedMenu] = useState(null);
  const navigate = useNavigate();

  const [overviewMonth, setOverviewMonth] = useState(() => {
    const now = new Date();

    return `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, "0")}`;
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [roomFilter, setRoomFilter] = useState("all");


  useEffect(() => {
    if (!completedMenu) return;
    const close = () => setCompletedMenu(null);
    const onKeyDown = (event) => { if (event.key === 'Escape') close(); };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [completedMenu]);

  function toggleCompletedMenu(event, item) {
    if (completedMenu?.item.id === item.id) { setCompletedMenu(null); return; }
    const rect = event.currentTarget.getBoundingClientRect();
    const width = 176;
    setMenu(null);
    setCompletedMenu({
      item,
      left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
      top: rect.bottom + 8 + 100 > window.innerHeight ? rect.top - 8 : rect.bottom + 8,
      upwards: rect.bottom + 8 + 100 > window.innerHeight,
    });
  }

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const results = await Promise.all([
        '/houses', '/rooms', '/contracts', '/tenants', '/bills', '/transactions', '/incidents'
      ].map(path => api.get(path, { signal })));
      if (signal?.aborted) return;
      const [h, r, c, t, b, m, i] = results.map(result => result.data);
      setHouses(h); setRooms(r); setContracts(c); setTenants(t); setBills(b); setManual(m); setIncidents(i);
    } catch (err) {
      if (signal?.aborted || err.code === 'ERR_CANCELED') return;
      setError(errorText(err));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const rows = useMemo(() => {
    const hMap = new Map(houses.map(h => [String(h.id), h]));
    const rMap = new Map(rooms.map(r => [String(r.id), r]));
    const cMap = new Map(contracts.map(c => [String(c.id), c]));
    const tMap = new Map(tenants.map(t => [String(t.id), t]));
    const billRows = bills.map(b => {
      const contract = cMap.get(String(b.contract_id));
      const room = rMap.get(String(contract?.room_id));
      const house = hMap.get(String(room?.house_id));
      const tenant = tMap.get(String(contract?.tenant_id));
      return {
        id: `bill-${b.id}`, kind: 'bill', rawId: b.id,
        direction: 'income', date: b.due_date || `${b.billing_month}-01`,
        description: `Thu tiền phòng tháng ${monthVN(b.billing_month)}`,
        subtitle: `Hóa đơn ${house?.name || 'Nhà không xác định'}${tenant ? ` · ${tenant.full_name}` : ''}`,
        location: room ? `Phòng ${room.room_number}` : `HĐ #${b.contract_id}`,
        roomId: room?.id ?? null,
        roomName: room?.room_number,
        houseName: house?.name,
        amount: Number(b.total_amount), status: b.status === 'paid' ? 'completed' : 'pending',
        overdue: b.status !== 'paid' && overdue(b.due_date),
      };
    });
    const manualRows = manual.map(t => {
      const house = hMap.get(String(t.house_id));
      const room = t.room_id ? rMap.get(String(t.room_id)) : null;
      return {
        id: `manual-${t.id}`, kind: 'manual', rawId: t.id, raw: t,
        direction: t.direction, date: t.transaction_date, description: t.description,
        accountingDate: t.status === "completed" ? t.accounting_month : null,
        subtitle: `${house?.name || 'Nhà không xác định'} · ${t.expense_category ? 'Chi phí hàng tháng' : t.frequency === 'recurring' ? 'Cấu hình lặp lại hàng tháng (chưa tự phát sinh)' : 'Một lần'}`,
        location: room ? `Phòng ${room.room_number}` : 'Toàn nhà',
        roomId: t.room_id ?? null,
        amount: Number(t.amount), status: t.status, overdue: false,
      };
    });
    const incidentRows = incidents.map(incident => {
      const room = rMap.get(String(incident.room_id));
      const house = room ? hMap.get(String(room.house_id)) : null;
      const receivedDate = incident.created_at?.slice(0, 10) || '';
      const completedDate = incident.completed_at?.slice(0, 10) || '';
      const accountingDate = incident.expense_month || receivedDate.slice(0, 7);
      return {
        id: `incident-${incident.id}`, kind: 'incident', rawId: incident.id,
        direction: 'expense', date: receivedDate, accountingDate,
        displayDate: incident.status === 'completed' ? `${dateVN(receivedDate)} - ${completedDate ? dateVN(completedDate) : 'Chưa có ngày hoàn thành'}` : dateVN(receivedDate),
        description: incident.description,
        subtitle: `${house?.name || 'Nhà không xác định'} · ${incident.handler_info || 'Chưa có bên xử lý'}`,
        location: room ? `Phòng ${room.room_number}` : `Phòng #${incident.room_id}`,
        roomId: room?.id ?? incident.room_id ?? null, amount: Number(incident.repair_cost || 0),
        status: incident.status === 'completed' ? 'completed' : 'pending', overdue: false,
      };
    });
    return [...billRows, ...manualRows, ...incidentRows].sort((a, b) => b.date.localeCompare(a.date) || b.rawId - a.rawId);
  }, [houses, rooms, contracts, tenants, bills, manual, incidents]);

  const pending = rows.filter(r => r.status === 'pending');
  const completed = rows.filter(r => r.status === 'completed');
  const inOverviewMonth = (item) =>
    (item.accountingDate || item.date?.slice(0, 7)) === overviewMonth;
  const monthlyPendingRows = pending.filter(inOverviewMonth);
  const monthlyCompletedRows = completed.filter(inOverviewMonth);
  const visible = monthlyPendingRows.filter(r => filter === 'all' || r.direction === filter);
  const pendingIncome = monthlyPendingRows.filter(r => r.direction === 'income');
  const pendingExpense = monthlyPendingRows.filter(r => r.direction === 'expense');
  const sum = items => items.reduce((n, r) => n + r.amount, 0);


  
  /* ================================
    OVERVIEW - THỐNG KÊ THEO THÁNG
  ================================ */

  // Giao dịch đã hoàn tất thuộc tháng đang chọn
  const monthlyCompleted = monthlyCompletedRows;

  // Giao dịch chờ xử lý thuộc tháng đang chọn
  const monthlyPending = monthlyPendingRows;

  // Tổng thu đã xác nhận trong tháng
  const monthlyTotalIncome = monthlyCompleted
    .filter((item) => item.direction === "income")
    .reduce((total, item) => total + Math.abs(Number(item.amount) || 0), 0);

  // Tổng chi đã xác nhận trong tháng
  const monthlyTotalExpense = monthlyCompleted
    .filter((item) => item.direction === "expense")
    .reduce((total, item) => total + Math.abs(Number(item.amount) || 0), 0);

  // Tổng tiền chưa thanh toán trong tháng (Chưa thu + Chưa chi)
  const monthlyTotalPending = monthlyPending.reduce(
    (total, item) => total + Math.abs(Number(item.amount) || 0),
    0
  );

  // Số khoản đang chờ xử lý trong tháng
  const monthlyPendingCount = monthlyPending.length;

  // Số giao dịch đã hoàn tất trong tháng
  const monthlyTransactionCount = monthlyCompleted.length;

  // Format MM/YYYY
  const overviewMonthLabel = overviewMonth
    ? overviewMonth.split("-").reverse().join("/")
    : "";



  const normalizeText = (value) =>
    String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .trim();

  const fromIso = parseTransactionDate(dateFrom);
  const toIso = parseTransactionDate(dateTo);

  const filteredCompleted = monthlyCompletedRows.filter((item) => {
    // 1. Tìm kiếm nội dung, tên khách, phòng, nhà và mã hóa đơn
    const keyword = normalizeText(searchQuery);

    const searchableText = normalizeText([
      item.description,
      item.subtitle,
      item.location,
      item.id,
      item.rawId,
    ].join(" "));

    const matchesSearch =
      !keyword || searchableText.includes(keyword);

    // 2. Lọc theo khoảng thời gian
    const matchesDateFrom =
      !fromIso || item.date >= fromIso;

    const matchesDateTo =
      !toIso || item.date <= toIso;

    // 3. Lọc theo loại giao dịch
    const matchesType =
      typeFilter === "all" ||
      item.direction === typeFilter;

    // 4. Lọc theo phòng
    const matchesRoom =
      roomFilter === "all" ||
      (roomFilter === "house" && item.roomId == null) ||
      (
        roomFilter !== "house" &&
        String(item.roomId) === roomFilter
      );

    return (
      matchesSearch &&
      matchesDateFrom &&
      matchesDateTo &&
      matchesType &&
      matchesRoom
    );
  });

  const resetTransactionFilters = () => {
    setSearchQuery("");
    setDateFrom("");
    setDateTo("");
    setTypeFilter("all");
    setRoomFilter("all");
  };


  async function complete(item, accountingMonth) {
    if (item.kind === 'manual' && !accountingMonth) {
      const now = new Date();
      const currentMonth = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
      const startMonth = item.date.slice(0, 7);
      if (startMonth !== currentMonth) {
        setMenu(null);
        setConfirmationError("");
        setConfirmation({ item, month: startMonth, currentMonth });
        return;
      }
      const label = item.direction === 'income' ? 'đã thu' : 'đã chi';
      if (!window.confirm('Xác nhận ' + label + ' ' + money(item.amount) + ' cho "' + item.description + '"?')) return;
    }

    setBusy(item.id); setMenu(null);
    try {
      if (item.kind === 'incident') {
        navigate('/incidents', { state: { highlightIncidentId: item.rawId } });
        return;
      }
      if (item.kind === 'bill') {
        const { data: bill } = await api.get(`/bills/${item.rawId}`);
        if (bill.status === 'pending') {
          window.alert('Hóa đơn chưa gửi. Vui lòng kiểm tra và gửi email tại trang Hóa đơn.');
          return;
        }
        if (bill.status === 'sent') {
          const roomName = item.roomName || 'không xác định';
          const houseName = item.houseName || 'không xác định';
          if (!window.confirm(`Bạn xác nhận khách thuê đã thanh toán và bạn đã nhận ${money(bill.total_amount)} cho hóa đơn tháng ${monthVN(bill.billing_month)} của phòng ${roomName} của nhà ${houseName}?`)) return;
          await api.patch(`/bills/${item.rawId}`, { status: 'paid' });
        } else if (bill.status !== 'paid') {
          window.alert('Không thể xác nhận thanh toán ở trạng thái hiện tại của hóa đơn.');
          return;
        }
      } else {
        await api.patch("/transactions/" + item.rawId + "/complete", accountingMonth ? { accounting_month: accountingMonth } : undefined);
        setConfirmation(null);
      }
      await load();
    } catch (err) {
      if (accountingMonth) setConfirmationError(errorText(err));
      else window.alert(errorText(err));
    } finally { setBusy(null); }
  }

  async function remove(item) {
    if (item.kind !== 'manual') return;
    if (!window.confirm(`Xóa giao dịch "${item.description}"? Hành động này không thể hoàn tác.`)) return;
    setBusy(item.id); setMenu(null); setCompletedMenu(null);
    try { await api.delete(`/transactions/${item.rawId}`); await load(); }
    catch (err) { window.alert(errorText(err)); }
    finally { setBusy(null); }
  }

  const table = (items, waiting) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1050px] text-sm text-left">
        <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-y border-slate-100">
          <tr>
            {['Ngày tháng năm','Nội dung','Loại','Toàn nhà / Phòng','Số tiền','Trạng thái',...(waiting ? ['Cập nhật'] : []), 'Thao tác'].map(label => <th key={label} className="px-4 py-3 font-medium whitespace-nowrap">{label}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map(item => <tr key={item.id} className="hover:bg-slate-50/70">
            <td className="px-4 py-4 whitespace-nowrap text-slate-700 font-medium">{item.displayDate || dateVN(item.date)}</td>
            <td className="px-4 py-4 min-w-[220px]"><div className="font-semibold text-slate-800">{item.description}</div><div className="text-xs text-slate-400 mt-1">{item.subtitle}</div></td>
            <td className="px-4 py-4"><span className="inline-flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${item.direction === 'income' ? 'bg-emerald-500' : 'bg-rose-500'}`} />{item.direction === 'income' ? 'Thu' : 'Chi'}</span></td>
            <td className="px-4 py-4 text-slate-700 whitespace-nowrap">{item.location}</td>
            <td className={`px-4 py-4 font-semibold whitespace-nowrap ${item.direction === 'income' ? 'text-emerald-700' : 'text-rose-600'}`}>{item.direction === 'income' ? '+' : '−'}{money(item.amount)}</td>
            <td className="px-4 py-4"><span className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${waiting ? item.overdue ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{waiting ? item.direction === 'income' ? 'Chưa thu' : 'Chưa chi' : item.direction === 'income' ? 'Đã thu' : 'Đã chi'}</span>{item.overdue && <div className="text-xs text-red-600 mt-1">Quá hạn</div>}</td>
            {waiting && <>
              <td className="px-4 py-4"><button disabled={busy !== null} onClick={() => complete(item)} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-lg px-3 py-2 font-semibold whitespace-nowrap">{busy === item.id ? 'Đang xử lý...' : 'Cập nhật'}</button></td>
              <td className="px-4 py-4 relative">
                <button aria-label={`Thao tác ${item.description}`} aria-expanded={menu === item.id} onClick={() => setMenu(menu === item.id ? null : item.id)} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500"><MoreHorizontal size={20}/></button>
                {menu === item.id && <div className="absolute right-3 top-12 z-30 w-44 bg-white border border-slate-200 rounded-lg shadow-lg py-1">
                  {item.kind === 'manual' ? <>
                    <button className="block w-full text-left px-4 py-2 hover:bg-slate-50" onClick={() => { setMenu(null); setModal({ record: item.raw }); }}>Sửa</button>
                    <button className="block w-full text-left px-4 py-2 text-red-600 hover:bg-red-50" onClick={() => remove(item)}>Xóa</button>
                  </> : item.kind === 'incident' ? <>
                    <button className="block w-full text-left px-4 py-2 hover:bg-slate-50" onClick={() => { setMenu(null); navigate('/incidents', { state: { highlightIncidentId: item.rawId } }); }}>Xem tại Sự cố</button>
                    <p className="px-4 py-2 text-xs text-slate-500">Cập nhật trạng thái và chi phí tại Sự cố.</p>
                  </> : <>
                    <a className="block px-4 py-2 hover:bg-slate-50" href="/bills">Sửa tại Hóa đơn</a>
                    <p className="px-4 py-2 text-xs text-slate-500">Không thể xóa trực tiếp hóa đơn từ Giao dịch.</p>
                  </>}
                </div>}
              </td>
            </>}
            {!waiting && (
              <td className="px-4 py-4 text-center">
                {item.direction === 'expense' && (item.kind === 'manual' || item.kind === 'incident') && (
                  <button
                    type="button"
                    aria-label={`Thao tác ${item.description}`}
                    title="Sửa hoặc xóa giao dịch"
                    aria-expanded={completedMenu?.item.id === item.id}
                    disabled={busy !== null}
                    onClick={(event) => item.kind === 'incident' ? navigate('/incidents', { state: { highlightIncidentId: item.rawId } }) : toggleCompletedMenu(event, item)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <MoreHorizontal size={20} />
                  </button>
                )}
              </td>
            )}
          </tr>)}
        </tbody>
      </table>
    </div>
  );

  return <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10" >
    <header className="flex flex-wrap justify-between gap-4 items-start mb-7">
      <div><h1 className="text-3xl font-bold text-slate-900">Giao dịch</h1><p className="text-slate-500 text-sm mt-2">Theo dõi và quản lý khoản thu, chi.</p></div>
      <button onClick={() => setModal({})} className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold"><Plus size={18}/> Thêm giao dịch</button>
    </header>
    {error && <p className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg mb-5" role="alert">{error}</p>}
    
    
    {/* OVERVIEW SECTION */}
    <div className="mb-6">

      {/* HEADER & MONTH PICKER */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="text-sm font-semibold text-slate-700">
          Tổng quan giao dịch
        </h2>

        <div className="flex items-center gap-2">
          <label
            htmlFor="overview-month"
            className="text-sm text-slate-500"
          >
            Tháng thống kê:
          </label>

          <VietnameseMonthPicker
            id="overview-month"
            value={overviewMonth}
            onChange={setOverviewMonth}
            align="right"
          />
        </div>
      </div>

      {/* 4 OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        {/* TỔNG THU */}
        <div className="p-5 border-b sm:border-r xl:border-b-0 border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 font-bold">
              +
            </span>
            <span className="text-sm text-slate-500">Tổng thu</span>
          </div>

          <p className="text-xl font-bold text-slate-900">
            {money(monthlyTotalIncome)}
          </p>

          <p className="text-xs text-slate-400 mt-2">
            {monthlyCompleted.filter(
              (item) => item.direction === "income"
            ).length} giao dịch thu · {overviewMonthLabel}
          </p>
        </div>

        {/* TỔNG CHI */}
        <div className="p-5 border-b xl:border-r xl:border-b-0 border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-rose-50 text-rose-600 font-bold">
              −
            </span>
            <span className="text-sm text-slate-500">Tổng chi</span>
          </div>

          <p className="text-xl font-bold text-slate-900">
            {money(monthlyTotalExpense)}
          </p>

          <p className="text-xs text-slate-400 mt-2">
            {monthlyCompleted.filter(
              (item) => item.direction === "expense"
            ).length} giao dịch chi · {overviewMonthLabel}
          </p>
        </div>

        {/* CHƯA THANH TOÁN */}
        <div className="p-5 border-b sm:border-b-0 sm:border-r border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-50 text-amber-600 font-bold">
              !
            </span>
            <span className="text-sm text-slate-500">
              Chưa thanh toán
            </span>
          </div>

          <p className="text-xl font-bold text-slate-900">
            {money(monthlyTotalPending)}
          </p>

          <p className="text-xs text-slate-400 mt-2">
            {monthlyPendingCount} khoản cần xử lý · {overviewMonthLabel}
          </p>
        </div>

        {/* SỐ GIAO DỊCH */}
        <div className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600 font-bold">
              #
            </span>
            <span className="text-sm text-slate-500">
              Số giao dịch
            </span>
          </div>

          <p className="text-xl font-bold text-slate-900">
            {monthlyTransactionCount} giao dịch
          </p>

          <p className="text-xs text-slate-400 mt-2">
            Đã hoàn tất · Tháng {overviewMonthLabel}
          </p>
        </div>

      </div>
    </div>


    <section className="bg-white border border-slate-200 rounded-xl mb-6 overflow-visible">
      <div className="p-5 flex flex-wrap justify-between items-center border-b border-slate-100 gap-3"><div><h2 className="font-semibold flex gap-2 items-center"><Clock3 size={19} className="text-amber-600"/> Danh sách giao dịch chờ xử lý</h2><p className="text-xs text-slate-500 mt-1">Chưa thu: {pendingIncome.length} ({money(sum(pendingIncome))}) · Chưa chi: {pendingExpense.length} ({money(sum(pendingExpense))})</p></div><button disabled={loading} onClick={() => load()} className="text-sm text-blue-600 flex gap-2 items-center"><RefreshCw size={15}/> Làm mới</button></div>
      <div className="flex gap-2 flex-wrap px-5 py-4">{[['all','Tất cả',pending.length],['income','Chưa thu',pendingIncome.length],['expense','Chưa chi',pendingExpense.length]].map(([key,label,count]) => <button key={key} onClick={() => setFilter(key)} className={`rounded-lg px-3 py-2 text-sm border ${filter === key ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'}`}>{label} ({count})</button>)}</div>
      {loading ? <p className="text-center py-12 text-slate-500">Đang tải...</p> : visible.length ? table(visible, true) : <p className="text-center py-12 text-slate-500">Không có giao dịch đang chờ xử lý.</p>}
    </section>
    
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">

      {/* SEARCH & FILTER */}
      <div className="px-5 py-5 border-b border-slate-200">

        {/* Search input */}
        <div className="relative max-w-[720px] mb-5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo nội dung, phòng hoặc khách thuê..."
            aria-label="Tìm kiếm giao dịch"
            className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
          />

          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-end gap-3">

          {/* Date range */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-500">
              Khoảng thời gian
            </label>

            <div className="flex items-center gap-2">
              <TransactionDateInput label="Từ ngày" value={dateFrom} onChange={setDateFrom} isoDate={fromIso} max={toIso} />

              <span className="text-slate-400">–</span>

              <TransactionDateInput label="Đến ngày" value={dateTo} onChange={setDateTo} isoDate={toIso} min={fromIso} />
            </div>
          </div>

          {/* Transaction type */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-500">
              Loại giao dịch
            </label>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="min-w-[150px] border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="all">Tất cả</option>
              <option value="income">Thu</option>
              <option value="expense">Chi</option>
            </select>
          </div>

          {/* Room */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-500">
              Phòng
            </label>

            <select
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
              className="min-w-[180px] border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="all">Tất cả phòng</option>
              <option value="house">Toàn nhà</option>

              {rooms.map((room) => {
                const house = houses.find(
                  (h) => String(h.id) === String(room.house_id)
                );

                return (
                  <option key={room.id} value={String(room.id)}>
                    {house?.name || "Nhà trọ"} - Phòng {room.room_number}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Reset filters */}
          <button
            type="button"
            onClick={resetTransactionFilters}
            className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
          >
            Xóa bộ lọc
          </button>

        </div>
      </div>

      {/* Transaction list heading */}
      <div className="p-5 border-b border-slate-100">
        <h2 className="font-semibold text-slate-900">
          Danh sách giao dịch
        </h2>

        <p className="text-xs text-slate-500 mt-1">
          Hiển thị {filteredCompleted.length} trong tổng số{" "}
          {monthlyCompletedRows.length} giao dịch trong tháng {overviewMonthLabel}
        </p>
      </div>

      {/* Transaction table */}
      {loading ? (
        <p className="text-center py-12 text-slate-500">
          Đang tải...
        </p>
      ) : filteredCompleted.length > 0 ? (
        table(filteredCompleted, false)
      ) : (
        <div className="text-center py-12 text-slate-500">
          <ReceiptText
            size={32}
            className="mx-auto mb-3 text-slate-300"
          />

          <p>Không tìm thấy giao dịch phù hợp.</p>

          <button
            type="button"
            onClick={resetTransactionFilters}
            className="mt-3 text-sm text-blue-600 hover:underline"
          >
            Xóa bộ lọc
          </button>
        </div>
      )}

    </section>

    {completedMenu && createPortal(<>
      <button
        type="button"
        className="fixed inset-0 z-[110] cursor-default"
        aria-label="Đóng menu thao tác"
        onClick={() => setCompletedMenu(null)}
      />
      <div
        role="menu"
        className="fixed z-[111] w-44 bg-white border border-slate-200 rounded-lg shadow-xl py-1"
        style={{ left: completedMenu.left, top: completedMenu.top, transform: completedMenu.upwards ? 'translateY(-100%)' : undefined }}
      >
        <button role="menuitem" type="button" className="block w-full text-left px-4 py-2 hover:bg-slate-50" onClick={() => {
          const item = completedMenu.item;
          setCompletedMenu(null);
          setModal({ record: item.raw });
        }}>Sửa</button>
        <button role="menuitem" type="button" className="block w-full text-left px-4 py-2 text-red-600 hover:bg-red-50" onClick={() => remove(completedMenu.item)}>Xóa</button>
      </div>
    </>, document.body)}
    {confirmation && <FormModal title={confirmation.item.direction === "income" ? "Xác nhận đã thu" : "Xác nhận đã chi"}
      onClose={() => setConfirmation(null)} closeDisabled={busy !== null} submitDisabled={busy !== null}
      submitLabel={busy !== null ? "Đang cập nhật..." : "Xác nhận"}
      onSubmit={event => { event.preventDefault(); if (busy === null) complete(confirmation.item, confirmation.month); }}>
      <p className="text-sm text-slate-700">{confirmation.item.description} · {money(confirmation.item.amount)}</p>
      <fieldset disabled={busy !== null} className="space-y-2">
        <label htmlFor="confirm-accounting-month" className="block text-sm font-medium text-slate-700">Tháng ghi nhận trên Tài chính</label>
        <div className="flex flex-wrap gap-2">
          {[confirmation.item.date.slice(0, 7), confirmation.currentMonth].map(month => <button key={month} type="button"
            aria-pressed={confirmation.month === month} onClick={() => setConfirmation({ ...confirmation, month })}
            className="rounded-lg border px-3 py-2 text-sm aria-pressed:border-blue-500 aria-pressed:text-blue-700">{monthVN(month)}</button>)}
        </div>
        <VietnameseMonthPicker id="confirm-accounting-month" value={confirmation.month} onChange={month => setConfirmation({ ...confirmation, month })} />
      </fieldset>
      {confirmationError && <p role="alert" className="text-sm text-red-600">{confirmationError}</p>}
    </FormModal>}
    {modal && <TransactionFormModal houses={houses} rooms={rooms} loading={loading} record={modal.record}
      onSaved={() => { setModal(null); load(); }} onClose={() => setModal(null)} />}
  </div>;
}
