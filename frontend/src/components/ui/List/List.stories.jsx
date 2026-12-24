import { useState } from 'react';
import { ReceiptIcon, FileTextIcon, WrenchIcon, PencilSimpleIcon, CopyIcon, TrashIcon } from '@phosphor-icons/react';
import preview from '../../../../.storybook/preview';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { SelectableList, ListItem, TextAction, ListOption, ListChoice, List, ListGroup } from './index';
const meta = preview.meta({
  title: 'Components/Data Display/List', component: SelectableList, tags: ['autodocs'],
  parameters: { docs: { description: { component: 'SelectableList chọn một nhóm; số đếm 0 khác — (chưa xác định). Dùng ListItem cho bản ghi có nội dung và trạng thái, TextAction là button cho thao tác mở/thu gọn, link khi có href thật. ListChoice cho lựa chọn một dòng, ListOption cho checkbox, ListChoice variant action cho hành động, không có trạng thái selected giả. Không thay thế Navigation.' } } },
});
function Demo() {
  const [value,setValue]=useState('bill'); const [expanded,setExpanded]=useState(false);
  const items=[{value:'bill',label:'Hoá đơn chưa thu',Icon:ReceiptIcon,count:6},{value:'contract',label:'Hợp đồng sắp hết hạn',Icon:FileTextIcon,count:0},{value:'issue',label:'Sự cố đang theo dõi',Icon:WrenchIcon,count:'—',accessibleName:'Sự cố đang theo dõi, chưa có số liệu'}];
  return <div lang="vi" style={{display:'grid',gap:20,width:'min(460px,100%)'}}><Card><SelectableList items={items} value={value} onChange={setValue} label="Nhóm công việc" /></Card>
    <Card><ListItem trailing={<Badge variant="error">Quá hạn</Badge>}><TextAction aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>Phòng 101</TextAction>{expanded && <p>Kỳ tháng 11 · còn phải thu 3.200.000 ₫</p>}</ListItem></Card></div>;
}
export const States = meta.story({ render: () => <Demo/> });

const sizes=['xs','sm','md','lg'];
const sizeLabel=(size,i)=>size.toUpperCase()+' · '+[32,36,40,44][i]+'px';
const galleryStyle={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,260px),1fr))',gap:24,maxWidth:1000};
function Family({title,children}){return <section style={{display:'grid',alignContent:'start',gap:8,minWidth:0}}><h3 style={{margin:0,fontSize:14}}>{title}</h3><List>{children}</List></section>;}
function OptionDemo({size='sm'}){const [selected,setSelected]=useState(['Máy lạnh']);return <>{['Máy lạnh','Bàn','Tủ lạnh'].map(name=><ListOption size={size} key={name} checked={selected.includes(name)} onChange={()=>setSelected(old=>old.includes(name)?old.filter(x=>x!==name):[...old,name])}>{name}</ListOption>)}<ListOption size={size} disabled>Không khả dụng</ListOption></>}
export const SelectableOptions=meta.story({render:()=> <div lang="vi" style={galleryStyle}>{sizes.map((size,i)=><Family key={size} title={sizeLabel(size,i)}><OptionDemo size={size}/></Family>)}</div>});
function ChoiceList({size}){const [value,setValue]=useState('standard');return <>
  <ListChoice size={size} leading={<ReceiptIcon weight="regular"/>} selected={value==='standard'} onClick={()=>setValue('standard')}>Phòng Standard</ListChoice>
  <ListChoice size={size} selected={value==='deluxe'} onClick={()=>setValue('deluxe')}>Phòng Deluxe</ListChoice>
  <ListChoice size={size} selected={value==='vip'} onClick={()=>setValue('vip')}>Phòng VIP</ListChoice>
  <ListChoice size={size} disabled>Không khả dụng</ListChoice>
</>;}
export const VariantsAndStates=meta.story({name:'Variants & States',render:()=> <div lang="vi" style={galleryStyle}>{sizes.map((size,i)=><Family key={size} title={sizeLabel(size,i)}><ChoiceList size={size}/></Family>)}</div>});
function Actions({size}){const [last,setLast]=useState('');return <><List variant="floating" label="Thao tác với phòng"><ListGroup><ListChoice variant="action" size={size} leading={<PencilSimpleIcon/>} onClick={()=>setLast('Chỉnh sửa')}>Chỉnh sửa</ListChoice><ListChoice variant="action" size={size} leading={<CopyIcon/>} onClick={()=>setLast('Nhân bản')}>Nhân bản</ListChoice></ListGroup><ListGroup><ListChoice variant="action" size={size} tone="danger" leading={<TrashIcon/>} onClick={()=>setLast('Xóa phòng')}>Xóa phòng</ListChoice><ListChoice variant="action" size={size} disabled>Không khả dụng</ListChoice></ListGroup></List><span role="status" style={{fontSize:12}}>{last}</span></>;}
export const ActionVariants=meta.story({name:'Action variants',render:()=> <div lang="vi" style={galleryStyle}>{sizes.map((size,i)=><Family key={size} title={sizeLabel(size,i)}><Actions size={size}/></Family>)}</div>});
export const Content=meta.story({render:()=> <div lang="vi" style={{width:'min(360px,100%)'}}><List><ChoiceList size="sm"/><ListChoice selectionTone="neutral" showCheck={false} selected description="Loại phòng: Phòng Standard">Phòng Standard</ListChoice><ListChoice leading={<ReceiptIcon/>} trailing="6">Hóa đơn chưa thu</ListChoice><ListOption checked description="Thông tin bổ sung">Máy lạnh</ListOption></List></div>});
