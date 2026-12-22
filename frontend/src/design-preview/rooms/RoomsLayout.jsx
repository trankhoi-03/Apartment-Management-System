import { useEffect, useId, useRef, useState } from 'react';
import { UploadSimpleIcon, DownloadSimpleIcon, PlusIcon, DotsThreeIcon, PencilSimpleIcon, CopyIcon, TrashIcon, LightningIcon, DropIcon, SquaresFourIcon, BuildingsIcon, UsersIcon, ReceiptIcon, WarningIcon, UserIcon, ArrowsLeftRightIcon, ChartBarIcon, CaretDownIcon, CaretUpIcon, MagnifyingGlassIcon, FunnelSimpleIcon, DoorOpenIcon, MagnifyingGlassMinusIcon } from '@phosphor-icons/react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { RoomCard } from '../../components/ui/RoomCard';
import { Pagination } from '../../components/ui/Pagination';
import { ResponsiveNavigation } from '../../components/ui/Navigation';
import { Dialog, DialogFooter } from '../../components/ui/Dialog';
import { Tabs } from '../../components/ui/Tabs';
import { Chip } from '../../components/ui/Chip';
import { QuickFilter, FilterPopover } from '../../components/ui/QuickFilter';
import { InlineFeedback, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { houseData, referenceDate, statusVariant, filterDefs, rangeDefs, extraFilters, chipKey, readRange, fmt, getRateState, filterRooms, selectView, applyChips, pageOf } from './roomsModel';
import './RoomsLayout.css';
import RoomDetailsDrawer,{exampleDetails} from './RoomDetailsDrawer';
import RoomForm,{roomCost} from './RoomForm';
import HouseForm,{HouseDeleteDialog} from './HouseForm';
import {RoomImportForm,RoomExportForm} from './RoomDataForms';
import {SavedViewEditor,SavedViewManager} from './SavedViewForms';
import {defaultViews,initialViews,visibleViews,viewChipText,uniqueViewName,moveItem} from './savedViews';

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
// Keep chip groups in toolbar order without changing the user's selections.
const chipGroups=[...filterDefs.map(([, ...options])=>options),...rangeDefs.map(({label})=>[label]),...extraFilters.map(([, ...options])=>options)];
const chipGroupIndex=chip=>{const i=chipGroups.findIndex(group=>group.includes(chipKey(chip)));return i<0?chipGroups.length:i;};
const rangeSummary=(value,unit)=>{
  const bounds=[value.min,value.max].filter(n=>n!=null);
  if(!bounds.length)return '';
  const compact=unit==='đ' && bounds.every(n=>n>=1000000 && n%1000===0);
  const format=n=>fmt(compact?n/1000000:n);
  const summary=value.min!=null && value.max!=null ? format(value.min)+'–'+format(value.max)
    : value.min!=null ? 'Từ '+format(value.min) : 'Đến '+format(value.max);
  return summary+' '+(compact?'triệu':unit);
};
const chipText=chip=>typeof chip==='string'?chip:rangeDefs.some(def=>def.label===chip.label)?rangeSummary(chip,rangeDefs.find(def=>def.label===chip.label).unit):viewChipText(chip);
function updateRange(chips,label,value){
  const index=chips.findIndex(chip=>chipKey(chip)===label);
  if(value.min==null && value.max==null)return chips.filter(chip=>chipKey(chip)!==label);
  const entry={label,min:value.min,max:value.max};
  return index<0?[...chips,entry]:chips.map((chip,i)=>i===index?entry:chip);
}
const iconProps={size:20,'aria-hidden':true};

const rateGroups = rates => [
  { title: 'Điện', Icon: LightningIcon, rows: [
    { label:'Theo đồng hồ',amount:rates.electricity==null?null:fmt(rates.electricity),unit:'đ/kWh' },
    { label:'Chia hóa đơn tổng',description:rates.allocation },
  ] },
  { title:'Nước', Icon: DropIcon, rows:[
    { label:'Theo đồng hồ',amount:rates.waterMeter==null?null:fmt(rates.waterMeter),unit:'đ/m³' },
    { label:'Theo tháng',amount:rates.waterMonthly==null?null:fmt(rates.waterMonthly),unit:'đ/người/tháng' },
  ] },
];
function PropertyPanel({ houses, house, setHouse, onAction }) {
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
  const selectedHouse = houses.find(item => item.id === house);
  const count = selectedHouse?.rooms.length ?? houses.reduce((sum, item) => sum + item.rooms.length, 0);
  const {kind:rateKind,rates} = getRateState(houses,house);

  return <Card className="rooms-property">
    <div className="rooms-property-left">
      <div className="rooms-house-picker">
        <Select label="Nhà đang chọn" size="sm" value={house}
          onChange={event => setHouse(event.target.value)}
          helperText={`${count} phòng`}
          options={[{ value: 'all', label: 'Tất cả nhà trọ' }, ...houses.map(item => ({ value: item.id, label: item.name }))]} />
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
      <h2>Đơn giá mặc định</h2>
      {rates ? <div className="rooms-rate-grid">
        {rateGroups(rates).map(({ title, Icon, rows }) => (
          <section className="rooms-utility" key={title}>
            <h3><span className="rooms-rate-icon"><Icon size={16} weight="fill" aria-hidden="true" /></span>{title}</h3>
            <dl>{rows.map(({ label, amount, unit, description }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{amount ? <><span className="rooms-rate-amount">{amount}</span>{' '}<span className="rooms-rate-unit">{unit}</span></> : description??'Chưa thiết lập'}</dd>
              </div>
            ))}</dl>
          </section>
        ))}
      </div> : <div className="rooms-rates-notice" role="status"><InlineFeedback title={rateKind==='mixed' ? 'Đơn giá khác nhau giữa các nhà' : 'Chưa có thông tin đơn giá'}><p>{rateKind==='mixed' ? 'Chọn một nhà để xem đơn giá điện và nước tương ứng.' : 'Kiểm tra thiết lập đơn giá của nhà.'}</p></InlineFeedback></div>}
    </div>
  </Card>;
}

function HouseGroup({house,rooms,filterKey,filtered,onClear,onAdd,onOpen}) {
  const id=useId();
  const [open,setOpen]=useState(true);
  const [size,setSize]=useState(8);
  const [pagination,setPagination]=useState({key:filterKey,page:1});
  if(pagination.key!==filterKey)setPagination({key:filterKey,page:1});
  const setPage=page=>setPagination({key:filterKey,page});
  const result=pageOf(rooms,pagination.key===filterKey?pagination.page:1,size);
  const current=result.page;
  return <section className="rooms-group" aria-label={house.name}>
    <button type="button" className="rooms-group-heading" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(!open)}>
      <span className="rooms-house-identity"><strong>{house.name}</strong><span>{house.address}</span></span>
      <span className="rooms-house-meta">{filtered&&<span className="rooms-result-count">{rooms.length} / {house.rooms.length} phòng phù hợp</span>}{Object.entries(statusVariant).map(([status,variant])=><Badge key={status} variant={variant}>{rooms.filter(r=>r.status===status).length+' '+status}</Badge>)}</span>
      <span className="rooms-house-caret">{open?<CaretUpIcon {...iconProps}/>:<CaretDownIcon {...iconProps}/>}</span>
    </button>
    <div id={id} hidden={!open}>
      {rooms.length>0 && <Pagination total={rooms.length} page={current} pageSize={size} itemLabel="phòng" label={house.name}
        onPageChange={setPage} onPageSizeChange={next=>{setSize(next);setPage(1);}}/>}
      {rooms.length?<div className="rooms-grid">{result.rooms.map(room=><RoomCard key={room.id} room={room} contextLabel={house.name} onOpen={room=>onOpen({room,house})}/>)}</div>:<Card className="rooms-empty"><EmptyState Icon={house.rooms.length?MagnifyingGlassMinusIcon:DoorOpenIcon} title={house.rooms.length?'Không tìm thấy phòng':'Chưa có phòng'} action={<Button size="sm" variant="outline-neutral" onClick={house.rooms.length?onClear:onAdd}>{house.rooms.length?'Xóa bộ lọc':'Thêm phòng'}</Button>}>{house.rooms.length?'Thử thay đổi từ khóa hoặc bộ lọc.':'Thêm phòng để bắt đầu quản lý nhà này.'}</EmptyState></Card>}
    </div>
  </section>;
}

export default function RoomsLayout({houses:initialHouses=houseData, initialFilters=[], initialState='ready'} = {}) {
  const [houses,setHouses]=useState(initialHouses);
  const [house,setHouse]=useState('all'),[query,setQuery]=useState('');
  const [criteria,setCriteria]=useState({tab:'Tất cả',chips:initialFilters}),{tab,chips}=criteria;
  const [menu,setMenu]=useState(''),[loadState,setLoadState]=useState(initialState);
  const [savedViews,setSavedViews]=useState(initialViews),[viewEditor,setViewEditor]=useState(null);
  const scopedViews=visibleViews(savedViews,house);
  const viewTabs=[...defaultViews.map(name=>({value:name,label:name})),...scopedViews.map((v,i)=>({value:v.id,label:v.name,divider:i===0}))];
  const setTab=next=>{const custom=savedViews.find(v=>v.id===next);setCriteria(old=>custom?{tab:next,chips:[...custom.chips]}:selectView(next,savedViews.some(v=>v.id===old.tab)?[]:old.chips));setShowAllChips(false);};
  function changeHouse(next){setHouse(next);if(savedViews.some(v=>v.id===tab)&&!visibleViews(savedViews,next).some(v=>v.id===tab))setCriteria({tab:'Tất cả',chips:[]});}
  const nextViewId=useRef(1);
  function openView(mode='add',view=null){
    const scope=view?.houseId??house;
    setViewEditor({mode,scope,view:mode==='duplicate'?{...view,name:uniqueViewName(view.name,savedViews,scope)}:view,initialChips:mode==='add'?chips:[]});
  }
  function saveView(values){
    const id=values.id??'saved-view-'+nextViewId.current++;
    const entry={...values,id};
    setSavedViews(old=>values.id?old.map(v=>v.id===id?entry:v):[...old,entry]);
    setCriteria({tab:id,chips:[...entry.chips]});setShowAllChips(false);setViewEditor(null);setSaveMessage('Đã lưu chế độ xem '+entry.name);
  }
  function deleteView(id){setSavedViews(old=>old.filter(v=>v.id!==id));if(tab===id)setCriteria({tab:'Tất cả',chips:[]});setSaveMessage('Đã xóa chế độ xem');}
  function moveViews(from,to){const reordered=moveItem(scopedViews,from,to);let index=0;setSavedViews(old=>old.map(v=>scopedViews.some(s=>s.id===v.id)?reordered[index++]:v));}

  const setChips=update=>setCriteria(old=>applyChips(old.tab,old.chips,typeof update==='function'?update(old.chips):update));
  const [showAllChips,setShowAllChips]=useState(false),[dialog,setDialog]=useState('');
  const [roomDetails,setRoomDetails]=useState(null);
  const [roomForm,setRoomForm]=useState(null);
  const [availableTags,setAvailableTags]=useState(()=>[...new Set(initialHouses.flatMap(h=>h.rooms.flatMap(r=>r.amenities??[])))]);
  const [saveMessage,setSaveMessage]=useState('');
  const nextRoomId=useRef(1),nextHouseId=useRef(1);
  const detachedHistory=useRef([]),detachedIncidents=useRef([]);
  const selectedHouse=houses.find(h=>h.id===house);
  function saveHouse(values,mode='add'){
    if(mode==='edit'){
      if(!selectedHouse)throw Error('Không tìm thấy nhà.');
      // Preserve all existing example contracts when default prices change.
      setHouses(old=>old.map(h=>h.id!==selectedHouse.id?h:{...h,...values,rooms:h.rooms.map(r=>r.status==='Trống'||r.contractPreview?r:{...r,contractPreview:exampleDetails(r,h).contract})}));
      setDialog('');setSaveMessage('Đã cập nhật nhà '+values.name);return;
    }
    const next={...values,id:'preview-house-'+nextHouseId.current++,rooms:[],count:0};
    setHouses(old=>[...old,next]);setHouse(next.id);reset();setDialog('');
    setSaveMessage((mode==='duplicate'?'Đã nhân bản nhà ':'Đã thêm nhà ')+next.name);
  }
  function deleteHouse(id){
    const target=houses.find(h=>h.id===id);
    if(!target||target.rooms.length)throw Error('Chỉ có thể xóa nhà khi không còn phòng nào.');
    setHouses(old=>old.filter(h=>h.id!==id));setSavedViews(old=>old.filter(v=>v.houseId!==id));setHouse('all');reset();setSaveMessage('Đã xóa nhà '+target.name);
  }
  // Preview-only mutation. Main owns the real room API and contract lifecycle.
  function saveRoom({mode,room,houseId,name,cost,area,water,amenities}){
    const edit=mode==='edit';
    const next={...(edit?room:{id:'preview-room-'+nextRoomId.current++,status:'Trống',price:null,dateISO:referenceDate,date:referenceDate.split('-').reverse().join('/'),duration:'Đã trống 0 ngày',warnings:[]}),name,cost,area,water,amenities};
    const nextHouses=houses.map(h=>{
      let rooms=h.rooms;
      if(edit&&h.id===houseId&&rooms.some(r=>r.id===next.id))rooms=rooms.map(r=>r.id===next.id?next:r);
      else {
        if(edit&&rooms.some(r=>r.id===next.id))rooms=rooms.filter(r=>r.id!==next.id);
        if(h.id===houseId)rooms=[next,...rooms];
      }
      return rooms===h.rooms?h:{...h,rooms,count:rooms.length};
    });
    setHouses(nextHouses);
    setAvailableTags(old=>[...new Set([...old,...amenities])]);
    if(edit)setRoomDetails({room:next,house:nextHouses.find(h=>h.id===houseId)});
    setRoomForm(null);
    setSaveMessage((edit?'Đã lưu phòng ':mode==='duplicate'?'Đã nhân bản phòng ':'Đã thêm phòng ')+name);
  }
  // Preview-only contract mutation; existing room form and drawer layout are unchanged.
  function saveContract(room,ownerHouse,contract){
    const days=contract.end?Math.round((Date.parse(contract.end)-Date.parse(referenceDate))/86400000):null;
    const status=days!==null&&days<=7?'Sắp hết hạn':'Đang thuê';
    const warnings=(room.warnings??[]).filter(w=>w!=='Chưa đăng ký tạm trú');
    if(!contract.registered||contract.coTenants.some(p=>!p.registered))warnings.push('Chưa đăng ký tạm trú');
    const next={...room,...(room.status==='Trống'?{billingPreviewBills:[]}:{}),cost:roomCost(room),contractPreview:contract,tenant:contract.name,price:contract.rent,status,warnings,
      dateISO:contract.end,date:contract.end?contract.end.split('-').reverse().join('/'):'Không kỳ hạn',
      duration:days===null?'':days<0?'Đã hết hạn '+(-days)+' ngày':days===0?'Hết hạn hôm nay':days<30?'Còn '+days+' ngày':'Còn khoảng '+Math.round(days/30.44)+' tháng'};
    const updated=houses.map(h=>h.id===ownerHouse.id?{...h,rooms:h.rooms.map(r=>r.id===room.id?next:r)}:h);
    setHouses(updated);setRoomDetails({room:next,house:updated.find(h=>h.id===ownerHouse.id)});
    setSaveMessage('Đã lưu hợp đồng phòng '+room.name);
  }
  // Preview-only bill snapshot: reopening shows the pending bill instead of generating another.
  function saveBill(room,ownerHouse,bill,history){
    const next={...room,billingPreviewBills:history};
    const updated=houses.map(h=>h.id===ownerHouse.id?{...h,rooms:h.rooms.map(r=>r.id===room.id?next:r)}:h);
    setHouses(updated);setRoomDetails({room:next,house:updated.find(h=>h.id===ownerHouse.id)});
    setSaveMessage('Đã tạo hóa đơn phòng '+room.name);
  }
  function deleteRoom(room,ownerHouse){
    const current=houses.find(h=>h.id===ownerHouse.id)?.rooms.find(r=>r.id===room.id);
    if(!current||current.status!=='Trống')throw Error('Chỉ có thể xóa phòng không có hợp đồng đang hoạt động.');
    detachedHistory.current.push(...(current.endedContracts??[]).map(c=>({...c,roomId:null})));
    detachedIncidents.current.push(...(current.previewIncidents??[]).map(incident=>({...incident,room_id:null})));
    setHouses(old=>old.map(h=>{if(h.id!==ownerHouse.id)return h;const rooms=h.rooms.filter(r=>r.id!==room.id);return {...h,rooms,count:rooms.length};}));
    setSaveMessage('Đã xóa phòng '+room.name);
  }
  function endContract(room,ownerHouse,{contract,reason,history,bill}){
    if(room.status==='Trống')throw Error('Phòng không còn hợp đồng đang hoạt động.');
    const next={...room,cost:roomCost(room),status:'Trống',tenant:undefined,price:null,contractPreview:null,billingPreviewBills:[],
      endedContracts:[...(room.endedContracts??[]),{...contract,status:'ended',end_reason:reason,bills:history}],
      warnings:(room.warnings??[]).filter(w=>w!=='Chưa đăng ký tạm trú'),dateISO:referenceDate,date:referenceDate.split('-').reverse().join('/'),duration:'Đã trống 0 ngày'};
    const updated=houses.map(h=>h.id===ownerHouse.id?{...h,rooms:h.rooms.map(r=>r.id===room.id?next:r)}:h);
    setHouses(updated);setRoomDetails({room:next,house:updated.find(h=>h.id===ownerHouse.id)});
    setSaveMessage('Đã kết thúc hợp đồng phòng '+room.name+(bill?' và tạo hóa đơn cuối':''));
  }
  // Record the incident only in the Storybook room snapshot; production POSTs to /incidents.
  function reportIncident(room,ownerHouse,incident){
    const current=houses.find(h=>h.id===ownerHouse.id)?.rooms.find(r=>r.id===room.id);
    if(!current)throw Error('Không tìm thấy phòng để báo cáo sự cố.');
    const next={...current,previewIncidents:[...(current.previewIncidents??[]),incident],
      warnings:[...new Set([...(current.warnings??[]),'Có sự cố chưa xử lý'])]};
    const updated=houses.map(h=>h.id===ownerHouse.id?{...h,rooms:h.rooms.map(r=>r.id===room.id?next:r)}:h);
    setHouses(updated);setRoomDetails({room:next,house:updated.find(h=>h.id===ownerHouse.id)});
    setSaveMessage('Đã báo cáo sự cố phòng '+room.name);
  }
  // Apply only validated room information to mock data, never to production APIs.
  function importRooms(plan){
    const next=houses.map(h=>({...h,rooms:[...h.rooms]}));
    for(const entry of plan.entries){
      let target=next.find(h=>h.name===entry.houseName);
      if(!target){target={id:'preview-house-'+nextHouseId.current++,name:entry.houseName,address:'',rates:null,rooms:[],count:0};next.push(target);}
      const index=target.rooms.findIndex(r=>r.name===entry.name);
      const fields={name:entry.name,cost:entry.cost,area:entry.area,water:entry.water,amenities:entry.amenities};
      if(index>=0){const current=target.rooms[index];target.rooms[index]={...current,...fields,...(current.status!=='Trống'?{contractPreview:exampleDetails(current,target).contract}: {})};}
      else target.rooms.push({id:'preview-room-'+nextRoomId.current++,status:'Trống',price:null,dateISO:referenceDate,date:referenceDate.split('-').reverse().join('/'),duration:'Đã trống 0 ngày',warnings:[],...fields});
      target.count=target.rooms.length;
    }
    setHouses(next);setAvailableTags(old=>[...new Set([...old,...plan.entries.flatMap(e=>e.amenities)])]);
    setHouse('all');reset();setSaveMessage('Đã nhập dữ liệu phòng');
  }
  // Storybook-only destination. Production integrates the tenant link with /tenants.
  const readTenantHash=()=>window.location.hash.startsWith('#tenant-preview/')?window.location.hash.slice('#tenant-preview/'.length):'';
  const [tenantRoomId,setTenantRoomId]=useState(readTenantHash);
  const tenantHouse=houses.find(h=>h.rooms.some(r=>r.id===tenantRoomId&&r.tenant));
  const tenantRoom=tenantHouse?.rooms.find(r=>r.id===tenantRoomId);
  const tenantHeading=useRef(null);
  const previousTenant=useRef(Boolean(tenantRoom));
  useEffect(()=>{
    const sync=()=>{const next=readTenantHash();setTenantRoomId(next);if(next)setRoomDetails(null);};
    window.addEventListener('hashchange',sync);
    return()=>window.removeEventListener('hashchange',sync);
  },[]);
  useEffect(()=>{
    if(tenantRoom)tenantHeading.current?.focus();
    else if(previousTenant.current)document.getElementById(mainId)?.focus();
    previousTenant.current=Boolean(tenantRoom);
  },[tenantRoomId]);
  const viewId = useId();
  const mainId = viewId + '-main';
  const panelRef=useRef(null);
  const panelId = viewId + '-panel';
  const selectedOptions=chips.filter(chip=>typeof chip==='string');
  const orderedChips=[...chips].sort((a,b)=>chipGroupIndex(a)-chipGroupIndex(b));
  const clearFilters=options=>setChips(old=>old.filter(c=>!options.includes(c)));
  const applyRange=(label,value)=>setChips(old=>updateRange(old,label,value));
  const removeChip=key=>setChips(old=>old.filter(chip=>chipKey(chip)!==key));
  const applyAllFilters=(options,ranges)=>{
    setChips(old=>{
      const known=[...filterDefs,...extraFilters].flatMap(([, ...values])=>values);
      let next=old.filter(chip=>typeof chip!=='string'||!known.includes(chip)||options.includes(chip));
      next=[...next,...options.filter(option=>!next.includes(option))];
      for(const def of rangeDefs)next=updateRange(next,def.label,ranges[def.label]||{});
      return next;
    });
  };
  const toggleChip=chip=>setChips(old=>old.includes(chip)?old.filter(c=>c!==chip):[...old,chip]);
  const visibleHouses=houses.filter(h=>house==='all'||h.id===house);
  const results=visibleHouses.map(h=>({house:h,rooms:filterRooms(h.rooms,savedViews.some(v=>v.id===tab)?'Tất cả':tab,query,chips)}));
  const filtered=tab!=='Tất cả'||Boolean(query.trim())||chips.length>0;
  const total=results.reduce((n,h)=>n+h.rooms.length,0);
  const filterKey=JSON.stringify([house,tab,query,chips]);
  const reset=()=>{setCriteria({tab:'Tất cả',chips:[]});setQuery('');setShowAllChips(false);setMenu('');};
  const focusView=(next=tab)=>document.getElementById(viewId+'-'+viewTabs.findIndex(v=>v.value===next))?.focus();
  const resetFocus=()=>{reset();focusView('Tất cả');};
  return <div className="rooms-shell" lang="vi">
    <a className="rooms-skip-link" href={'#'+mainId} onClick={e=>{e.preventDefault();document.getElementById(mainId)?.focus();}}>Chuyển đến nội dung chính</a>
    <ResponsiveNavigation items={navigationItems} appearance="white" activeId={tenantRoom?"tenants":"rooms"} account={account}
      onSelect={id=>{if(id==='rooms'&&tenantRoom)window.location.hash='';else if(id!=='rooms'&&!(id==='tenants'&&tenantRoom))setDialog(navigationItems.find(n=>n.id===id).label);}}
      onSettings={()=>setDialog('Cài đặt')} onSignOut={()=>setDialog('Đăng xuất')}>
    <div className="rooms-workspace"><main id={mainId} tabIndex={-1} className="rooms-layout">
    {tenantRoom?<><header className="rooms-page-header"><div><h1 ref={tenantHeading} tabIndex={-1}>Khách thuê</h1><p>Bản xem trước luồng điều hướng</p></div><a className="rooms-link" href="#" target="_self">Quay lại Phòng và hợp đồng</a></header>
      <Card className="rooms-groups"><h2>{tenantRoom.tenant}</h2><p>Phòng {tenantRoom.name} · {tenantHouse.name}</p></Card></>:<>
    <header className="rooms-page-header"><div><h1>Phòng và hợp đồng</h1><p>Theo dõi tình trạng phòng, khách thuê và hợp đồng</p></div><div className="rooms-actions"><Button size="md" variant="outline-neutral" leadingIcon={<UploadSimpleIcon />} onClick={()=>setDialog('Nhập dữ liệu')}>Nhập dữ liệu</Button><Button size="md" variant="outline-neutral" leadingIcon={<DownloadSimpleIcon />} onClick={()=>setDialog('Xuất dữ liệu')}>Xuất dữ liệu</Button><Button size="md" leadingIcon={<PlusIcon />} onClick={()=>setRoomForm({houseId:house})}>Thêm phòng</Button></div></header>
    <PropertyPanel houses={houses} house={house} setHouse={changeHouse} onAction={setDialog}/>
    <section className="rooms-views" aria-label="Chế độ xem và bộ lọc">
      <div className="rooms-view-title"><span>CHẾ ĐỘ XEM</span><SavedViewManager key={house} scopeName={selectedHouse?.name??'Tất cả nhà trọ'} views={scopedViews} active={tab} onSelect={setTab} onCreate={()=>openView()} onEdit={view=>openView('edit',view)} onDuplicate={view=>openView('duplicate',view)} onDelete={deleteView} onMove={moveViews}/></div>
      <Tabs items={viewTabs} value={tab} onChange={setTab}
        label="Chế độ xem" id={viewId} panelId={panelId}
        action={<button type="button" className="rooms-link" aria-label="Thêm chế độ xem" onClick={()=>openView()}><PlusIcon size={16} aria-hidden="true"/>Thêm</button>}/>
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
        {(showAllChips?orderedChips:orderedChips.slice(0,5)).map(chip=><Chip key={chipKey(chip)} aria-label={'Bỏ lọc '+chipText(chip)} onRemove={()=>{removeChip(chipKey(chip));focusView();}}>{chipText(chip)}</Chip>)}
        {chips.length>5&&<Chip aria-expanded={showAllChips} aria-label={showAllChips?'Thu gọn bộ lọc':'Hiện thêm '+(chips.length-5)+' bộ lọc'} onClick={()=>setShowAllChips(v=>!v)}>{showAllChips?'Thu gọn':'+'+(chips.length-5)}</Chip>}
        <button className="rooms-clear" type="button" onClick={()=>{setChips([]);setShowAllChips(false);focusView();}}>Xóa tất cả</button>
      </>}</div>
    </section>
    <div className="rooms-sr-only" role="status" aria-atomic="true">{loadState==='loading'?'Đang tải danh sách phòng':loadState==='error'?'Không thể tải danh sách phòng':total+' phòng phù hợp'}</div>
    <div className="rooms-groups" role="tabpanel" ref={panelRef} tabIndex={-1} id={panelId} aria-labelledby={viewId + '-' + viewTabs.findIndex(v=>v.value===tab)} aria-busy={loadState==='loading'}>
      {loadState==='loading'?<div className="rooms-grid rooms-loading">{Array.from({length:4},(_,i)=><Card key={i} className="rooms-skeleton-card"><Skeleton width="55%" height={24}/><Skeleton width="75%" height={16}/><Skeleton width="65%" height={28}/><Skeleton height={120}/></Card>)}</div>:
       loadState==='error'?<InlineFeedback variant="error" title="Không thể tải danh sách phòng" action={<Button size="sm" variant="outline-neutral" onClick={()=>{setLoadState('ready');panelRef.current?.focus();}}>Thử lại</Button>}><p>Kiểm tra kết nối và thử lại.</p></InlineFeedback>:
       results.length?results.map(({house:h,rooms})=><HouseGroup key={h.id} house={h} rooms={rooms} filtered={filtered} filterKey={filterKey} onClear={resetFocus} onAdd={()=>setRoomForm({houseId:h.id})} onOpen={setRoomDetails}/>):<Card className="rooms-empty"><EmptyState title="Chưa có nhà trọ" action={<Button size="sm" onClick={()=>setDialog('Thêm nhà')}>Thêm nhà</Button>}>Thêm nhà để bắt đầu quản lý phòng.</EmptyState></Card>}
    </div>
    </>}
  </main></div></ResponsiveNavigation>
    <div className="rooms-sr-only" role="status">{saveMessage}</div>
    {roomDetails&&<RoomDetailsDrawer {...roomDetails} houses={houses} availableTags={availableTags} onRoomSaved={saveRoom} onContractSaved={saveContract} onBillSaved={saveBill} onRoomDeleted={deleteRoom} onContractEnded={endContract} onIncidentReported={reportIncident} tenantHref={'#tenant-preview/'+roomDetails.room.id} onClose={()=>{const removed=!houses.some(h=>h.rooms.some(r=>r.id===roomDetails.room.id));setRoomDetails(null);if(removed)requestAnimationFrame(()=>document.getElementById(mainId)?.focus());}}/>}
    {viewEditor&&<SavedViewEditor key={viewEditor.mode+'-'+(viewEditor.view?.id??'new')} mode={viewEditor.mode} view={viewEditor.view} scope={viewEditor.scope} scopeName={viewEditor.scope==='all'?'Tất cả nhà trọ':houses.find(h=>h.id===viewEditor.scope)?.name??'Nhà đang chọn'} views={savedViews} initialChips={viewEditor.initialChips} availableTags={availableTags} onSave={saveView} onClose={()=>setViewEditor(null)}/>}
    {roomForm&&<RoomForm {...roomForm} houses={houses} availableTags={availableTags} onClose={()=>setRoomForm(null)} onSave={saveRoom}/>}
    {dialog==='Nhập dữ liệu'?<RoomImportForm houses={houses} onImport={importRooms} onClose={()=>setDialog('')}/>:dialog==='Xuất dữ liệu'?<RoomExportForm houses={houses} details={exampleDetails} onClose={()=>setDialog('')}/>:dialog==='Thêm nhà'?<HouseForm key="add" onClose={()=>setDialog('')} onSave={saveHouse}/>:dialog==='Chỉnh sửa nhà'&&selectedHouse?<HouseForm key={'edit-'+selectedHouse.id} mode="edit" house={selectedHouse} onClose={()=>setDialog('')} onSave={values=>saveHouse(values,'edit')}/>:dialog==='Nhân bản nhà'&&selectedHouse?<HouseForm key={'duplicate-'+selectedHouse.id} mode="duplicate" house={selectedHouse} onClose={()=>setDialog('')} onSave={values=>saveHouse(values,'duplicate')}/>:dialog==='Xoá nhà'?<HouseDeleteDialog house={selectedHouse} onClose={()=>setDialog('')} onDelete={deleteHouse}/>:dialog&&<Dialog title={dialog} onClose={()=>setDialog('')}><p>Đây là thao tác minh họa. Bản thử tập trung vào Phòng và hợp đồng.</p><DialogFooter><Button variant="outline-neutral" size="sm" onClick={()=>setDialog('')}>Đóng</Button></DialogFooter></Dialog>}
  </div>;
}

