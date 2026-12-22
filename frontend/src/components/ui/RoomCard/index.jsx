import { useId } from 'react';
import { CaretRightIcon, ClockIcon, CalendarBlankIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Card } from '../Card';
import { Badge } from '../Badge';
import './RoomCard.css';

const variants = { 'Trống': 'neutral', 'Đang thuê': 'success', 'Sắp hết hạn': 'warning' };
const format = new Intl.NumberFormat('vi-VN');

/** Display room information; the consumer owns status, dates, warnings and navigation. */
export function RoomCard({ room, onOpen }) {
  const headingId = useId();
  const vacant = room.status === 'Trống';
  const warnings = room.warnings ?? (room.warning ? [room.warning] : []);
  const name = room.name || 'Chưa có tên phòng';
  const meta = [room.location, room.area != null && room.area !== '' ? format.format(room.area) + ' m²' : null].filter(Boolean).join(' · ');
  return (
    <Card className="gk-room-card" labelledBy={headingId}>
      <div className="gk-room-card__header">
        <div className="gk-room-card__top">
          <span className="gk-room-card__caption">Phòng</span>
          <div className="gk-room-card__status">
            <Badge variant={variants[room.status] ?? 'neutral'}>{room.status || 'Chưa rõ trạng thái'}</Badge>
            {onOpen && <button type="button" className="gk-room-card__open" aria-label={'Xem chi tiết phòng ' + name} onClick={() => onOpen(room)}><CaretRightIcon size={20} aria-hidden="true" /></button>}
          </div>
        </div>
        <h3 id={headingId} className="gk-room-card__name">{name}</h3>
        <p className="gk-room-card__caption">{meta || 'Chưa có thông tin vị trí, diện tích'}</p>
      </div>
      <div className="gk-room-card__pricing">
        <p className="gk-room-card__price">
          {room.price != null && room.price !== '' && Number.isFinite(Number(room.price)) ? <><strong>{format.format(room.price)} ₫</strong><span className="gk-room-card__caption">/ tháng</span></> : <span>Chưa có giá thuê</span>}
        </p>
        <div className="gk-room-card__water">
          <p className="gk-room-card__caption">Tiền nước</p>
          <span>{room.water || 'Chưa thiết lập'}</span>
        </div>
      </div>
      <div className="gk-room-card__tenant">
        <div className="gk-room-card__field">
          <p className="gk-room-card__caption">Khách thuê</p>
          <strong className={!vacant && room.tenant ? 'gk-room-card__tenant-name' : undefined}>{vacant ? 'Chưa có khách thuê' : room.tenant || 'Chưa có thông tin'}</strong>
        </div>
        <div className="gk-room-card__field">
          <p className="gk-room-card__caption">{vacant ? 'Trống từ' : 'Hợp đồng hết hạn'}</p>
          <p className="gk-room-card__date">{room.date || 'Chưa có thông tin'}</p>
        </div>
        {room.date && room.duration && <Badge variant={room.durationVariant ?? (room.status === 'Sắp hết hạn' ? 'warning' : 'neutral')} leadingIcon={vacant ? <CalendarBlankIcon /> : <ClockIcon />}>{room.duration}</Badge>}
      </div>
      {warnings.length > 0 && <ul className="gk-room-card__warnings" aria-label="Vấn đề cần chú ý">
        {warnings.map((warning, i) => <li key={i}><WarningCircleIcon size={16} aria-hidden="true" /><span>{warning}</span></li>)}
      </ul>}
    </Card>
  );
}
