import {useId,useRef,useState,useLayoutEffect} from 'react';
import {PlusIcon,XIcon,DotsThreeIcon,DotsSixVerticalIcon,PencilSimpleIcon,CopyIcon,TrashIcon,MagnifyingGlassIcon,SlidersHorizontalIcon,LockSimpleIcon} from '@phosphor-icons/react';
import {Dialog,DialogFooter} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {Checkbox} from '../../components/ui/Checkbox';
import {SelectableList} from '../../components/ui/List';
import {InlineFeedback} from '../../components/ui/Feedback';
import {defaultViews,viewGroups,viewStatuses,waterOptions,amenityExamples,dateFilter,typeFilter,selectionKey,viewChipText,setViewRange,validateView,moveItem,uniqueViewName} from './savedViews';
import './ContractForm.css';
import './SavedViewForms.css';

const defaultNotes=['Tất cả phòng','Phòng đang trống','Phòng có khách thuê','Hợp đồng sắp hết hạn'];
function DragHandle({label,index,count,onMove,onDragStart}){
  return <button className="saved-drag" type="button" draggable aria-label={'Sắp xếp '+label} title="Kéo thả hoặc dùng phím mũi tên lên/xuống" onDragStart={e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(index));onDragStart(index);}} onKeyDown={e=>{const to=e.key==='ArrowUp'?index-1:e.key==='ArrowDown'?index+1:null;if(to!=null){e.preventDefault();e.stopPropagation();if(to>=0&&to<count)onMove(index,to);}}}><DotsSixVerticalIcon size={20} aria-hidden="true"/></button>;
}
export function SavedViewEditor({mode,view,scope,scopeName,views,initialChips=[],availableTags,onSave,onClose}){
  const [name,setName]=useState(view?.name??''),[chips,setChips]=useState(view?.chips??initialChips),[group,setGroup]=useState(viewGroups[0]),[search,setSearch]=useState(''),[areaDraft,setAreaDraft]=useState({}),[error,setError]=useState(''),[discard,setDiscard]=useState(false);
  const drag=useRef(null),nameRef=useRef(null),id=useId();
  const edit=mode==='edit',originalName=view?.name??'',originalChips=view?.chips??initialChips;
  const dirty=name!==originalName||JSON.stringify(chips)!==JSON.stringify(originalChips);
  const close=()=>dirty?setDiscard(true):onClose();
  const update=arr=>{setChips(arr);setError('');};
  const remove=key=>{if(key==='Diện tích')setAreaDraft({});update(chips.filter(c=>selectionKey(c)!==key));};
  const toggle=option=>update(chips.includes(option)?chips.filter(x=>x!==option):[...chips,option]);
  const options=group==='Tình trạng phòng'?viewStatuses:group==='Tiền nước'?waterOptions:group==='Tiện ích'?[...new Set([...amenityExamples,...availableTags])]:null;
  const rendered=options?.filter(x=>group!=='Tiện ích'||x.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi').trim()))??[];
  const checked=rendered.filter(x=>chips.includes(x)).length;
  const range=chips.find(c=>typeof c==='object'&&c.label===group)??{};
  const rangeError=range.min!=null&&range.max!=null&&range.min>range.max?'Giá trị Từ không được lớn hơn Đến.':'';
  const setRange=(key,raw)=>{if(group==='Diện tích'&&!/^\d*(?:[.,]\d*)?$/.test(raw))return;if(group==='Diện tích')setAreaDraft(old=>({...old,[key]:raw}));const value=group===dateFilter?(raw||null):raw===''?null:Number(group==='Giá thuê'?raw.replace(/[^0-9]/g,''):raw.replace(',','.'));if(value!==null&&typeof value==='number'&&!Number.isFinite(value))return;update(setViewRange(chips,group,key==='min'?value:range.min??null,key==='max'?value:range.max??null));};
  const move=(a,b)=>update(moveItem(chips,a,b));
  function save(asNew=false){
    const finalName=asNew&&name.trim()?uniqueViewName(name,views,scope):name.trim();
    const msg=validateView(finalName,chips,views,scope,edit&&!asNew?view.id:undefined);
    if(msg){setError(msg);if(msg.includes('tên')||msg.includes('Tên'))nameRef.current?.focus();return;}
    onSave({id:edit&&!asNew?view.id:undefined,name:finalName,houseId:scope,chips});
  }
  return <Dialog title={edit?'Chỉnh sửa chế độ xem':'Tạo chế độ xem'} className="contract-form-dialog saved-view-editor" closeSize="md" onClose={close} headerDetails={<p className="contract-form-context">Áp dụng cho: {scopeName}</p>}>
    <div className="saved-view-name"><Input ref={nameRef} label="Tên chế độ xem" required value={name} onChange={e=>{setName(e.target.value);setError('');}} placeholder="Ví dụ: Phòng tiêu chuẩn" error={error&&/tên|Tên/.test(error)?error:undefined}/></div>
    <div className="saved-view-columns">
      <div className="saved-category"><SelectableList items={viewGroups.map(v=>({value:v,label:v}))} value={group} onChange={v=>{setGroup(v);setSearch('');}} label="Nhóm điều kiện" controls={id+'-filter'}/></div>
      <section id={id+'-filter'} className="saved-filter" aria-label={group}>
        {group==='Tiện ích'&&<Input type="search" label="Tìm tiện ích" placeholder="Tìm kiếm" value={search} onChange={e=>setSearch(e.target.value)} trailingIcon={<MagnifyingGlassIcon/>}/>}
        {options?<><div className="saved-filter-title"><Checkbox checked={rendered.length>0&&checked===rendered.length} indeterminate={checked>0&&checked<rendered.length} disabled={!rendered.length} onChange={()=>update(checked===rendered.length?chips.filter(c=>!rendered.includes(c)):[...new Set([...chips,...rendered])])}>{group}</Checkbox></div>
          <div className="saved-options">{rendered.map(v=><Checkbox key={v} checked={chips.includes(v)} onChange={()=>toggle(v)}>{v}</Checkbox>)}{!rendered.length&&<p className="contract-hint">Không tìm thấy tiện ích.</p>}</div></>:<>
          <h3 className="saved-filter-title">{group==='Giá thuê'?'Giá thuê (theo tháng)':group}</h3>
          {group===dateFilter?<>{['min','max'].map((key,i)=><div className="gk-input saved-date" key={key}><label className="gk-input__label" htmlFor={id+key}>{i?'Đến ngày':'Từ ngày'}</label><input id={id+key} type="date" value={range[key]??''} onChange={e=>setRange(key,e.target.value)}/></div>)}</>:['min','max'].map((key,i)=><Input key={key} label={i?'Đến':'Từ'} inputMode={group==='Diện tích'?'decimal':'numeric'} value={group==='Diện tích'&&Object.hasOwn(areaDraft,key)?areaDraft[key]:range[key]==null?'':(group==='Giá thuê'?new Intl.NumberFormat('vi-VN').format(range[key]):String(range[key]))} onChange={e=>setRange(key,e.target.value)} placeholder={group==='Giá thuê'?'Nhập giá':'Nhập diện tích'} suffix={group==='Giá thuê'?'₫':'m²'}/>)}
          {rangeError&&<p role="alert" className="gk-input__error">{rangeError}</p>}
        </>}
      </section>
      <section className="saved-selections" aria-label="Điều kiện đã chọn">
        <div className="saved-selection-head"><h3>{chips.length} lựa chọn</h3><button type="button" className="rooms-link" disabled={!chips.length} onClick={()=>{setAreaDraft({});update([]);}}>Xóa tất cả</button></div>
        {!chips.length?<p className="contract-hint">Chưa có điều kiện. Chọn bộ lọc ở bên cạnh.</p>:chips.map((c,i)=><div className="saved-choice" key={selectionKey(c)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(drag.current!=null)move(drag.current,i);drag.current=null;}}>
          <DragHandle label={viewChipText(c)} index={i} count={chips.length} onMove={move} onDragStart={v=>drag.current=v}/><span>{viewChipText(c)}</span><Button size="xs" iconOnly variant="outline-neutral" aria-label={'Bỏ '+viewChipText(c)} onClick={()=>remove(selectionKey(c))}><XIcon/></Button></div>)}
      </section>
    </div>
    {error&&!/tên|Tên/.test(error)&&<div className="saved-error" role="alert"><InlineFeedback variant="error" title="Không thể lưu chế độ xem">{error}</InlineFeedback></div>}
    <div className="saved-footer"><Button variant="outline-neutral" onClick={close}>Hủy</Button>{edit&&<Button variant="outline-brand" onClick={()=>save(true)}>Lưu thành chế độ xem mới</Button>}<Button onClick={()=>save()}>{edit?'Lưu thay đổi':'Tạo chế độ xem'}</Button></div>
    {discard&&<Dialog title="Hủy thay đổi?" className="contract-confirm-dialog" onClose={()=>setDiscard(false)}><p className="contract-form-context">Thay đổi chưa được lưu.</p><DialogFooter><Button variant="outline-neutral" onClick={()=>setDiscard(false)}>Tiếp tục chỉnh sửa</Button><Button variant="danger" onClick={onClose}>Hủy thay đổi</Button></DialogFooter></Dialog>}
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
    const scroll=anchor?.closest('.gk-dialog__body');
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
    <button ref={trigger} type="button" className="rooms-link saved-manager-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>Quản lý chế độ xem <SlidersHorizontalIcon size={16} aria-hidden="true"/></button>
    {open&&<Dialog title="Quản lý chế độ xem" className="saved-manager-drawer" closeSize="md" returnFocusRef={trigger} onClose={close} headerDetails={<p className="contract-form-context">Áp dụng cho: {scopeName}</p>}>
      <div className="saved-manager-content" onKeyDown={e=>{if(e.key==='Escape'&&menu){e.preventDefault();e.stopPropagation();setMenu(null);menuTrigger.current?.focus();}}}>
        <Button ref={create} fullWidth variant="outline-brand" leadingIcon={<PlusIcon/>} onClick={onCreate}>Tạo chế độ xem mới</Button>
        <section className="saved-manager-section" aria-label="Mặc định"><div className="saved-manager-label"><span>MẶC ĐỊNH</span></div>{defaultViews.map((v,i)=><button type="button" key={v} className="saved-manager-select saved-manager-default" aria-pressed={active===v} onClick={()=>select(v)}><strong>{v}</strong><small>{defaultNotes[i]}</small><LockSimpleIcon size={16} aria-label="Chế độ xem mặc định"/></button>)}</section>
        <section className="saved-manager-section" aria-label="Tùy chỉnh"><div className="saved-manager-label"><span>TÙY CHỈNH</span><span>{views.length} chế độ xem</span></div>{!views.length&&<p className="contract-hint">Chưa có chế độ xem tùy chỉnh.</p>}{views.map((v,i)=><div key={v.id} className="saved-manager-row" data-menu-open={menu===v.id} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(drag.current!=null)onMove(drag.current,i);drag.current=null;}}>
          <div className="saved-manager-line"><DragHandle label={v.name} index={i} count={views.length} onMove={onMove} onDragStart={x=>drag.current=x}/><button type="button" className="saved-manager-select" aria-pressed={active===v.id} onClick={()=>select(v.id)}><strong>{v.name}</strong><small>{v.chips.map(viewChipText).join(', ')}</small></button><Button size="xs" iconOnly variant="outline-neutral" aria-label={'Thao tác '+v.name} aria-expanded={menu===v.id} onClick={e=>{menuTrigger.current=e.currentTarget;setMenu(menu===v.id?null:v.id);}}><DotsThreeIcon weight="bold"/></Button></div>
          {menu===v.id&&<div ref={menuPanel} className="saved-row-menu" role="group" aria-label={'Thao tác '+v.name}><button type="button" onClick={()=>action(()=>onEdit(v))}><PencilSimpleIcon size={18}/>Chỉnh sửa</button><button type="button" onClick={()=>action(()=>onDuplicate(v))}><CopyIcon size={18}/>Nhân bản</button><button type="button" data-danger onClick={()=>action(()=>setTarget(v))}><TrashIcon size={18}/>Xóa chế độ xem</button></div>}
        </div>)}</section>
      </div>
      {target&&<Dialog title="Xóa chế độ xem" className="contract-confirm-dialog" onClose={()=>setTarget(null)}><p>Bạn có chắc chắn muốn xóa <strong>{target.name}</strong>? Dữ liệu phòng và hợp đồng không bị ảnh hưởng.</p><DialogFooter><Button variant="outline-neutral" onClick={()=>setTarget(null)}>Hủy</Button><Button variant="danger" onClick={()=>{onDelete(target.id);setTarget(null);requestAnimationFrame(()=>create.current?.focus());}}>Xóa chế độ xem</Button></DialogFooter></Dialog>}
    </Dialog>}
  </div>;
}
