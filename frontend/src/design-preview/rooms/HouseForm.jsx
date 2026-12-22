import {useRef,useState} from 'react';
import {CheckIcon} from '@phosphor-icons/react';
import {Dialog} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {InlineFeedback} from '../../components/ui/Feedback';
import './RoomForm.css';
import './HouseForm.css';

// Existing house theme values are domain data, not semantic UI/status colors.
const colors=[['Đỏ','#EF4444'],['Cam','#F97316'],['Vàng cam','#F59E0B'],['Vàng','#EAB308'],['Xanh lá','#22C55E'],['Xanh ngọc','#14B8A6'],['Xanh cyan','#06B6D4'],['Xanh dương','#3B82F6'],['Chàm','#6366F1'],['Tím','#8B5CF6'],['Hồng tím','#D946EF'],['Hồng đỏ','#F43F5E'],['Xám','#64748B'],['Đen','#111827']];
const priceFields=[['electricity','Giá điện','₫/kWh'],['waterMeter','Giá nước đồng hồ','₫/m³'],['waterMonthly','Tiền nước cố định','₫/tháng']];
const parsePrice=raw=>raw.trim()===''?null:Number(raw.trim().replace(',','.'));
const validPrice=raw=>raw.trim()===''||/^\d{1,10}(?:[.,]\d{1,2})?$/.test(raw.trim());
export default function HouseForm({onClose,onSave}){
  const [form,setForm]=useState({name:'',address:'',electricity:'',waterMeter:'',waterMonthly:'',themeColor:'#3B82F6'});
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
    try{await onSave({name:form.name.trim(),address:form.address.trim(),themeColor:form.themeColor,rates:{electricity:parsePrice(form.electricity),waterMeter:parsePrice(form.waterMeter),waterMonthly:parsePrice(form.waterMonthly),allocation:'Theo mức tiêu thụ'}});}
    catch(err){setMessage(err?.message||'Không thể thêm nhà trọ. Vui lòng thử lại.');}
    finally{setSaving(false);busy.current=false;}
  }
  return <Dialog title="Thêm nhà trọ mới" className="room-form-dialog house-form-dialog" onClose={close} closeSize="md">
    <form ref={ref} className="room-form" onSubmit={submit} noValidate aria-busy={saving}>
      <div className="room-form-scroll">
        <Input label="Tên nhà trọ" name="name" placeholder="Ví dụ: Nhà Phạm Văn Xảo" required maxLength={100} value={form.name} onChange={e=>change('name',e.target.value)} error={errors.name} disabled={saving}/>
        <Input label="Địa chỉ (tùy chọn)" name="address" placeholder="Ví dụ: 15 Phạm Văn Xảo" value={form.address} onChange={e=>change('address',e.target.value)} disabled={saving}/>
        <section className="house-form-section">
          <h3>Đơn giá mặc định (tùy chọn)</h3>
          {priceFields.map(([key,label,unit])=><Input key={key} label={label} name={key} inputMode="decimal" placeholder="Chưa thiết lập" suffix={unit} value={form[key]} onChange={e=>change(key,e.target.value)} error={errors[key]} disabled={saving}/>)}
          <p>Mức giá chỉ dùng để gợi ý, không thay đổi giá phòng hay hóa đơn cũ.</p>
        </section>
        <fieldset className="house-form-section house-color-field" disabled={saving}>
          <legend>Màu chủ đề (tùy chọn)</legend>
          <div className="house-color-options">{colors.map(([label,color])=><label key={color} className="house-color-option">
            <input type="radio" name="themeColor" aria-label={label} value={color} checked={form.themeColor===color} onChange={()=>change('themeColor',color)}/>
            <span className="house-color-swatch" style={{backgroundColor:color}} aria-hidden="true">{form.themeColor===color&&<span className="house-color-check"><CheckIcon size={16} weight="bold"/></span>}</span>
          </label>)}</div>
          <p>Màu đã chọn: {colors.find(([,color])=>color===form.themeColor)?.[0]}</p>
        </fieldset>
        {message&&<div role="alert"><InlineFeedback title="Không thể thêm nhà" variant="error">{message}</InlineFeedback></div>}
      </div>
      <div className="room-form-footer"><Button variant="outline-neutral" fullWidth onClick={close} disabled={saving}>Hủy</Button><Button type="submit" fullWidth loading={saving} reserveLoadingSpace>Thêm nhà trọ</Button></div>
    </form>
  </Dialog>;
}
