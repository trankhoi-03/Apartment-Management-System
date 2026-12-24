import {roomUtilityDefaults} from './utilityRules.js';
import {utilityMethodLabels} from '../../components/ui/utilityPresentation.js';
import {useId, useRef, useState} from 'react';
import {PlusIcon} from '@phosphor-icons/react';
import {Dialog, DialogBody,DialogFooter} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {Select} from '../../components/ui/Select';
import {Chip} from '../../components/ui/Chip';
import {InlineFeedback} from '../../components/ui/Feedback';
import {floorOptions,unknown,normalize} from './filterSchema';
import {parseRoomArea,roomTypeChoices} from './roomsModel.js';
import './RoomForm.css';

// Legacy room cost field stores the advertised monthly rent; contract rent is a separate snapshot.
export const roomCost = room => room?.cost ?? null;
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
  const activeContract=edit&&room?.status!=='Trống',utility=roomUtilityDefaults(room);
  const [form,setForm]=useState(()=>({
    houseId:houseId&&houseId!=='all'?houseId:houses[0]?.id??'',
    name:room?(duplicate?room.name+'_copy':room.name):'',
    floor:room?.floor??'',type:room?.type??'',
    cost:digits(roomCost(room)),area:String(room?.area??''),
    electric:utility.electric,water:utility.water==='Nước đồng hồ',
    amenities:[...(room?.amenities??[])],
  }));
  const [newFloor,setNewFloor]=useState(''),[addingFloor,setAddingFloor]=useState(false);
  const [tag,setTag]=useState(''),[errors,setErrors]=useState({}),[saving,setSaving]=useState(false),[serverError,setServerError]=useState('');
  const [showTags,setShowTags]=useState(false),[tagStatus,setTagStatus]=useState('');
  const formRef=useRef(null),tagRef=useRef(null),busy=useRef(false);
  const tagsId=useId(),utilityHintId=useId();
  const title=edit?'Sửa phòng '+room.name:duplicate?'Nhân bản phòng':'Thêm phòng mới';
  const change=(key,value)=>{if(key==='houseId'){setAddingFloor(false);setNewFloor('');}setForm(old=>({...old,[key]:value,...(key==='houseId'?{floor:''}:{})}));setErrors(old=>({...old,[key]:undefined,...(key==='houseId'?{name:undefined}:{})}));setServerError('');};
  const floors=floorOptions(houses.filter(h=>h.id===form.houseId)).filter(f=>f!==unknown);
  const floorChoices=[...new Set([...floors,...(form.floor?[form.floor]:[])])];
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
    const rawFloor=addingFloor?newFloor.trim():next.floor.trim();
    if(addingFloor&&!rawFloor)validation.floor='Vui lòng nhập tên tầng.';
    else if(rawFloor.length>40||normalize(rawFloor)===normalize(unknown))validation.floor='Nhập tên tầng hợp lệ (tối đa 40 ký tự).';
    const floor=floors.find(f=>normalize(f)===normalize(rawFloor))??rawFloor;
    const house=houses.find(h=>h.id===next.houseId);
    if(!house)validation.houseId='Vui lòng chọn nhà trọ.';
    if(!next.name)validation.name='Vui lòng nhập số phòng.';
    else if(next.name.length>20)validation.name='Số phòng không được vượt quá 20 ký tự.';
    else if(house?.rooms.some(r=>r.name===next.name&&(!edit||r.id!==room.id)))validation.name='Số phòng đã tồn tại trong nhà trọ này. Hãy nhập số phòng khác.';
    if(next.cost==='')validation.cost='Vui lòng nhập giá thuê.';
    else if(!Number.isFinite(Number(next.cost)))validation.cost='Nhập giá thuê bằng số hợp lệ.';
    if(next.area==='')validation.area='Vui lòng nhập diện tích.';
    else if(parseRoomArea(next.area)===null)validation.area='Nhập diện tích bằng số hợp lệ.';
    setErrors(validation);
    if(Object.keys(validation).length){
      requestAnimationFrame(()=>formRef.current?.elements.namedItem(Object.keys(validation)[0])?.focus());
      return;
    }
    busy.current=true;setSaving(true);setServerError('');
    try{await onSave({mode,room,houseId:next.houseId,name:next.name,cost:Number(next.cost),area:parseRoomArea(next.area),type:next.type||null,electric:next.electric,water:next.water?'Nước đồng hồ':'Nước cố định',amenities:next.amenities,floor});}
    catch(error){setServerError(error?.message||'Không thể lưu phòng. Vui lòng thử lại.');}
    finally{busy.current=false;setSaving(false);}
  }
  return <Dialog size="md" layout="form" title={title} className="room-form-dialog" onClose={close} returnFocusRef={returnFocusRef} closeSize="md">
    <form className="room-form" ref={formRef} onSubmit={submit} noValidate aria-busy={saving}>
      <DialogBody className="room-form-scroll">
        <Select label="Thuộc nhà trọ" name="houseId" options={houses.map(h=>({value:h.id,label:h.name}))} placeholder="Chọn nhà trọ" value={form.houseId} onChange={e=>change('houseId',e.target.value)} required error={errors.houseId} disabled={saving}/>
        <Input label="Số phòng" name="name" value={form.name} placeholder="Ví dụ: P.101" onChange={e=>change('name',e.target.value)} required error={errors.name} disabled={saving}/>
        <div className="room-form-floor">
          <Select label="Tầng" name={addingFloor?'floorChoice':'floor'} value={addingFloor?'__new__':form.floor} options={[{value:'',label:'Chưa xác định'},...floorChoices.map(f=>({value:f,label:f})),{value:'__new__',label:'+ Thêm tầng mới'}]} disabled={saving} onChange={e=>{if(e.target.value==='__new__'){setAddingFloor(true);setNewFloor('');setErrors(old=>({...old,floor:undefined}));}else{setAddingFloor(false);change('floor',e.target.value);}}} error={!addingFloor?errors.floor:undefined}/>
          {addingFloor&&<Input label="Tên tầng mới" name="floor" value={newFloor} placeholder="Ví dụ: Tầng trệt" maxLength={40} onChange={e=>{setNewFloor(e.target.value);setErrors(old=>({...old,floor:undefined}));}} error={errors.floor} disabled={saving}/>}
        </div>
        <Select label="Loại phòng" name="type" value={form.type} options={[{value:'',label:'Chưa xác định'},...roomTypeChoices(houses).map(t=>({value:t,label:t}))]} onChange={e=>change('type',e.target.value)} disabled={saving}/>
        <div className="room-form-pair">
          <Input label="Giá thuê/tháng" name="cost" inputMode="numeric" value={formatNumber(form.cost)} suffix="₫" placeholder="0" required onChange={e=>change('cost',digits(e.target.value))} error={errors.cost} disabled={saving}/>
          <Input label="Diện tích" name="area" inputMode="decimal" value={form.area} suffix="m²" placeholder="0" required onChange={e=>{if(/^\d*(?:[.,]\d*)?$/.test(e.target.value))change('area',e.target.value);}} error={errors.area} disabled={saving}/>
        </div>
        <div className="room-form-section">
          <Select label="Phương thức tính tiền điện" name="electric" aria-describedby={activeContract?utilityHintId:undefined} value={form.electric} options={[{value:'fixed_price',label:utilityMethodLabels.meter},{value:'split_ratio',label:utilityMethodLabels.split}]} onChange={e=>change('electric',e.target.value)} disabled={saving}/>
          <Select label="Phương thức tính tiền nước" name="water" aria-describedby={activeContract?utilityHintId:undefined} value={form.water?'meter':'person'} options={[{value:'meter',label:utilityMethodLabels.meter},{value:'person',label:utilityMethodLabels.perPerson}]} onChange={e=>change('water',e.target.value==='meter')} disabled={saving} error={errors.water}/>
          {activeContract&&<p className="room-form-utility-hint" id={utilityHintId}>Phương thức mới chỉ áp dụng cho hợp đồng tiếp theo; hợp đồng hiện tại không thay đổi.</p>}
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
      </DialogBody>
      <DialogFooter variant="split" className="room-form-footer">
        <Button variant="outline-neutral" fullWidth onClick={close} disabled={saving}>Hủy</Button>
        <Button type="submit" fullWidth loading={saving} reserveLoadingSpace>{edit?'Lưu thay đổi':duplicate?'Nhân bản phòng':'Thêm phòng'}</Button>
      </DialogFooter>
    </form>
  </Dialog>;
}
