import {useId,useState} from 'react';
import {MagnifyingGlassIcon,PlusIcon} from '@phosphor-icons/react';
import {Drawer,DrawerBody,DrawerFooter} from '../../components/ui/Drawer';
import {Button} from '../../components/ui/Button';
import {Accordion} from '../../components/ui/Accordion';
import {ListOption,TextAction} from '../../components/ui/List';
import {Input} from '../../components/ui/Input';
import {DatePicker} from '../../components/ui/DatePicker';
import {readRange} from './roomsModel';
import {sections,rangeLabels,rangeUnits,dateFilter, utilityGroups,utilityRateFor,groupOptions,hasChoice,setChoices,isAmenity,reservedOptions,normalize} from './filterSchema';
import UtilityFilterFields from './UtilityFilterFields';
import './AllFiltersDrawer.css';

const emptyRanges=()=>Object.fromEntries(rangeLabels.map(label=>[label,{min:'',max:''}]));
const present=v=>v!==''&&v!=null;
function errors(label,{min,max}){
  if(label!==dateFilter){
    if([min,max].some(v=>present(v)&&(!Number.isFinite(Number(v))||Number(v)<0)))return 'Nhập giá trị không âm.';
    if(present(min)&&present(max)&&Number(min)>Number(max))return 'Đến phải lớn hơn hoặc bằng Từ.';
  }else if(present(min)&&present(max)&&min>max)return 'Ngày đến phải từ ngày bắt đầu trở đi.';
  return '';
}
function RangeFields({label,range,onChange}){
  const id=useId(),date=label===dateFilter,error=errors(label,range),price=label!=='Diện tích';
  return <><div className="all-filter-range">
    {['min','max'].map((key,i)=>date?<DatePicker key={key} label={i?'Đến ngày':'Từ ngày'} size="sm" value={range[key]||null} clearable aria-invalid={Boolean(error)} aria-describedby={error?id+'-error':undefined} onChange={v=>onChange(key,v??'')}/>:<Input key={key} size="sm" label={i?'Đến':'Từ'} type="number" min="0" step="any" inputMode="decimal" value={range[key]} placeholder={price?'Nhập giá':'Nhập diện tích'} suffix={rangeUnits[label]} aria-invalid={Boolean(error)} aria-describedby={error?id+'-error':undefined} onChange={e=>onChange(key,e.target.value)}/>)}
  </div>{error&&<p id={id+'-error'} role="alert" className="gk-input__error">{error}</p>}</>;
}
export function AllFiltersDrawer({initialChips,availableTags,houses,onClose,onApply,returnFocusRef}){
  const [options,setOptions]=useState(()=>initialChips.filter(c=>typeof c==='string'||'value' in c));
  const [ranges,setRanges]=useState(()=>Object.fromEntries(rangeLabels.map(label=>{const r=readRange(initialChips,label);return [label,{min:r.min==null?'':String(r.min),max:r.max==null?'':String(r.max)}];})));
  const [search,setSearch]=useState(''),[custom,setCustom]=useState([]),[adding,setAdding]=useState(false),[tag,setTag]=useState('');
  const selectedAmenities=options.filter(isAmenity);
  const amenities=groupOptions('Tiện ích',houses,[...availableTags,...custom],options);
  const visibleAmenities=amenities.filter(x=>normalize(x).includes(normalize(search)));
  const invalid=rangeLabels.some(label=>Boolean(errors(label,ranges[label])));
  const toggle=(group,value)=>setOptions(old=>setChoices(old,group,[value],!hasChoice(old,group,value)));
  const checkboxes=(group,values,columns=true)=><div className={'all-filter-checks'+(columns?'':' all-filter-checks-single')}>{values.map(value=><ListOption key={value} checked={hasChoice(options,group,value)} onChange={()=>toggle(group,value)}>{value}</ListOption>)}{!values.length&&<p className="all-filter-empty">Chưa có dữ liệu.</p>}</div>;
  function toggleUtility(group,value){
    const next=setChoices(options,group,[value],!hasChoice(options,group,value));
    const keep=utilityRateFor(group,next,()=>({}));
    setOptions(next);
    setRanges(old=>({...old,...Object.fromEntries(utilityGroups[group].rates.filter(r=>r&&r!==keep).map(r=>[r,{min:'',max:''}]))}));
  }
  function updateUtilityRange(label,key,value){setRanges(old=>({...old,[label]:{...old[label],[key]:value??''}}));}
  function addTag(){
    const name=tag.trim();if(!name||[...reservedOptions].some(v=>normalize(v)===normalize(name)))return;
    const value=amenities.find(x=>normalize(x)===normalize(name))??name;
    setCustom(old=>[...new Set([...old,value])]);setOptions(old=>old.includes(value)?old:[...old,value]);setTag('');setAdding(false);setSearch('');
  }
  function reset(){setOptions([]);setRanges(emptyRanges());setSearch('');setTag('');setAdding(false);}
  function apply(){
    if(invalid)return;
    const next=[...options];
    for(const label of rangeLabels){const r=ranges[label],convert=v=>present(v)?label===dateFilter?v:Number(v):null;if(present(r.min)||present(r.max))next.push({label,min:convert(r.min),max:convert(r.max)});}
    onApply(next);
  }
  const range=(label)=><RangeFields label={label} range={ranges[label]} onChange={(key,value)=>setRanges(old=>({...old,[label]:{...old[label],[key]:value}}))}/>;
  return <Drawer title="Tất cả bộ lọc" className="all-filters-drawer" onClose={onClose} returnFocusRef={returnFocusRef}>
    <DrawerBody className="all-filters-scroll">
      {sections.map(([category,groups])=><div key={category} className="all-filter-category" role="group" aria-label={category}>
        <h2>{category}</h2>
        {groups.map(group=>{
          const choices=groupOptions(group,houses,[...availableTags,...custom],options);
          const count=(choices?choices.filter(v=>hasChoice(options,group,v)).length:present(ranges[group]?.min)||present(ranges[group]?.max)?1:0)
            +(utilityGroups[group]?.rates.filter(r=>r&&(present(ranges[r]?.min)||present(ranges[r]?.max))).length??0);
          return <Accordion key={group} label={group} className="all-filter-section" panelClassName="all-filter-section-content" title={<>{group}{count>0&&<span className="all-filter-count"> ({count})</span>}</>} defaultOpen={count>0||['Tình trạng phòng','Giá thuê','Diện tích','Tiện ích','Sự cố'].includes(group)}>
            {utilityGroups[group]?<UtilityFilterFields Option={ListOption} group={group} chips={options} onToggle={value=>toggleUtility(group,value)} rangeFor={label=>ranges[label]} onRange={updateUtilityRange}/>:group==='Tiện ích'?<>
        <div className="all-filter-search"><Input size="sm" label="Tìm tiện ích" type="search" placeholder="Tìm tiện ích" value={search} onChange={e=>setSearch(e.target.value)} trailingIcon={<MagnifyingGlassIcon/>}/></div>
        <div className="all-filter-amenity-meta"><span role="status">Đã chọn {selectedAmenities.length} tiện ích</span><TextAction size="xs" appearance="plain" className="rooms-link" onClick={()=>setAdding(v=>!v)} aria-expanded={adding}><PlusIcon aria-hidden="true"/>Thêm tiện ích</TextAction></div>
        {adding&&<div className="all-filter-add"><Input size="sm" label="Tên tiện ích" value={tag} maxLength={60} placeholder="Nhập tên tiện ích" onChange={e=>setTag(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addTag();}}}/><Button size="sm" disabled={!tag.trim()||[...reservedOptions].some(v=>normalize(v)===normalize(tag))} onClick={addTag}>Thêm</Button></div>}
        {visibleAmenities.length?checkboxes('Tiện ích',visibleAmenities):<p className="all-filter-empty">Không tìm thấy tiện ích.</p>}
            </>:choices?checkboxes(group,choices):range(group)}
          </Accordion>;
        })}
      </div>)}
    </DrawerBody>
    <DrawerFooter className="all-filters-footer"><Button size="md" variant="outline-neutral" onClick={onClose}>Hủy</Button><Button size="md" variant="outline-neutral" onClick={reset}>Đặt lại</Button><Button size="md" disabled={invalid} onClick={apply}>Áp dụng</Button></DrawerFooter>
  </Drawer>;
}
