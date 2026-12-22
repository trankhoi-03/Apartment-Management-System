import {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {PencilSimpleIcon, CopyIcon, TrashIcon, WarningIcon, ReceiptIcon, PlusIcon, DownloadSimpleIcon, CaretDownIcon, SignOutIcon, ArrowRightIcon} from '@phosphor-icons/react';
import {Dialog, DialogFooter} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Badge} from '../../components/ui/Badge';
import {InlineFeedback} from '../../components/ui/Feedback';
import {fmt, statusVariant, referenceDate} from './roomsModel';
import './RoomDetailsDrawer.css';
import RoomForm,{roomCost} from './RoomForm';
import ContractForm from './ContractForm';
import BillingForm from './BillingForm';
import {IncidentForm,ContractExportForm} from './RoomActionForms';

const money=n=>n==null?'Chưa có thông tin':fmt(n)+' ₫';
const date=iso=>iso?.split('-').reverse().join('/') || 'Chưa có thông tin';

// Example data only: consistent with the selected card and house, not production data.
export function exampleDetails(room,house){
  const vacant=room.status==='Trống';
  const meter=room.water==='Nước đồng hồ';
  const unregistered=(room.warnings||[]).includes('Chưa đăng ký tạm trú');
  const rates=house.rates || {};
  return {
    cost:roomCost(room),
    meter, furnishings:room.amenities||[],
    contract:vacant?null:(room.contractPreview??{
      name:room.tenant, phone:'090 000 0000', email:null, rent:room.price, deposit:room.price,
      tenants:unregistered?2:1, vehicles:1, registered:!unregistered,
      coTenants:unregistered?[{name:'Nguyễn Minh An',registered:false}]:[],
      start:room.dateISO?String(Number(room.dateISO.slice(0,4))-1)+room.dateISO.slice(4):null,
      end:room.dateISO, electricity:rates.electricity, water:meter?rates.waterMeter:rates.waterMonthly,
      split:room.status==='Sắp hết hạn', initialElectric:100, initialWater:meter?10:null,
      notes:'Bàn giao phòng và nội thất theo biên bản.',
    })
  };
}
function Fields({items}){
  return <dl className="room-details-fields">{items.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value??'Chưa có thông tin'}</dd></div>)}</dl>;
}
function Section({title,children}){
  return <section className="room-details-section"><h3>{title}</h3>{children}</section>;
}
function ActionMenu({isOwner,hasContract,onAction}){
  const [open,setOpen]=useState(false);
  const wrap=useRef(null),trigger=useRef(null),panel=useRef(null);
  const id=useId();
  useEffect(()=>{
    if(!open)return;
    const dismiss=e=>{if(!wrap.current?.contains(e.target))setOpen(false);};
    document.addEventListener('pointerdown',dismiss);
    document.addEventListener('focusin',dismiss);
    return()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('focusin',dismiss);};
  },[open]);
  useEffect(()=>{
    if(!open)return;
    const menu=panel.current;
    const head=menu.closest('.gk-dialog__head');
    const drawer=head.closest('.room-details-drawer');
    const footer=drawer.querySelector('.room-details-footer');
    const update=()=>{
      // The panel sits just below the header; leave the fixed footer reachable.
      const gap=parseFloat(getComputedStyle(menu).marginBlockStart)||0;
      const available=drawer.clientHeight-head.offsetHeight-(footer?.offsetHeight||0)-gap-8;
      menu.style.setProperty('--room-menu-available', Math.max(44,available)+'px');
    };
    update();
    const observer=new ResizeObserver(update);
    [drawer,head,footer].filter(Boolean).forEach(element=>observer.observe(element));
    return()=>observer.disconnect();
  },[open]);
  const item=(label,Icon,danger=false)=><button type="button" data-danger={danger||undefined} onClick={()=>{setOpen(false);onAction(label,trigger.current);}}><Icon size={20} aria-hidden="true"/><span>{label}</span></button>;
  return <div ref={wrap} className="room-details-menu" onKeyDown={e=>{if(open&&e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus();}}}>
    <Button ref={trigger} size="sm" variant="outline-neutral" trailingIcon={<CaretDownIcon/>} aria-label="Thao tác với phòng và hợp đồng" aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>setOpen(v=>!v)}>Thao tác</Button>
    {open&&<div ref={panel} id={id} className="room-details-menu-panel" role="group" aria-label="Thao tác với phòng và hợp đồng">
      <div className="room-details-menu-group">{item('Báo cáo sự cố',WarningIcon)}</div>
      {isOwner&&<div className="room-details-menu-group"><span>Phòng</span>{item('Sửa phòng',PencilSimpleIcon)}{item('Nhân bản phòng',CopyIcon)}{item('Xóa phòng',TrashIcon,true)}</div>}
      {isOwner&&hasContract&&<div className="room-details-menu-group"><span>Hợp đồng</span>{item('Sửa hợp đồng',PencilSimpleIcon)}{item('Xuất hợp đồng',DownloadSimpleIcon)}{item('Kết thúc hợp đồng',SignOutIcon,true)}</div>}
    </div>}
  </div>;
}
const labelRate=(value,unit)=>value==null?'Chưa thiết lập':money(value)+' / '+unit;

function RoomDeleteDialog({room,house,blocked,onClose,onDelete,onDone,onEnd,returnFocusRef}){
  const [deleted,setDeleted]=useState(false),[error,setError]=useState('');
  const close=()=>deleted?onDone():onClose();
  const remove=()=>{if(blocked||deleted)return;try{onDelete(room,house);setDeleted(true);}catch(e){setError(e.message||'Không thể xóa phòng.');}};
  return <Dialog title={deleted?'Đã xóa phòng':blocked?'Không thể xóa phòng':'Xóa phòng'} className="contract-form-dialog" closeSize="md" onClose={close} returnFocusRef={returnFocusRef}>
    <div className="contract-form-scroll">
      {deleted?<InlineFeedback variant="success" title="Đã xóa phòng">Phòng {room.name} đã được xóa khỏi {house.name}.</InlineFeedback>:blocked?
      <InlineFeedback variant="error" title="Phòng còn hợp đồng đang hoạt động">Kết thúc hợp đồng và bàn giao phòng trước khi xóa phòng {room.name}.</InlineFeedback>:
      <><p className="contract-form-context">Bạn có chắc chắn muốn xóa <strong>phòng {room.name}</strong> tại {house.name}?</p><InlineFeedback variant="warning" title="Không thể hoàn tác">Thông tin phòng và dữ liệu chỉ số điện nước của phòng sẽ bị xóa. Lịch sử hợp đồng, hóa đơn và sự cố vẫn được giữ lại.</InlineFeedback></>}
      {error&&<InlineFeedback variant="error" title="Không thể xóa phòng">{error}</InlineFeedback>}
    </div>
    <div className={'contract-form-footer'+(deleted?' billing-summary-footer':'')}>
      {deleted?<Button fullWidth onClick={close}>Đóng</Button>:blocked?<><Button fullWidth variant="outline-neutral" onClick={close}>Đóng</Button><Button fullWidth onClick={onEnd}>Kết thúc hợp đồng</Button></>:<><Button fullWidth variant="outline-neutral" onClick={close}>Hủy</Button><Button fullWidth variant="danger" onClick={remove}>Xóa phòng</Button></>}
    </div>
  </Dialog>;
}
export default function RoomDetailsDrawer({room,house,onClose,tenantHref,isOwner=true,houses=[house],availableTags=[],onRoomSaved,onContractSaved,onBillSaved,onRoomDeleted,onContractEnded,onIncidentReported}){
  const [action,setAction]=useState('');
  const actionReturn=useRef(null),scrollRef=useRef(null);
  useLayoutEffect(()=>{
    const scroll=scrollRef.current;
    if(!scroll)return;
    // The header/footer have no gutter; include the actual native scrollbar in the body's right margin.
    const sync=()=>scroll.style.setProperty('--drawer-scrollbar-width',Math.max(0,scroll.offsetWidth-scroll.clientWidth)+'px');
    sync();
    const observer=new ResizeObserver(sync);
    observer.observe(scroll);
    return()=>observer.disconnect();
  },[]);
  const {cost,meter,furnishings,contract:c}=exampleDetails(room,house);
  const days=c?.end?Math.round((Date.parse(c.end)-Date.parse(referenceDate))/86400000):null;
  const issue=(room.warnings||[]).filter(w=>w!=='Chưa đăng ký tạm trú');
  const expiry=days!==null&&(days<=7||room.status==='Sắp hết hạn')?(days<0?'Hợp đồng đã quá hạn '+(-days)+' ngày':days===0?'Hợp đồng hết hạn hôm nay':'Hợp đồng còn '+days+' ngày'):null;
  const alerts=[...(expiry?[expiry]:[]),...issue,...(c&&!c.registered?['Chưa đăng ký tạm trú']:[])];
  const startAction=(label,target)=>{actionReturn.current=target;setAction(label);};
  const demo=label=>e=>startAction(label,e.currentTarget);
  const initials=c?.name?.trim().split(/\s+/).slice(-2).map(s=>s[0]).join('').toUpperCase() || '—';
  return <Dialog title={'Phòng '+room.name} className="room-details-drawer" onClose={onClose} closeSize="md"
    headerActions={<ActionMenu isOwner={isOwner} hasContract={Boolean(c)} onAction={startAction}/>}
    headerDetails={<div className="room-details-identity">
      <p>{house.name}{room.location?' · '+room.location:''}</p>
      <Badge variant={statusVariant[room.status]||'neutral'}>{room.status}</Badge>
    </div>}>
    <div className="room-details-scroll" ref={scrollRef}>
      {alerts.length>0&&<InlineFeedback variant={days!==null&&days<0?'error':'warning'} title={alerts.length===1?alerts[0]:'Cần chú ý · '+alerts.length+' vấn đề'}>
        {alerts.length>1&&<ul className="room-details-alert-list">{alerts.map(w=><li key={w}>{w}</li>)}</ul>}
        {expiry&&<p>Gia hạn nếu khách tiếp tục thuê hoặc chốt điện nước trước khi kết thúc hợp đồng.</p>}
      </InlineFeedback>}
      {c?<><Section title="Khách thuê hiện tại">
        <div className="room-details-person"><span className="room-details-avatar" aria-hidden="true">{initials}</span><div><strong>{c.name&&tenantHref?<a className="room-details-tenant-link" href={tenantHref} target="_self">{c.name}<ArrowRightIcon size={16} aria-hidden="true"/></a>:c.name||'Chưa có thông tin'}</strong><p>Người đại diện · {c.tenants} người ở · {c.vehicles} xe</p></div></div>
        <Fields items={[[ 'Số điện thoại',c.phone],['Email',c.email||'Chưa có']]}/>
        <div className="room-details-residence"><span>Tạm trú</span><Badge appearance="outline" variant={c.registered?'success':'warning'}>{c.registered?'Đã đăng ký':'Chưa đăng ký'}</Badge></div>
        {!c.registered&&isOwner&&<Button className="room-details-residence-action" size="md" variant="outline-neutral" onClick={demo('Đăng ký tạm trú')}>Đăng ký tạm trú</Button>}
        <details className="room-details-disclosure"><summary>Danh sách người ở ({c.tenants})</summary><ul className="room-details-people"><li><span>{c.name} (Đại diện)</span><Badge appearance="outline" variant={c.registered?'success':'warning'}>{c.registered?'Đã đăng ký':'Chưa đăng ký'}</Badge></li>{c.coTenants.map(person=><li key={person.name}><span>{person.name}</span><Badge appearance="outline" variant={person.registered?'success':'warning'}>{person.registered?'Đã đăng ký':'Chưa đăng ký'}</Badge></li>)}</ul></details>
      </Section>
      <Section title="Hợp đồng hiện tại">
        <div className="room-details-finance"><div><span>Tiền thuê / tháng</span><strong>{money(c.rent)}</strong></div><div><span>Tiền đặt cọc</span><strong>{money(c.deposit)}</strong></div></div>
        <Fields items={[[ 'Ngày bắt đầu',date(c.start)],['Ngày kết thúc',date(c.end)]]}/>
        <div className="room-details-notes"><span>Ghi chú / Nội thất</span><p>{c.notes||'Không có ghi chú'}</p></div>
      </Section></>:<Section title="Hợp đồng hiện tại"><InlineFeedback className="room-details-empty" title="Chưa có hợp đồng"><p>{isOwner?'Thêm hợp đồng khi có khách thuê để bắt đầu quản lý cho thuê.':'Phòng hiện chưa có khách thuê.'}</p></InlineFeedback></Section>}
      <Section title="Thông tin phòng">
        <Fields items={[[ 'Giá vốn',cost==null?null:money(cost)+' / tháng'],...(!c?[['Giá thuê',room.price==null?null:money(room.price)+' / tháng']]:[]),['Diện tích',room.area==null?null:fmt(room.area)+' m²'],['Đồng hồ nước',meter?'Có':'Không'],['Loại phòng',room.type]]}/>
        <div className="room-details-furnishings"><span>Đặc điểm & nội thất</span><div className="room-details-tags">{furnishings.length?furnishings.map(f=><Badge key={f} appearance="outline">{f}</Badge>):<span>Không có</span>}</div></div>
      </Section>
      {c&&<Section title="Điện & nước">
        <Fields items={[[ 'Giá điện',c.split?'Theo hóa đơn (chia tỷ lệ)':labelRate(c.electricity,'kWh')],[meter?'Giá nước':'Nước cố định',labelRate(c.water,meter?'m³':'người / tháng')]]}/>
        <details className="room-details-disclosure"><summary>Lịch sử đơn giá</summary><p>Đơn giá hiện tại · từ {date(c.start)}</p><Fields items={[[ 'Điện',c.split?'Chia tỷ lệ':labelRate(c.electricity,'kWh')],['Nước',labelRate(c.water,meter?'m³':'người / tháng')]]}/></details>
        <h4>Chỉ số ban đầu</h4>
        <Fields items={[[ 'Điện',fmt(c.initialElectric)+' kWh'],...(meter?[[ 'Nước',fmt(c.initialWater)+' m³']]:[])]}/>
      </Section>}
    </div>
    {(c||isOwner)&&<div className="room-details-footer"><Button fullWidth leadingIcon={c?<ReceiptIcon/>:<PlusIcon/>} onClick={demo(c?'Ghi chỉ số & Tính tiền':'Thêm hợp đồng')}>{c?'Ghi chỉ số & Tính tiền':'Thêm hợp đồng'}</Button></div>}
    {(action==='Sửa phòng'||action==='Nhân bản phòng')?<RoomForm mode={action==='Sửa phòng'?'edit':'duplicate'} room={room} houseId={house.id} houses={houses} availableTags={availableTags} onSave={values=>{onRoomSaved?.(values);setAction('');}} onClose={()=>setAction('')} returnFocusRef={actionReturn}/>: (action==='Thêm hợp đồng'||action==='Sửa hợp đồng'||action==='Đăng ký tạm trú')?<ContractForm mode={action==='Thêm hợp đồng'?'add':'edit'} focusResidence={action==='Đăng ký tạm trú'} room={room} house={house} contract={c} onSave={values=>onContractSaved?.(room,house,values)} onClose={()=>setAction('')} returnFocusRef={actionReturn}/>:action==='Ghi chỉ số & Tính tiền'&&c?<BillingForm key="billing" room={room} house={house} contract={c} onClose={()=>setAction('')} onSave={(bill,history)=>onBillSaved?.(room,house,bill,history)} onRequestEditContract={isOwner?()=>setAction('Sửa hợp đồng'):undefined} onRequestEndContract={isOwner?()=>setAction('Kết thúc hợp đồng'):undefined} returnFocusRef={actionReturn}/>:action==='Xóa phòng'?<RoomDeleteDialog room={room} house={house} blocked={Boolean(c)||room.status!=='Trống'} onClose={()=>setAction('')} onDelete={onRoomDeleted} onDone={onClose} onEnd={()=>setAction('Kết thúc hợp đồng')} returnFocusRef={actionReturn}/>:action==='Kết thúc hợp đồng'?<BillingForm key="end-contract" endContract room={room} house={house} contract={c} onClose={()=>setAction('')} onEnd={values=>onContractEnded?.(room,house,values)} returnFocusRef={actionReturn}/>:action==='Báo cáo sự cố'?<IncidentForm room={room} house={house} onReport={incident=>onIncidentReported?.(room,house,incident)} onClose={()=>setAction('')} returnFocusRef={actionReturn}/>:action==='Xuất hợp đồng'&&c?<ContractExportForm room={room} house={house} contract={c} onClose={()=>setAction('')} returnFocusRef={actionReturn}/>:action&&<Dialog title={action} onClose={()=>setAction('')} returnFocusRef={actionReturn}><InlineFeedback variant="info" title="Thao tác minh họa">Bản review chỉ minh họa vị trí thao tác, chưa kết nối API.</InlineFeedback><DialogFooter><Button variant="outline-neutral" onClick={()=>setAction('')}>Quay lại</Button></DialogFooter></Dialog>}
  </Dialog>;
}
