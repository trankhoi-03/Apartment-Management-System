import {referenceDate} from './roomsModel';
import {seedBillingHistory,nextMonth,monthLabel} from './billingPreview';
import {billPeriod,rateHistory} from './utilityRules.js';
import {utilityMethodLabels,electricMethodLabel,waterMethodLabel,utilityRateText,utilityUnits} from '../../components/ui/utilityPresentation.js';
import {useEffect,useId,useRef,useState} from 'react';
import {DownloadSimpleIcon} from '@phosphor-icons/react';
import {Dialog, DialogBody,DialogFooter} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {DatePicker} from '../../components/ui/DatePicker';
import {Select} from '../../components/ui/Select';
import {Checkbox} from '../../components/ui/Checkbox';
import {SegmentedControl} from '../../components/ui/SegmentedControl';
import {InlineFeedback} from '../../components/ui/Feedback';
import {initialContract,displayDate,parseDate,isDate,validateContract,toPreviewContract,resizeCoTenantDrafts,activeContractValues,hasContractChanges} from './contractPreview';
import './ContractForm.css';

const digits=v=>String(v??'').replace(/\D/g,'');
const format=v=>String(v??'').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const methods=[{value:'fixed_price',label:utilityMethodLabels.meter},{value:'split_ratio',label:utilityMethodLabels.split}];
function Section({title,children,headingRef}){return <section className="contract-form-section"><h3 ref={headingRef} tabIndex={headingRef?-1:undefined}>{title}</h3>{children}</section>;}
function Pair({children}){return <div className="contract-form-pair">{children}</div>;}
function DateField({label,name,value,onChange,error,required,helperText,disabled}){
  return <DatePicker label={label} name={name} value={isDate(value)?value:null}
    textValue={displayDate(value)} onTextChange={text=>onChange(parseDate(text))}
    onChange={v=>onChange(v??'')} required={required} error={error} helperText={helperText} disabled={disabled}/>;
}
function Notes({value,onChange,disabled}){
  const id=useId();
  return <div className="gk-input contract-notes">
    <label htmlFor={id} className="gk-input__label">Ghi chú hợp đồng / Nội thất</label>
    <textarea id={id} name="notes" rows={3} value={value} onChange={onChange} disabled={disabled} placeholder="Ví dụ: Tình trạng bàn giao, thỏa thuận riêng…" aria-describedby={id+'-hint'}/>
    <span className="contract-hint" id={id+'-hint'}>Ghi lại tình trạng nội thất hoặc các thỏa thuận riêng.</span>
  </div>;
}
export default function ContractForm({mode,room,house,contract,onClose,onSave,returnFocusRef,focusResidence=false}){
  const edit=mode==='edit',meter=room.water==='Nước đồng hồ';
  const [initial]=useState(()=>initialContract(room,house,edit?contract:null));
  const [form,setForm]=useState(initial);
  const values=activeContractValues(form),dirty=hasContractChanges(form,initial);
  const [errors,setErrors]=useState({}),[saving,setSaving]=useState(false),[message,setMessage]=useState(''),[confirmation,setConfirmation]=useState('');
  const [pending,setPending]=useState(null);
  const formRef=useRef(null),busy=useRef(false),residenceHeading=useRef(null);
  useEffect(()=>{
    if(!focusResidence)return;
    const frame=requestAnimationFrame(()=>{const heading=residenceHeading.current;heading?.focus({preventScroll:true});heading?.scrollIntoView({block:"start"});});
    return()=>cancelAnimationFrame(frame);
  },[focusResidence]);
  // Mock eligible invoices only; production fetches them when updateRate is checked.
  const bills=edit?seedBillingHistory(room,contract,meter).map(b=>({...b,month:monthLabel(billPeriod(b))})):[],eligible=bills.filter(b=>!b.rent_only&&(b.status==='pending'||b.status==='sent'));
  const latest=bills.filter(b=>!b.rent_only).map(billPeriod).sort().at(-1);
  let nextEffective=latest?nextMonth(latest)+'-01':[contract?.start||referenceDate,referenceDate].sort().at(-1);
  if(edit&&rateHistory(contract).some(r=>r.effectiveFrom===nextEffective)){const n=new Date(nextEffective+'T00:00:00Z');n.setUTCDate(n.getUTCDate()+1);nextEffective=n.toISOString().slice(0,10);}
  const set=(key,value)=>{
    setForm(old=>{
      const next={...old,[key]:value};
      if(key==='num_tenants'){
        // Keep removed people in memory; only render/validate/save the active count.
        next.co_tenants=resizeCoTenantDrafts(old.co_tenants,value);
      }
      if(key==='updateRate'&&value){next.rateApplyMode=eligible.length&&!(old.electric_calc_method==='fixed_price'&&contract?.electricity==null)?'bill':'future';next.selectedRateBillId=eligible[0]?.id||'';if(next.rateApplyMode==='future')next.effective_from=nextEffective;}
      if(key==='rateApplyMode'&&value==='future')next.effective_from=nextEffective;
      return next;
    });
    setErrors(old=>({...old,[key]:undefined}));setMessage('');
  };
  function person(index,key,value){setForm(old=>({...old,co_tenants:old.co_tenants.map((p,i)=>i===index?{...p,[key]:value}:p)}));setErrors(old=>({...old,['ct_'+index+'_'+key]:undefined}));}
  const field=(key,label,props={})=><Input {...props} label={label} name={key} value={form[key]??''} onChange={e=>set(key,e.target.value)} error={errors[key]} disabled={saving}/>;
  const numeric=(key,label,suffix,props={})=><Input {...props} label={label} name={key} value={format(form[key])} suffix={suffix} inputMode="numeric" onChange={e=>set(key,digits(e.target.value))} error={errors[key]} disabled={saving}/>;
  const count=(key,label,min,props={})=><Input {...props} label={label} name={key} value={form[key]} inputMode="numeric" onChange={e=>{const v=digits(e.target.value);set(key,v!==''&&Number(v)<min?String(min):v);}} error={errors[key]} disabled={saving}/>;
  const date=(key,label,props={})=><DateField {...props} label={label} name={key} value={form[key]} onChange={v=>set(key,v)} error={errors[key]} disabled={saving}/>;
  const checkbox=(key,label)=><Checkbox name={key} checked={Boolean(form[key])} onChange={e=>set(key,e.target.checked)} disabled={saving}>{label}</Checkbox>;
  function residence(p,index){
    const representative=index==null;
    const check=(key,label)=>representative?checkbox(key,label):<Checkbox checked={Boolean(p[key])} onChange={e=>person(index,key,e.target.checked)} disabled={saving}>{label}</Checkbox>;
    const localDate=(key,label)=>representative?date(key,label):<DateField label={label} name={'ct_'+index+'_'+key} value={p[key]} onChange={v=>person(index,key,v)} error={errors['ct_'+index+'_'+key]} disabled={saving}/>;
    return <div className="contract-residence">
      <Pair>{check('temp_residence_reg','Đăng ký tạm trú')}{check('temp_residence_dec','Đăng ký lưu trú')}</Pair>
      {p.temp_residence_reg&&<>{!representative&&<Button size="sm" variant="outline-neutral" onClick={()=>{person(index,'temp_residence_start',form.temp_residence_start);person(index,'temp_residence_expiry',form.temp_residence_expiry);}} disabled={saving}>Dùng ngày của người đại diện</Button>}
      <Pair>{localDate('temp_residence_start','Ngày đăng ký tạm trú')}{localDate('temp_residence_expiry','Ngày hết hạn tạm trú')}</Pair></>}
    </div>;
  }
  async function persist(values){
    if(busy.current)return;
    busy.current=true;setSaving(true);
    try{await onSave(toPreviewContract(values,room,edit?contract:null));if(edit)onClose();else setConfirmation('export');}
    catch(e){setMessage(e?.message||'Không thể lưu hợp đồng. Vui lòng thử lại.');}
    finally{busy.current=false;setSaving(false);}
  }
  function submit(e){
    e.preventDefault();if(busy.current)return;
    const invalid=validateContract(values,{edit,contract,meter,bills});
    if(Number(form.num_tenants)>100)invalid.num_tenants='Bản xem trước hỗ trợ tối đa 100 người; nhập số nhỏ hơn để review.';
    setErrors(invalid);
    if(Object.keys(invalid).length){requestAnimationFrame(()=>formRef.current?.elements.namedItem(Object.keys(invalid)[0])?.focus());return;}
    if(edit&&form.phone.trim()!==String(contract.phone||'').replace(/\s/g,'')){setPending(values);setConfirmation('phone');return;}
    persist(values);
  }
  const success=confirmation==='export'||confirmation==='export-unavailable';
  const close=()=>{if(!busy.current){if(success||!dirty)onClose();else setConfirmation('discard');}};
  return <Dialog size="md" layout="form" title={edit?'Sửa hợp đồng':'Thêm hợp đồng'} className={`contract-form-dialog${edit?' compact-room-action':''}`} onClose={close} closeSize="md" returnFocusRef={returnFocusRef}
    headerDetails={<p className="contract-form-context">Phòng {room.name} · {house.name}</p>}>
    <form ref={formRef} className="contract-form" onSubmit={submit} noValidate aria-busy={saving}>
      <DialogBody className="contract-form-scroll">
        <Section title="Người thuê đại diện">
          {field('full_name','Họ tên',{required:true,placeholder:'Nguyễn Văn A',autoComplete:'name'})}
          <Pair>{field('phone','Số điện thoại',{required:true,type:'tel',inputMode:'tel',placeholder:'0912345678',autoComplete:'tel',helperText:edit?'Nhập số mới nếu cần thay đổi.':undefined})}{field('email','Email',{type:'email',placeholder:'ten@email.com',autoComplete:'email',helperText:edit?undefined:'Dùng để nhận hóa đơn hàng tháng.'})}</Pair>
          {!edit&&field('id_card_number','Căn cước công dân (CCCD)',{maxLength:12,inputMode:'numeric',placeholder:'12 chữ số',helperText:'Dùng để tạo file hợp đồng.'})}
        </Section>
        <Section title="Thông tin hợp đồng">
          <Pair>{date('start_date','Ngày bắt đầu',{required:edit,helperText:edit?undefined:'Để trống sẽ lấy ngày tạo hợp đồng.'})}{date('end_date','Ngày kết thúc',{helperText:'Có thể để trống.'})}</Pair>
          <Pair>{numeric('monthly_rent','Tiền thuê / tháng','₫',{placeholder:'0',helperText:edit?undefined:'Để trống sẽ lưu 0 ₫.'})}{numeric('deposit','Tiền đặt cọc','₫',{placeholder:'0'})}</Pair>
          <Pair>{numeric('service_fee','Phí dịch vụ / tháng','₫',{placeholder:'0'})}{numeric('cleaning_fee','Phí vệ sinh / tháng','₫',{placeholder:'0'})}</Pair>
          <Pair>{numeric('internet_fee','Phí internet / tháng','₫',{placeholder:'0'})}{count('payment_day','Ngày thu tiền hàng tháng',1,{placeholder:'5'})}</Pair>
        </Section>
        <Section title="Người ở & đăng ký cư trú" headingRef={focusResidence?residenceHeading:undefined}>
          <Pair>{count('num_tenants','Số người thuê',1)}{count('num_vehicles','Số lượng xe',0)}</Pair>
          <h4>Người đại diện</h4>{residence(form,null)}
          {values.co_tenants.length>0&&<div className="contract-co-tenants"><h4>Người ở cùng ({values.co_tenants.length})</h4>
            {values.co_tenants.map((p,i)=><fieldset key={i} className="contract-person"><legend>Người thứ {i+2}</legend>
              <Pair><Input label="Họ tên" name={'ct_'+i+'_full_name'} value={p.full_name} onChange={e=>person(i,'full_name',e.target.value)} placeholder="Nguyễn Văn B" disabled={saving}/><Input label="CCCD" name={'ct_'+i+'_id_card_number'} value={p.id_card_number} onChange={e=>person(i,'id_card_number',e.target.value)} maxLength={12} inputMode="numeric" placeholder="12 chữ số" disabled={saving}/></Pair>
              {residence(p,i)}
            </fieldset>)}
            <p className="contract-hint">Có thể bổ sung thông tin người ở cùng sau.</p>
          </div>}
        </Section>
        <Section title="Đơn giá điện & nước">
          {edit&&<div className="contract-current-rate">{checkbox('updateRate','Cập nhật đơn giá mới')}{errors.updateRate&&<p className="gk-input__error" role="alert">{errors.updateRate}</p>}<p className="contract-hint">Có thể cập nhật điện, nước hoặc cả hai. Bỏ trống đơn giá không cần thay đổi.</p></div>}
          {edit&&form.updateRate&&<div className="contract-rate-scope">
              <Select label="Phạm vi áp dụng đơn giá mới" name="rateApplyMode" value={form.rateApplyMode} options={[...(eligible.length?[{value:'bill',label:'Cập nhật hóa đơn đã tồn tại'}]:[]),{value:'future',label:'Áp dụng cho kỳ chưa có hóa đơn'}]} onChange={e=>set('rateApplyMode',e.target.value)} disabled={saving}/>
              {form.rateApplyMode==='bill'?<Select label="Kỳ hóa đơn cần cập nhật" name="selectedRateBillId" required value={form.selectedRateBillId} options={eligible.map(b=>({value:b.id,label:'Tháng '+b.month+' — '+(b.status==='sent'?'Đã gửi':'Chờ thanh toán')}))} onChange={e=>set('selectedRateBillId',e.target.value)} error={errors.selectedRateBillId} disabled={saving}/>:<p className="contract-hint">{latest?'Hóa đơn gần nhất: '+monthLabel(latest)+' · Kỳ dự kiến tiếp theo: '+monthLabel(nextMonth(latest))+'.':'Chưa có hóa đơn.'}</p>}
              <InlineFeedback variant="warning" title="Giữ nguyên lịch sử đơn giá">{form.rateApplyMode==='bill'?'Chỉ cập nhật hóa đơn đã chọn, không thay đổi đơn giá các kỳ khác.':'Hóa đơn đã lập sẽ giữ nguyên đơn giá đã chốt.'}</InlineFeedback>
              {form.rateApplyMode==='future'&&date('effective_from','Ngày hiệu lực',{helperText:'Áp dụng đơn giá theo kỳ chưa có hóa đơn.'})}
            </div>}
          <h4>Điện</h4>
          <div className="contract-choice"><span className="gk-input__label">Phương thức tính tiền điện</span><SegmentedControl label="Phương thức tính tiền điện" options={methods} value={form.electric_calc_method} onChange={v=>set('electric_calc_method',v)} disabled={saving}/></div>
          {form.electric_calc_method==='split_ratio'&&<InlineFeedback variant="info" title={utilityMethodLabels.split}>Tiền điện = (Số điện phòng / Tổng số điện cả nhà) × Tổng tiền hóa đơn. Nhập hóa đơn tổng khi tính tiền hàng tháng.</InlineFeedback>}
          {edit&&<div className="contract-current-rate"><p>Hiện tại: {electricMethodLabel(contract.split)}{!contract.split?' · '+utilityRateText(contract.electricity,utilityUnits.electric):''}</p>{form.electric_calc_method!==(contract.split?'split_ratio':'fixed_price')&&<p className="contract-hint">Phương thức tính điện sẽ thay đổi khi lưu. Đơn giá hiện tại được giữ nguyên nếu không cập nhật.</p>}</div>}
          {(!edit||form.updateRate)&&<>
            {form.electric_calc_method==='fixed_price'&&numeric('electric_price',edit?'Đơn giá điện mới':'Đơn giá điện',utilityUnits.electric,{placeholder:'3.500'})}
          </>}
          <h4>Nước</h4>
          <div className="contract-current-rate"><span className="gk-input__label">Phương thức tính tiền nước</span><p>{waterMethodLabel(meter)} · {edit?'Theo hợp đồng hiện tại':'Theo thiết lập của phòng'}</p>{edit&&<p>Đơn giá hiện tại: {utilityRateText(contract.water,meter?utilityUnits.waterMeter:utilityUnits.waterFixed)}</p>}</div>
          {(!edit||form.updateRate)&&(meter?numeric('water_price',edit?'Đơn giá nước mới':'Đơn giá nước',utilityUnits.waterMeter,{placeholder:'15.000'}):numeric('default_water_amount',edit?'Đơn giá nước mới':'Đơn giá nước',utilityUnits.waterFixed,{placeholder:'20.000'}))}
        </Section>
        <Section title="Chỉ số điện & nước ban đầu">
          <Pair>{numeric('electric_reading','Số điện ban đầu','kWh',{placeholder:'0'})}{meter&&numeric('water_reading','Số nước ban đầu','m³',{placeholder:'0'})}</Pair>
          <p className="contract-hint">{edit?'Chỉ số ghi nhận mốc bàn giao của hợp đồng.':'Số chốt được điền sẵn theo lịch sử phòng, có thể chỉnh sửa.'}</p>
        </Section>
        <Section title="Ghi chú"><Notes value={form.notes} onChange={e=>set('notes',e.target.value)} disabled={saving}/></Section>
        <div role="alert">{message&&<InlineFeedback variant="error" title="Không thể lưu hợp đồng">{message}</InlineFeedback>}</div>
      </DialogBody>
      <DialogFooter variant="split" className="contract-form-footer"><Button variant="outline-neutral" fullWidth onClick={close} disabled={saving}>Hủy</Button><Button type="submit" fullWidth loading={saving} reserveLoadingSpace>{edit?'Lưu thay đổi':'Tạo hợp đồng'}</Button></DialogFooter>
    </form>
    {confirmation==='discard'&&<Dialog size="sm" className="contract-confirm-dialog" closeSize="md" title="Hủy thay đổi?" onClose={()=>setConfirmation('')}>
      <p className="contract-form-context">Thông tin hợp đồng chưa được lưu. Các thay đổi sẽ bị mất nếu bạn thoát.</p>
      <DialogFooter variant="destructive"><Button variant="outline-neutral" onClick={()=>setConfirmation('')}>Tiếp tục chỉnh sửa</Button><Button variant="danger" onClick={onClose}>Hủy thay đổi</Button></DialogFooter>
    </Dialog>}
    {confirmation==='phone'&&<Dialog size="sm" className="contract-confirm-dialog" closeSize="md" title="Xác nhận đổi số điện thoại" onClose={()=>setConfirmation('')}>
      <InlineFeedback variant="warning" title="Khách thuê đang có hợp đồng hoạt động">Chỉ đổi sang số mới nếu khách thuê đã mất số cũ. Xác nhận đổi từ {contract.phone} sang {pending?.phone}?</InlineFeedback>
      <DialogFooter><Button variant="outline-neutral" onClick={()=>setConfirmation('')}>Quay lại</Button><Button onClick={()=>{setConfirmation('');persist(pending);}}>Xác nhận đổi số</Button></DialogFooter>
    </Dialog>}
    {success&&<Dialog size="sm" className="contract-confirm-dialog" closeSize="md" title="Đã tạo hợp đồng" onClose={onClose}>
      <InlineFeedback variant="success" title={'Đã tạo hợp đồng phòng '+room.name}>Bạn có muốn tải bản Word để in không?</InlineFeedback>
      {confirmation==='export-unavailable'&&<p role="status" className="contract-hint">Bản Storybook chưa kết nối API xuất Word.</p>}
      <DialogFooter><Button variant="outline-neutral" onClick={onClose}>Đóng</Button><Button leadingIcon={<DownloadSimpleIcon/>} onClick={()=>setConfirmation('export-unavailable')}>Tải Word</Button></DialogFooter>
    </Dialog>}
  </Dialog>;
}
