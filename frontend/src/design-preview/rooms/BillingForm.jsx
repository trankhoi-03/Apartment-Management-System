import {fixedWaterCharge,rateAtMonth,splitUsageError} from './utilityRules.js';
import {electricMethodLabel,waterMethodLabel,utilityRateText,utilityUnits} from '../../components/ui/utilityPresentation.js';
import {useEffect,useId,useRef,useState} from 'react';
import {Dialog, DialogBody,DialogFooter} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {Select} from '../../components/ui/Select';
import {SegmentedControl} from '../../components/ui/SegmentedControl';
import {Checkbox} from '../../components/ui/Checkbox';
import {Badge} from '../../components/ui/Badge';
import {InlineFeedback} from '../../components/ui/Feedback';
import {fmt} from './roomsModel';
import {monthLabel,dateLabel,daysInMonth,dueDate,phaseFor,readingDefaults,adjustedRent,initialBilling,initialCheckout,validateBilling,calculateBill,seedBillingHistory} from './billingPreview';
import './ContractForm.css';
import './BillingForm.css';

const cash=n=>fmt(Number(n)||0)+' ₫';
const digits=v=>v.replace(/\D/g,'');
const formatted=v=>String(v??'').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const monthOptions=Array.from({length:12},(_,i)=>({value:String(i+1).padStart(2,'0'),label:'Tháng '+String(i+1).padStart(2,'0')}));
const Section=({title,aside,children})=><section className="contract-form-section"><div className="billing-section-head"><h3>{title}</h3>{aside}</div>{children}</section>;
const Pair=({children})=><div className="contract-form-pair">{children}</div>;
function Rows({items}){return <dl className="billing-rows">{items.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;}
function ChargeRows({bill,meter}){
  const b=bill;
  return <Rows items={[
    ['Tiền thuê'+(b.rent_days!=null?' ('+b.rent_days+' ngày lẻ'+(b.combo?' + tháng sau':'')+')':''),cash(b.rent_amount)],
    ...(!b.rent_only?[['Điện ('+fmt(b.electric_consumed)+' kWh)',cash(b.electric_amount)],[meter?'Nước ('+fmt(b.water_consumed)+' m³)':'Nước ('+waterMethodLabel(false)+')',cash(b.water_amount)]]:[]),
    ...[['Phí dịch vụ',b.service_fee],['Phí vệ sinh',b.cleaning_fee],['Phí internet',b.internet_fee],['Phí phát sinh'+(b.additional_fee_reason?' · '+b.additional_fee_reason:''),b.additional_fee]].filter(([,v])=>Number(v)>0).map(([k,v])=>[k,cash(v)]),
    ...(Number(b.discount_amount)>0?[['Giảm trừ'+(b.discount_reason?' · '+b.discount_reason:''),'−'+cash(b.discount_amount)]]:[])
  ]}/>;
}
function Summary({bill,meter,headingRef,existing,endContract=false}){
  const totalId=useId();
  return <DialogBody className="contract-form-scroll billing-summary">
    <InlineFeedback variant={existing?'info':'success'} title={endContract?'Đã kết thúc hợp đồng':existing?'Kỳ này đã có hóa đơn':'Đã tạo hóa đơn'}>{endContract?'Phòng đã chuyển sang trạng thái Trống. Hóa đơn chốt đang chờ thanh toán, chưa gửi email cho khách thuê.':existing?'Hóa đơn đang chờ thanh toán. Xem lại số tiền bên dưới; chỉnh sửa tại trang Hóa đơn nếu cần.':'Hóa đơn đã được ghi nhận ở trạng thái chờ thanh toán. Chưa gửi email cho khách thuê.'}</InlineFeedback>
    <div className="billing-total"><div className="billing-section-head"><h3 ref={headingRef} tabIndex={-1} aria-describedby={totalId}>Tổng cộng</h3><Badge variant="warning" appearance="outline">Chờ thanh toán</Badge></div><strong id={totalId}>{cash(bill.total_amount)}</strong><Rows items={[['Kỳ hóa đơn',monthLabel(bill.billing_month)],['Hạn thanh toán',dateLabel(bill.due_date)]]}/></div>
    <section className="contract-form-section"><h3>Chi tiết hóa đơn</h3><ChargeRows bill={bill} meter={meter}/></section>
    {!bill.rent_only&&<section className="contract-form-section"><h3>Chỉ số đã ghi</h3><Rows items={[
      ['Phương thức tính điện',electricMethodLabel(bill.electric_calc_method==='split_ratio')],['Phương thức tính nước',waterMethodLabel(meter)],
      ['Điện đầu kỳ → cuối kỳ',fmt(bill.electric_old)+' → '+fmt(bill.electric_new)+' kWh'],
      ...(meter?[['Nước đầu kỳ → cuối kỳ',fmt(bill.water_old)+' → '+fmt(bill.water_new)+' m³']]:[]),
      ...(bill.electric_calc_method==='split_ratio'?[['Tổng điện cả nhà',fmt(bill.electric_total_consumed)+' kWh'],['Tổng tiền điện cả nhà',cash(bill.electric_total_cost)]]:[['Đơn giá điện',utilityRateText(bill.electric_unit_price,utilityUnits.electric)]]),
      ...(meter?[['Đơn giá nước',utilityRateText(bill.water_unit_price,utilityUnits.waterMeter)]]:[])
    ]}/></section>}
  </DialogBody>;
}
export default function BillingForm({room,house,contract,onClose,onSave,onRequestEditContract,onRequestEndContract,returnFocusRef,endContract=false,onEnd,otherBills=[]}){
  const [originalContract]=useState(contract);
  const meter=room.water==='Nước đồng hồ',c=endContract?originalContract:contract;
  const [method,setMethod]=useState('normal'),[reason,setReason]=useState(''),[ended,setEnded]=useState(false);
  const checkout=endContract&&method==='checkout';
  const [history]=useState(()=>seedBillingHistory(room,c,meter));
  const [initial]=useState(()=>endContract?initialCheckout(c,meter,history):initialBilling(c,meter,history));
  const [form,setForm]=useState(initial.form),[preview,setPreview]=useState(initial.existing),[confirmation,setConfirmation]=useState(''),[errors,setErrors]=useState({}),[error,setError]=useState(''),[saving,setSaving]=useState(false);
  const [nextAction,setNextAction]=useState(null);
  const formRef=useRef(null),summaryHeading=useRef(null),errorRef=useRef(null),busy=useRef(false);
  const ackErrorId=useId();
  const first=initial.first,phase=phaseFor(form.month,c),due=dueDate(form.month,c.payment_day,c.start,first),dirty=JSON.stringify(form)!==JSON.stringify(initial.form)||(endContract&&(reason.trim()!==''||checkout));
  const validate=f=>validateBilling(f,c,meter,{endContract,history,otherBills});
  const periodRate=rateAtMonth(c,form.month);
  useEffect(()=>{if(preview||ended)summaryHeading.current?.focus();},[preview,ended]);
  const set=(key,value)=>{
    const next={...form,[key]:value};
      if(key==='month'){Object.assign(next,readingDefaults(history,value,c,meter));next.ackMonth='';if(!meter)next.fixedWater=String(fixedWaterCharge(rateAtMonth(c,value).water,c.tenants)??'');}
      if(['month','adjust','combo','days'].includes(key)){
        if(!next.adjust)next.rent=String(c.rent??0);
        else if(next.days!==''&&Number(next.days)>=0&&Number(next.days)<=daysInMonth(next.month))next.rent=String(adjustedRent(c,next.month,next.days,next.combo));
      }
    setForm(next);
    const remaining=validate(next);
    setErrors(old=>Object.fromEntries(Object.keys(old).filter(field=>remaining[field]).map(field=>[field,remaining[field]])));setError('');
  };
  const numeric=(key,label,suffix,props={})=><Input {...props} name={key} label={label} value={formatted(form[key])} suffix={suffix} inputMode="numeric" onChange={e=>set(key,digits(e.target.value))} error={errors[key]} disabled={saving}/>;
  const field=(key,label,placeholder)=><Input name={key} label={label} value={form[key]} placeholder={placeholder} onChange={e=>set(key,e.target.value)} disabled={saving}/>;
  const check=(key,label)=><Checkbox checked={form[key]} onChange={e=>set(key,e.target.checked)} disabled={saving}>{label}</Checkbox>;
  const requestClose=(action=null)=>{if(busy.current)return;if(preview||ended||!dirty){action?action():onClose();}else{setNextAction(()=>action);setConfirmation('discard');}};
  const cancel=()=>setConfirmation('');
  function submit(e){
    e.preventDefault();if(busy.current)return;
    if(endContract&&!checkout){setConfirmation('end-normal');return;}
    const invalid=validate(form);setErrors(invalid);setError('');
    if(Object.keys(invalid).length){requestAnimationFrame(()=>formRef.current?.elements.namedItem(Object.keys(invalid)[0])?.focus());return;}
    try{calculateBill(form,c,meter,first);setConfirmation('generate');}catch(e){setError(e.message);requestAnimationFrame(()=>errorRef.current?.focus());}
  }
  async function generate(){
    if(busy.current)return;busy.current=true;setSaving(true);setConfirmation('');
    try{
      if(endContract&&!checkout){await onEnd?.({contract:c,reason:reason.trim(),history,bill:null});setEnded(true);}
      else {const bill=calculateBill(form,c,meter,first);if(endContract)await onEnd?.({contract:c,reason:reason.trim(),history:[...history,bill],bill});else await onSave?.(bill,[...history,bill]);setPreview(bill);}
    }
    catch(e){setError(e.message||'Không thể tính tiền. Vui lòng thử lại.');requestAnimationFrame(()=>errorRef.current?.focus());}finally{busy.current=false;setSaving(false);}
  }
  const year=Number(form.month.slice(0,4)),yearOptions=Array.from({length:17},(_,i)=>String(year-8+i)).map(value=>({value,label:value}));
  const used=(old,newer)=>form[old]!==''&&form[newer]!==''&&Number(form[newer])>=Number(form[old])?Number(form[newer])-Number(form[old]):null;
  const electricUsage=used('electricOld','electricNew'),waterUsage=used('waterOld','waterNew');
  const splitEstimate=c.split&&electricUsage!=null&&Number(form.electricTotal)>0&&form.electricCost!==''&&!splitUsageError(electricUsage,form.electricTotal,form.electricCost,form.month,otherBills)?electricUsage/Number(form.electricTotal)*Number(form.electricCost):null;
  return <Dialog size="md" layout="form" title={endContract?'Kết thúc hợp đồng':'Ghi chỉ số & Tính tiền'} className="contract-form-dialog compact-room-action billing-form-dialog" closeSize="md" onClose={()=>requestClose()} returnFocusRef={returnFocusRef}
    headerDetails={<p className="contract-form-context">Phòng {room.name} · {c.name} · {house.name}</p>}>
    {ended?<><DialogBody tabIndex={-1} ref={summaryHeading} className="contract-form-scroll"><InlineFeedback variant="success" title="Đã kết thúc hợp đồng">Phòng {room.name} đã chuyển sang trạng thái Trống. Không tạo thêm hóa đơn.</InlineFeedback></DialogBody><DialogFooter variant="single" className="contract-form-footer billing-summary-footer"><Button fullWidth onClick={onClose}>Đóng</Button></DialogFooter></>:preview?<><Summary bill={preview} meter={meter} existing={Boolean(initial.existing)} headingRef={summaryHeading} endContract={endContract}/><DialogFooter variant="single" className="contract-form-footer billing-summary-footer"><Button fullWidth onClick={onClose}>Đóng (gửi email sau)</Button></DialogFooter></>:
    <form ref={formRef} noValidate className="contract-form" onSubmit={submit} aria-busy={saving}>
      <DialogBody className="contract-form-scroll">
        {endContract&&<Section title="Cách kết thúc hợp đồng">
          <div className="contract-choice"><SegmentedControl label="Cách kết thúc hợp đồng" options={[{value:'normal',label:'Kết thúc trực tiếp'},{value:'checkout',label:'Chốt hóa đơn cuối'}]} value={method} onChange={v=>{setMethod(v);setErrors({});setError('');}} disabled={saving}/></div>
          <Input label="Lý do kết thúc (không bắt buộc)" value={reason} onChange={e=>setReason(e.target.value)} placeholder="Ví dụ: Khách trả phòng" disabled={saving}/>
          <InlineFeedback variant="warning" title={checkout?'Chốt công nợ và trả phòng':'Kiểm tra công nợ trước khi kết thúc'}>{checkout?'Tạo hóa đơn cuối và chuyển phòng sang trạng thái Trống. Hóa đơn không được đánh dấu đã thanh toán tự động.':'Chọn khi không cần lập thêm hóa đơn. Hợp đồng sẽ kết thúc, phòng chuyển sang Trống; các hóa đơn cũ vẫn được giữ lại.'}</InlineFeedback>
        </Section>}
        {(!endContract||checkout)&&<><Section title="Kỳ hóa đơn">
          {(first||endContract)?<Pair><Select label="Tháng hóa đơn" name="month" error={errors.month} value={form.month.slice(5,7)} options={monthOptions} onChange={e=>set('month',form.month.slice(0,4)+'-'+e.target.value)} disabled={saving}/><Select label="Năm" value={form.month.slice(0,4)} options={yearOptions} onChange={e=>set('month',e.target.value+'-'+form.month.slice(5,7))} disabled={saving}/></Pair>:<Rows items={[[ 'Tháng hóa đơn',monthLabel(form.month) ]]}/>}
          <p className="contract-hint">{endContract?'Chọn kỳ hóa đơn cuối chưa được lập.':first?'Hóa đơn đầu tiên, có thể chọn kỳ.':'Kỳ tiếp theo được xác định tự động theo hóa đơn gần nhất.'}</p>
          <div className="billing-due"><Rows items={[[ 'Hạn thanh toán',dateLabel(due) ],['Ngày thu tiền hàng tháng','Ngày '+(c.payment_day||5)]]}/></div>
          {!endContract&&phase&&<InlineFeedback variant={phase==='overdue'?'error':'warning'} title={phase==='overdue'?'Kỳ ngoài thời hạn hợp đồng':'Hóa đơn cuối của hợp đồng'}><p>Hợp đồng kết thúc ngày {dateLabel(c.end)}. Gia hạn nếu khách tiếp tục ở, hoặc kết thúc hợp đồng nếu khách trả phòng.</p>
            {(onRequestEditContract||onRequestEndContract)&&<div className="billing-phase-actions">{onRequestEditContract&&<Button size="sm" variant="outline-neutral" onClick={()=>requestClose(onRequestEditContract)}>Gia hạn (Sửa hợp đồng)</Button>}{onRequestEndContract&&<Button size="sm" variant="outline-danger" onClick={()=>requestClose(onRequestEndContract)}>Kết thúc hợp đồng</Button>}</div>}
            {phase==='overdue'&&<div className="billing-ack"><Checkbox name="ackMonth" checked={form.ackMonth===form.month} onChange={e=>set('ackMonth',e.target.checked?form.month:'')} aria-invalid={Boolean(errors.ackMonth)} aria-describedby={errors.ackMonth?ackErrorId:undefined}>Khách vẫn đang ở; tiếp tục tạo hóa đơn kỳ này.</Checkbox>{errors.ackMonth&&<p id={ackErrorId} className="gk-input__error" role="alert">{errors.ackMonth}</p>}</div>}
          </InlineFeedback>}
        </Section>
        <Section title="Tiền thuê">
          {numeric('rent','Tiền thuê nhà','₫',{required:true,placeholder:'0'})}
          {check('adjust','Điều chỉnh tiền phòng theo ngày ở')}
          {form.adjust&&<div className="billing-inset">{numeric('days','Số ngày ở lẻ','ngày',{required:true,helperText:'Tháng này có '+daysInMonth(form.month)+' ngày.'})}{!endContract&&check('combo','Hóa đơn gộp (ngày lẻ + trọn tháng sau)')}
            {form.days!==''&&Number(form.days)<=daysInMonth(form.month)&&<Rows items={[[ 'Tiền thuê theo ngày ở',cash(adjustedRent(c,form.month,form.days,false)) ],...(form.combo?[[ 'Tiền thuê tháng sau',cash(c.rent) ]]:[]),['Tiền thuê tính theo công thức',cash(adjustedRent(c,form.month,form.days,form.combo))]]}/>}
          </div>}
        </Section>
        <Section title="Điện" aside={<Badge appearance="outline">{electricMethodLabel(c.split)}</Badge>}>
          <Pair>{numeric('electricOld','Chỉ số điện đầu kỳ','kWh',{required:true,helperText:'Gợi ý từ kỳ trước; có thể chỉnh sửa.'})}{numeric('electricNew','Chỉ số điện cuối kỳ','kWh',{required:true,placeholder:'Nhập chỉ số mới'})}</Pair>
          <div aria-live="polite"><Rows items={[[ 'Điện tiêu thụ',electricUsage==null?'—':fmt(electricUsage)+' kWh' ],...(!c.split?[[ 'Đơn giá điện',utilityRateText(periodRate.electricity,utilityUnits.electric) ]]:[])]}/></div>
          {c.split&&<div className="billing-inset"><h4>Hóa đơn điện tổng của nhà</h4><Pair>{numeric('electricTotal','Tổng điện tiêu thụ cả nhà','kWh',{required:true,placeholder:'800'})}{numeric('electricCost','Tổng tiền điện cả nhà','₫',{required:true,placeholder:'2.500.000'})}</Pair><p className="contract-hint">Tiền điện phòng = điện phòng ÷ điện cả nhà × tổng tiền điện.</p>{splitEstimate!=null&&<Rows items={[[ 'Tiền điện tạm tính',cash(Math.round(splitEstimate)) ]]}/>}</div>}
        </Section>
        <Section title="Nước" aside={<Badge appearance="outline">{waterMethodLabel(meter)}</Badge>}>
          {meter?<><Pair>{numeric('waterOld','Chỉ số nước đầu kỳ','m³',{required:true})}{numeric('waterNew','Chỉ số nước cuối kỳ','m³',{required:true,placeholder:'Nhập chỉ số mới'})}</Pair><div aria-live="polite"><Rows items={[[ 'Nước tiêu thụ',waterUsage==null?'—':fmt(waterUsage)+' m³' ],['Đơn giá nước',utilityRateText(periodRate.water,utilityUnits.waterMeter)]]}/></div></>:<><Rows items={[[ 'Đơn giá nước',utilityRateText(periodRate.water,utilityUnits.waterFixed)],['Số người',String(c.tenants??1)]]}/>{numeric('fixedWater','Tiền nước kỳ này','₫',{placeholder:'0',helperText:'Mặc định đơn giá × '+(c.tenants??1)+' người. Có thể chỉnh tổng tiền kỳ này hoặc để trống dùng mặc định.'})}</>}
        </Section>
        <Section title="Phí dịch vụ và phát sinh">
          <Pair>{numeric('service','Phí dịch vụ','₫',{placeholder:'0'})}{numeric('cleaning','Phí vệ sinh','₫',{placeholder:'0'})}</Pair>
          <Pair>{numeric('internet','Phí internet','₫',{placeholder:'0'})}{numeric('additional','Phí phát sinh','₫',{placeholder:'0'})}</Pair>{field('additionalReason','Lý do phát sinh','Ví dụ: Sửa ống nước')}
        </Section>
        <Section title="Giảm trừ">{numeric('discount','Giảm trừ tiền phòng','₫',{placeholder:'0'})}{field('discountReason','Nội dung giảm trừ',endContract?'Ví dụ: Hoàn cọc':'Ví dụ: Hỗ trợ tháng đầu')}</Section></>}
        <div ref={errorRef} tabIndex={-1} role="alert">{error&&<InlineFeedback variant="error" title="Không thể tính tiền">{error}</InlineFeedback>}</div>
      </DialogBody>
      <DialogFooter variant={endContract&&!checkout?"destructive":"split"} className="contract-form-footer"><Button variant="outline-neutral" fullWidth onClick={()=>requestClose()} disabled={saving}>Hủy</Button><Button fullWidth type="submit" variant={endContract&&!checkout?"danger":"primary"} loading={saving} reserveLoadingSpace>{endContract?(checkout?"Tính hóa đơn cuối":"Kết thúc hợp đồng"):"Tính tiền"}</Button></DialogFooter>
    </form>}
    {confirmation==='discard'&&<Dialog size="sm" className="contract-confirm-dialog" title="Hủy thay đổi?" closeSize="md" onClose={cancel}><p className="contract-form-context">{endContract?"Thông tin kết thúc hợp đồng chưa được lưu. Các thay đổi sẽ bị mất nếu bạn thoát.":"Chỉ số và các khoản tiền chưa được lưu. Các thay đổi sẽ bị mất nếu bạn thoát."}</p><DialogFooter variant="destructive"><Button variant="outline-neutral" onClick={cancel}>Tiếp tục chỉnh sửa</Button><Button variant="danger" onClick={()=>nextAction?nextAction():onClose()}>Hủy thay đổi</Button></DialogFooter></Dialog>}
    {confirmation==='end-normal'&&<Dialog size="md" className="contract-confirm-dialog billing-review-dialog" title="Xác nhận kết thúc hợp đồng" closeSize="md" onClose={cancel}>
      <InlineFeedback variant="warning" title="Không thể hoàn tác">Hợp đồng của {c.name} tại phòng {room.name} sẽ kết thúc. Phòng chuyển sang Trống, không tạo hóa đơn mới.</InlineFeedback>
      <DialogFooter variant="destructive"><Button variant="outline-neutral" onClick={cancel}>Quay lại</Button><Button variant="danger" onClick={generate}>Xác nhận kết thúc</Button></DialogFooter>
    </Dialog>}
    {confirmation==='generate'&&<Dialog size="md" className="contract-confirm-dialog billing-review-dialog" title={endContract?"Xác nhận hóa đơn & kết thúc":"Xác nhận số liệu"} closeSize="md" onClose={cancel}>
      <p className="contract-form-context">Kiểm tra số liệu trước khi tạo hóa đơn kỳ {monthLabel(form.month)}.</p>
      <div className="billing-review-content"><Rows items={[[ 'Hạn thanh toán',dateLabel(due) ],['Chỉ số điện cuối kỳ',fmt(form.electricNew)+' kWh'],...(meter?[['Chỉ số nước cuối kỳ',fmt(form.waterNew)+' m³']]:[]),...(c.split?[['Tổng điện cả nhà',fmt(form.electricTotal)+' kWh'],['Tổng tiền điện cả nhà',cash(form.electricCost)]]:[])]}/>
      <ChargeRows bill={calculateBill(form,c,meter,first)} meter={meter}/>
      <div className="billing-total billing-total-compact"><h3>Tổng dự kiến</h3><strong>{cash(calculateBill(form,c,meter,first).total_amount)}</strong></div></div>
      {endContract&&<InlineFeedback variant="warning" title="Không thể hoàn tác">Sau khi tạo hóa đơn cuối, hợp đồng kết thúc và phòng chuyển sang Trống.</InlineFeedback>}
      <DialogFooter variant={endContract?"destructive":"end"}><Button variant="outline-neutral" onClick={cancel}>Kiểm tra lại</Button><Button variant={endContract?"danger":"primary"} onClick={generate}>{endContract?"Kết thúc & tạo hóa đơn":"Tạo hóa đơn"}</Button></DialogFooter>
    </Dialog>}
  </Dialog>;
}
