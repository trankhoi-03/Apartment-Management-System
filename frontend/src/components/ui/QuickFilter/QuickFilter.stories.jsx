import { useState } from 'react';
import { FunnelSimpleIcon } from '@phosphor-icons/react';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Button } from '../Button';
import { QuickFilter, FilterPopover } from './index';

const meta=preview.meta({title:'Components/Forms/Quick Filter',component:QuickFilter,tags:['autodocs'],parameters:{docs:{description:{component:'Quick Filter H36 · Trạng thái, Tiện ích, Giá thuê và Diện tích như trang Phòng và hợp đồng. Checkbox và Input Range dùng chung trigger/footer, Floating shadow, Escape, Hủy và Áp dụng. Bộ lọc tổng đồng bộ lựa chọn với Quick Filter. Việc lọc dữ liệu thuộc consumer.'}}}});
const groups=[
  {label:'Trạng thái',options:['Trống','Đang thuê','Sắp hết hạn']},
  {label:'Tiện ích',options:['Máy lạnh','Bàn','Tủ lạnh']},
];
const rangeDefs=[
  {label:'Giá thuê',unit:'đ',initial:{min:3000000,max:4000000}},
  {label:'Diện tích',unit:'m²',initial:{min:20,max:30}},
];
const extraGroups=[
  {label:'Tầng',options:['Tầng 1','Tầng 2','Tầng 3']},
  {label:'Tiền nước',options:['Theo đồng hồ','Cố định theo người']},
];
// Match the compact display used in the Rooms and Contracts preview.
function rangeSummary(value,unit){
  const bounds=[value.min,value.max].filter(n=>n!=null);
  if(!bounds.length)return '';
  const compact=unit==='đ' && bounds.every(n=>n>=1000000 && n%1000===0);
  const format=n=>new Intl.NumberFormat('vi-VN').format(compact?n/1000000:n);
  const summary=value.min!=null && value.max!=null ? format(value.min)+'–'+format(value.max)
    : value.min!=null ? 'Từ '+format(value.min) : 'Đến '+format(value.max);
  return summary+' '+(compact?'triệu':unit);
}

function Demo({mode='all',initialMenu=''}){
  const [selected,setSelected]=useState(['Trống','Máy lạnh','Bàn','Tầng 1','Theo đồng hồ']);
  const [ranges,setRanges]=useState(()=>Object.fromEntries(rangeDefs.map(def=>[def.label,def.initial])));
  const [menu,setMenu]=useState(initialMenu);
  const setRange=(label,value)=>setRanges(old=>({...old,[label]:value}));
  return <div lang="vi" style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'flex-start',minHeight:mode==='all'?400:320}}>
    {mode!=='range'&&groups.map(g=><QuickFilter key={g.label} {...g} selected={selected} onApply={setSelected}
      onClear={()=>setSelected(old=>old.filter(x=>!g.options.includes(x)))} open={menu===g.label} onOpenChange={v=>setMenu(v?g.label:'')}/>)}
    {mode!=='checkbox'&&rangeDefs.map(({label,unit})=><QuickFilter key={label} label={label} unit={unit} variant="range"
      value={ranges[label]} formatValue={rangeSummary} onRangeApply={value=>setRange(label,value)} onClear={()=>setRange(label,{})}
      open={menu===label} onOpenChange={v=>setMenu(v?label:'')}/>)}
    {mode==='all'&&<FilterPopover label="Bộ lọc" groups={[...groups,
      ...rangeDefs.map(({label,unit})=>({label,unit,variant:'range',value:ranges[label]})),...extraGroups]}
      selected={selected} onApply={(next,nextRanges)=>{setSelected(next);setRanges(nextRanges)}}
      open={menu==='all'} onOpenChange={v=>setMenu(v?'all':'')} align="end"
      renderTrigger={props=><Button size="sm" variant="outline-neutral" leadingIcon={<FunnelSimpleIcon/>} {...props}>Bộ lọc</Button>}/>}
  </div>;
}

export const States=meta.story({render:()=> <Demo/>});
export const Checkbox=meta.story({render:()=> <Demo mode="checkbox" initialMenu="Tiện ích"/>});
export const InputRange=meta.story({name:'Input Range',render:()=> <Demo mode="range" initialMenu="Giá thuê"/>});

export const FilterGroupInteractions=meta.story({tags:['!dev'],render:()=> <Demo/>,play:async({canvas,userEvent})=>{
  const status=canvas.getByRole('button',{name:/^Trạng thái/});
  await expect(status.closest('.gk-quick-filter').offsetHeight).toBe(36);
  await expect(getComputedStyle(status.querySelector('span')).fontWeight).toBe('400');
  await expect(getComputedStyle(status.querySelector('.gk-quick-filter__value')).fontWeight).toBe('600');
  await userEvent.click(status);
  await expect(canvas.getByRole('checkbox',{name:'Trống'})).toBeChecked();
  await userEvent.click(canvas.getByRole('checkbox',{name:'Trống'}));
  await userEvent.keyboard('{Escape}');
  await userEvent.click(status);
  await expect(canvas.getByRole('checkbox',{name:'Trống'})).toBeChecked();
  await userEvent.click(canvas.getByRole('checkbox',{name:'Trống'}));
  await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
  await expect(canvas.getByRole('button',{name:'Trạng thái',exact:true})).toBeVisible();
  await userEvent.click(canvas.getByRole('button',{name:'Bộ lọc',exact:true}));
  const from=canvas.getAllByRole('spinbutton',{name:'Từ'});
  await expect(from[0]).toHaveValue(3000000);
  await expect(from[1]).toHaveValue(20);
  await userEvent.clear(from[1]);await userEvent.type(from[1],'25');
  await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
  await expect(canvas.getByRole('button',{name:/^Diện tích 25–30/})).toBeVisible();
}});

export const RangeInteractions=meta.story({tags:['!dev'],render:()=> <Demo mode="range" initialMenu="Giá thuê"/>,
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
    await expect(canvas.getByRole('button',{name:/^Giá thuê 2–4 triệu/})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:/^Diện tích/}));
    await expect(canvas.getByRole('spinbutton',{name:'Từ'})).toHaveValue(20);
    await userEvent.clear(canvas.getByRole('spinbutton',{name:'Từ'}));await userEvent.type(canvas.getByRole('spinbutton',{name:'Từ'}),'25.5');
    await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
    await expect(canvas.getByRole('button',{name:/^Diện tích 25,5–30/})).toBeVisible();
  }});

function CheckboxExample({initial=[],disabled=false,error}) {
  const [selected,setSelected]=useState(initial),[open,setOpen]=useState(false);
  return <QuickFilter label="Tiện ích" options={groups[1].options} selected={selected} onApply={setSelected}
    onClear={()=>setSelected([])} open={open} onOpenChange={setOpen} disabled={disabled} error={error}/>;
}
function RangeExample({def=rangeDefs[0],initial=def.initial,disabled=false,error}) {
  const [value,setValue]=useState(initial),[open,setOpen]=useState(false);
  return <QuickFilter variant="range" label={def.label} unit={def.unit} value={value} formatValue={rangeSummary} onRangeApply={setValue} onClear={()=>setValue({})}
    open={open} onOpenChange={setOpen} disabled={disabled} error={error}/>;
}
export const VariantsAndStates=meta.story({name:'Variants & States',render:()=> <div lang="vi" style={{display:'grid',gap:16}}>
  <p>Di chuột hoặc dùng Tab để xem Hover/Focus. Mở filter để thử Hủy, Áp dụng và kiểm tra lỗi.</p>
  <div style={{display:'flex',flexWrap:'wrap',alignItems:'flex-start',gap:24}}>
    <div style={{display:'grid',gap:16,justifyItems:'start'}}>
      <strong>Checkbox</strong>
      <CheckboxExample/>
      <CheckboxExample initial={['Máy lạnh','Bàn']}/>
      <CheckboxExample initial={['Máy lạnh']} disabled/>
      <CheckboxExample initial={['Máy lạnh']} error="Vui lòng kiểm tra lựa chọn."/>
    </div>
    {rangeDefs.map(def=><div key={def.label} style={{display:'grid',gap:16,justifyItems:'start'}}>
      <strong>Input Range · {def.label}</strong>
      <RangeExample def={def} initial={{}}/>
      <RangeExample def={def}/>
      <RangeExample def={def} disabled/>
      <RangeExample def={def} error="Vui lòng kiểm tra khoảng giá trị."/>
    </div>)}
  </div>
</div>});
