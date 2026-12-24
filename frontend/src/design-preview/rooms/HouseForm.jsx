import {utilityMethodLabels,utilityUnits} from '../../components/ui/utilityPresentation.js';
import {useRef,useState} from 'react';
import {Dialog, DialogBody,DialogFooter} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {InlineFeedback} from '../../components/ui/Feedback';
import './RoomForm.css';
import './HouseForm.css';

const priceFields=[['electricity',utilityMethodLabels.meter,utilityUnits.electric],['waterMeter',utilityMethodLabels.meter,utilityUnits.waterMeter],['waterMonthly',utilityMethodLabels.perPerson,utilityUnits.waterFixed]];
const parsePrice=raw=>raw.trim()===''?null:Number(raw.trim().replace(',','.'));
const validPrice=raw=>raw.trim()===''||/^\d{1,10}(?:[.,]\d{1,2})?$/.test(raw.trim());
const formText=value=>value==null?'':String(value);
export default function HouseForm({mode='add',house,onClose,onSave}){
  const edit=mode==='edit',duplicate=mode==='duplicate';
  const title=edit?'Chỉnh sửa nhà':duplicate?'Nhân bản nhà':'Thêm nhà trọ mới';
  const action=edit?'Lưu thay đổi':duplicate?'Nhân bản nhà':'Thêm nhà trọ';
  const [form,setForm]=useState(()=>({name:house?(duplicate?house.name.slice(0,95)+'_copy':house.name):'',address:house?.address??'',electricity:formText(house?.rates?.electricity),waterMeter:formText(house?.rates?.waterMeter),waterMonthly:formText(house?.rates?.waterMonthly)}));
  const [errors,setErrors]=useState({}),[saving,setSaving]=useState(false),[message,setMessage]=useState('');
  const ref=useRef(null),busy=useRef(false);
  const change=(key,value)=>{setForm(old=>({...old,[key]:value}));setErrors(old=>({...old,[key]:undefined}));setMessage('');};
  const close=()=>{if(!busy.current)onClose();};
  async function submit(e){
    e.preventDefault();if(busy.current)return;
    const validation={};
    if(!form.name.trim())validation.name='Vui lòng nhập tên nhà trọ.';
    else if(form.name.trim().length>100)validation.name='Tên nhà trọ không được vượt quá 100 ký tự.';
    for(const [key] of priceFields)if(!validPrice(form[key]))validation[key]='Nhập số không âm, tối đa 10 chữ số nguyên và 2 chữ số thập phân.';
    setErrors(validation);
    if(Object.keys(validation).length){requestAnimationFrame(()=>ref.current?.elements.namedItem(Object.keys(validation)[0])?.focus());return;}
    busy.current=true;setSaving(true);
    try{await onSave({name:form.name.trim(),address:form.address.trim(),rates:{electricity:parsePrice(form.electricity),waterMeter:parsePrice(form.waterMeter),waterMonthly:parsePrice(form.waterMonthly),allocation:house?.rates?.allocation??'Theo mức tiêu thụ'}});}
    catch(err){setMessage(err?.message||'Không thể lưu nhà trọ. Vui lòng thử lại.');}
    finally{setSaving(false);busy.current=false;}
  }
  return <Dialog size="md" layout="form" title={title} className="room-form-dialog house-form-dialog" onClose={close} closeSize="md">
    <form ref={ref} className="room-form" onSubmit={submit} noValidate aria-busy={saving}>
      <DialogBody className="room-form-scroll">
        {duplicate&&<InlineFeedback title="Sao chép thông tin nhà"><p>Chỉ sao chép thông tin và đơn giá mặc định; không sao chép phòng, khách thuê, hợp đồng hoặc hóa đơn.</p></InlineFeedback>}
        <Input label="Tên nhà trọ" name="name" placeholder="Ví dụ: Nhà Phạm Văn Xảo" required maxLength={100} value={form.name} onChange={e=>change('name',e.target.value)} error={errors.name} disabled={saving}/>
        <Input label="Địa chỉ (tùy chọn)" name="address" placeholder="Ví dụ: 15 Phạm Văn Xảo" value={form.address} onChange={e=>change('address',e.target.value)} disabled={saving}/>
        <section className="house-form-section">
          <h3>Đơn giá mặc định (tùy chọn)</h3>
          {[['Điện',priceFields.slice(0,1)],['Nước',priceFields.slice(1)]].map(([group,fields])=><fieldset key={group} className="house-utility-group"><legend>{group}</legend>
            {fields.map(([key,label,unit])=><Input key={key} label={label} aria-label={group+' · '+label} name={key} inputMode="decimal" placeholder="Chưa thiết lập" suffix={unit} value={form[key]} onChange={e=>change(key,e.target.value)} error={errors[key]} disabled={saving}/>)}
            {group==='Điện'&&<p>{utilityMethodLabels.split}: theo mức tiêu thụ, không cần nhập đơn giá.</p>}
          </fieldset>)}
          <p>Mức giá chỉ dùng để gợi ý, không thay đổi giá phòng hay hóa đơn cũ.</p>
        </section>
        {message&&<div role="alert"><InlineFeedback title="Không thể lưu nhà" variant="error">{message}</InlineFeedback></div>}
      </DialogBody>
      <DialogFooter variant="split" className="room-form-footer"><Button variant="outline-neutral" fullWidth onClick={close} disabled={saving}>Hủy</Button><Button type="submit" fullWidth loading={saving} reserveLoadingSpace>{action}</Button></DialogFooter>
    </form>
  </Dialog>;
}

export function HouseDeleteDialog({house,onClose,onDelete}){
  // Keep the selected target stable even after returning the page to all houses.
  const [target]=useState(house);
  const [deleted,setDeleted]=useState(false);
  const [error,setError]=useState('');
  if(!target)return null;
  const count=target.rooms.length;
  const blocked=count>0;
  const remove=()=>{
    if(blocked||deleted)return;
    try{onDelete(target.id);setDeleted(true);}
    catch(err){setError(err?.message||'Không thể xóa nhà trọ.');}
  };
  return <Dialog size="sm" layout="form" title={deleted?'Đã xóa nhà':blocked?'Không thể xóa nhà':'Xóa nhà'} className="room-form-dialog house-form-dialog" onClose={onClose} closeSize="md">
    <DialogBody className="room-form-scroll">
      {deleted?<InlineFeedback variant="success" title="Đã xóa nhà trọ"><p>{target.name} đã được xóa.</p></InlineFeedback>:blocked?
        <InlineFeedback variant="error" title={'Nhà còn '+count+' phòng'}><p>{target.name} vẫn còn phòng liên kết. Chỉ có thể xóa nhà khi không còn phòng nào.</p></InlineFeedback>:
        <><p className="house-delete-copy">Bạn có chắc chắn muốn xóa <strong>{target.name}</strong>?</p><InlineFeedback variant="warning" title="Không thể hoàn tác"><p>Thông tin nhà trọ và đơn giá mặc định của nhà này sẽ bị xóa.</p></InlineFeedback></>}
      {error&&<div role="alert"><InlineFeedback variant="error" title="Không thể xóa nhà">{error}</InlineFeedback></div>}
    </DialogBody>
    {deleted||blocked?<DialogFooter variant="single" className="room-form-footer house-delete-single"><Button fullWidth variant={deleted?"primary":"outline-neutral"} onClick={onClose}>Đóng</Button></DialogFooter>:
      <DialogFooter variant="destructive" className="room-form-footer"><Button fullWidth variant="outline-neutral" onClick={onClose}>Hủy</Button><Button fullWidth variant="danger" onClick={remove}>Xóa nhà</Button></DialogFooter>}
  </Dialog>;
}
