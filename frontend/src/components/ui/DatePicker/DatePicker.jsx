import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {CalendarBlankIcon} from '@phosphor-icons/react/dist/csr/CalendarBlank';
import {Input} from '../Input';
import {Calendar} from '../Calendar';
import {fromKey} from '../Calendar/date';
import './DatePicker.css';

const displayDate = value => fromKey(value) ? value.split('-').reverse().join('/') : '';

/** Controlled single-date field with calendar popover. Value: YYYY-MM-DD or null.
 * The parent validates business rules and receives the confirmed value only. */
export function DatePicker({label='Chọn ngày',value=null,onChange,min,max,today,disabled=false,
  required=false,error,helperText,size,placeholder='dd/mm/yyyy',name,clearable=false,
  textValue,onTextChange,inputMode,'aria-invalid':invalid,'aria-describedby':describedBy}) {
  const id=useId();
  const root=useRef(null),field=useRef(null),panel=useRef(null);
  const [open,setOpen]=useState(false);
  const expanded=open&&!disabled;
  const editable=typeof onTextChange==='function';
  const close=restore=>{
    setOpen(false);
    if(restore) field.current?.focus({preventScroll:true});
  };
  const toggle=()=>{if(!disabled)setOpen(v=>!v);};

  useLayoutEffect(()=>{
    const pop=panel.current;
    if(!expanded||!pop)return;
    if(typeof pop.showPopover==='function'&&!pop.matches(':popover-open'))pop.showPopover();
    const position=()=>{
      const anchor=root.current?.querySelector('.gk-input__control')?.getBoundingClientRect();
      if(!anchor)return;
      const gap=8, edge=8;
      const w=pop.offsetWidth, h=pop.offsetHeight;
      const below=window.innerHeight-anchor.bottom-gap-edge;
      const above=anchor.top-gap-edge;
      const upward=below<h&&above>below;
      pop.style.setProperty('--gk-popup-origin',upward?'bottom left':'top left');
      pop.style.left=Math.max(edge,Math.min(anchor.left,window.innerWidth-w-edge))+'px';
      pop.style.top=Math.max(edge,Math.min(upward?anchor.top-gap-h:anchor.bottom+gap,window.innerHeight-h-edge))+'px';
    };
    position();
    const observer=new ResizeObserver(position);observer.observe(pop);
    window.addEventListener('resize',position);
    window.addEventListener('scroll',position,true);
    pop.querySelector('[data-date][tabindex="0"]')?.focus({preventScroll:true});
    return ()=>{
      observer.disconnect();window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);
      if(typeof pop.hidePopover==='function'&&pop.matches(':popover-open'))pop.hidePopover();
    };
  },[expanded]);

  useEffect(()=>{
    if(!expanded)return;
    const outside=e=>{if(!root.current?.contains(e.target))close(false);};
    const escape=e=>{if(e.key==='Escape'&&root.current?.contains(e.target)){e.preventDefault();e.stopPropagation();close(true);}};
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    root.current?.addEventListener('keydown',escape);
    const node=root.current;
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside);node?.removeEventListener('keydown',escape);};
  },[expanded]);
  useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
  return <div className="gk-date-picker" ref={root}>
    <Input ref={field} id={id} label={label} size={size} value={editable?textValue??displayDate(value):displayDate(value)} readOnly={!editable}
      name={editable?name:undefined} inputMode={editable?inputMode??'numeric':undefined}
      onChange={editable?e=>onTextChange(e.target.value):undefined} aria-invalid={invalid} aria-describedby={describedBy}
      placeholder={placeholder} required={required} disabled={disabled} error={error} helperText={helperText}
      role="combobox" aria-haspopup="dialog" aria-expanded={expanded} aria-controls={expanded?id+'-calendar':undefined}
      trailingAction={{label:'Mở lịch · '+label,icon:<CalendarBlankIcon weight="regular"/>,onClick:toggle}}
      onClick={editable?undefined:toggle} onKeyDown={e=>{
        if((editable?['ArrowDown']:['Enter',' ','ArrowDown']).includes(e.key)){e.preventDefault();if(!disabled)setOpen(true);}
        if(e.key==='Escape'&&expanded){e.preventDefault();close(true);}
      }}/>
    {name&&!editable&&<input type="hidden" name={name} value={fromKey(value)?value:''} disabled={disabled}/>}
    {expanded&&<div className="gk-date-picker__popover gk-motion-popup" ref={panel} popover="manual" role="dialog" id={id+'-calendar'} aria-label={'Lịch · '+label}>
      <Calendar value={value} min={min} max={max} today={today}
        onCancel={()=>close(true)} onApply={next=>{onChange?.(next);close(true);}}
        onClear={clearable&&fromKey(value)?()=>{onChange?.(null);close(true);}:undefined}/>
    </div>}
  </div>;
}
