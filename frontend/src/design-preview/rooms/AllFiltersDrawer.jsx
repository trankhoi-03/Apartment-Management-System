import {useId,useState} from 'react';
import {CaretUpIcon,CaretDownIcon,MagnifyingGlassIcon,PlusIcon} from '@phosphor-icons/react';
import {Dialog} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Checkbox} from '../../components/ui/Checkbox';
import {Input} from '../../components/ui/Input';
import {extraFilters,readRange} from './roomsModel';
import {amenityExamples,dateFilter,typeFilter,viewStatuses,waterOptions} from './savedViews';
import './AllFiltersDrawer.css';

const floors=extraFilters[0].slice(1);
const reserved=new Set([...viewStatuses,...waterOptions,...floors]);
const normalize=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/gi,'d').toLocaleLowerCase('vi').trim();
const rangeLabels=['Giá thuê','Diện tích',dateFilter];
const emptyRanges=()=>Object.fromEntries(rangeLabels.map(label=>[label,{min:'',max:''}]));
const present=v=>v!==''&&v!=null;
function Section({title,children}){
  const [expanded,setExpanded]=useState(true),id=useId();
  return <section className="all-filter-section" aria-label={title}>
    <h3><button type="button" aria-expanded={expanded} aria-controls={id} onClick={()=>setExpanded(x=>!x)}>{title}{expanded?<CaretUpIcon size={16}/>:<CaretDownIcon size={16}/>}</button></h3>
    <div id={id} hidden={!expanded} className="all-filter-section-content">{children}</div>
  </section>;
}
function errors(label,{min,max}){
  if(label!==dateFilter){
    if([min,max].some(v=>present(v)&&(!Number.isFinite(Number(v))||Number(v)<0)))return 'Nhập giá trị không âm.';
    if(present(min)&&present(max)&&Number(min)>Number(max))return 'Đến phải lớn hơn hoặc bằng Từ.';
  }else if(present(min)&&present(max)&&min>max)return 'Ngày đến phải từ ngày bắt đầu trở đi.';
  return '';
}
function RangeFields({label,range,onChange}){
  const id=useId(),date=label===dateFilter,error=errors(label,range),price=label==='Giá thuê';
  return <><div className="all-filter-range">
    {['min','max'].map((key,i)=>date?<div className="gk-input all-filter-date" key={key}><label className="gk-input__label" htmlFor={id+key}>{i?'Đến ngày':'Từ ngày'}</label><input id={id+key} type="date" value={range[key]} aria-invalid={Boolean(error)} aria-describedby={error?id+'-error':undefined} onChange={e=>onChange(key,e.target.value)}/></div>:<Input key={key} size="sm" label={i?'Đến':'Từ'} type="number" min="0" step="any" inputMode="decimal" value={range[key]} placeholder={price?'Nhập giá':'Nhập diện tích'} suffix={price?'₫':'m²'} aria-invalid={Boolean(error)} aria-describedby={error?id+'-error':undefined} onChange={e=>onChange(key,e.target.value)}/>)}
  </div>{error&&<p id={id+'-error'} role="alert" className="gk-input__error">{error}</p>}</>;
}
export function AllFiltersDrawer({initialChips,availableTags,onClose,onApply,returnFocusRef}){
  const [options,setOptions]=useState(()=>initialChips.filter(c=>typeof c==='string'));
  const [ranges,setRanges]=useState(()=>Object.fromEntries(rangeLabels.map(label=>{const r=readRange(initialChips,label);return [label,{min:r.min==null?'':String(r.min),max:r.max==null?'':String(r.max)}];})));
  const originalType=initialChips.find(c=>typeof c==='object'&&c.label===typeFilter);
  const [type,setType]=useState(originalType),[search,setSearch]=useState(''),[custom,setCustom]=useState([]),[adding,setAdding]=useState(false),[tag,setTag]=useState('');
  const selectedAmenities=options.filter(x=>!reserved.has(x));
  const amenities=[...new Set([...amenityExamples,'Bãi ô tô','Giờ giới nghiêm',...availableTags,...selectedAmenities,...custom])].filter(x=>!reserved.has(x));
  const visibleAmenities=amenities.filter(x=>normalize(x).includes(normalize(search)));
  const invalid=rangeLabels.some(label=>Boolean(errors(label,ranges[label])));
  const toggle=value=>setOptions(old=>old.includes(value)?old.filter(x=>x!==value):[...old,value]);
  const checkboxes=(values,columns=true)=><div className={'all-filter-checks'+(columns?'':' all-filter-checks-single')}>{values.map(value=><Checkbox key={value} checked={options.includes(value)} onChange={()=>toggle(value)}>{value}</Checkbox>)}</div>;
  function addTag(){
    const name=tag.trim();if(!name||[...reserved].some(v=>normalize(v)===normalize(name)))return;
    const value=amenities.find(x=>normalize(x)===normalize(name))??name;
    setCustom(old=>[...new Set([...old,value])]);setOptions(old=>old.includes(value)?old:[...old,value]);setTag('');setAdding(false);setSearch('');
  }
  function reset(){setOptions([]);setRanges(emptyRanges());setType(undefined);setSearch('');setTag('');setAdding(false);}
  function apply(){
    if(invalid)return;
    const next=[...options,...(type?[type]:[])];
    for(const label of rangeLabels){const r=ranges[label],convert=v=>present(v)?label===dateFilter?v:Number(v):null;if(present(r.min)||present(r.max))next.push({label,min:convert(r.min),max:convert(r.max)});}
    onApply(next);
  }
  const range=(label)=><RangeFields label={label} range={ranges[label]} onChange={(key,value)=>setRanges(old=>({...old,[label]:{...old[label],[key]:value}}))}/>;
  return <Dialog title="Tất cả bộ lọc" className="all-filters-drawer" closeSize="sm" onClose={onClose} returnFocusRef={returnFocusRef}>
    <div className="all-filters-scroll">
      <Section title="Tình trạng phòng">{checkboxes(['Trống','Sắp hết hạn','Đang thuê','Có sự cố'])}</Section>
      <Section title="Giá thuê">{range('Giá thuê')}</Section>
      <Section title="Diện tích">{range('Diện tích')}</Section>
      <Section title="Tiền nước">{checkboxes(waterOptions)}</Section>
      <Section title={dateFilter}>{range(dateFilter)}</Section>
      <Section title="Tiện ích">
        <div className="all-filter-search"><Input size="sm" label="Tìm tiện ích" type="search" placeholder="Tìm tiện ích" value={search} onChange={e=>setSearch(e.target.value)} trailingIcon={<MagnifyingGlassIcon/>}/></div>
        <div className="all-filter-amenity-meta"><span role="status">Đã chọn {selectedAmenities.length} tiện ích</span><button type="button" className="rooms-link" onClick={()=>setAdding(v=>!v)} aria-expanded={adding}><PlusIcon size={16}/>Thêm tiện ích</button></div>
        {adding&&<div className="all-filter-add"><Input size="sm" label="Tên tiện ích" value={tag} maxLength={60} placeholder="Nhập tên tiện ích" onChange={e=>setTag(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addTag();}}}/><Button size="sm" disabled={!tag.trim()||[...reserved].some(v=>normalize(v)===normalize(tag))} onClick={addTag}>Thêm</Button></div>}
        {visibleAmenities.length?checkboxes(visibleAmenities):<p className="all-filter-empty">Không tìm thấy tiện ích.</p>}
      </Section>
      <Section title="Tầng">{checkboxes(floors)}</Section>
      {originalType&&<Section title="Loại phòng"><Checkbox checked={Boolean(type)} onChange={()=>setType(type?undefined:originalType)}>{originalType.value}</Checkbox></Section>}
    </div>
    <div className="all-filters-footer"><Button size="sm" variant="outline-neutral" onClick={onClose}>Hủy</Button><Button size="sm" variant="outline-neutral" onClick={reset}>Đặt lại</Button><Button size="sm" disabled={invalid} onClick={apply}>Áp dụng</Button></div>
  </Dialog>;
}
