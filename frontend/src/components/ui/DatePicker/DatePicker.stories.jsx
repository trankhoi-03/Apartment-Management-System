import {useState} from 'react';
import {expect, fn} from 'storybook/test';
import preview from '../../../../.storybook/preview';
import {DatePicker} from './index';
const meta=preview.meta({
  title:'Components/Date & Time/Date Picker',component:DatePicker,tags:['autodocs'],
  args:{label:'Ngày bắt đầu hợp đồng',value:'2026-11-28',today:'2026-11-23',onChange:fn()},
  parameters:{docs:{description:{component:'Trình chọn một ngày dạng field + Calendar Compact. Hiển thị DD/MM/YYYY, lưu YYYY-MM-DD. Áp dụng mới cập nhật giá trị; Huỷ, Escape và click ngoài bỏ lựa chọn tạm thời. Mặc định chọn qua lịch; form hiện hữu có thể giữ nhập tay qua onTextChange/textValue. Bộ lọc có thể dùng clearable.'}}},
});
function Demo(args){
  const [value,setValue]=useState(args.value);
  return <DatePicker {...args} value={value} onChange={next=>{setValue(next);args.onChange?.(next);}}/>;
}
export const Playground=meta.story({render:args=><div style={{maxWidth:320,minHeight:340}}><Demo {...args}/></div>});
export const States=meta.story({render:args=><div style={{display:'grid',gap:20,maxWidth:320,minHeight:440}}>
  <Demo {...args} value={null} label="Ngày bắt đầu hợp đồng" required/>
  <Demo {...args} label="Ngày kết thúc hợp đồng"/>
  <Demo {...args} label="Ngày lập hóa đơn" disabled/>
  <Demo {...args} label="Ngày thanh toán" error="Ngày thanh toán không hợp lệ."/>
</div>});
export const ContractForm=meta.story({render:args=><div style={{maxWidth:600,minHeight:400,display:'grid',alignContent:'start',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:16}}>
  <Demo {...args} label="Ngày bắt đầu hợp đồng" required/>
  <Demo {...args} label="Ngày kết thúc hợp đồng" value="2027-11-28" min="2026-11-28" required/>
</div>});
export const Interactions=meta.story({render:args=><div style={{maxWidth:320,minHeight:360}}><Demo {...args}/><button type="button">Ngoài lịch</button></div>,
  play:async({canvas,canvasElement,userEvent,args})=>{
    const field=canvas.getByRole('combobox',{name:args.label});
    const day=key=>canvasElement.querySelector('[data-date="'+key+'"]');
    await userEvent.click(field);
    await expect(canvas.getByRole('dialog')).toBeVisible();
    await userEvent.click(day('2026-11-25'));
    await expect(field).toHaveValue('28/11/2026');
    await userEvent.click(canvas.getByRole('button',{name:'Huỷ'}));
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await expect(field).toHaveValue('28/11/2026');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.click(day('2026-11-26'));
    await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
    await expect(field).toHaveValue('26/11/2026');
    await expect(args.onChange).toHaveBeenCalledWith('2026-11-26');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await expect(field).toHaveFocus();
    await userEvent.click(field);
    await userEvent.click(canvas.getByRole('button',{name:'Ngoài lịch'}));
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
  }});
