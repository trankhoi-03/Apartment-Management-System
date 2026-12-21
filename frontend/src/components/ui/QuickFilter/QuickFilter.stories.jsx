import { useState } from 'react';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Button } from '../Button';
import { QuickFilter, FilterPopover } from './index';
const meta=preview.meta({title:'Components/Forms/Quick Filter',component:QuickFilter,tags:['autodocs'],parameters:{docs:{description:{component:'Quick Filter H36 · nhóm lựa chọn, hiện số lượng hoặc giá trị đang lọc; Xóa nhóm; popup có Checkbox/ListOption, Floating shadow, Escape và Xong. Việc lọc dữ liệu thuộc consumer.'}}}});
const groups=[{label:'Trạng thái',options:['Trống','Đang thuê','Sắp hết hạn']},{label:'Tiện ích',options:['Máy lạnh','Bàn','Tủ lạnh']}];
function Demo(){const [selected,setSelected]=useState(['Máy lạnh','Bàn']),[menu,setMenu]=useState('');const toggle=v=>setSelected(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <div lang="vi" style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'flex-start',minHeight:240}}>
  {groups.map(g=><QuickFilter key={g.label} {...g} selected={selected} onToggle={toggle} onClear={()=>setSelected(old=>old.filter(x=>!g.options.includes(x)))} open={menu===g.label} onOpenChange={v=>setMenu(v?g.label:'')}/>)}
  <QuickFilter label="Không khả dụng" options={[]} selected={[]} disabled open={false} onOpenChange={()=>{}}/>
  <FilterPopover label="Bộ lọc" groups={groups} selected={selected} onToggle={toggle} open={menu==='all'} onOpenChange={v=>setMenu(v?'all':'')} align="end" renderTrigger={props=><Button size="sm" variant="outline-neutral" {...props}>Bộ lọc</Button>}/>
</div>}
export const States=meta.story({render:()=> <Demo/>,play:async({canvas,userEvent})=>{const status=canvas.getByRole('button',{name:'Trạng thái'});await expect(status.closest('.gk-quick-filter').offsetHeight).toBe(36);await userEvent.click(status);await userEvent.click(canvas.getByRole('checkbox',{name:'Trống'}));await expect(canvas.getByRole('checkbox',{name:'Trống'})).toBeChecked();await userEvent.keyboard('{Escape}');await expect(canvas.queryByRole('checkbox',{name:'Trống'})).not.toBeInTheDocument();}});
