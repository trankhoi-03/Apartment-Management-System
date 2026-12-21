import { useState } from 'react';
import { ReceiptIcon, FileTextIcon, WrenchIcon } from '@phosphor-icons/react';
import preview from '../../../../.storybook/preview';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { SelectableList, ListItem, TextAction, ListOption, ListChoice } from './index';
const meta = preview.meta({
  title: 'Components/Data Display/List', component: SelectableList, tags: ['autodocs'],
  parameters: { docs: { description: { component: 'SelectableList chọn một nhóm; số đếm 0 khác — (chưa xác định). Dùng ListItem cho bản ghi có nội dung và trạng thái, TextAction là button cho thao tác mở/thu gọn, link khi có href thật. Không thay thế Navigation.' } } },
});
function Demo() {
  const [value,setValue]=useState('bill'); const [expanded,setExpanded]=useState(false);
  const items=[{value:'bill',label:'Hoá đơn chưa thu',Icon:ReceiptIcon,count:6},{value:'contract',label:'Hợp đồng sắp hết hạn',Icon:FileTextIcon,count:0},{value:'issue',label:'Sự cố đang theo dõi',Icon:WrenchIcon,count:'—',accessibleName:'Sự cố đang theo dõi, chưa có số liệu'}];
  return <div lang="vi" style={{display:'grid',gap:20,width:'min(460px,100%)'}}><Card><SelectableList items={items} value={value} onChange={setValue} label="Nhóm công việc" /></Card>
    <Card><ListItem trailing={<Badge variant="error">Quá hạn</Badge>}><TextAction aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>Phòng 101</TextAction>{expanded && <p>Kỳ tháng 11 · còn phải thu 3.200.000 ₫</p>}</ListItem></Card></div>;
}
export const States = meta.story({ render: () => <Demo/> });

function OptionDemo(){const [selected,setSelected]=useState(['Máy lạnh']);return <div lang="vi" style={{width:'min(240px,100%)'}}>{['Máy lạnh','Bàn','Tủ lạnh'].map(name=><ListOption key={name} checked={selected.includes(name)} onChange={()=>setSelected(old=>old.includes(name)?old.filter(x=>x!==name):[...old,name])}>{name}</ListOption>)}<ListOption disabled>Không khả dụng</ListOption></div>}
export const SelectableOptions=meta.story({render:()=> <OptionDemo/>});


function Choice({initial=false, ...props}) {
  const [selected,setSelected]=useState(initial);
  return <ListChoice {...props} selected={selected} onClick={()=>setSelected(v=>!v)}>List item name</ListChoice>;
}
export const VariantsAndStates=meta.story({name:'Variants & States',render:()=> <div lang="vi" style={{display:'grid',gap:16}}>
  <p>Chọn, trỏ chuột hoặc dùng Tab để xem trạng thái. ListItem dạng bản ghi vẫn giữ nguyên.</p>
  <div style={{overflowX:'auto'}}><div style={{minWidth:520,display:'grid',gridTemplateColumns:'80px repeat(3,minmax(130px,1fr))',gap:12,alignItems:'center'}}>
    {['Height','Default','Selected','Disabled'].map(s=><strong key={s}>{s}</strong>)}
    {['xs','sm','md','lg'].map((size,i)=><div key={size} style={{display:'contents'}}><span>{[32,36,40,44][i]}px</span><Choice size={size}/><Choice size={size} initial/><Choice size={size} disabled/></div>)}
  </div></div>
  <div style={{maxWidth:360,display:'grid',gap:4}}><strong>Content</strong>
    <Choice leading={<ReceiptIcon size={16}/>} trailing="6"/>
    <Choice description="Thông tin bổ sung"/>
    <OptionDemo/>
  </div>
</div>});
