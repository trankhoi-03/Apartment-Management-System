import { useEffect, useId, useRef, useState } from 'react';
import { HouseIcon, UploadSimpleIcon, DownloadSimpleIcon, PlusIcon, DotsThreeIcon, PencilSimpleIcon, CopyIcon, TrashIcon, LightningIcon, DropIcon, SquaresFourIcon, BuildingsIcon, UsersIcon, ReceiptIcon, WarningIcon, UserIcon, ArrowsLeftRightIcon, ChartBarIcon, CaretDownIcon, CaretUpIcon, CaretLeftIcon, CaretRightIcon, MagnifyingGlassIcon, SlidersHorizontalIcon, FunnelSimpleIcon, ClockIcon, CalendarBlankIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { ResponsiveNavigation } from '../../components/ui/Navigation';
import { Dialog, DialogFooter } from '../../components/ui/Dialog';
import { Tabs } from '../../components/ui/Tabs';
import { Chip } from '../../components/ui/Chip';
import { QuickFilter, FilterPopover } from '../../components/ui/QuickFilter';
import './RoomsLayout.css';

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
const account = { name: 'Quản lý', organization: 'GK Rentkit' };
const statusVariant = { 'Trống': 'neutral', 'Đang thuê': 'success', 'Sắp hết hạn': 'warning' };
const samples = [
  {name:'P.101', status:'Đang thuê', location:'Tầng 1', area:24, price:3500000, water:'Nước đồng hồ', tenant:'Nguyễn Văn A', date:'21/06/2027', duration:'Còn 7 tháng'},
  {name:'B.301', status:'Trống', location:'Tòa B · Tầng 3', area:20, price:2500000, water:'Nước đồng hồ', date:'21/10/2026', duration:'Đã trống 19 ngày'},
  {name:'Hoàng Gia Ca…', status:'Sắp hết hạn', location:'Tầng 2', area:30, price:4000000, water:'Nước cố định', tenant:'Trần Ngọc B', date:'31/12/2026', duration:'Còn 1 tháng', warning:'Có sự cố chưa xử lý'},
  {name:'Studio Phong …', status:'Đang thuê', location:'Tầng 1', area:24, price:3500000, water:'Nước cố định', tenant:'Phan Ngọc Minh', date:'01/09/2027', duration:'Còn 10 tháng'},
];
const houseData = [
  {id:'px',name:'Nhà Phạm Văn Xảo',address:'15 Phạm Văn Xảo, Phường abc',count:21},
  {id:'ls',name:'Nhà Lê Văn Sỹ',address:'429/26 Lê Văn Sỹ, Phường abc',count:12},
  {id:'third',name:'Nhà Nguyễn Văn Trỗi',address:'Nguyễn Văn Trỗi, Phường abc',count:17},
].map(h=>({...h,rooms:Array.from({length:h.count},(_,i)=>({...samples[i%4],id:h.id+i,warning:i%8===4?'Chưa đăng ký tạm trú':i%8===7?'2 vấn đề cần chú ý':samples[i%4].warning}))}));
const tabs=['Tất cả','Trống','Đang thuê','Sắp hết hạn','Phòng Standard','Phòng Deluxe','Phòng VIP'];
const filterDefs=[['Trạng thái','Trống','Đang thuê','Sắp hết hạn'],['Tiện ích','Máy lạnh','Bàn','Tủ lạnh']];
const rangeDefs=[{label:'Giá thuê',unit:'đ'},{label:'Diện tích',unit:'m²'}];
const extraFilters=[['Tầng','Tầng 1','Tầng 2','Tầng 3'],['Tiền nước','Nước đồng hồ','Nước cố định']];
// Keep chip groups in toolbar order without changing the user's selections.
const chipGroups=[...filterDefs.map(([, ...options])=>options),...rangeDefs.map(({label})=>[label]),...extraFilters.map(([, ...options])=>options)];
const chipGroupIndex=chip=>{const i=chipGroups.findIndex(group=>group.includes(chipKey(chip)));return i<0?chipGroups.length:i;};
const initialChips=['Trống','Máy lạnh','Bàn',{label:'Diện tích',min:20,max:30},{label:'Giá thuê',min:3000000,max:4000000},'Tầng 1','Nước đồng hồ'];
const fmt=n=>new Intl.NumberFormat('vi-VN').format(n);
const chipKey=chip=>typeof chip==='string'?chip:chip.label;
const rangeSummary=(value,unit)=>{
  const bounds=[value.min,value.max].filter(n=>n!=null);
  if(!bounds.length)return '';
  const compact=unit==='đ' && bounds.every(n=>n>=1000000 && n%1000===0);
  const format=n=>fmt(compact?n/1000000:n);
  const summary=value.min!=null && value.max!=null ? format(value.min)+'–'+format(value.max)
    : value.min!=null ? 'Từ '+format(value.min) : 'Đến '+format(value.max);
  return summary+' '+(compact?'triệu':unit);
};
const chipText=chip=>typeof chip==='string'?chip:rangeSummary(chip,rangeDefs.find(def=>def.label===chip.label).unit);
const readRange=(chips,label)=>chips.find(chip=>typeof chip!=='string' && chip.label===label)||{};
function updateRange(chips,label,value){
  const index=chips.findIndex(chip=>chipKey(chip)===label);
  if(value.min==null && value.max==null)return chips.filter(chip=>chipKey(chip)!==label);
  const entry={label,min:value.min,max:value.max};
  return index<0?[...chips,entry]:chips.map((chip,i)=>i===index?entry:chip);
}
const iconProps={size:20,'aria-hidden':true};

const rateGroups = [
  { title: 'Điện', Icon: LightningIcon, rows: [
    { label: 'Theo đồng hồ', amount: '3.000', unit: 'đ/kWh' },
    { label: 'Chia hóa đơn tổng', description: 'Theo mức tiêu thụ' },
  ] },
  { title: 'Nước', Icon: DropIcon, rows: [
    { label: 'Theo đồng hồ', amount: '16.000', unit: 'đ/m³' },
    { label: 'Theo tháng', amount: '130.000', unit: 'đ/người/tháng' },
  ] },
];

function PropertyPanel({ house, setHouse, onAction }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const menuId = useId();
  const closeMenu = (restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) menuRef.current?.querySelector('button')?.focus();
  };
  useEffect(() => {
    if (!menuOpen) return;
    const outside = event => { if (!menuRef.current?.contains(event.target)) setMenuOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [menuOpen]);
  const selectedHouse = houseData.find(item => item.id === house);
  const count = selectedHouse?.count ?? houseData.reduce((sum, item) => sum + item.count, 0);

  return <Card className="rooms-property">
    <div className="rooms-property-left">
      <div className="rooms-house-picker">
        <Select label="Nhà đang chọn" size="sm" value={house}
          onChange={event => setHouse(event.target.value)}
          helperText={`${count} phòng`}
          options={[{ value: 'all', label: 'Tất cả nhà trọ' }, ...houseData.map(item => ({ value: item.id, label: item.name }))]} />
        <div className="rooms-house-menu" ref={menuRef}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) closeMenu(); }}
          onKeyDown={event => { if (event.key === 'Escape' && menuOpen) { event.preventDefault(); closeMenu(true); } }}>
          <Button size="sm" variant="outline-neutral" iconOnly aria-label="Thao tác với nhà"
            aria-expanded={menuOpen} aria-controls={menuId} onClick={() => setMenuOpen(open => !open)}><DotsThreeIcon weight="bold" color="var(--color-text-primary)" /></Button>
          <div id={menuId} className="rooms-house-actions" role="group" aria-label="Thao tác quản lý nhà" hidden={!menuOpen}>
            {[
              ['Thêm nhà', PlusIcon],
              ['Chỉnh sửa nhà', PencilSimpleIcon],
              ['Nhân bản nhà', CopyIcon],
              ['Xoá nhà', TrashIcon],
            ].map(([label, Icon], index) => (
              <button type="button" key={label} disabled={index > 0 && !selectedHouse}
                className={index === 0 ? 'rooms-house-add-action' : index === 3 ? 'rooms-house-delete' : undefined}
                onClick={() => { closeMenu(true); onAction(label); }}>
                <Icon size={16} aria-hidden="true" />{label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
    <div className="rooms-rates">
      <h2>Đơn giá tham khảo</h2>
      <div className="rooms-rate-grid">
        {rateGroups.map(({ title, Icon, rows }) => (
          <section className="rooms-utility" key={title}>
            <h3><span className="rooms-rate-icon"><Icon size={16} weight="fill" aria-hidden="true" /></span>{title}</h3>
            <dl>{rows.map(({ label, amount, unit, description }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{amount ? <><span className="rooms-rate-amount">{amount}</span>{' '}<span className="rooms-rate-unit">{unit}</span></> : description}</dd>
              </div>
            ))}</dl>
          </section>
        ))}
      </div>
    </div>
  </Card>;
}

function RoomTile({room}) {
  return <Card className="rooms-tile">
    <div className="rooms-tile-top"><h3><span>Phòng</span><span title={room.name}>{room.name}</span></h3><div className="rooms-tile-status"><Badge variant={statusVariant[room.status]}>{room.status}</Badge><CaretRightIcon size={20} aria-hidden="true"/></div></div>
    <p className="rooms-small">{room.location} · {room.area}m²</p>
    <p className="rooms-price"><strong>{fmt(room.price)} ₫</strong><span> / tháng</span></p>
    <p>Tiền nước:</p><span className="rooms-water">{room.water}</span>
    <div className="rooms-tenant">
      <p className="rooms-small">KHÁCH THUÊ</p><strong className={room.tenant?'rooms-tenant-name':''}>{room.tenant||'Chưa có khách thuê'}</strong>
      <p className="rooms-small rooms-date-label">{room.tenant?'HĐ HẾT HẠN':'TRỐNG TỪ'}</p><p className="rooms-date">{room.date}</p>
      <Badge variant={room.status==='Sắp hết hạn'?'warning':'neutral'} leadingIcon={room.tenant?<ClockIcon/>:<CalendarBlankIcon/>}>{room.duration}</Badge>
    </div>
    {room.warning&&<p className="rooms-warning"><WarningCircleIcon size={16} aria-hidden="true"/>{room.warning}</p>}
  </Card>;
}

function HouseGroup({house,rooms,initialPage=1}) {
  const id=useId();
  const [open,setOpen]=useState(true);
  const [size,setSize]=useState(8);
  const [page,setPage]=useState(initialPage);
  const pages=Math.max(1,Math.ceil(rooms.length/size)), current=Math.min(page,pages);
  return <section className="rooms-group" aria-label={house.name}>
    <button type="button" className="rooms-group-heading" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(!open)}>
      <span className="rooms-house-title"><HouseIcon size={24} aria-hidden="true"/><strong>{house.name}</strong><span>{house.address}</span></span>
      <span className="rooms-house-meta">{Object.entries(statusVariant).map(([status,variant])=><Badge key={status} variant={variant}>{rooms.filter(r=>r.status===status).length+' '+status}</Badge>)}{open?<CaretUpIcon {...iconProps}/>:<CaretDownIcon {...iconProps}/>}</span>
    </button>
    {open&&<div id={id}>
      <div className="rooms-pagination"><div><label htmlFor={id+'-size'}>Hiển thị mỗi trang</label><select id={id+'-size'} value={size} onChange={e=>{setSize(Number(e.target.value));setPage(1);}}>{[4,8,12].map(n=><option key={n}>{n}</option>)}</select><strong>{rooms.length} phòng</strong></div><div><span>Trang <strong>{current} / {pages}</strong></span><span className="rooms-pager"><Button size="sm" variant="outline-neutral" iconOnly disabled={current===1} aria-label={'Trang trước · '+house.name} onClick={()=>setPage(current-1)}><CaretLeftIcon/></Button><Button size="sm" variant="outline-neutral" iconOnly disabled={current===pages} aria-label={'Trang sau · '+house.name} onClick={()=>setPage(current+1)}><CaretRightIcon/></Button></span></div></div>
      {rooms.length?<div className="rooms-grid">{rooms.slice((current-1)*size,current*size).map(room=><RoomTile key={room.id} room={room}/>)}</div>:<p className="rooms-empty">Không có phòng phù hợp.</p>}
    </div>}
  </section>;
}

export default function RoomsLayout() {
  const [house,setHouse]=useState('all'),[tab,setTab]=useState('Tất cả'),[query,setQuery]=useState('');
  const [chips,setChips]=useState(initialChips),[menu,setMenu]=useState('');
  const [showAllChips,setShowAllChips]=useState(false),[dialog,setDialog]=useState('');
  const viewId = useId();
  const panelId = viewId + '-panel';
  const selectedOptions=chips.filter(chip=>typeof chip==='string');
  const orderedChips=[...chips].sort((a,b)=>chipGroupIndex(a)-chipGroupIndex(b));
  const clearFilters=options=>setChips(old=>old.filter(c=>!options.includes(c)));
  const applyRange=(label,value)=>setChips(old=>updateRange(old,label,value));
  const removeChip=key=>setChips(old=>old.filter(chip=>chipKey(chip)!==key));
  const applyAllFilters=(options,ranges)=>{
    setChips(old=>{
      let next=old.filter(chip=>typeof chip!=='string'||options.includes(chip));
      next=[...next,...options.filter(option=>!next.includes(option))];
      for(const def of rangeDefs)next=updateRange(next,def.label,ranges[def.label]||{});
      return next;
    });
  };
  const toggleChip=chip=>setChips(old=>old.includes(chip)?old.filter(c=>c!==chip):[...old,chip]);
  const visibleHouses=houseData.filter(h=>house==='all'||h.id===house);
  return <div className="rooms-shell" lang="vi">
    <ResponsiveNavigation items={navigationItems} appearance="white" activeId="rooms" account={account}
      onSelect={id=>{if(id!=='rooms')setDialog(navigationItems.find(n=>n.id===id).label);}}
      onSettings={()=>setDialog('Cài đặt')} onSignOut={()=>setDialog('Đăng xuất')}>
    <div className="rooms-workspace"><main className="rooms-layout">
    <header className="rooms-page-header"><div><h1>Phòng và hợp đồng</h1><p>Theo dõi tình trạng phòng, khách thuê và hợp đồng</p></div><div className="rooms-actions"><Button size="md" variant="outline-neutral" leadingIcon={<UploadSimpleIcon />}>Nhập dữ liệu</Button><Button size="md" variant="outline-neutral" leadingIcon={<DownloadSimpleIcon />}>Xuất dữ liệu</Button><Button size="md" leadingIcon={<PlusIcon />}>Thêm phòng</Button></div></header>
    <PropertyPanel house={house} setHouse={setHouse} onAction={setDialog}/>
    <section className="rooms-views" aria-label="Chế độ xem và bộ lọc">
      <div className="rooms-view-title"><span>CHẾ ĐỘ XEM</span><button className="rooms-link" type="button" onClick={()=>setDialog('Quản lý chế độ xem')}>Quản lý chế độ xem <SlidersHorizontalIcon size={16} aria-hidden="true"/></button></div>
      <Tabs items={tabs.map((name,i)=>({value:name,label:name,divider:i===4}))} value={tab} onChange={setTab}
        label="Chế độ xem" id={viewId} panelId={panelId}
        action={<button type="button" className="rooms-link" aria-label="Thêm chế độ xem" onClick={()=>setDialog('Thêm chế độ xem')}><PlusIcon size={16} aria-hidden="true"/>Thêm</button>}/>
      <div className="rooms-filterbar"><div className="rooms-filters">
        {filterDefs.map(([label,...options])=><QuickFilter key={label} label={label} options={options} selected={selectedOptions}
          onToggle={toggleChip} onClear={()=>clearFilters(options)} open={menu===label} onOpenChange={open=>setMenu(open?label:'')}/>)}
        {rangeDefs.map(({label,unit})=><QuickFilter key={label} label={label} variant="range" unit={unit}
          value={readRange(chips,label)} formatValue={rangeSummary} onRangeApply={value=>applyRange(label,value)}
          onClear={()=>removeChip(label)} open={menu===label} onOpenChange={open=>setMenu(open?label:'')}/>)}
      </div><div className="rooms-search">
        <Input size="sm" label="Tìm kiếm" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm kiếm" trailingIcon={<MagnifyingGlassIcon/>}/>
        <FilterPopover label="Bộ lọc" groups={[...filterDefs.map(([label,...options])=>({label,options})),
          ...rangeDefs.map(def=>({...def,variant:'range',value:readRange(chips,def.label)})),
          ...extraFilters.map(([label,...options])=>({label,options}))]}
          selected={selectedOptions} onApply={applyAllFilters} open={menu==='all'} onOpenChange={open=>setMenu(open?'all':'')} align="end"
          renderTrigger={trigger=><Button size="sm" variant="outline-neutral" leadingIcon={<FunnelSimpleIcon/>} {...trigger}>Bộ lọc</Button>}/>
      </div></div>
      <div className="rooms-chips">{chips.length>0&&<><span>Lọc theo:</span>
        {(showAllChips?orderedChips:orderedChips.slice(0,5)).map(chip=><Chip key={chipKey(chip)} aria-label={'Bỏ lọc '+chipText(chip)} onRemove={()=>removeChip(chipKey(chip))}>{chipText(chip)}</Chip>)}
        {chips.length>5&&<Chip aria-expanded={showAllChips} aria-label={showAllChips?'Thu gọn bộ lọc':'Hiện thêm '+(chips.length-5)+' bộ lọc'} onClick={()=>setShowAllChips(v=>!v)}>{showAllChips?'Thu gọn':'+'+(chips.length-5)}</Chip>}
        <button className="rooms-clear" type="button" onClick={()=>{setChips([]);setShowAllChips(false);}}>Xóa tất cả</button>
      </>}</div>
    </section>
    <div className="rooms-groups" role="tabpanel" id={panelId} aria-labelledby={viewId + '-' + tabs.indexOf(tab)}>{visibleHouses.map(h=><HouseGroup key={h.id+'-'+tab+'-'+query} house={h} initialPage={h.id==='px'&&tab==='Tất cả'&&!query?2:1} rooms={h.rooms.filter((r,i)=>(tab==='Tất cả'||r.status===tab||(['Phòng Standard','Phòng Deluxe','Phòng VIP'].includes(tab)&&i%3===tabs.indexOf(tab)-4))&&(!query||[r.name,r.tenant,r.location].some(v=>v?.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')))))}/>)}</div>
  </main></div></ResponsiveNavigation>
    {dialog&&<Dialog title={dialog} onClose={()=>setDialog('')}><p>Đây là thao tác minh họa. Bản thử tập trung vào Phòng và hợp đồng.</p><DialogFooter><Button variant="outline-neutral" size="sm" onClick={()=>setDialog('')}>Đóng</Button></DialogFooter></Dialog>}
  </div>;
}

