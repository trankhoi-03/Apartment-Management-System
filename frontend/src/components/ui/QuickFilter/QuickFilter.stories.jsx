import { useState } from 'react';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Button } from '../Button';
import { QuickFilter, FilterPopover } from './index';
const meta=preview.meta({title:'Components/Forms/Quick Filter',component:QuickFilter,tags:['autodocs'],parameters:{docs:{description:{component:'Quick Filter H36 · nhóm lựa chọn, hiện số lượng hoặc giá trị đang lọc; Xóa nhóm; popup có Checkbox/ListOption, Floating shadow, Escape, Hủy và Áp dụng. Checkbox và Input Range dùng chung trigger/footer. Việc lọc dữ liệu thuộc consumer.'}}}});
const groups=[{label:'Trạng thái',options:['Trống','Đang thuê','Sắp hết hạn']},{label:'Tiện ích',options:['Máy lạnh','Bàn','Tủ lạnh']}];
function Demo(){const [selected,setSelected]=useState(['Máy lạnh','Bàn']),[menu,setMenu]=useState('');const toggle=v=>setSelected(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <div lang="vi" style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'flex-start',minHeight:240}}>
  {groups.map(g=><QuickFilter key={g.label} {...g} selected={selected} onToggle={toggle} onClear={()=>setSelected(old=>old.filter(x=>!g.options.includes(x)))} open={menu===g.label} onOpenChange={v=>setMenu(v?g.label:'')}/>)}
  <QuickFilter label="Không khả dụng" options={[]} selected={[]} disabled open={false} onOpenChange={()=>{}}/>
  <FilterPopover label="Bộ lọc" groups={groups} selected={selected} onToggle={toggle} open={menu==='all'} onOpenChange={v=>setMenu(v?'all':'')} align="end" renderTrigger={props=><Button size="sm" variant="outline-neutral" {...props}>Bộ lọc</Button>}/>
</div>}
export const States=meta.story({render:()=> <Demo/>,play:async({canvas,userEvent})=>{const status=canvas.getByRole('button',{name:'Trạng thái'});await expect(status.closest('.gk-quick-filter').offsetHeight).toBe(36);await userEvent.click(status);await userEvent.click(canvas.getByRole('checkbox',{name:'Trống'}));await expect(canvas.getByRole('checkbox',{name:'Trống'})).toBeChecked();await userEvent.keyboard('{Escape}');await expect(canvas.queryByRole('checkbox',{name:'Trống'})).not.toBeInTheDocument();await userEvent.click(status);await expect(canvas.getByRole('checkbox',{name:'Trống'})).not.toBeChecked();await userEvent.click(canvas.getByRole('checkbox',{name:'Trống'}));await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));await expect(canvas.getByRole('button',{name:/^Trạng thái Trống/})).toBeVisible();}});


function CheckboxExample({initial=[],initialOpen=false,disabled=false,error}) {
  const [selected,setSelected]=useState(initial),[open,setOpen]=useState(initialOpen);
  return <QuickFilter label="Tiện ích" options={groups[1].options} selected={selected} onApply={setSelected}
    onClear={()=>setSelected([])} open={open} onOpenChange={setOpen} disabled={disabled} error={error}/>;
}
function RangeExample({initial={min:3000000,max:4000000},initialOpen=false, disabled=false,error}) {
  const [value,setValue]=useState(initial),[open,setOpen]=useState(initialOpen);
  return <QuickFilter variant="range" label="Giá thuê" unit="đ" value={value} onRangeApply={setValue} onClear={()=>setValue({})}
    open={open} onOpenChange={setOpen} disabled={disabled} error={error}/>;
}
export const Checkbox=meta.story({render:()=> <div style={{minHeight:300}}><CheckboxExample initial={['Máy lạnh']} initialOpen/></div>});
export const InputRange=meta.story({name:'Input Range',render:()=> <div style={{minHeight:320}}><RangeExample initialOpen/></div>});
export const RangeInteractions=meta.story({tags:['!dev'],render:()=> <div style={{minHeight:320}}><RangeExample initialOpen/></div>,
  play:async({canvas,userEvent})=>{
    const from=canvas.getByRole('spinbutton',{name:'Từ'}),to=canvas.getByRole('spinbutton',{name:'Đến'});
    await userEvent.clear(from);await userEvent.type(from,'5000000');
    await expect(canvas.getByRole('button',{name:'Áp dụng'})).toBeDisabled();
    await userEvent.clear(to);await userEvent.type(to,'6000000');
    await expect(canvas.getByRole('button',{name:'Áp dụng'})).toBeEnabled();
    await userEvent.click(canvas.getByRole('button',{name:'Hủy'}));
    await userEvent.click(canvas.getByRole('button',{name:/^Giá thuê/}));
    await expect(canvas.getByRole('spinbutton',{name:'Từ'})).toHaveValue(3000000);
    await userEvent.clear(canvas.getByRole('spinbutton',{name:'Từ'}));await userEvent.type(canvas.getByRole('spinbutton',{name:'Từ'}),'2000000');
    await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
    await expect(canvas.getByRole('button',{name:/2\.000\.000/})).toBeVisible();
  }});
export const VariantsAndStates=meta.story({name:'Variants & States',render:()=> <div lang="vi" style={{display:'grid',gap:16}}>
  <p>Di chuột hoặc dùng Tab để xem Hover/Focus. Mở filter để thử Hủy, Áp dụng và kiểm tra lỗi.</p>
  <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:16,maxWidth:650}}>
    <strong>Checkbox</strong><strong>Input Range</strong>
    <div><CheckboxExample/></div><div><RangeExample initial={{}}/></div>
    <div><CheckboxExample initial={['Máy lạnh','Bàn']}/></div><div><RangeExample/></div>
    <div><CheckboxExample initial={['Máy lạnh']} disabled/></div><div><RangeExample disabled/></div>
    <div><CheckboxExample initial={['Máy lạnh']} error="Vui lòng kiểm tra lựa chọn."/></div><div><RangeExample error="Vui lòng kiểm tra khoảng giá."/></div>
  </div>
</div>});
