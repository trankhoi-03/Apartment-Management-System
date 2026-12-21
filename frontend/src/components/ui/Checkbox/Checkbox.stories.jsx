import { useState } from 'react';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Checkbox } from './index';
const meta=preview.meta({title:'Components/Forms/Checkbox',component:Checkbox,tags:['autodocs'],parameters:{docs:{description:{component:'Checkbox native 16×16, label 14px/20px, gap 8px, checked/unchecked/mixed/disabled. Nhấn cả label để chọn.'}}}});
function Demo(){const [checked,setChecked]=useState(false);const [mixed,setMixed]=useState(true);return <div lang="vi" style={{display:'grid',gap:12}}>
  <Checkbox checked={checked} onChange={e=>setChecked(e.target.checked)}>Máy lạnh</Checkbox>
  <Checkbox checked onChange={()=>{}}>Đã chọn</Checkbox>
  <Checkbox checked={!mixed} indeterminate={mixed} onChange={()=>setMixed(v=>!v)}>Chọn tất cả (một phần)</Checkbox>
  <Checkbox disabled>Không khả dụng</Checkbox>
  <Checkbox checked disabled>Đã chọn · không khả dụng</Checkbox>
</div>}
export const States=meta.story({render:()=> <Demo/>,play:async({canvas,userEvent})=>{const option=canvas.getByRole('checkbox',{name:'Máy lạnh'});await expect(option).not.toBeChecked();await userEvent.click(canvas.getByText('Máy lạnh'));await expect(option).toBeChecked();}});
