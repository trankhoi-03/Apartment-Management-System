import {useId,useRef,useState,useLayoutEffect} from 'react';
import {PlusIcon,XIcon,DotsThreeIcon,DotsSixVerticalIcon,PencilSimpleIcon,CopyIcon,TrashIcon,MagnifyingGlassIcon,SlidersHorizontalIcon,LockSimpleIcon,ArrowUpIcon,ArrowDownIcon} from '@phosphor-icons/react';
import {Dialog,DialogFooter} from '../../components/ui/Dialog';
import {Drawer,DrawerBody} from '../../components/ui/Drawer';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {Select} from '../../components/ui/Select';
import {DatePicker} from '../../components/ui/DatePicker';
import {Checkbox} from '../../components/ui/Checkbox';
import {SelectableList,ListOption,ListChoice,List,TextAction} from '../../components/ui/List';
import {InlineFeedback} from '../../components/ui/Feedback';
import {defaultViews,viewGroups,dateFilter,selectionKey,viewChipText,setViewRange,validateView,moveItem,uniqueViewName} from './savedViews';
import {groupOptions,hasChoice,setChoices,rangeUnits,utilityGroups,utilityChoiceChange,normalize,sections} from './filterSchema';
import UtilityFilterFields from './UtilityFilterFields';
import './ContractForm.css';
import './SavedViewForms.css';

const defaultNotes=['Tất cả phòng','Phòng đang trống','Phòng có khách thuê','Hợp đồng sắp hết hạn'];
function DragHandle({label,index,count,onMove,onDragStart,buttonRef,onClick,expanded,controls}){
  return <Button ref={buttonRef} className="saved-drag" iconOnly variant="outline-neutral" size="xs" type="button" draggable aria-label={'Sắp xếp '+label} title={onClick?"Bấm để sắp xếp, kéo thả hoặc dùng phím mũi tên lên/xuống":"Kéo thả hoặc dùng phím mũi tên lên/xuống"} aria-expanded={expanded} aria-controls={controls} onClick={onClick} onDragStart={e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(index));onDragStart(index);}} onKeyDown={e=>{const to=e.key==='ArrowUp'?index-1:e.key==='ArrowDown'?index+1:null;if(to!=null){e.preventDefault();e.stopPropagation();if(to>=0&&to<count)onMove(index,to);}}}><DotsSixVerticalIcon aria-hidden="true"/></Button>;
}
function SavedChoice({chip,index,count,onMove,onDragStart,onDrop,onRemove}){
  const [expanded,setExpanded]=useState(false);
  const handle=useRef(null),id=useId(),label=viewChipText(chip);
  const move=to=>{onMove(index,to);setExpanded(false);requestAnimationFrame(()=>handle.current?.focus());};
  return <div className="saved-choice-wrap" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();onDrop(index);}}>
    <div className="saved-choice">
      <DragHandle label={label} index={index} count={count} onMove={onMove} onDragStart={onDragStart} buttonRef={handle} onClick={()=>setExpanded(v=>!v)} expanded={expanded} controls={expanded?id:undefined}/>
      <span>{label}</span><Button size="xs" iconOnly variant="outline-neutral" aria-label={'Bỏ '+label} onClick={onRemove}><XIcon/></Button>
    </div>
    {expanded&&<List id={id} className="saved-order-actions" label={'Sắp xếp '+label} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setExpanded(false);handle.current?.focus();}}}>
      <ListChoice variant="action" leading={<ArrowUpIcon/>} disabled={index===0} onClick={()=>move(index-1)}>Di chuyển lên</ListChoice>
      <ListChoice variant="action" leading={<ArrowDownIcon/>} disabled={index===count-1} onClick={()=>move(index+1)}>Di chuyển xuống</ListChoice>
    </List>}
  </div>;
}
export function SavedViewEditor({mode,view,scope,scopeName,views,initialChips=[],availableTags,houses,onSave,onClose}){
  const [name,setName]=useState(view?.name??''),[chips,setChips]=useState(view?.chips??initialChips),[group,setGroup]=useState(viewGroups[0]),[search,setSearch]=useState(''),[areaDraft,setAreaDraft]=useState({}),[error,setError]=useState(''),[discard,setDiscard]=useState(false);
  const drag=useRef(null),nameRef=useRef(null),id=useId();
  const edit=mode==='edit',originalName=view?.name??'',originalChips=view?.chips??initialChips;
  const dirty=name!==originalName||JSON.stringify(chips)!==JSON.stringify(originalChips);
  const close=()=>dirty?setDiscard(true):onClose();
  const update=arr=>{setChips(arr);setError('');};
  const remove=key=>{if(key==='Diện tích')setAreaDraft({});update(chips.filter(c=>selectionKey(c)!==key));};
  const toggle=option=>update(setChoices(chips,group,[option],!hasChoice(chips,group,option)));
  const options=groupOptions(group,houses,availableTags,chips);
  const rendered=options?.filter(x=>group!=='Tiện ích'||normalize(x).includes(normalize(search)))??[];
  const checked=rendered.filter(x=>hasChoice(chips,group,x)).length;
  const range=chips.find(c=>typeof c==='object'&&c.label===group)??{};
  const rangeError=range.min!=null&&range.max!=null&&range.min>range.max?'Giá trị Từ không được lớn hơn Đến.':'';
  const setRange=(key,raw)=>{if(group==='Diện tích'&&!/^\d*(?:[.,]\d*)?$/.test(raw))return;if(group==='Diện tích')setAreaDraft(old=>({...old,[key]:raw}));const value=group===dateFilter?(raw||null):raw===''?null:Number(group!=='Diện tích'?raw.replace(/[^0-9]/g,''):raw.replace(',','.'));if(value!==null&&typeof value==='number'&&!Number.isFinite(value))return;update(setViewRange(chips,group,key==='min'?value:range.min??null,key==='max'?value:range.max??null));};
  const move=(a,b)=>update(moveItem(chips,a,b));
  const chooseGroup=v=>{setGroup(v);setSearch('');};
  function save(asNew=false){
    const finalName=asNew&&name.trim()?uniqueViewName(name,views,scope):name.trim();
    const msg=validateView(finalName,chips,views,scope,edit&&!asNew?view.id:undefined);
    if(msg){setError(msg);if(msg.includes('tên')||msg.includes('Tên'))nameRef.current?.focus();return;}
    onSave({id:edit&&!asNew?view.id:undefined,name:finalName,houseId:scope,chips});
  }
  return <Dialog size="lg" layout="form" title={edit?'Chỉnh sửa chế độ xem':'Tạo chế độ xem'} className="contract-form-dialog saved-view-editor" closeSize="md" onClose={close} headerDetails={<p className="contract-form-context">Áp dụng cho: {scopeName}</p>}>
    <div className="saved-view-name"><Input ref={nameRef} label="Tên chế độ xem" required value={name} onChange={e=>{setName(e.target.value);setError('');}} placeholder="Ví dụ: Phòng tiêu chuẩn" error={error&&/tên|Tên/.test(error)?error:undefined}/></div>
    <div className="saved-view-columns">
      <div className="saved-category-mobile"><Select label="Nhóm điều kiện" value={group} options={sections.flatMap(([category,groups])=>groups.map(v=>({value:v,label:category+' · '+v})))} onChange={e=>chooseGroup(e.target.value)} aria-controls={id+'-filter'}/></div>
      <div className="saved-category" aria-label="Nhóm điều kiện">{sections.map(([category,groups])=><section className="saved-category-group" key={category}>
        <h3>{category}</h3><SelectableList size="sm" items={groups.map(v=>({value:v,label:v}))} value={group} onChange={chooseGroup} label={category} controls={id+'-filter'}/>
      </section>)}</div>
      <section id={id+'-filter'} className="saved-filter" aria-label={group}>
        {group==='Tiện ích'&&<Input size="sm" type="search" label="Tìm tiện ích" placeholder="Tìm kiếm" value={search} onChange={e=>setSearch(e.target.value)} trailingIcon={<MagnifyingGlassIcon/>}/>}
        {utilityGroups[group]?<><h3 className="saved-filter-title">{group}</h3><UtilityFilterFields Option={ListOption} fieldSize="auto" group={group} chips={chips} onToggle={option=>update(utilityChoiceChange(group,chips,option))} rangeFor={label=>chips.find(c=>typeof c==='object'&&c.label===label)??{}} onRange={(label,key,value)=>{const r=chips.find(c=>typeof c==='object'&&c.label===label)??{};update(setViewRange(chips,label,key==='min'?value:r.min??null,key==='max'?value:r.max??null));}}/></>:options?<><div className="saved-filter-title"><Checkbox checked={rendered.length>0&&checked===rendered.length} indeterminate={checked>0&&checked<rendered.length} disabled={!rendered.length} onChange={()=>update(setChoices(chips,group,rendered,checked!==rendered.length))}>{group}</Checkbox></div>
          <div className="saved-options">{rendered.map(v=><ListOption key={v} checked={hasChoice(chips,group,v)} onChange={()=>toggle(v)}>{v}</ListOption>)}{!rendered.length&&<p className="contract-hint">Không có lựa chọn phù hợp.</p>}</div></>:<>
          <h3 className="saved-filter-title">{group==='Giá thuê'?'Giá thuê (theo tháng)':group}</h3>
          {group===dateFilter?<>{['min','max'].map((key,i)=><DatePicker key={key} label={i?'Đến ngày':'Từ ngày'} aria-invalid={!!rangeError||undefined} aria-describedby={rangeError?id+'-range-error':undefined} value={range[key]??null} clearable onChange={v=>setRange(key,v??'')}/>)}</>:['min','max'].map((key,i)=><Input key={key} label={i?'Đến':'Từ'} aria-invalid={!!rangeError||undefined} aria-describedby={rangeError?id+'-range-error':undefined} inputMode={group==='Diện tích'?'decimal':'numeric'} value={group==='Diện tích'&&Object.hasOwn(areaDraft,key)?areaDraft[key]:range[key]==null?'':(group!=='Diện tích'?new Intl.NumberFormat('vi-VN').format(range[key]):String(range[key]))} onChange={e=>setRange(key,e.target.value)} placeholder={group==='Diện tích'?'Nhập diện tích':'Nhập giá'} suffix={rangeUnits[group]}/>)}
          {rangeError&&<p id={id+'-range-error'} role="alert" className="gk-input__error">{rangeError}</p>}
        </>}
      </section>
      <section className="saved-selections" aria-label="Điều kiện đã chọn">
        <div className="saved-selection-head"><h3>{chips.length} lựa chọn</h3><TextAction appearance="plain" size="xs" className="rooms-link" disabled={!chips.length} onClick={()=>{setAreaDraft({});update([]);}}>Xóa tất cả</TextAction></div>
        {!chips.length?<p className="contract-hint">Chưa có điều kiện. Chọn điều kiện lọc để bắt đầu.</p>:chips.map((c,i)=><SavedChoice key={selectionKey(c)} chip={c} index={i} count={chips.length} onMove={move} onDragStart={v=>drag.current=v} onDrop={to=>{if(drag.current!=null)move(drag.current,to);drag.current=null;}} onRemove={()=>remove(selectionKey(c))}/>)}
      </section>
    </div>
    {error&&!/tên|Tên/.test(error)&&<div className="saved-error" role="alert"><InlineFeedback variant="error" title="Không thể lưu chế độ xem">{error}</InlineFeedback></div>}
    <DialogFooter variant="end" className="saved-footer"><Button variant="outline-neutral" onClick={close}>Hủy</Button>{edit&&<Button variant="outline-brand" onClick={()=>save(true)}>Lưu thành chế độ xem mới</Button>}<Button onClick={()=>save()}>{edit?'Lưu thay đổi':'Tạo chế độ xem'}</Button></DialogFooter>
    {discard&&<Dialog size="sm" title="Hủy thay đổi?" className="contract-confirm-dialog" onClose={()=>setDiscard(false)}><p className="contract-form-context">Thay đổi chưa được lưu.</p><DialogFooter variant="destructive"><Button variant="outline-neutral" onClick={()=>setDiscard(false)}>Tiếp tục chỉnh sửa</Button><Button variant="danger" onClick={onClose}>Hủy thay đổi</Button></DialogFooter></Dialog>}
  </Dialog>;
}

export function SavedViewManager({views,active,scopeName,onSelect,onCreate,onEdit,onDuplicate,onDelete,onMove}){
  const [open,setOpen]=useState(false),[menu,setMenu]=useState(null),[target,setTarget]=useState(null);
  const trigger=useRef(null),create=useRef(null),menuTrigger=useRef(null),menuPanel=useRef(null),drag=useRef(null);
  const close=()=>{setOpen(false);setMenu(null);};
  const select=id=>{onSelect(id);close();};
  const action=fn=>{menuTrigger.current?.focus();setMenu(null);fn();};
  useLayoutEffect(()=>{
    if(!menu)return;
    const anchor=menuTrigger.current,panel=menuPanel.current;
    const scroll=anchor?.closest('.gk-drawer__scroll');
    if(!anchor||!panel||!scroll)return;
    const position=()=>{
      const r=anchor.getBoundingClientRect(),bounds=scroll.getBoundingClientRect();
      if(r.bottom<=bounds.top||r.top>=bounds.bottom){setMenu(null);return;}
      const gap=4,edge=8;
      panel.style.maxWidth=Math.max(0,bounds.width-2*edge)+'px';
      const height=panel.scrollHeight+2,below=bounds.bottom-r.bottom-gap-edge,above=r.top-bounds.top-gap-edge;
      const upward=below<height&&above>below;
      panel.style.maxHeight=Math.max(0,upward?above:below)+'px';
      panel.style.left=Math.max(bounds.left+edge,Math.min(r.right-panel.offsetWidth,bounds.right-panel.offsetWidth-edge))+'px';
      panel.style.top=(upward?r.top-gap-panel.offsetHeight:r.bottom+gap)+'px';
    };
    const outside=e=>{if(!panel.contains(e.target)&&!anchor.contains(e.target))setMenu(null);};
    position();
    scroll.addEventListener('scroll',position,{passive:true});
    window.addEventListener('resize',position);
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    return()=>{scroll.removeEventListener('scroll',position);window.removeEventListener('resize',position);document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside);};
  },[menu]);

  return <div className="saved-view-manager">
    <TextAction ref={trigger} size="xs" appearance="plain" className="rooms-link saved-manager-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>Quản lý chế độ xem <SlidersHorizontalIcon aria-hidden="true"/></TextAction>
    {open&&<Drawer title="Quản lý chế độ xem" className="saved-manager-drawer" returnFocusRef={trigger} onClose={close} headerDetails={<p className="contract-form-context">Áp dụng cho: {scopeName}</p>}>
      <DrawerBody><div className="saved-manager-content" onKeyDown={e=>{if(e.key==='Escape'&&menu){e.preventDefault();e.stopPropagation();setMenu(null);menuTrigger.current?.focus();}}}>
        <Button ref={create} fullWidth variant="outline-brand" leadingIcon={<PlusIcon/>} onClick={onCreate}>Tạo chế độ xem mới</Button>
        <section className="saved-manager-section" aria-label="Mặc định"><div className="saved-manager-label"><h3>Mặc định</h3></div>{defaultViews.map((v,i)=><ListChoice key={v} className="saved-manager-select" selectionTone="neutral" selected={active===v} showCheck={false} description={defaultNotes[i]} trailing={<LockSimpleIcon size={16} aria-label="Chế độ xem mặc định"/>} onClick={()=>select(v)}>{v}</ListChoice>)}</section>
        <section className="saved-manager-section" aria-label="Tùy chỉnh"><div className="saved-manager-label"><h3>Tùy chỉnh</h3><span>{views.length} chế độ xem</span></div>{!views.length&&<p className="contract-hint">Chưa có chế độ xem tùy chỉnh.</p>}{views.map((v,i)=><div key={v.id} className="saved-manager-row" data-menu-open={menu===v.id} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(drag.current!=null)onMove(drag.current,i);drag.current=null;}}>
          <div className="saved-manager-line"><DragHandle label={v.name} index={i} count={views.length} onMove={onMove} onDragStart={x=>drag.current=x}/><ListChoice className="saved-manager-select" selectionTone="neutral" selected={active===v.id} showCheck={false} description={v.chips.map(viewChipText).join(', ')} onClick={()=>select(v.id)}>{v.name}</ListChoice><Button size="xs" iconOnly variant="outline-neutral" aria-label={'Thao tác '+v.name} aria-expanded={menu===v.id} onClick={e=>{menuTrigger.current=e.currentTarget;setMenu(menu===v.id?null:v.id);}}><DotsThreeIcon weight="bold"/></Button></div>
          {menu===v.id&&<List variant="floating" ref={menuPanel} className="saved-row-menu" label={'Thao tác '+v.name}><ListChoice variant="action" leading={<ArrowUpIcon/>} disabled={i===0} onClick={()=>action(()=>onMove(i,i-1))}>Di chuyển lên</ListChoice><ListChoice variant="action" leading={<ArrowDownIcon/>} disabled={i===views.length-1} onClick={()=>action(()=>onMove(i,i+1))}>Di chuyển xuống</ListChoice><ListChoice variant="action" leading={<PencilSimpleIcon/>} onClick={()=>action(()=>onEdit(v))}>Chỉnh sửa</ListChoice><ListChoice variant="action" leading={<CopyIcon/>} onClick={()=>action(()=>onDuplicate(v))}>Nhân bản</ListChoice><ListChoice variant="action" tone="danger" leading={<TrashIcon/>} onClick={()=>action(()=>setTarget(v))}>Xóa chế độ xem</ListChoice></List>}
        </div>)}</section>
      </div></DrawerBody>
      {target&&<Dialog size="sm" title="Xóa chế độ xem" className="contract-confirm-dialog" onClose={()=>setTarget(null)}><p>Bạn có chắc chắn muốn xóa <strong>{target.name}</strong>? Dữ liệu phòng và hợp đồng không bị ảnh hưởng.</p><DialogFooter variant="destructive"><Button variant="outline-neutral" onClick={()=>setTarget(null)}>Hủy</Button><Button variant="danger" onClick={()=>{onDelete(target.id);setTarget(null);requestAnimationFrame(()=>create.current?.focus());}}>Xóa chế độ xem</Button></DialogFooter></Dialog>}
    </Drawer>}
  </div>;
}
