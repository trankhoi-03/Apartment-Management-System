import { useEffect, useId, useRef, useState } from 'react';
import {
  SquaresFourIcon, BuildingsIcon, UsersIcon, ReceiptIcon, WarningIcon,
  UserIcon, ArrowsLeftRightIcon, ChartBarIcon, FileTextIcon, IdentificationCardIcon,
  DropIcon, WrenchIcon, LockSimpleIcon,
  ArrowUpRightIcon, ArrowDownRightIcon,
} from '@phosphor-icons/react';
import { ResponsiveNavigation } from '../../components/ui/Navigation';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Select';
import { Card, CardHeader } from '../../components/ui/Card';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { SelectableList, ListItem, TextAction } from '../../components/ui/List';
import { Dialog, DialogFooter } from '../../components/ui/Dialog';
import { InlineFeedback as Feedback, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { houses, groups, roomStats, cash, cost } from './fixtures';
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
const formatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });
const fmt = n => formatter.format(n);
const vnd = n => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Math.round(n * 1e6));
const statusLabels = { 'Chưa thu': 'Chưa xử lý', 'Chưa ghi': 'Chưa xử lý', 'Chưa đăng ký': 'Chưa xử lý' };
const variants = { 'Quá hạn': 'error', 'Sắp hết hạn': 'warning', 'Đã tiếp nhận': 'info', 'Đang xử lý': 'primary', 'Đã xử lý': 'success' };

function RecordBadge({ status }) {
  const label = status.startsWith('Còn ') ? 'Sắp hết hạn' : statusLabels[status] ?? status;
  return <Badge variant={variants[label] ?? 'neutral'}>{label}</Badge>;
}
function RetryButton({ onRetry, pending }) {
  return <Button size="sm" variant="outline-neutral" loading={pending} onClick={onRetry}>{pending ? 'Đang tải lại…' : 'Thử tải lại'}</Button>;
}
function WorkPanel({ scopeTitle, rows, unavailable, mode, group, setGroup, expanded, setExpanded, onRoom }) {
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
  return <Card className="dash-work" flush labelledBy={id + '-title'}>
    <CardHeader divided><h2 id={id + '-title'}>Việc cần xử lý</h2><span className="dash-caption">{scopeTitle}</span></CardHeader>
    <div className="dash-split">
      <SelectableList className="dash-groups" label="Nhóm công việc" controls={id + '-records'} value={group} onChange={setGroup}
        items={groups.map((g, k) => ({ value: k, label: g.name, Icon: groupIcons[k], count: unavailable(k) ? '—' : rows(k).length,
          accessibleName: g.name + ', ' + (unavailable(k) ? 'chưa có số liệu' : rows(k).length + ' ' + units[k]) }))} />
      <div className="dash-records" id={id + '-records'} role="region" aria-label="Danh sách của nhóm đã chọn">
        <h3>{active.name}</h3><p className="dash-caption dash-record-caption">{hint}</p>
        {unknown ? <Feedback variant="error" title="Chưa tải được danh sách">{mode === 'roomfail' ? 'Thiếu dữ liệu phòng để lọc đúng nhà.' : 'Nguồn hóa đơn chưa phản hồi.'}</Feedback> :
          count === 0 ? <div className="dash-blank"><Feedback title={'Không có ' + units[group] + ' cần theo dõi'}>{scopeTitle} · Đã tải dữ liệu của nhóm này.</Feedback></div> :
          <>
            {records.slice(0, expanded ? count : 3).map(r => <ListItem className="dash-row" key={r[0] + '-' + r[1]} trailing={<RecordBadge status={r[2]} />}>
              <div className="dash-room-ident"><span>{houses[r[0]]}</span><span aria-hidden="true">/</span>
                <TextAction aria-label={'Mở phòng ' + r[1] + ' · ' + houses[r[0]]} onClick={() => onRoom(r)}>Phòng {r[1]}</TextAction>
              </div><div className="dash-row-meta">{group === 1 ? r[3] + ' · ' + r[2].toLowerCase() : group === 2 && r[2] === 'Chưa đăng ký' ? r[3] + ' · chưa đăng ký' : r[3]}</div>
            </ListItem>)}
            {count > 3 && <div className="dash-listfoot"><span className="dash-caption">{expanded ? count : 3} / {count} {units[group]}</span>
              <TextAction aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Thu gọn' : 'Xem tất cả'}</TextAction></div>}
          </>}
      </div>
    </div>
  </Card>;
}

function Metric({ label, value, unit, change, caption }) {
  const Trend = change > 0 ? ArrowUpRightIcon : ArrowDownRightIcon;
  return <div className="dash-kpi"><div className="dash-kpi-label">{label}</div>
    <div className="dash-kpi-value"><b className="dash-number">{value == null ? '—' : fmt(value)}</b>{value != null && <span>{unit}</span>}</div>
    <div className="dash-comparison">{value == null ? <span>{caption ?? 'Chưa có số liệu'}</span> : change == null ? <span>{caption ?? 'Chưa có kỳ so sánh'}</span> : <>
      <span className={'dash-trend ' + (change > 0 ? 'up' : 'down')}><Trend size={14} aria-hidden="true" />{change > 0 ? '+' : '−'}{fmt(Math.abs(change))}%</span><span>so với tháng trước</span>
    </>}</div>
  </div>;
}
function Summary({ house, scope, mode, billsMissing, revenue, occupiedCount, retry }) {
  const id = useId();
  const revenueDelta = { all: -8.1, 0: -7.9, 1: -8.3 }[house];
  const unpaid = scope.reduce((sum, h) => sum + [6.1, 5.9][h], 0);
  const tenantKnown = !['roomfail', 'unknown'].includes(mode);
  const history = mode !== 'history';
  const metrics = [
    { label: 'Doanh thu', value: billsMissing ? null : Math.round(revenue * 1e6), unit: '₫', change: !billsMissing && history ? revenueDelta : null, caption: billsMissing ? 'Chưa tải được dữ liệu' : undefined },
    { label: 'Đã thu', value: billsMissing ? null : Math.round((revenue - unpaid) * 1e6), unit: '₫', caption: billsMissing ? 'Chưa tải được dữ liệu' : 'Trong kỳ tháng 12' },
    { label: 'Chưa thu', value: billsMissing ? null : Math.round(unpaid * 1e6), unit: '₫', caption: billsMissing ? 'Chưa tải được dữ liệu' : 'Trong kỳ tháng 12' },
    { label: 'Khách thuê hiện tại', value: tenantKnown ? occupiedCount : null, unit: 'hợp đồng', caption: !tenantKnown ? (mode === 'roomfail' ? 'Chưa tải được dữ liệu' : 'Chưa xác định') : undefined },
  ];
  return <Card className="dash-summary" labelledBy={id}><CardHeader><h2 id={id}>Tổng quan</h2><span className="dash-caption">Tháng 12/2026 · Dữ liệu mẫu</span></CardHeader>
    {(billsMissing || mode === 'roomfail') && <Feedback className="dash-recovery" variant="error" title={mode === 'roomfail' ? 'Chưa tải được dữ liệu phòng' : 'Chưa tải được dữ liệu hóa đơn'} action={<RetryButton {...retry} />}>
      {mode === 'roomfail' ? 'Một số chỉ số và nhóm việc chưa xác định được.' : 'Các chỉ số và danh sách hóa đơn chưa có số liệu.'}
    </Feedback>}
    <div className="dash-kpis">{metrics.map(m => <Metric key={m.label} {...m} />)}</div>
  </Card>;
}
const occupancyColors = ['var(--color-chart-occupied)', 'var(--color-chart-vacant)', 'var(--color-chart-maintenance)'];
function RoomRing({ counts, total }) {
  const slices = counts.flatMap((count, i) => {
    if (!count) return [];
    const start = counts.slice(0, i).reduce((sum, n) => sum + n, 0) / total * 100;
    const end = (counts.slice(0, i).reduce((sum, n) => sum + n, 0) + count) / total * 100;
    return [{ color: occupancyColors[i], start, end, span: end - start }];
  });
  // Each boundary gets a ~3px gap at the desktop ring's centerline.
  // Reduce the gap for small slices, and omit it for a single status.
  const halfGap = (a, b) => slices.length === 1 ? 0 : Math.min(0.4, a.span * 0.2, b.span * 0.2);
  const arcs = slices.map((slice, i) => {
    const { color, start, end } = slice;
    const leading = start + halfGap(slices[(i + slices.length - 1) % slices.length], slice);
    const trailing = end - halfGap(slice, slices[(i + 1) % slices.length]);
    return { color, leading, length: trailing - leading };
  });
  return <div className="dash-ring">
    <svg className="dash-ring-arcs" aria-hidden="true" focusable="false">
      {arcs.map(({ color, leading, length }) => <circle key={color} cx="50%" cy="50%" pathLength="100" fill="none" stroke={color}
        strokeLinecap="butt" strokeDasharray={arcs.length === 1 ? undefined : `${length} ${100 - length}`}
        strokeDashoffset={arcs.length === 1 ? undefined : -leading} />)}
    </svg>
    <div className="dash-ring-label"><b className="dash-number">{fmt(100 * counts[0] / total)}%</b><span>Tỷ lệ lấp đầy</span></div>
  </div>;
}
function Rooms({ counts, mode }) {
  const id = useId();
  const total = counts.reduce((a, b) => a + b, 0);
  return <Card className="dash-rooms" labelledBy={id}><h2 id={id}>Tình trạng phòng</h2>
    {mode === 'roomfail' ? <Feedback variant="error" title="Chưa xác định tình trạng phòng">Chưa xác định tổng phòng và tỷ lệ lấp đầy.</Feedback> :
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
  const chartRef = useRef(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const view = chartRef.current;
    if (!view) return;
    let previousWidth = -1;
    const measure = () => {
      if (view.clientWidth === previousWidth) return;
      previousWidth = view.clientWidth;
      setOverflow(view.scrollWidth > view.clientWidth + 1);
      view.scrollLeft = view.scrollWidth - view.clientWidth;
      setSelectedMonth(12);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    return () => observer.disconnect();
  }, [range, mode]);
  const syncVisibleMonth = () => {
    const view = chartRef.current;
    if (!view) return;
    const rect = view.getBoundingClientRect();
    const visible = Array.from(view.querySelectorAll('[data-month]')).filter(el => {
      const r = el.getBoundingClientRect();
      return r.left >= rect.left - 1 && r.right <= rect.right + 1;
    }).map(el => Number(el.dataset.month));
    if (visible.length) setSelectedMonth(old => visible.includes(old) ? old : visible[visible.length - 1]);
  };
  const months = Array.from({ length: range }, (_, i) => 13 - range + i);
  const ceiling = Math.max(10, Math.ceil(Math.max(...expenses.slice(-range), ...(missing ? [] : revenue.slice(-range))) / 10) * 10);
  const describe = m => 'T' + m + '/2026 · Doanh thu: ' + (missing ? 'chưa có số liệu' : vnd(revenue[m - 1])) + ' · Chi phí: ' + vnd(expenses[m - 1]);
  return <Card className="dash-finance" labelledBy={id}><h2 id={id}>Tài chính</h2>
    <div className="dash-charttop"><h3>Doanh thu và chi phí</h3><SegmentedControl label="Kỳ biểu đồ" options={[3, 6, 12].map(n => ({value: n, label: n + ' tháng'}))}
      value={range} onChange={n => { setRange(n); setSelectedMonth(12); }} /></div>
    {mode === 'history' ? <Feedback title="Chưa có số liệu cho biểu đồ">Chưa có dữ liệu theo tháng cho kỳ đã chọn.</Feedback> : <>
      <div className="dash-chartlegend"><span><i className="dash-swatch dash-revenue" />Doanh thu{missing && ' · thiếu dữ liệu'}</span><span><i className="dash-swatch dash-expense" />Chi phí</span></div>
      <div className="dash-chart"><div className="dash-axis" aria-hidden="true"><span>{fmt(ceiling * 1e6)}</span><span>{fmt(ceiling * 5e5)}</span><span>0</span></div>
        <div ref={chartRef} className="dash-chart-body" data-range={range} onScroll={syncVisibleMonth}><div className="dash-plot" role="group" aria-label="Số liệu từng tháng">
          {months.map(m => <button key={m} type="button" className="dash-pair" data-month={m} aria-pressed={selectedMonth === m} aria-label={describe(m)}
            onPointerEnter={() => setSelectedMonth(m)} onFocus={e => { e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }); setSelectedMonth(m); }} onClick={() => setSelectedMonth(m)}>
            {!missing && <i className="dash-revenue" style={{ height: 100 * revenue[m - 1] / ceiling + '%' }} />}
            <i className="dash-expense" style={{ height: 100 * expenses[m - 1] / ceiling + '%' }} />
          </button>)}</div>
          <div className="dash-ticks" aria-hidden="true">{months.map(m => <span key={m} data-selected={selectedMonth === m || undefined}>T{m}</span>)}</div></div>
      </div>{overflow && <p className="dash-caption dash-scroll-hint">Cuộn ngang để xem đủ {range} tháng.</p>}<p className="dash-caption dash-chart-reading">{describe(months.includes(selectedMonth) ? selectedMonth : 12)}</p>
    </>}
  </Card>;
}

function DashboardLoading() {
  return <div className="dash-grid" role="status" aria-busy="true">
    <span className="dash-sr">Đang tải dữ liệu Dashboard</span>
    <Card className="dash-work" flush><CardHeader divided><h2>Việc cần xử lý</h2></CardHeader>
      <div className="dash-split"><div className="dash-groups dash-loading-stack">{Array.from({length: 5}, (_, i) => <Skeleton key={i} height={40} />)}</div>
        <div className="dash-records dash-loading-stack"><Skeleton width="55%" height={24}/><Skeleton width="70%"/>{Array.from({length: 3}, (_, i) => <div className="dash-loading-row" key={i}><Skeleton width="65%" height={20}/><Skeleton width="65px" height={24}/></div>)}</div></div>
    </Card>
    <Card className="dash-summary"><h2>Tổng quan</h2><div className="dash-kpis">{Array.from({length: 4}, (_, i) => <div className="dash-kpi dash-loading-stack" key={i}><Skeleton width="70%"/><Skeleton height={32}/><Skeleton width="80%"/></div>)}</div></Card>
    <Card className="dash-finance"><h2>Tài chính</h2><div className="dash-loading-stack dash-chart-loading"><Skeleton width="55%" height={20}/><Skeleton height={32} width="60%"/><Skeleton height={84}/></div></Card>
    <Card className="dash-rooms"><h2>Tình trạng phòng</h2><div className="dash-room-body"><Skeleton className="dash-ring-loading" width="140px" height={140}/><div className="dash-roomlist dash-loading-stack">{Array.from({length:4}, (_,i) => <Skeleton key={i} height={20}/>)}</div></div></Card>
  </div>;
}

/** Standalone, interactive design review. No real user data or production actions. */
export default function Dashboard({ initialMode = 'normal' }) {
  const [house, setHouse] = useState('all');
  const [group, setGroup] = useState(0);
  const [range, setRange] = useState(6);
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState(initialMode);
  const [dialog, setDialog] = useState(null);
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
  const openModule = id => { if (id !== 'overview') setDialog({ type: 'module', title: navigationItems.find(n => n.id === id).label }); };
  const close = () => setDialog(null);
  const closeButton = label => <Button variant="outline-neutral" size="sm" onClick={close}>{label}</Button>;
  const blockedState = {
    nohouse: [BuildingsIcon, 'Chưa có nhà trong phạm vi quản lý', 'Các nhóm việc và số liệu sẽ xuất hiện khi có nhà được liên kết.'],
    denied: [LockSimpleIcon, 'Chưa có quyền xem Dashboard', 'Liên hệ người quản lý để kiểm tra quyền truy cập.'],
  }[mode];
  const room = dialog?.room;
  const bill = room && !unavailable(0) && rows(0).find(r => r[0] === room[0] && r[1] === room[1]);
  return <div className="gk-dashboard" lang="vi">
    <a className="dash-skip" href={'#' + titleId}>Đến nội dung chính</a>
    <ResponsiveNavigation items={navigationItems} appearance="white" activeId="overview" account={account}
      onSelect={openModule} onSettings={() => setDialog({ type: 'account', title: 'Cài đặt' })}
      onSignOut={() => setDialog({ type: 'account', title: 'Đăng xuất' })}>
      <div className="dash-workspace">
        <main className="dash-main">
          <div className="dash-pagehead"><div><h1 ref={titleRef} id={titleId} tabIndex={-1}>Tổng quan vận hành</h1><p className="dash-subtitle">Nắm bắt nhanh tình hình kinh doanh và các công việc cần xử lý.</p></div>
            {!['nohouse', 'denied'].includes(mode) && <div className="dash-house-control">{mode === 'loading' ? <div className="dash-house-loading"><span>Nhà đang chọn</span><Skeleton className="dash-select-loading" height="var(--dash-select-height)" /></div> : <Select label="Nhà đang chọn" leadingIcon={<BuildingsIcon />} options={houseOptions} value={house} onChange={switchHouse} />}</div>}
          </div>
          {mode === 'loading' ? <DashboardLoading /> : blocked ? <Card className="dash-state"><EmptyState Icon={blockedState[0]} title={blockedState[1]}>{blockedState[2]}</EmptyState></Card> : <div className="dash-grid">
            <WorkPanel scopeTitle={scopeTitle} rows={rows} unavailable={unavailable} mode={mode} group={group}
              setGroup={k => { setGroup(k); setExpanded(false); setAnnouncement(groups[k].name); }} expanded={expanded}
              setExpanded={setExpanded} onRoom={r => setDialog({ type: 'room', title: 'Phòng ' + r[1], room: r })} />
            <Summary house={house} scope={scope} mode={mode} billsMissing={billsMissing} revenue={revenue[11]} occupiedCount={counts[0]} retry={retry} />
            <Finance key={house + mode} revenue={revenue} expenses={series(cost)} range={range} setRange={setRange} mode={mode} missing={billsMissing} />
            <Rooms counts={counts} mode={mode} />
          </div>}
        </main>
      </div>
    </ResponsiveNavigation>
    <p role="status" className="dash-sr">{announcement}</p>
    {dialog && <Dialog title={dialog.title} onClose={close} className="dash-dialog">
      {dialog.type === 'room' && room && <><p><b>{houses[room[0]]}</b></p><p className="dash-caption">Công việc liên quan trong dữ liệu mẫu</p>
        {groups.flatMap((g, k) => unavailable(k) ? [] : rows(k).filter(r => r[0] === room[0] && r[1] === room[1]).map(r => <ListItem className="dash-row" key={g.name} trailing={<RecordBadge status={r[2]} />}><b>{g.name}</b><p>{r[3]}</p></ListItem>))}
        <DialogFooter>{bill && <Button size="sm" variant="outline-neutral" onClick={() => setDialog({ type: 'bill', room, title: mode === 'missing' ? 'Chưa thể mở hóa đơn' : 'Hóa đơn · ' + bill[3].split(' · ')[0].toLowerCase() })}>Xem hóa đơn</Button>}{closeButton('Về danh sách')}</DialogFooter></>}
      {dialog.type === 'bill' && (mode === 'missing' ? <Feedback variant="warning" title="Quyền xem đã thay đổi">Đóng cửa sổ để trở về danh sách của nhà đang chọn.</Feedback> : bill && <>
        <p><b>Phòng {bill[1]} · {houses[bill[0]]}</b></p><RecordBadge status={bill[2]} /><Feedback title="Còn phải thu"><b className="dash-number">{vnd(bill[4])}</b></Feedback><p className="dash-caption">Chi tiết từ dữ liệu giả lập.</p></>)}
      {dialog.type === 'module' && <><p>Đây là điểm chuyển sang <b>{dialog.title}</b> trên sản phẩm. Bản thử tập trung vào Dashboard.</p><DialogFooter>{closeButton('Về Dashboard')}</DialogFooter></>}
      {dialog.type === 'account' && <><p>Thao tác minh họa. Không thay đổi tài khoản hoặc phiên đăng nhập thật.</p><DialogFooter>{closeButton('Đóng')}</DialogFooter></>}
    </Dialog>}
  </div>;
}
