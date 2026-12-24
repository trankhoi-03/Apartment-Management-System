import { useState } from 'react';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Chip } from './index';
const meta=preview.meta({title:'Components/Data Display/Chip',component:Chip,tags:['autodocs'],parameters:{docs:{description:{component:'Chip H24 · bộ lọc có thể tương tác, không dùng thay Badge trạng thái. Nhãn 12px, icon 16px, Bốn variant; selected style strong/light.'}}}});
function Demo() {
  const [values,setValues]=useState(['Máy lạnh','Bàn','20-30 m²']);const [expanded,setExpanded]=useState(false);
  return <div lang="vi" style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>{values.map(v=><Chip key={v} aria-label={'Bỏ lọc '+v} onRemove={()=>setValues(old=>old.filter(x=>x!==v))}>{v}</Chip>)}<Chip aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Thu gọn':'+2'}</Chip><Chip disabled onClick={()=>{}}>Không khả dụng</Chip></div>;
}
export const Playground=meta.story({render:()=> <Demo/>,play:async({canvas,userEvent})=>{const chip=canvas.getByRole('button',{name:'Bỏ lọc Máy lạnh'});await expect(chip.offsetHeight).toBe(24);await userEvent.click(chip);await expect(canvas.queryByRole('button',{name:'Bỏ lọc Máy lạnh'})).not.toBeInTheDocument();}});


function ChoiceChip({variant, initial, selectedStyle='light', disabled}) {
  const [selected,setSelected]=useState(initial);
  return <Chip variant={variant} selected={selected} selectedStyle={selectedStyle} disabled={disabled}
    onClick={()=>setSelected(v=>!v)}>Label</Chip>;
}
export const States=meta.story({name:'Variants & States',render:()=> <div lang="vi" style={{display:'grid',gap:16}}>
  <p>H24 · Di chuột để xem Hover; Tab để xem Focus. Chip lựa chọn và Chip xóa bộ lọc là hai hành vi riêng.</p>
  <div style={{overflowX:'auto'}}>
    <div style={{minWidth:620,display:'grid',gridTemplateColumns:'140px repeat(5,minmax(90px,1fr))',gap:12,alignItems:'center'}}>
      {['Variant','Default','Disabled','Selected · Strong','Selected · Light','Removable'].map(x=><strong key={x}>{x}</strong>)}
      {['neutral','neutral-outline','primary','primary-outline'].map(variant=><div key={variant} style={{display:'contents'}}>
        <span>{variant}</span>{[{}, {disabled:true}, {initial:true,selectedStyle:'strong'}, {initial:true}].map((props,i)=><div key={i}><ChoiceChip variant={variant} initial={false} {...props}/></div>)}
        <div><Chip variant={variant} onRemove={()=>{}} aria-label={'Xóa '+variant}>Label</Chip></div>
      </div>)}
    </div>
  </div>
</div>});

export const ReadOnly=meta.story({name:"Read-only",render:()=> <div lang="vi" style={{display:"flex",gap:8,flexWrap:"wrap"}}>{["Máy lạnh","Ban công","Tủ lạnh"].map(x=><Chip key={x} variant="neutral-outline">{x}</Chip>)}</div>});
