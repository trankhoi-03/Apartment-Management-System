import {useId, useRef, useState} from 'react';
import {PlusIcon} from '@phosphor-icons/react';
import {Dialog} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {Select} from '../../components/ui/Select';
import {Checkbox} from '../../components/ui/Checkbox';
import {Chip} from '../../components/ui/Chip';
import {InlineFeedback} from '../../components/ui/Feedback';
import './RoomForm.css';

// The mock room's rental price is separate from its cost. Match the drawer's
// existing example data until a real cost has been entered in this review.
export const roomCost = room => room?.cost ?? (room?.price == null ? null : Math.max(0,room.price-1000000));
const digits = value => String(value??'').replace(/\D/g,'');
const formatNumber = value => String(value??'').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const tagKey = value => value.toLocaleLowerCase('vi');
export function addRoomTags(selected, input, available){
  const next=[...selected];
  for(const raw of input.split(',')){
    const trimmed=raw.trim();
    if(!trimmed)continue;
    const match=available.find(t=>tagKey(t)===tagKey(trimmed));
    const tag=match??(trimmed.charAt(0).toLocaleUpperCase('vi')+trimmed.slice(1));
    if(!next.some(t=>tagKey(t)===tagKey(tag)))next.push(tag);
  }
  return next;
}

export default function RoomForm({mode='add',room,houseId,houses=[],availableTags=[],onClose,onSave,returnFocusRef}){
  const edit=mode==='edit', duplicate=mode==='duplicate';
  const [form,setForm]=useState(()=>({
    houseId:houseId&&houseId!=='all'?houseId:houses[0]?.id??'',
    name:room?(duplicate?room.name+'_copy':room.name):'',
    cost:digits(roomCost(room)),area:digits(room?.area),
    water:room?room.water==='Nước đồng hồ':true,
    amenities:[...(room?.amenities??[])],
  }));
  const [tag,setTag]=useState(''),[errors,setErrors]=useState({}),[saving,setSaving]=useState(false),[serverError,setServerError]=useState('');
  const [showTags,setShowTags]=useState(false),[tagStatus,setTagStatus]=useState('');
  const formRef=useRef(null),tagRef=useRef(null),busy=useRef(false);
  const tagsId=useId();
  const title=edit?'Sửa phòng '+room.name:duplicate?'Nhân bản phòng':'Thêm phòng mới';
  const change=(key,value)=>{setForm(old=>({...old,[key]:value}));setErrors(old=>({...old,[key]:undefined,...(key==='houseId'?{name:undefined}:{})}));setServerError('');};
  const suggested=availableTags.filter(t=>!form.amenities.some(a=>tagKey(a)===tagKey(t))&&tagKey(t).includes(tagKey(tag.trim())));
  function commitTag(value=tag){
    if(!value.trim())return;
    const next=addRoomTags(form.amenities,value,availableTags);
    const added=next.slice(form.amenities.length);
    setTagStatus(added.length?'Đã thêm '+added.join(', '):'Đặc điểm đã được chọn.');
    setForm(old=>({...old,amenities:addRoomTags(old.amenities,value,availableTags)}));
    setTag('');
  }
  const close=()=>{if(!busy.current)onClose();};
  async function submit(event){
    event.preventDefault();
    if(busy.current)return;
    const next={...form,name:form.name.trim(),amenities:addRoomTags(form.amenities,tag,availableTags)};
    const validation={};
    const house=houses.find(h=>h.id===next.houseId);
    if(!house)validation.houseId='Vui lòng chọn nhà trọ.';
    if(!next.name)validation.name='Vui lòng nhập số phòng.';
    else if(next.name.length>20)validation.name='Số phòng không được vượt quá 20 ký tự.';
    else if(house?.rooms.some(r=>r.name===next.name&&(!edit||r.id!==room.id)))validation.name='Số phòng đã tồn tại trong nhà trọ này. Hãy nhập số phòng khác.';
    if(next.cost==='')validation.cost='Vui lòng nhập giá vốn.';
    else if(!Number.isFinite(Number(next.cost)))validation.cost='Nhập giá vốn bằng số hợp lệ.';
    if(next.area==='')validation.area='Vui lòng nhập diện tích.';
    else if(!Number.isFinite(Number(next.area)))validation.area='Nhập diện tích bằng số hợp lệ.';
    setErrors(validation);
    if(Object.keys(validation).length){
      requestAnimationFrame(()=>formRef.current?.elements.namedItem(Object.keys(validation)[0])?.focus());
      return;
    }
    busy.current=true;setSaving(true);setServerError('');
    try{await onSave({mode,room,houseId:next.houseId,name:next.name,cost:Number(next.cost),area:Number(next.area),water:next.water?'Nước đồng hồ':'Nước cố định',amenities:next.amenities});}
    catch(error){setServerError(error?.message||'Không thể lưu phòng. Vui lòng thử lại.');}
    finally{busy.current=false;setSaving(false);}
  }
  return <Dialog title={title} className="room-form-dialog" onClose={close} returnFocusRef={returnFocusRef} closeSize="md">
    <form className="room-form" ref={formRef} onSubmit={submit} noValidate aria-busy={saving}>
      <div className="room-form-scroll">
        <Select label="Thuộc nhà trọ" name="houseId" options={houses.map(h=>({value:h.id,label:h.name}))} placeholder="Chọn nhà trọ" value={form.houseId} onChange={e=>change('houseId',e.target.value)} required error={errors.houseId} disabled={saving}/>
        <Input label="Số phòng" name="name" value={form.name} placeholder="Ví dụ: P.101" onChange={e=>change('name',e.target.value)} required error={errors.name} disabled={saving}/>
        <div className="room-form-pair">
          <Input label="Giá vốn / tháng" name="cost" inputMode="numeric" value={formatNumber(form.cost)} suffix="₫" placeholder="0" required onChange={e=>change('cost',digits(e.target.value))} error={errors.cost} disabled={saving}/>
          <Input label="Diện tích" name="area" inputMode="numeric" value={formatNumber(form.area)} suffix="m²" placeholder="0" required onChange={e=>change('area',digits(e.target.value))} error={errors.area} disabled={saving}/>
        </div>
        <div className="room-form-section">
          <Checkbox checked={form.water} disabled={saving} name="water" onChange={e=>change('water',e.target.checked)}>Phòng có đồng hồ nước riêng</Checkbox>
        </div>
        <div className="room-form-tags" ref={tagRef} onBlur={event=>{
          if(!event.currentTarget.contains(event.relatedTarget)&&tag.trim())commitTag();
        }}>
          <Input label="Đặc điểm & nội thất" name="tag" value={tag} disabled={saving}
            placeholder="Ví dụ: Máy lạnh, Bàn"
            helperText="Nhấn Enter, dấu phẩy hoặc nút + để thêm."
            onChange={e=>{const value=e.target.value;if(value.includes(','))commitTag(value);else {setTag(value);if(value.trim())setShowTags(true);}}}
            onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();commitTag();}}}
            trailingAction={{label:'Thêm đặc điểm',icon:<PlusIcon/>,onClick:()=>commitTag()}}/>
          {form.amenities.length>0&&<div className="room-form-chips" aria-label="Đặc điểm đã chọn">{form.amenities.map(t=><Chip key={t} variant="primary" disabled={saving} aria-label={'Xóa '+t} onRemove={()=>{change('amenities',form.amenities.filter(a=>a!==t));setTagStatus('Đã xóa '+t);tagRef.current?.querySelector('input')?.focus();}}>{t}</Chip>)}</div>}
          <span className="rooms-sr-only" role="status" aria-atomic="true">{tagStatus}</span>
          <Button variant="outline-neutral" size="sm" className="room-form-suggestions-toggle" onClick={()=>setShowTags(v=>!v)} aria-expanded={showTags} aria-controls={tagsId} disabled={saving}>{showTags?'Thu gọn gợi ý':'Xem nội thất có sẵn'}</Button>
          <div id={tagsId} hidden={!showTags}>
            <div className="room-form-chips">
              {suggested.map(t=><Chip key={t} variant="neutral-outline" disabled={saving} aria-label={t+', thêm đặc điểm'} onClick={()=>{commitTag(t);tagRef.current?.querySelector('input')?.focus();}}>{t}</Chip>)}
              {!suggested.length&&<span className="room-form-tag-empty">Không có gợi ý phù hợp. Có thể nhập đặc điểm mới.</span>}
            </div>
          </div>
        </div>
        {serverError&&<div role="alert"><InlineFeedback title="Không thể lưu phòng" variant="error">{serverError}</InlineFeedback></div>}
      </div>
      <div className="room-form-footer">
        <Button variant="outline-neutral" fullWidth onClick={close} disabled={saving}>Hủy</Button>
        <Button type="submit" fullWidth loading={saving} reserveLoadingSpace>{edit?'Lưu thay đổi':duplicate?'Nhân bản phòng':'Thêm phòng'}</Button>
      </div>
    </form>
  </Dialog>;
}
