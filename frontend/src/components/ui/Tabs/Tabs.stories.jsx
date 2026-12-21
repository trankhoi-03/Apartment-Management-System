import { useId, useState } from 'react';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Tabs } from './index';
const meta=preview.meta({title:'Components/Navigation/Tabs',component:Tabs,tags:['autodocs'],parameters:{docs:{description:{component:'Tabs · H40, một lựa chọn. Phím mũi tên/Home/End chuyển tab; nút điều hướng chỉ cuộn khi tràn. Hành động thêm nằm ngoài tablist.'}}}});
const labels=['Tất cả','Trống','Đang thuê','Sắp hết hạn','Phòng Standard','Phòng Deluxe','Phòng VIP'];
function Demo({width='100%'}) {
  const id=useId(),[value,setValue]=useState(labels[0]);
  return <div lang="vi" style={{width,maxWidth:'100%'}}><Tabs items={labels.map((label,i)=>({value:label,label,divider:i===4,disabled:i===6}))} value={value} onChange={setValue} label="Chế độ xem" id={id} panelId={id+'-panel'} action={<button type="button">+ Thêm</button>}/><div style={{padding:16}} role="tabpanel" id={id+'-panel'} aria-labelledby={id+'-'+labels.indexOf(value)}>{value}</div></div>;
}
export const States=meta.story({render:()=> <Demo/>});
export const Overflow=meta.story({render:()=> <Demo width="340px"/>,play:async({canvas,userEvent})=>{
  const tab=canvas.getByRole('tab',{name:'Tất cả'});await expect(tab).toHaveAttribute('aria-selected','true');await userEvent.click(tab);await userEvent.keyboard('{ArrowRight}');await expect(canvas.getByRole('tab',{name:'Trống'})).toHaveAttribute('aria-selected','true');
}});
