import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Select } from '../Select';
import { Button } from '../Button';
import { dateKey, fromKey, localDate, monthKey, addDays, moveMonth, monthDays } from './date';
import './Calendar.css';

const weekdays=['CN','T2','T3','T4','T5','T6','T7'];
const fullWeekdays=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
const formatter=new Intl.DateTimeFormat('vi-VN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});

/** Single-date calendar panel. Values use YYYY-MM-DD. Apply commits; Cancel discards the draft.
 * The consumer owns opening/closing any enclosing popover or dialog and the committed value. */
export function Calendar({value=null, today=dateKey(new Date()), min='1900-01-01', max='2100-12-31',
  onApply, onCancel, onClear, disabled=false, size='xs'}) {
  const minKey=fromKey(min)?min:'1900-01-01';
  const maxKey=fromKey(max)&&max>=minKey?max:minKey;
  const allowed=k=>k>=minKey&&k<=maxKey;
  const clamp=k=>k<minKey?minKey:k>maxKey?maxKey:k;
  const validValue=fromKey(value)&&allowed(value)?value:null;
  const currentToday=fromKey(today)?today:dateKey(new Date());
  const initial=validValue||clamp(currentToday);
  const [draft,setDraft]=useState(validValue);
  const [focusKey,setFocusKey]=useState(initial);
  const [view,setView]=useState(()=>fromKey(initial));
  const grid=useRef(null);
  const focusAfterRender=useRef(false);
  const [notice,setNotice]=useState('');
  useEffect(()=>{setDraft(validValue);setFocusKey(initial);setView(fromKey(initial));},[validValue,initial]);
  useLayoutEffect(()=>{
    if(focusAfterRender.current){focusAfterRender.current=false;grid.current?.querySelector('[data-date="'+focusKey+'"]')?.focus();}
  },[focusKey,view]);
  const year=view.getFullYear(),month=view.getMonth();
  const years=Array.from({length:+maxKey.slice(0,4)- +minKey.slice(0,4)+1},(_,i)=>{
    const n=+minKey.slice(0,4)+i;return {value:String(n),label:String(n)};
  });
  const months=Array.from({length:12},(_,i)=>{
    const key=monthKey(localDate(year,i));
    return {value:String(i),label:'Tháng '+(i+1),disabled:key<minKey.slice(0,7)||key>maxKey.slice(0,7)};
  });
  const dates=monthDays(view);
  function navigate(key,focus=false){
    const next=clamp(key);
    if(focus) focusAfterRender.current=true;
    setFocusKey(next);setView(fromKey(next));
  }
  function changeMonth(y,m){
    navigate(dateKey(moveMonth(fromKey(focusKey),y,m)));
  }
  function choose(key){
    if(disabled||!allowed(key))return;
    setDraft(key);navigate(key,true);setNotice('');
  }
  function handleKeyDown(event,date){
    let next;
    switch(event.key){
      case 'ArrowLeft':next=addDays(date,-1);break;
      case 'ArrowRight':next=addDays(date,1);break;
      case 'ArrowUp':next=addDays(date,-7);break;
      case 'ArrowDown':next=addDays(date,7);break;
      case 'Home':next=addDays(date,-date.getDay());break;
      case 'End':next=addDays(date,6-date.getDay());break;
      case 'PageUp':next=moveMonth(date,date.getFullYear()-(event.shiftKey?1:0),date.getMonth()-(event.shiftKey?0:1));break;
      case 'PageDown':next=moveMonth(date,date.getFullYear()+(event.shiftKey?1:0),date.getMonth()+(event.shiftKey?0:1));break;
      default:return;
    }
    event.preventDefault();navigate(dateKey(next),true);
  }
  function cancel(){setDraft(validValue);navigate(initial);setNotice('');onCancel?.();}
  function apply(){
    if(!draft||!allowed(draft)){setNotice('Vui lòng chọn ngày.');grid.current?.querySelector('[tabindex="0"]')?.focus();return;}
    setNotice('');onApply?.(draft);
  }
  return <section className="gk-calendar" lang="vi" aria-label="Chọn ngày">
    <div className="gk-calendar__header">
      <Select label="Tháng" size={size} options={months} value={String(month)} disabled={disabled} onChange={e=>changeMonth(year,+e.target.value)}/>
      <Select label="Năm" size={size} options={years} value={String(year)} disabled={disabled} onChange={e=>changeMonth(+e.target.value,month)}/>
    </div>
    <table className="gk-calendar__grid" ref={grid} role="grid" aria-label={'Tháng '+(month+1)+' năm '+year}>
      <thead><tr>{weekdays.map((day,i)=><th key={day} scope="col" aria-label={fullWeekdays[i]}>{day}</th>)}</tr></thead>
      <tbody>{Array.from({length:dates.length/7},(_,week)=><tr key={week}>{dates.slice(week*7,week*7+7).map(date=>{
        const key=dateKey(date), selected=key===draft, isToday=key===currentToday, outside=date.getMonth()!==month;
        return <td key={key} aria-selected={selected}><button type="button" className="gk-calendar__day"
          data-date={key} data-outside={outside||undefined} data-selected={selected||undefined}
          data-today={isToday||undefined} aria-current={isToday?'date':undefined}
          aria-label={formatter.format(date)} disabled={disabled||!allowed(key)}
          tabIndex={key===focusKey?0:-1} onClick={()=>choose(key)}
          onKeyDown={event=>handleKeyDown(event,date)}>
          <span>{date.getDate()}</span>
        </button></td>;
      })}</tr>)}</tbody>
    </table>
    <div className="gk-calendar__message" role="status">{notice}</div>
    {onClear&&<div className="gk-calendar__clear"><Button size="xs" variant="outline-neutral" fullWidth onClick={onClear}>Xóa ngày</Button></div>}
    <div className="gk-calendar__footer">
      <Button size={size} variant="outline-neutral" fullWidth disabled={disabled} onClick={cancel}>Huỷ</Button>
      <Button size={size} fullWidth disabled={disabled} onClick={apply}>Áp dụng</Button>
    </div>
  </section>;
}
