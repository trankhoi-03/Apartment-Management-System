import {useState} from 'react';
import {PencilSimpleIcon, CopyIcon, TrashIcon, WarningIcon, ReceiptIcon, PlusIcon, DownloadSimpleIcon, UserIcon, SignOutIcon} from '@phosphor-icons/react';
import {Dialog, DialogFooter} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Badge} from '../../components/ui/Badge';
import {InlineFeedback} from '../../components/ui/Feedback';
import {fmt, statusVariant, referenceDate} from './roomsModel';
import './RoomDetailsDrawer.css';

const money=n=>n==null?'Chưa có thông tin':fmt(n)+' ₫';
const date=iso=>iso?.split('-').reverse().join('/') || 'Chưa có thông tin';

// Example data only: consistent with the selected card and house, not production data.
function exampleDetails(room,house){
  const vacant=room.status==='Trống';
  const meter=room.water==='Nước đồng hồ';
  const unregistered=(room.warnings||[]).includes('Chưa đăng ký tạm trú');
  const rates=house.rates || {};
  return {
    cost:room.price==null?null:Math.max(0,room.price-1000000),
    meter, furnishings:room.amenities||[],
    contract:vacant?null:{
      name:room.tenant, phone:'090 000 0000', email:null, rent:room.price, deposit:room.price,
      tenants:unregistered?2:1, vehicles:1, registered:!unregistered,
      coTenants:unregistered?[{name:'Nguyễn Minh An',registered:false}]:[],
      start:room.dateISO?String(Number(room.dateISO.slice(0,4))-1)+room.dateISO.slice(4):null,
      end:room.dateISO, electricity:rates.electricity, water:meter?rates.waterMeter:rates.waterMonthly,
      split:room.status==='Sắp hết hạn', initialElectric:100, initialWater:meter?10:null,
      notes:'Bàn giao phòng và nội thất theo biên bản.',
    }
  };
}
function Fields({items}){
  return <dl className="room-details-fields">{items.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value??'Chưa có thông tin'}</dd></div>)}</dl>;
}
function Section({title,action,children}){
  return <section className="room-details-section"><div className="room-details-section-head"><h3>{title}</h3>{action}</div>{children}</section>;
}
export default function RoomDetailsDrawer({room,house,onClose,isOwner=true}){
  const [action,setAction]=useState('');
  const {cost,meter,furnishings,contract:c}=exampleDetails(room,house);
  const days=c?.end?Math.round((Date.parse(c.end)-Date.parse(referenceDate))/86400000):null;
  const issue=(room.warnings||[]).filter(w=>w!=='Chưa đăng ký tạm trú');
  const demo=label=>()=>setAction(label);
  const destructive=action==='Xóa phòng'||action==='Kết thúc hợp đồng';
  return <Dialog title={'Phòng '+room.name} className="room-details-drawer" onClose={onClose}>
    <div className="room-details-scroll">
      <div className="room-details-identity">
        <p>{house.name}{room.location?' · '+room.location:''}</p>
        <Badge variant={statusVariant[room.status]||'neutral'}>{room.status}</Badge>
      </div>
      {days!==null&&(days<=7||room.status==='Sắp hết hạn')&&<InlineFeedback variant={days<0?'error':'warning'} title={days<0?'Hợp đồng đã quá hạn '+(-days)+' ngày':days===0?'Hợp đồng hết hạn hôm nay':'Hợp đồng còn '+days+' ngày'}>Gia hạn nếu khách tiếp tục thuê hoặc chốt điện nước trước khi kết thúc hợp đồng.</InlineFeedback>}
      {issue.map(w=><InlineFeedback key={w} variant="warning" title={w}/>)}
      <Section title="Thông tin phòng" action={isOwner&&<Button size="sm" variant="outline-neutral" leadingIcon={<PencilSimpleIcon/>} onClick={demo('Sửa phòng')}>Sửa phòng</Button>}>
        <Fields items={[[ 'Giá vốn',money(cost)+' / tháng'],['Diện tích',room.area==null?null:fmt(room.area)+' m²'],['Đồng hồ nước',meter?'Có':'Không'],['Loại phòng',room.type]]}/>
        <div className="room-details-furnishings"><span>Đặc điểm & nội thất</span><div className="room-details-tags">{furnishings.length?furnishings.map(f=><Badge key={f} appearance="outline">{f}</Badge>):<span>Không có</span>}</div></div>
        <div className="room-details-actions">
          {isOwner&&<Button size="sm" variant="outline-neutral" leadingIcon={<CopyIcon/>} onClick={demo('Sao chép phòng')}>Sao chép</Button>}
          <Button size="sm" variant="outline-neutral" leadingIcon={<WarningIcon/>} onClick={demo('Báo cáo sự cố')}>Báo cáo sự cố</Button>
          {isOwner&&<Button size="sm" variant="outline-danger" leadingIcon={<TrashIcon/>} onClick={demo('Xóa phòng')}>Xóa phòng</Button>}
        </div>
      </Section>
      {c?<><Section title="Khách thuê hiện tại">
        <div className="room-details-person"><span className="room-details-avatar"><UserIcon size={24} aria-hidden="true"/></span><div><strong>{c.name||'Chưa có thông tin'}</strong><p>Người đại diện hợp đồng</p></div></div>
        <Fields items={[[ 'Số điện thoại',c.phone],['Email',c.email||'Chưa có'],['Số người ở',c.tenants+' người'],['Số xe',c.vehicles+' xe']]}/>
        <details className="room-details-disclosure"><summary>Danh sách người ở ({c.tenants})</summary><ul className="room-details-people"><li><span>{c.name} (Đại diện)</span><Badge variant={c.registered?'success':'warning'}>{c.registered?'Đã đăng ký':'Chưa đăng ký'}</Badge></li>{c.coTenants.map(person=><li key={person.name}><span>{person.name}</span><Badge variant={person.registered?'success':'warning'}>{person.registered?'Đã đăng ký':'Chưa đăng ký'}</Badge></li>)}</ul></details>
        {!c.registered?<InlineFeedback variant="warning" title="Chưa đăng ký tạm trú" action={isOwner&&<Button size="sm" variant="outline-neutral" onClick={demo('Đăng ký tạm trú')}>Đăng ký ngay</Button>}>Kiểm tra thông tin cư trú của khách thuê.</InlineFeedback>:<div className="room-details-residence"><span>Tạm trú</span><Badge variant="success">Đã đăng ký</Badge></div>}
      </Section>
      <Section title="Hợp đồng hiện tại" action={isOwner&&<Button size="sm" variant="outline-neutral" leadingIcon={<PencilSimpleIcon/>} onClick={demo('Sửa hợp đồng')}>Sửa hợp đồng</Button>}>
        <div className="room-details-finance"><div><span>Tiền thuê / tháng</span><strong>{money(c.rent)}</strong></div><div><span>Tiền đặt cọc</span><strong>{money(c.deposit)}</strong></div></div>
        <Fields items={[[ 'Ngày bắt đầu',date(c.start)],['Ngày kết thúc',date(c.end)]]}/>
        <div className="room-details-notes"><span>Ghi chú / Nội thất</span><p>{c.notes||'Không có ghi chú'}</p></div>
        {isOwner&&<div className="room-details-actions"><Button size="sm" variant="outline-neutral" leadingIcon={<DownloadSimpleIcon/>} onClick={demo('Xuất hợp đồng')}>Xuất hợp đồng</Button><Button size="sm" variant="outline-danger" leadingIcon={<SignOutIcon/>} onClick={demo('Kết thúc hợp đồng')}>Kết thúc hợp đồng</Button></div>}
      </Section>
      <Section title="Điện & nước">
        <Fields items={[[ 'Giá điện',c.split?'Theo hóa đơn (chia tỷ lệ)':c.electricity==null?'Chưa thiết lập':money(c.electricity)+' / kWh'],[meter?'Giá nước':'Nước cố định',c.water==null?'Chưa thiết lập':money(c.water)+(meter?' / m³':' / người / tháng')]]}/>
        <details className="room-details-disclosure"><summary>Lịch sử đơn giá</summary><p>Đơn giá hiện tại · từ {date(c.start)}</p><Fields items={[[ 'Điện',c.split?'Chia tỷ lệ':c.electricity==null?'Chưa thiết lập':money(c.electricity)+' / kWh'],['Nước',c.water==null?'Chưa thiết lập':money(c.water)+(meter?' / m³':' / người / tháng')]]}/></details>
        <div className="room-details-subheading">Chỉ số ban đầu</div>
        <Fields items={[[ 'Điện',fmt(c.initialElectric)+' kWh'],...(meter?[[ 'Nước',fmt(c.initialWater)+' m³']]:[])]}/>
      </Section></>:<Section title="Hợp đồng hiện tại"><div className="room-details-empty"><Badge variant="neutral">Chưa có hợp đồng</Badge><p>Phòng chưa có khách thuê. {isOwner?'Thêm hợp đồng để bắt đầu quản lý cho thuê.':''}</p></div></Section>}
    </div>
    {(c||isOwner)&&<div className="room-details-footer"><Button fullWidth leadingIcon={c?<ReceiptIcon/>:<PlusIcon/>} onClick={demo(c?'Ghi chỉ số & Tính tiền':'Thêm hợp đồng')}>{c?'Ghi chỉ số & Tính tiền':'Thêm hợp đồng'}</Button></div>}
    {action&&<Dialog title={action} onClose={()=>setAction('')}><InlineFeedback variant={destructive?'warning':'info'} title={destructive?'Thao tác cần xác nhận':'Thao tác minh họa'}>{destructive?'Thao tác này cần bước xác nhận riêng trước khi thay đổi dữ liệu. ':''}Bản review chỉ minh họa vị trí thao tác, chưa kết nối API.</InlineFeedback><DialogFooter><Button variant="outline-neutral" onClick={()=>setAction('')}>Quay lại</Button></DialogFooter></Dialog>}
  </Dialog>;
}
