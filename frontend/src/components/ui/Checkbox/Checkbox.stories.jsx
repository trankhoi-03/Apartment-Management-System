import { useState } from 'react';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Checkbox } from './index';
const meta=preview.meta({title:'Components/Forms/Checkbox',component:Checkbox,tags:['autodocs'],parameters:{docs:{description:{component:'Checkbox native 16×16, label 14px/20px, gap 8px, checked/unchecked/mixed/disabled; mô tả tùy chọn. Nhấn cả label để chọn.'}}}});
function Demo(){const [checked,setChecked]=useState(false);const [mixed,setMixed]=useState(true);return <div lang="vi" style={{display:'grid',gap:12}}>
  <Checkbox checked={checked} onChange={e=>setChecked(e.target.checked)}>Máy lạnh</Checkbox>
  <Checkbox checked onChange={()=>{}}>Đã chọn</Checkbox>
  <Checkbox checked={!mixed} indeterminate={mixed} onChange={()=>setMixed(v=>!v)}>Chọn tất cả (một phần)</Checkbox>
  <Checkbox disabled>Không khả dụng</Checkbox>
  <Checkbox checked disabled>Đã chọn · không khả dụng</Checkbox>
</div>}
export const Playground=meta.story({render:()=> <Demo/>,play:async({canvas,userEvent})=>{const option=canvas.getByRole('checkbox',{name:'Máy lạnh'});await expect(option).not.toBeChecked();await userEvent.click(canvas.getByText('Máy lạnh'));await expect(option).toBeChecked();}});


function MatrixCheckbox({mode, disabled, withLabel}) {
  const [checked,setChecked]=useState(mode==='Checked'),[mixed,setMixed]=useState(mode==='Mixed');
  return <Checkbox checked={checked} indeterminate={mixed} disabled={disabled}
    aria-label={withLabel ? undefined : mode + (disabled ? ' disabled' : '')}
    description={withLabel ? 'Mô tả cho lựa chọn' : undefined}
    onChange={e=>{setChecked(e.target.checked);setMixed(false)}}>{withLabel ? mode : undefined}</Checkbox>;
}
export const States=meta.story({name:'Variants & States',render:()=> <div lang="vi" style={{display:'grid',gap:20,maxWidth:680}}>
  <p>Di chuột hoặc dùng Tab để xem Hover và Focus. Các ô khả dụng có thể chọn bằng Space.</p>
  <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:16}}>
    <strong>Default / Hover / Focus</strong><strong>Disabled</strong>
    {['Unchecked','Checked','Mixed'].map(mode=><div key={mode} style={{display:'contents'}}>{[false,true].map(disabled=><div key={String(disabled)} style={{display:'grid',gap:8}}><MatrixCheckbox mode={mode} disabled={disabled}/><MatrixCheckbox mode={mode} disabled={disabled} withLabel/></div>)}</div>)}
  </div>
</div>});
