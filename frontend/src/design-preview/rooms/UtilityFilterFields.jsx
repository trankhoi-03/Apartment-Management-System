import {useId,useState} from 'react';
import {ListOption} from '../../components/ui/List';
import {Input} from '../../components/ui/Input';
import {utilityGroups,utilityRateFor,rangeUnits,hasChoice} from './filterSchema';
import './UtilityFilterFields.css';
const format=value=>value==null||value===''?'':new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(Number(value));
function RateBound({label,value,invalid,errorId,onChange,size}){
  const [draft,setDraft]=useState(null);
  return <Input size={size} label={label} inputMode="decimal" value={draft??format(value)} placeholder="Nhập giá" aria-invalid={invalid} aria-describedby={invalid?errorId:undefined}
    onBlur={()=>setDraft(null)} onChange={e=>{
      const raw=e.target.value.replace(/[.\s]/g,'');
      if(!/^\d*(?:,\d{0,2})?$/.test(raw)||raw===',')return;
      const value=raw===''?null:Number(raw.replace(',','.'));
      if(value!=null&&(!Number.isFinite(value)||value>Number.MAX_SAFE_INTEGER))return;
      setDraft(raw.includes(',')?raw:format(value));onChange(value);
    }}/>;
}
export default function UtilityFilterFields({group,chips,onToggle,rangeFor,onRange,Option=ListOption,fieldSize="sm"}){
  const id=useId(),def=utilityGroups[group],rate=utilityRateFor(group,chips,rangeFor);
  const range=rate?rangeFor(rate)??{}:{};
  const invalid=range.min!=null&&range.min!==''&&range.max!=null&&range.max!==''&&Number(range.min)>Number(range.max);
  const selected=def.options.filter(o=>hasChoice(chips,group,o));
  const note=selected.length===1&&!rate?'Phương thức này không có đơn giá cố định.':'Chọn một phương thức để lọc theo đơn giá.';
  return <div className="utility-filter">
    <fieldset className="utility-filter-method"><legend>Phương thức tính</legend>
      {def.options.map((option,i)=><Option key={option} checked={hasChoice(chips,group,option)} onChange={()=>onToggle(option)}>{def.labels[i]}</Option>)}
    </fieldset>
    {rate?<div className="utility-filter-rate">
      <div className="utility-filter-rate-title">{rate} ({rangeUnits[rate]})</div>
      <div className="utility-filter-range">
        {['min','max'].map((key,i)=><RateBound size={fieldSize} key={rate+'-'+key} label={i?'Đến':'Từ'} value={range[key]} invalid={invalid} errorId={id} onChange={value=>onRange(rate,key,value)}/>)}
      </div>
      {invalid&&<p className="gk-input__error" role="alert" id={id}>Đến phải lớn hơn hoặc bằng Từ.</p>}
      <p className="utility-filter-hint">Đổi phương thức sẽ xóa khoảng đơn giá không còn phù hợp.</p>
    </div>:<p className="utility-filter-hint">{note}</p>}
  </div>;
}
