import { useState } from 'react';
import { ReceiptIcon, FileTextIcon, WrenchIcon } from '@phosphor-icons/react';
import preview from '../../../../.storybook/preview';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { SelectableList, ListItem, TextAction, ListOption } from './index';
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
