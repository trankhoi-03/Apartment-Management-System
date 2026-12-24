import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { RoomCard } from './index';

const occupied = { name: 'P.101', status: 'Đang thuê', location: 'Tầng 1', area: 24, price: 3500000, water: 'Nước đồng hồ', tenant: 'Nguyễn Văn A', date: '21/06/2027', duration: 'Còn 6 tháng' };
const vacant = { name: 'B.301', status: 'Trống', location: 'Tòa B · Tầng 3', area: 20, cost: 2500000, water: 'Nước đồng hồ', date: '21/10/2026', duration: 'Đã trống 61 ngày' };
const expiring = { name: 'Hoàng Gia Cao Cấp', status: 'Sắp hết hạn', location: 'Tầng 2', area: 30, price: 4000000, water: 'Nước cố định', tenant: 'Trần Ngọc B', date: '31/12/2026', duration: 'Còn 10 ngày', warning: 'Có sự cố chưa xử lý' };
const missing = { name: 'P.105', status: 'Đang thuê', location: 'Tầng 1' };
const long = { ...occupied, name: 'Studio Phong Ánh Sáng — căn góc ban công hướng Đông', tenant: 'Nguyễn Thị Minh Phương Anh', price: 125000000, date: '20/12/2026', duration: 'Quá hạn 1 ngày', durationVariant: 'error', warnings: ['Chưa đăng ký tạm trú', 'Có sự cố chưa xử lý'] };
const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,220px),1fr))', gap: 'var(--spacing-card-gap)', maxWidth: 1028, alignItems: 'stretch', gridAutoRows:'1fr' };
const meta = preview.meta({
  title: 'Components/Room Card',
  component: RoomCard,
  tags: ['autodocs'],
  args: { room: occupied, onOpen: fn() },
  parameters: { docs: { description: { component: 'Composite Room Card (Card + Badge + Phosphor). Padding 16px, radius 12px, tenant panel 12px/gap 8px. Bố cục theo ref: Phòng và tên tách dòng, tag tiền nước tĩnh, nhãn khách thuê và hợp đồng viết hoa, tên khách dùng Brand 400. Giá và đơn vị cùng dòng khi đủ chỗ; nội dung rút gọn có chi tiết đầy đủ. Trạng thái và dữ liệu ngày do consumer cung cấp; dữ liệu mẫu cố định 21/12/2026. onOpen tùy chọn: mặc định mở dialog thông tin đầy đủ, không gọi API.' } } },
});
export const States = meta.story({
  render: ({ onOpen }) => <div lang="vi" style={grid}>{[occupied, vacant, expiring, {...occupied, name: 'Studio Phong Ánh Sáng', warning: 'Chưa đăng ký tạm trú'}].map(room => <RoomCard key={room.name} room={room} onOpen={onOpen} />)}</div>,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Phòng', {exact:true})).toHaveLength(4);
    await expect(canvas.getByRole('heading', { name: 'Hoàng Gia Cao Cấp' })).toBeVisible();
    await expect(canvas.getByText('Chưa có khách thuê')).toBeVisible();
    await expect(canvas.getByText('2.500.000 ₫')).toBeVisible();
    await expect(canvas.getByText('Còn 10 ngày')).toBeVisible();
    await expect(canvas.getByText('Chưa đăng ký tạm trú')).toBeVisible();
  },
});
export const ReferenceLayout = meta.story({
  render:()=> <div lang="vi" style={{...grid,maxWidth:1028}}>{[occupied,vacant,expiring].map(room=><RoomCard key={room.name} room={room}/>)}</div>,
  play:async({canvasElement})=>{
    const cards=[...canvasElement.querySelectorAll('.gk-room-card')];
    await expect(cards).toHaveLength(3);
    await expect(new Set(cards.map(c=>Math.round(c.getBoundingClientRect().height))).size).toBe(1);
    await expect(new Set(cards.map(c=>Math.round(c.querySelector('.gk-room-card__tenant').getBoundingClientRect().top-c.getBoundingClientRect().top))).size).toBe(1);
  },
});
export const Interactions = meta.story({
  render: args => <div lang="vi" style={{width:'min(100%,242px)'}}><RoomCard {...args} /></div>,
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'Xem chi tiết phòng P.101' });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onOpen).toHaveBeenCalledWith(occupied);
    await userEvent.click(button);
    await expect(args.onOpen).toHaveBeenCalledTimes(2);
  },
});
export const EdgeCases = meta.story({
  render: () => <div lang="vi" style={grid}><RoomCard room={long} /><RoomCard room={missing} /><RoomCard room={vacant} /></div>,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { name: long.name })).toBeVisible();
    await expect(canvas.getByText('125.000.000 ₫')).toBeVisible();
    await expect(canvas.getByText('Quá hạn 1 ngày')).toBeVisible();
    await expect(canvas.getByText('Chưa có giá thuê')).toBeVisible();
    await expect(canvas.getByText('2 vấn đề cần chú ý')).toBeVisible();
    const cards=canvas.getAllByRole('region');
    await expect(new Set(cards.map(c=>Math.round(c.getBoundingClientRect().height))).size).toBe(1);
    await userEvent.click(canvas.getByRole('button',{name:'Xem chi tiết phòng '+long.name}));
    await expect(canvas.getByRole('dialog')).toBeVisible();
    await expect(canvas.getByText('Chưa đăng ký tạm trú')).toBeVisible();
    await expect(canvas.getByText('Có sự cố chưa xử lý')).toBeVisible();
    // Native Escape is verified in the real browser; user-event does not trigger dialog cancel.
    await userEvent.click(canvas.getByRole('button',{name:'Đóng cửa sổ'}));
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await expect(canvas.getByRole('button',{name:'Xem chi tiết phòng '+long.name})).toHaveFocus();
  },
});
export const Responsive = meta.story({
  render: () => <div lang="vi" style={{display:'grid',gap:'var(--spacing-card-gap)'}}>
    {[220,242,320].map(width => <div key={width} style={{maxWidth:'100%',display:'grid',gap:'var(--semantic-spacing-2)'}}>
      <p style={{margin:0,color:'var(--color-text-secondary)',fontSize:'var(--type-caption-size)'}}>{width} px</p>
      <div data-room-width={width} style={{...grid,gridTemplateColumns:`repeat(auto-fit,minmax(min(100%,${width}px),1fr))`,maxWidth:width*2+20}}>
        {[long, missing, vacant, expiring].map(room=><RoomCard room={room} key={room.name}/>)}
      </div>
    </div>)}
  </div>,
  play:async({canvasElement})=>{
    for(const group of canvasElement.querySelectorAll('[data-room-width]')){
      const cards=[...group.querySelectorAll('.gk-room-card')];
      await expect(new Set(cards.map(c=>Math.round(c.getBoundingClientRect().height))).size).toBe(1);
      for(const card of cards) {
        await expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth+1);
        const price=card.querySelector('.gk-room-card__price strong');
        if(price) await expect(price.scrollWidth).toBeLessThanOrEqual(price.clientWidth+1);
      }
    }
  },
});
