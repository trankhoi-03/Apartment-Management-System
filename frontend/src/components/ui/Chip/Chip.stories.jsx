import { useState } from 'react';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Chip } from './index';
const meta=preview.meta({title:'Components/Data Display/Chip',component:Chip,tags:['autodocs'],parameters:{docs:{description:{component:'Chip H24 · bộ lọc có thể tương tác, không dùng thay Badge trạng thái. Nhãn 12px, icon 16px, Brand 100/500.'}}}});
function Demo() {
  const [values,setValues]=useState(['Máy lạnh','Bàn','20-30 m²']);const [expanded,setExpanded]=useState(false);
  return <div lang="vi" style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>{values.map(v=><Chip key={v} aria-label={'Bỏ lọc '+v} onRemove={()=>setValues(old=>old.filter(x=>x!==v))}>{v}</Chip>)}<Chip aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Thu gọn':'+2'}</Chip><Chip disabled onClick={()=>{}}>Không khả dụng</Chip></div>;
}
export const States=meta.story({render:()=> <Demo/>,play:async({canvas,userEvent})=>{const chip=canvas.getByRole('button',{name:'Bỏ lọc Máy lạnh'});await expect(chip.offsetHeight).toBe(24);await userEvent.click(chip);await expect(canvas.queryByRole('button',{name:'Bỏ lọc Máy lạnh'})).not.toBeInTheDocument();}});
