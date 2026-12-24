import {useState} from 'react';
import preview from '../../../../.storybook/preview';
import {expect,fn} from 'storybook/test';
import {Button} from '../Button';
import {Input} from '../Input';
import {Dialog,DialogBody,DialogFooter} from './index';

const meta=preview.meta({
  title:'Components/Overlay/Dialog',component:Dialog,tags:['autodocs'],
  args:{size:'md',onClose:fn()},
  parameters:{docs:{description:{component:'Dialog chuẩn: SM 400px, MD 520px, LG 768px. Header và Footer cố định; DialogBody cuộn độc lập. Footer hỗ trợ split, end, destructive, single. Dùng layout="form" để bố trí các vùng bên trong form; layout mặc định cho xác nhận/nội dung ngắn.'}}},
});
function Demo({size='md',kind='form',onClose}){
  const [open,setOpen]=useState(false);
  const close=()=>{setOpen(false);onClose?.();};
  return <div lang="vi"><Button onClick={()=>setOpen(true)}>Mở Dialog</Button>
    {open&&(kind==='form'?<Dialog size={size} layout="form" title="Thông tin phòng" onClose={close} headerDetails={<span>Nhà Phạm Văn Xảo</span>}>
      <DialogBody style={{display:"grid",gap:"var(--spacing-field-gap)",alignContent:"start"}}>
        <h3 style={{margin:0,font:"var(--type-heading-4-weight) var(--type-heading-4-size)/var(--type-heading-4-line-height) var(--type-heading-4-family)"}}>Thông tin chung</h3>
        <Input label="Số phòng" placeholder="Ví dụ: P.101"/>
        <Input label="Giá thuê / tháng" suffix="₫"/>
        <Input label="Diện tích" suffix="m²"/>
      </DialogBody>
      <DialogFooter variant="split"><Button variant="outline-neutral" onClick={close}>Hủy</Button><Button onClick={close}>Lưu thay đổi</Button></DialogFooter>
    </Dialog>:<Dialog size={size} title={kind==='destructive'?'Xóa phòng':kind==='feedback'?'Đã lưu thay đổi':'Xác nhận thao tác'} onClose={close}>
      <p>{kind==='destructive'?'Bạn có chắc chắn muốn xóa phòng này?':kind==='feedback'?'Thông tin phòng đã được cập nhật.':'Bạn có muốn tiếp tục?'}</p>
      <DialogFooter variant={kind==='destructive'?'destructive':kind==='feedback'?'single':'end'}>
        {kind!=='feedback'&&<Button variant="outline-neutral" onClick={close}>Hủy</Button>}
        <Button variant={kind==='destructive'?'danger':'primary'} onClick={close}>{kind==='destructive'?'Xóa phòng':kind==='feedback'?'Đóng':'Tiếp tục'}</Button>
      </DialogFooter>
    </Dialog>)}
  </div>;
}
const show=async({canvas,userEvent})=>{await userEvent.click(canvas.getByRole('button',{name:'Mở Dialog'}));await expect(canvas.getByRole('dialog')).toBeVisible();};
export const Overview=meta.story({render:args=><Demo {...args}/>,play:show});
export const Small=meta.story({args:{size:'sm',kind:'confirmation'},render:args=><Demo {...args}/>,play:show});
export const Medium=meta.story({render:args=><Demo {...args}/>,play:show});
export const Large=meta.story({args:{size:'lg'},render:args=><Demo {...args}/>,play:show});
export const Form=meta.story({render:args=><Demo {...args}/>,play:show});
export const Confirmation=meta.story({args:{size:'sm',kind:'confirmation'},render:args=><Demo {...args}/>,play:show});
export const Destructive=meta.story({args:{size:'sm',kind:'destructive'},render:args=><Demo {...args}/>,play:show});
export const Feedback=meta.story({args:{size:'sm',kind:'feedback'},render:args=><Demo {...args}/>,play:show});
export const Interactions=meta.story({render:args=><Demo {...args}/>,play:async ctx=>{
  await show(ctx);
  await ctx.userEvent.keyboard('{Escape}');
  await expect(ctx.canvas.queryByRole('dialog')).not.toBeInTheDocument();
  await expect(ctx.canvas.getByRole('button',{name:'Mở Dialog'})).toHaveFocus();
}});
