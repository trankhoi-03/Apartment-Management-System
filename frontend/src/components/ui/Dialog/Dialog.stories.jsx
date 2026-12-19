import { useState } from 'react';
import preview from '../../../../.storybook/preview';
import { Button } from '../Button';
import { Dialog, DialogFooter } from './index';
const meta=preview.meta({
  title:'Components/Overlay/Dialog',component:Dialog,tags:['autodocs'],
  parameters:{docs:{description:{component:'Cửa sổ modal cho chi tiết hoặc xác nhận. Render khi mở, Escape/đóng/click backdrop gọi onClose, focus vào tiêu đề và trả về nút mở. Radius 16px, padding 24px, scrim 40%. Dùng DialogFooter để bố trí hành động.'}}},
});
function Demo(){
  const [open,setOpen]=useState(false); const close=()=>setOpen(false);
  return <div lang="vi"><Button onClick={()=>setOpen(true)}>Xem phòng</Button>{open && <Dialog title="Phòng 101" onClose={close}><p>Nhà An Phú · Chi tiết hóa đơn mẫu.</p><DialogFooter><Button variant="outline-neutral" onClick={close}>Về danh sách</Button></DialogFooter></Dialog>}</div>;
}
export const Default=meta.story({render:()=><Demo/>});
