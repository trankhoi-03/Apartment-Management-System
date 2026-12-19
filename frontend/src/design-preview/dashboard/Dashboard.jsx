import { useEffect, useId, useRef, useState } from 'react';
import {
  SquaresFourIcon, BuildingsIcon, UsersIcon, ReceiptIcon, WarningIcon,
  UserIcon, ArrowsLeftRightIcon, ChartBarIcon, FileTextIcon, IdentificationCardIcon,
  DropIcon, WrenchIcon, InfoIcon, LockSimpleIcon, ArrowsClockwiseIcon,
  SlidersHorizontalIcon, XIcon, ArrowUpRightIcon, ArrowDownRightIcon,
} from '@phosphor-icons/react';
import { ResponsiveNavigation } from '../../components/ui/Navigation';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Select';
import { houses, groups, roomStats, cash, cost, scenarios } from './fixtures';
import './Dashboard.css';

const navigationItems = [
  ['overview', 'Tổng quan vận hành', SquaresFourIcon],
  ['rooms', 'Phòng và Hợp đồng', BuildingsIcon],
  ['tenants', 'Khách thuê', UsersIcon],
  ['invoices', 'Hóa đơn', ReceiptIcon],
  ['issues', 'Sự cố', WarningIcon],
  ['staff', 'Nhân viên', UserIcon],
  ['transactions', 'Giao dịch', ArrowsLeftRightIcon],
  ['analytics', 'Phân tích tài chính', ChartBarIcon],
].map(([id, label, Icon]) => ({ id, label, Icon }));
const groupIcons = [ReceiptIcon, FileTextIcon, IdentificationCardIcon, DropIcon, WrenchIcon];
const units = ['hóa đơn', 'hợp đồng', 'bản ghi', 'phòng', 'sự cố'];
const account = { name: 'Quản lý', organization: 'GK Rentkit' };
const houseOptions = [{ value: 'all', label: 'Tất cả nhà trọ' }, ...houses.map((label, i) => ({ label, value: String(i) }))];
const scenarioOptions = scenarios.map(([value, label]) => ({ value, label }));
const formatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });
const fmt = n => formatter.format(n);
const vnd = n => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Math.round(n * 1e6));
const statusLabels = { 'Chưa thu': 'Chưa xử lý', 'Chưa ghi': 'Chưa xử lý', 'Chưa đăng ký': 'Chưa xử lý' };
const variants = { 'Quá hạn': 'error', 'Sắp hết hạn': 'warning', 'Đã tiếp nhận': 'info', 'Đang xử lý': 'primary', 'Đã xử lý': 'success' };

function RecordBadge({ status }) {
  const label = status.startsWith('Còn ') ? 'Sắp hết hạn' : statusLabels[status] ?? status;
  return <Badge variant={variants[label] ?? 'neutral'}>{label}</Badge>;
}
function Card({ className = '', labelledBy, children }) {
  return <section className={'dash-card ' + className} aria-labelledby={labelledBy}>{children}</section>;
}
function Feedback({ title, children }) {
  return <div className="dash-note"><InfoIcon size={20} aria-hidden="true" /><div><b>{title}</b>{children}</div></div>;
}
function RetryButton({ onRetry, pending }) {
  return <Button size="sm" variant="outline-neutral" loading={pending} onClick={onRetry}>{pending ? 'Đang tải lại…' : 'Thử tải lại'}</Button>;
}
function WorkPanel({ scopeTitle, rows, unavailable, mode, group, setGroup, expanded, setExpanded, onRoom, retry }) {
  const id = useId();
  const active = groups[group];
  const records = rows(group);
  const unknown = unavailable(group);
  const count = records.length;
  const overdue = records.filter(r => r[2] === 'Quá hạn').length;
  const expiring = records.filter(r => r[2] === 'Sắp hết hạn').length;
  const hint = unknown ? 'Chưa xác định số lượng' : [
    count + ' hóa đơn · trong đó ' + overdue + ' quá hạn',
    count + ' hợp đồng · trong 30 ngày tới',
    count + ' bản ghi lưu trú · ' + overdue + ' quá hạn · ' + expiring + ' sắp hết hạn',
    count + ' phòng · kỳ tháng 12',
    count + ' sự cố · tiếp nhận và xử lý',
  ][group];
  return <Card className="dash-work" labelledBy={id + '-title'}>
    <div className="dash-panel-head"><h2 id={id + '-title'}>Việc cần xử lý</h2><span className="dash-caption">{scopeTitle}</span></div>
    <div className="dash-split">
      <div className="dash-groups" role="group" aria-label="Nhóm công việc">
        {groups.map((g, k) => {
          const Icon = groupIcons[k];
          return <button type="button" key={g.name} className="dash-group" aria-controls={id + '-records'} aria-pressed={k === group}
            aria-label={g.name + ', ' + (unavailable(k) ? 'chưa có số liệu' : rows(k).length + ' ' + units[k])}
            onClick={() => setGroup(k)}>
            <span className="dash-group-name"><Icon size={20} aria-hidden="true" />{g.name}</span>
            <strong>{unavailable(k) ? '—' : rows(k).length}</strong>
          </button>;
        })}
      </div>
      <div className="dash-records" id={id + '-records'} role="region" aria-label="Danh sách của nhóm đã chọn">
        <h3>{active.name}</h3><p className="dash-caption dash-record-caption">{hint}</p>
        {unknown ? <><Feedback title="Chưa tải được danh sách">{mode === 'roomfail' ? 'Thiếu dữ liệu phòng để lọc đúng nhà.' : 'Nguồn hóa đơn chưa phản hồi.'}</Feedback><RetryButton {...retry} /></> :
          count === 0 ? <div className="dash-blank"><Feedback title={'Không có ' + units[group] + ' cần theo dõi'}>{scopeTitle} · Đã tải dữ liệu của nhóm này.</Feedback></div> :
          <>
            {records.slice(0, expanded ? count : 3).map(r => <div className="dash-row" key={r[0] + '-' + r[1]}>
              <div className="dash-row-main"><div className="dash-room-ident"><span>{houses[r[0]]}</span><span aria-hidden="true">/</span>
                <button type="button" className="dash-text-action" aria-label={'Mở phòng ' + r[1] + ' · ' + houses[r[0]]} onClick={() => onRoom(r)}>Phòng {r[1]}</button>
              </div><div className="dash-row-meta">{group === 1 ? r[3] + ' · ' + r[2].toLowerCase() : group === 2 && r[2] === 'Chưa đăng ký' ? r[3] + ' · chưa đăng ký' : r[3]}</div></div>
              <RecordBadge status={r[2]} />
            </div>)}
            {count > 3 && <div className="dash-listfoot"><span className="dash-caption">{expanded ? count : 3} / {count} {units[group]}</span>
              <button type="button" className="dash-text-action" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Thu gọn' : 'Xem tất cả'}</button></div>}
          </>}
      </div>
    </div>
  </Card>;
}

function Metric({ label, value, unit, change, caption }) {
  const Trend = change > 0 ? ArrowUpRightIcon : ArrowDownRightIcon;
  return <div className="dash-kpi"><div className="dash-kpi-label">{label}</div>
    <div className="dash-kpi-value"><b className="dash-number">{value == null ? '—' : fmt(value)}</b>{value != null && <span>{unit}</span>}</div>
    <div className="dash-comparison">{change == null ? <span>{caption ?? 'Chưa có kỳ so sánh'}</span> : <>
      <span className={'dash-trend ' + (change > 0 ? 'up' : 'down')}><Trend size={14} aria-hidden="true" />{change > 0 ? '+' : '−'}{fmt(Math.abs(change))}%</span><span>so với tháng trước</span>
    </>}</div>
  </div>;
}
function Summary({ house, scope, mode, billsMissing, revenue }) {
  const id = useId();
  const [tenants, revenueDelta, tenantDelta] = { all: [27, -8.1, 8], 0: [16, -7.9, 6.7], 1: [11, -8.3, 10] }[house];
  const unpaid = scope.reduce((sum, h) => sum + [6.1, 5.9][h], 0);
  const tenantKnown = !['roomfail', 'zero'].includes(mode);
  const history = mode !== 'history';
  const metrics = [
    { label: 'Doanh thu', value: billsMissing ? null : Math.round(revenue * 1e6), unit: '₫', change: !billsMissing && history ? revenueDelta : null },
    { label: 'Đã thu', value: billsMissing ? null : Math.round((revenue - unpaid) * 1e6), unit: '₫', caption: 'Trong kỳ tháng 12' },
    { label: 'Chưa thu', value: billsMissing ? null : Math.round(unpaid * 1e6), unit: '₫', caption: 'Trong kỳ tháng 12' },
    { label: 'Khách thuê hiện tại', value: tenantKnown ? tenants : null, unit: 'hợp đồng', change: tenantKnown && history ? tenantDelta : null },
  ];
  return <Card className="dash-summary" labelledBy={id}><div className="dash-summary-head"><h2 id={id}>Tổng quan</h2><span className="dash-caption">Tháng 12/2026 · Dữ liệu mẫu</span></div>
    <div className="dash-kpis">{metrics.map(m => <Metric key={m.label} {...m} />)}</div>
  </Card>;
}
const occupancyColors = ['var(--primitive-color-brand-400)', 'var(--primitive-color-neutral-200)', 'var(--primitive-color-warning-200)'];
function RoomRing({ counts, total }) {
  const stops = counts.flatMap((count, i) => {
    if (!count) return [];
    const start = counts.slice(0, i).reduce((sum, n) => sum + n, 0) / total * 100;
    const end = start + count / total * 100;
    const stop = occupancyColors[i] + ' ' + start + '% ' + end + '%';
    return [stop];
  });
  return <div className="dash-ring" style={{ background: 'conic-gradient(' + stops.join(',') + ')' }}>
    <div className="dash-ring-label"><b className="dash-number">{fmt(100 * counts[0] / total)}%</b><span>Tỷ lệ lấp đầy</span></div>
  </div>;
}
function Rooms({ counts, mode, retry }) {
  const id = useId();
  const total = counts.reduce((a, b) => a + b, 0);
  return <Card className="dash-rooms" labelledBy={id}><h2 id={id}>Tình trạng phòng</h2>
    {mode === 'roomfail' ? <><Feedback title="Chưa tải được dữ liệu phòng">Chưa xác định tổng phòng và tỷ lệ lấp đầy.</Feedback><RetryButton {...retry} /></> :
      mode === 'unknown' ? <><p className="dash-occup"><b className="dash-number">{total}</b> phòng</p><Feedback title="Chưa đủ dữ liệu phân loại">Chưa tính tỷ lệ lấp đầy khi trạng thái phòng chưa xác định.</Feedback></> :
      <><div className="dash-room-body">{total ? <RoomRing counts={counts} total={total} /> : <Feedback title="0 phòng">Chưa có tỷ lệ lấp đầy.</Feedback>}
        <dl className="dash-roomlist"><div><dt>Tổng phòng</dt><dd>{total} phòng</dd></div>
          {['Đang thuê', 'Đang trống', 'Bảo trì'].map((label, i) => <div key={label}><dt><i aria-hidden="true" className="dash-swatch" style={{ background: occupancyColors[i] }} />{label}</dt><dd>{counts[i]} phòng</dd></div>)}</dl>
      </div><p className="dash-caption dash-roomfoot">Gồm cả phòng bảo trì trong tổng số.</p></>}
  </Card>;
}
function Finance({ revenue, expenses, mode, missing, range, setRange }) {
  const id = useId();
  const [selectedMonth, setSelectedMonth] = useState(12);
  const months = Array.from({ length: range }, (_, i) => 13 - range + i);
  const ceiling = Math.max(10, Math.ceil(Math.max(...expenses.slice(-range), ...(missing ? [] : revenue.slice(-range))) / 10) * 10);
  const describe = m => 'T' + m + '/2026 · Doanh thu: ' + (missing ? 'chưa có số liệu' : vnd(revenue[m - 1])) + ' · Chi phí: ' + vnd(expenses[m - 1]);
  return <Card className="dash-finance" labelledBy={id}><h2 id={id}>Tài chính</h2>
    <div className="dash-charttop"><h3>Doanh thu và chi phí</h3><div className="dash-periods" role="group" aria-label="Kỳ biểu đồ">
      {[3, 6, 12].map(n => <button key={n} type="button" aria-pressed={n === range} onClick={() => { setRange(n); setSelectedMonth(12); }}>{n} tháng</button>)}
    </div></div>
    {mode === 'history' ? <Feedback title="Chưa có số liệu cho biểu đồ">Chưa có dữ liệu theo tháng cho kỳ đã chọn.</Feedback> : <>
      <div className="dash-chartlegend"><span><i className="dash-swatch dash-revenue" />Doanh thu{missing && ' · thiếu dữ liệu'}</span><span><i className="dash-swatch dash-expense" />Chi phí</span></div>
      <div className="dash-chart"><div className="dash-axis" aria-hidden="true"><span>{fmt(ceiling * 1e6)}</span><span>{fmt(ceiling * 5e5)}</span><span>0</span></div>
        <div className="dash-chart-body" data-range={range}><div className="dash-plot" role="group" aria-label="Số liệu từng tháng">
          {months.map(m => <button key={m} type="button" className="dash-pair" aria-label={describe(m)}
            onPointerEnter={() => setSelectedMonth(m)} onFocus={() => setSelectedMonth(m)} onClick={() => setSelectedMonth(m)}>
            {!missing && <i className="dash-revenue" style={{ height: 100 * revenue[m - 1] / ceiling + '%' }} />}
            <i className="dash-expense" style={{ height: 100 * expenses[m - 1] / ceiling + '%' }} />
          </button>)}</div>
          <div className="dash-ticks" aria-hidden="true">{months.map(m => <span key={m}>T{m}</span>)}</div></div>
      </div><p className="dash-caption dash-chart-reading">{describe(months.includes(selectedMonth) ? selectedMonth : 12)}</p>
    </>}
  </Card>;
}

function PreviewDialog({ detail, onClose, title, children }) {
  const ref = useRef(null);
  const heading = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog.showModal();
    return () => { dialog.close(); if (opener?.isConnected) opener.focus(); };
  }, []);
  useEffect(() => { heading.current?.focus(); }, [detail]);
  return <dialog className="dash-dialog" ref={ref} aria-labelledby={id}
    onCancel={e => { e.preventDefault(); onClose(); }}
    onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose(); } }}>
    <div className="dash-dialog-head"><h2 id={id} tabIndex={-1} ref={heading}>{title}</h2>
      <Button iconOnly leadingIcon={<XIcon />} size="sm" variant="outline-neutral" aria-label="Đóng cửa sổ" onClick={onClose} /></div>
    <div className="dash-dialog-body">{children}</div>
  </dialog>;
}

/** Standalone, interactive design review. No real user data or production actions. */
export default function Dashboard({ initialMode = 'normal' }) {
  const [house, setHouse] = useState('all');
  const [group, setGroup] = useState(0);
  const [range, setRange] = useState(6);
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState(initialMode);
  const [dialog, setDialog] = useState(null);
  const [pendingMode, setPendingMode] = useState(initialMode);
  const [retrying, setRetrying] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const timer = useRef(null);
  const titleRef = useRef(null);
  const titleId = useId();
  useEffect(() => () => clearTimeout(timer.current), []);
  const scope = house === 'all' ? [0, 1] : [Number(house)];
  const scopeTitle = houseOptions.find(h => h.value === house).label;
  const blocked = ['loading', 'nohouse', 'denied'].includes(mode);
  const billsMissing = mode === 'partial' || (mode === 'roomfail' && house !== 'all');
  const unavailable = k => k === 0 ? billsMissing : mode === 'roomfail' && house !== 'all';
  const rows = k => mode === 'empty' || (mode === 'zero' && k !== 0) ? [] : groups[k].rows.filter(r => scope.includes(r[0]));
  const series = set => set[0].map((_, i) => scope.reduce((sum, h) => sum + set[h][i], 0));
  const revenue = series(cash);
  const counts = [0, 1, 2].map(i => mode === 'zero' ? 0 : scope.reduce((sum, h) => sum + roomStats[h][i], 0));
  const stopRetry = () => { clearTimeout(timer.current); timer.current = null; setRetrying(false); };
  const retry = { pending: retrying, onRetry: () => {
    if (timer.current != null) return;
    setRetrying(true); setAnnouncement('Đang tải lại dữ liệu mẫu');
    timer.current = setTimeout(() => { timer.current = null; setRetrying(false); setMode('normal'); setAnnouncement('Đã tải lại dữ liệu giả lập'); titleRef.current?.focus(); }, 420);
  } };
  const switchHouse = e => { stopRetry(); setHouse(e.target.value); setExpanded(false); setAnnouncement('Đã cập nhật phạm vi ' + houseOptions.find(h => h.value === e.target.value).label); };
  const applyMode = () => { stopRetry(); setMode(pendingMode); setExpanded(false); setDialog(null); setAnnouncement('Trạng thái thử: ' + scenarios.find(s => s[0] === pendingMode)[1]); };
  const openModule = id => { if (id !== 'overview') setDialog({ type: 'module', title: navigationItems.find(n => n.id === id).label }); };
  const close = () => setDialog(null);
  const closeButton = label => <Button variant="outline-neutral" size="sm" onClick={close}>{label}</Button>;
  const blockedState = {
    nohouse: [BuildingsIcon, 'Chưa có nhà trong phạm vi quản lý', 'Các nhóm việc và số liệu sẽ xuất hiện khi có nhà được liên kết.'],
    denied: [LockSimpleIcon, 'Chưa có quyền xem Dashboard', 'Liên hệ người quản lý để kiểm tra quyền truy cập.'],
    loading: [ArrowsClockwiseIcon, 'Đang tải dữ liệu', 'Đang lấy dữ liệu cho ' + scopeTitle + '.'],
  }[mode];
  const room = dialog?.room;
  const bill = room && !unavailable(0) && rows(0).find(r => r[0] === room[0] && r[1] === room[1]);
  return <div className="gk-dashboard" lang="vi">
    <a className="dash-skip" href={'#' + titleId}>Đến nội dung chính</a>
    <ResponsiveNavigation items={navigationItems} appearance="white" activeId="overview" account={account}
      onSelect={openModule} onSettings={() => setDialog({ type: 'account', title: 'Cài đặt' })}
      onSignOut={() => setDialog({ type: 'account', title: 'Đăng xuất' })}>
      <div className="dash-workspace">
        <div className="dash-review-bar"><Button size="sm" variant="outline-neutral" leadingIcon={<SlidersHorizontalIcon />}
          aria-haspopup="dialog" onClick={() => { setPendingMode(mode); setDialog({ type: 'review', title: 'Kiểm tra bản thử' }); }}>Bản thử · Dữ liệu giả lập</Button></div>
        <main className="dash-main">
          <div className="dash-pagehead"><div><h1 ref={titleRef} id={titleId} tabIndex={-1}>Tổng quan vận hành</h1><p className="dash-subtitle">Nắm bắt nhanh tình hình kinh doanh và các công việc cần xử lý.</p></div>
            {!['nohouse', 'denied'].includes(mode) && <div className="dash-house-control"><Select label="Nhà đang chọn" size="md" leadingIcon={<BuildingsIcon />} options={houseOptions} value={house} onChange={switchHouse} disabled={mode === 'loading'} /></div>}
          </div>
          {blocked ? <div className="dash-card dash-state" role="status" aria-busy={mode === 'loading'}>
            {(() => { const Icon = blockedState[0]; return <Icon size={24} aria-hidden="true" />; })()}<h2>{blockedState[1]}</h2><p>{blockedState[2]}</p>
            {mode === 'loading' && <><div className="dash-skeleton" /><div className="dash-skeleton short" /></>}
          </div> : <div className="dash-grid">
            <WorkPanel scopeTitle={scopeTitle} rows={rows} unavailable={unavailable} mode={mode} group={group}
              setGroup={k => { setGroup(k); setExpanded(false); setAnnouncement(groups[k].name); }} expanded={expanded}
              setExpanded={setExpanded} onRoom={r => setDialog({ type: 'room', title: 'Phòng ' + r[1], room: r })} retry={retry} />
            <Summary house={house} scope={scope} mode={mode} billsMissing={billsMissing} revenue={revenue[11]} />
            <Finance key={house + mode} revenue={revenue} expenses={series(cost)} range={range} setRange={setRange} mode={mode} missing={billsMissing} />
            <Rooms counts={counts} mode={mode} retry={retry} />
          </div>}
        </main>
      </div>
    </ResponsiveNavigation>
    <p role="status" className="dash-sr">{announcement}</p>
    {dialog && <PreviewDialog detail={dialog} title={dialog.title} onClose={close}>
      {dialog.type === 'review' && <>
        <p className="dash-caption">Dashboard dành cho chủ trọ · dữ liệu giả lập ngày 08/12/2026.</p>
        <Select label="Trạng thái dữ liệu" options={scenarioOptions} value={pendingMode} onChange={e => setPendingMode(e.target.value)} />
        <details><summary>Giả định khi review</summary><p>Thứ tự năm nhóm và ba dòng xem trước là lựa chọn bố cục. Nhóm tạm trú đếm bản ghi trong bộ mẫu. Nhãn quá hạn do bộ mẫu cung cấp.</p><p>Kỳ biểu đồ chỉ đổi biểu đồ tài chính. Doanh thu, đã thu và chưa thu sử dụng số mẫu trong kỳ tháng 12 theo nhà đang chọn. Khách thuê hiện tại đếm theo hợp đồng. Lead cần chốt công thức tài chính, điều kiện hợp đồng được tính và cách xử lý kỳ gốc bằng 0. Liên kết phòng mở chi tiết mẫu. Kịch bản “không có phòng hiện tại” giữ tiền các kỳ và hóa đơn còn nợ. Thử tải lại mô phỏng một lần thành công.</p></details>
        <details><summary>Phạm vi và phụ thuộc</summary><p>Lead chốt quyền, điều kiện cảnh báo, đơn vị tạm trú, trường hợp thiếu chỉ số, định nghĩa chi phí, trạng thái phòng và mẫu số 0. Dev xác minh nguồn, phạm vi theo nhà, liên kết hồ sơ và đối soát dữ liệu khi nhiều yêu cầu chạy đồng thời.</p><p>Điều hướng sang module thật và cập nhật sự cố chờ xác minh quyền. Trợ lý AI ở giai đoạn khám phá. Bản thử dùng Design System hiện tại, không kết nối hệ thống thật.</p></details>
        <div className="dash-dialog-foot">{closeButton('Đóng')}<Button size="sm" onClick={applyMode}>Xem trạng thái</Button></div>
      </>}
      {dialog.type === 'room' && room && <><p><b>{houses[room[0]]}</b></p><p className="dash-caption">Công việc liên quan trong dữ liệu mẫu</p>
        {groups.flatMap((g, k) => unavailable(k) ? [] : rows(k).filter(r => r[0] === room[0] && r[1] === room[1]).map(r => <div className="dash-row" key={g.name}><div><b>{g.name}</b><p>{r[3]}</p></div><RecordBadge status={r[2]} /></div>))}
        <div className="dash-dialog-foot">{bill && <Button size="sm" variant="outline-neutral" onClick={() => setDialog({ type: 'bill', room, title: mode === 'missing' ? 'Chưa thể mở hóa đơn' : 'Hóa đơn · ' + bill[3].split(' · ')[0].toLowerCase() })}>Xem hóa đơn</Button>}{closeButton('Về danh sách')}</div></>}
      {dialog.type === 'bill' && (mode === 'missing' ? <Feedback title="Quyền xem đã thay đổi">Đóng cửa sổ để trở về danh sách của nhà đang chọn.</Feedback> : bill && <>
        <p><b>Phòng {bill[1]} · {houses[bill[0]]}</b></p><RecordBadge status={bill[2]} /><div className="dash-note"><div>Còn phải thu<b className="dash-number">{vnd(bill[4])}</b></div></div><p className="dash-caption">Chi tiết từ dữ liệu giả lập.</p></>)}
      {dialog.type === 'module' && <><p>Đây là điểm chuyển sang <b>{dialog.title}</b> trên sản phẩm. Bản thử tập trung vào Dashboard.</p><div className="dash-dialog-foot">{closeButton('Về Dashboard')}</div></>}
      {dialog.type === 'account' && <><p>Thao tác minh họa. Không thay đổi tài khoản hoặc phiên đăng nhập thật.</p><div className="dash-dialog-foot">{closeButton('Đóng')}</div></>}
    </PreviewDialog>}
  </div>;
}
