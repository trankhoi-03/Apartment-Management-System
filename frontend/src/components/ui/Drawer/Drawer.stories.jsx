import {useState} from 'react';
import preview from '../../../../.storybook/preview';
import {expect,fn} from 'storybook/test';
import {Button} from '../Button';
import {Drawer,DrawerBody,DrawerFooter} from './index';

const meta=preview.meta({
  title:'Components/Overlay/Drawer',component:Drawer,tags:['autodocs'],
  args:{onClose:fn()},
  parameters:{docs:{description:{component:'Drawer mở bên phải, dùng Dialog cho focus và Escape. SM 400px, MD 480px, toàn chiều rộng dưới 640px. Header và Footer tùy chọn cố định; DrawerBody là vùng cuộn độc lập.'}}},
});
function Demo({size='sm',footer=true,details=false,onClose}){
  const [open,setOpen]=useState(false);
  const close=()=>{setOpen(false);onClose?.();};
  return <div lang="vi"><Button onClick={()=>setOpen(true)}>Mở Drawer</Button>
    {open&&<Drawer size={size} title={size==='md'?'Thông tin phòng':'Tất cả bộ lọc'} onClose={close}
      headerDetails={details?<span>Nhà Phạm Văn Xảo · Tầng 1</span>:undefined}>
      <DrawerBody>{Array.from({length:18},(_,i)=><p key={i}>Thông tin {i+1} · Nội dung có thể cuộn</p>)}</DrawerBody>
      {footer&&<DrawerFooter><Button variant="outline-neutral" onClick={close}>Hủy</Button><Button onClick={close}>Áp dụng</Button></DrawerFooter>}
    </Drawer>}
  </div>;
}
const open=async({canvas,userEvent})=>{
  await userEvent.click(canvas.getByRole('button',{name:'Mở Drawer'}));
  await expect(canvas.getByRole('dialog')).toBeVisible();
};
export const Small=meta.story({render:args=><Demo {...args}/>,play:open});
export const Medium=meta.story({args:{size:'md',details:true},render:args=><Demo {...args}/>,play:open});
export const WithoutFooter=meta.story({args:{footer:false,details:true},render:args=><Demo {...args}/>,play:open});
export const Interactions=meta.story({render:args=><Demo {...args}/>,play:async ctx=>{
  const {canvas,userEvent,args}=ctx;
  await open(ctx);
  await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
  await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
  await expect(args.onClose).toHaveBeenCalled();
  await expect(canvas.getByRole('button',{name:'Mở Drawer'})).toHaveFocus();
  await open(ctx);
  await userEvent.keyboard('{Escape}');
  await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
  await expect(canvas.getByRole('button',{name:'Mở Drawer'})).toHaveFocus();
}});
