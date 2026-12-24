import { useState } from 'react';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Calendar } from './index';

const meta=preview.meta({
  title:'Components/Date & Time/Calendar', component:Calendar, tags:['autodocs'],
  args:{value:'2026-11-28',today:'2026-11-23',onApply:fn(),onCancel:fn()},
  parameters:{docs:{description:{component:'Lịch chọn một ngày (YYYY-MM-DD). Ngày hôm nay có viền, ngày đang chọn có nền Brand. Thay đổi ngày chỉ là bản nháp cho đến khi Áp dụng; Huỷ khôi phục giá trị trước đó. Tái sử dụng Select và Button của GK Rentkit. Consumer quản lý popover/dialog và giá trị đã áp dụng.'}}},
});
function Demo(args){
  const [value,setValue]=useState(args.value);
  return <Calendar {...args} value={value} onApply={v=>{setValue(v);args.onApply?.(v);}}/>;
}
export const Playground=meta.story({render:args=><Demo {...args}/>});
export const States=meta.story({render:args=><div style={{display:'flex',flexWrap:'wrap',gap:'var(--spacing-card-gap)'}}>
  <div><p>Chưa chọn ngày</p><Calendar {...args} value={null}/></div>
  <div><p>Giới hạn ngày</p><Calendar {...args} min="2026-11-20" max="2026-12-10"/></div>
  <div><p>Ngày hôm nay được chọn</p><Calendar {...args} value={args.today}/></div>
  <div><p>Vô hiệu hoá</p><Calendar {...args} disabled/></div>
</div>});
export const Interactions=meta.story({render:args=><Demo {...args}/>,play:async({canvas,canvasElement,userEvent,args})=>{
  const day=key=>canvasElement.querySelector('[data-date="'+key+'"]');
  await userEvent.click(day('2026-11-25'));
  await expect(day('2026-11-25')).toHaveAttribute('data-selected','true');
  await expect(args.onApply).not.toHaveBeenCalled();
  await userEvent.click(canvas.getByRole('button',{name:'Huỷ'}));
  await expect(day('2026-11-28')).toHaveAttribute('data-selected','true');
  await expect(args.onCancel).toHaveBeenCalled();
  await userEvent.selectOptions(canvas.getByRole('combobox',{name:'Tháng'}),'1');
  await userEvent.selectOptions(canvas.getByRole('combobox',{name:'Năm'}),'2028');
  await userEvent.click(day('2028-02-29'));
  await userEvent.keyboard('{ArrowRight}');
  await expect(day('2028-03-01')).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
  await expect(args.onApply).toHaveBeenCalledWith('2028-03-01');
}});
export const Responsive=meta.story({render:args=><div style={{width:288,maxWidth:'100%'}}><Demo {...args}/></div>});
