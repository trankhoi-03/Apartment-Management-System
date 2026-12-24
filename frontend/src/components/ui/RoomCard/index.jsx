import {roomWaterLabel} from '../utilityPresentation.js';
import { useId, useState } from 'react';
import { CaretRightIcon, ClockIcon, CalendarBlankIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Card } from '../Card';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Dialog, DialogFooter } from '../Dialog';
import './RoomCard.css';

const variants = { 'Trống': 'neutral', 'Đang thuê': 'success', 'Sắp hết hạn': 'warning' };
const format = new Intl.NumberFormat('vi-VN');

function roomInfo(room) {
  const vacant = room.status === 'Trống';
  const amount=vacant?(room.cost??room.price):room.price;
  return {
    vacant,
    warnings:room.warnings ?? (room.warning ? [room.warning] : []),
    name:room.name || 'Chưa có tên phòng',
    status:room.status || 'Chưa rõ trạng thái',
    area:room.area != null && room.area !== '' ? format.format(room.area) + ' m²' : '',
    price:amount != null && amount !== '' && Number.isFinite(Number(amount)) ? format.format(amount) + ' ₫' : '',
    tenant:vacant ? 'Chưa có khách thuê' : room.tenant || 'Chưa có thông tin',
    dateLabel:vacant ? 'Trống từ' : 'Hợp đồng hết hạn',
    date:room.date || 'Chưa có thông tin',
  };
}

/** Display room information; consumer supplies data. onOpen can override the default read-only detail. */
export function RoomCard({ room, onOpen, contextLabel }) {
  const headingId = useId();
  const contextId = useId();
  const [detailsOpen,setDetailsOpen] = useState(false);
  const {vacant,warnings,name,status,area,price,tenant,dateLabel,date} = roomInfo(room);
  const warningText = warnings.length > 1 ? warnings.length + ' vấn đề cần chú ý' : warnings[0];
  const duration = room.date && room.duration;
  const openDetails = () => onOpen ? onOpen(room) : setDetailsOpen(true);
  return <>
    <Card className="gk-room-card" labelledBy={contextLabel ? headingId + ' ' + contextId : headingId}>
      {contextLabel && <span hidden id={contextId}>{contextLabel}</span>}
      <div className="gk-room-card__header">
        <div className="gk-room-card__top">
          <div className="gk-room-card__identity">
            <span className="gk-room-card__room-label">Phòng</span>
            <h3 id={headingId} className="gk-room-card__name">{name}</h3>
          </div>
          <div className="gk-room-card__status">
            <Badge variant={variants[room.status] ?? 'neutral'}>{status}</Badge>
            <button type="button" className="gk-room-card__open" aria-label={'Xem chi tiết phòng ' + name + (contextLabel ? ' · ' + contextLabel : '')} onClick={openDetails}><CaretRightIcon size={20} aria-hidden="true" /></button>
          </div>
        </div>
        <p className="gk-room-card__caption gk-room-card__meta">
          <span className="gk-room-card__location">{room.location || 'Chưa có vị trí'}</span>
          {area && <span className="gk-room-card__area">· {area}</span>}
        </p>
      </div>
      <div className="gk-room-card__pricing">
        <p className="gk-room-card__price">
          {price ? <><strong>{price}</strong><span className="gk-room-card__caption">/ tháng</span></> : <span className="gk-room-card__price-empty">Chưa có giá thuê</span>}
        </p>
        <div className="gk-room-card__water">
          <p className="gk-room-card__water-label">Nước:</p>
          <span>{roomWaterLabel(room.water)}</span>
        </div>
      </div>
      <div className="gk-room-card__tenant">
        <div className="gk-room-card__field">
          <p className="gk-room-card__caption">Khách thuê</p>
          <strong className={'gk-room-card__tenant-value'+(!vacant && room.tenant ? ' gk-room-card__tenant-name' : '')}>{tenant}</strong>
        </div>
        <div className="gk-room-card__field">
          <p className="gk-room-card__caption" title={dateLabel}>{vacant ? dateLabel : 'HĐ hết hạn'}</p>
          <p className="gk-room-card__date">{date}</p>
        </div>
        <div className="gk-room-card__duration">{duration && <Badge variant={room.durationVariant ?? (room.status === 'Sắp hết hạn' ? 'warning' : 'neutral')} leadingIcon={vacant ? <CalendarBlankIcon /> : <ClockIcon />}>{room.duration}</Badge>}</div>
      </div>
      <div className="gk-room-card__warnings">{warningText && <p><WarningCircleIcon size={16} aria-hidden="true" /><span>{warningText}</span></p>}</div>
    </Card>
    {detailsOpen && <Dialog title={'Phòng '+name} onClose={()=>setDetailsOpen(false)}>
      <dl className="gk-room-card__details">
        {[['Trạng thái',status],['Vị trí',room.location || 'Chưa có thông tin'],['Diện tích',area || 'Chưa có thông tin'],['Giá thuê',price ? price+' / tháng' : 'Chưa có giá thuê'],['Nước',roomWaterLabel(room.water)],['Khách thuê',tenant],[dateLabel,date],['Thời hạn',duration || 'Chưa có thông tin']].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {warnings.length>0 && <ul className="gk-room-card__detail-warnings" aria-label="Vấn đề cần chú ý">{warnings.map((warning,i)=><li key={i}>{warning}</li>)}</ul>}
      <DialogFooter><Button size="sm" variant="outline-neutral" onClick={()=>setDetailsOpen(false)}>Đóng</Button></DialogFooter>
    </Dialog>}
  </>;
}
