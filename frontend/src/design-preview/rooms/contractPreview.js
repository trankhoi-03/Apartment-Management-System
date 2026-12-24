import {hasRate,rateAtMonth,rateHistory,rateChange,billPeriod,roomUtilityDefaults} from './utilityRules.js';
// Storybook-only contract data. Production API, rate history and billing remain in main.
import {referenceDate} from './roomsModel.js';
export const emptyPerson=()=>({full_name:'',id_card_number:'',temp_residence_reg:false,temp_residence_dec:false,temp_residence_start:'',temp_residence_expiry:''});
const str=v=>v==null?'':String(v);
export const isDate=v=>{
  if(!v)return true;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
  const d=new Date(v+'T00:00:00Z');
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
};
export const displayDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('/'):v||'';
export function parseDate(value){
  if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
  const raw=value.replace(/\D/g,'').slice(0,8);
  if(raw.length===8)return raw.slice(4)+'-'+raw.slice(2,4)+'-'+raw.slice(0,2);
  return [raw.slice(0,2),raw.slice(2,4),raw.slice(4)].filter(Boolean).join('/');
}
export function initialContract(room,house,contract){
  const c=contract||{},r=house.rates||{},meter=room.water==='Nước đồng hồ';
  const people=Math.max(1,c.tenants||1);
  return {
    full_name:c.name||'',phone:(c.phone||'').replace(/\s/g,''),email:c.email||'',id_card_number:c.id_card_number||'',
    start_date:c.start||'',end_date:c.end||'',monthly_rent:str(c.rent),deposit:str(c.deposit),
    service_fee:str(c.service_fee),cleaning_fee:str(c.cleaning_fee),internet_fee:str(c.internet_fee),payment_day:str(c.payment_day??5),
    num_tenants:str(people),num_vehicles:str(c.vehicles??0),temp_residence_reg:Boolean(c.registered),temp_residence_dec:Boolean(c.temp_residence_dec),
    temp_residence_start:c.temp_residence_start||'',temp_residence_expiry:c.temp_residence_expiry||'',
    co_tenants:Array.from({length:people-1},(_,i)=>({...emptyPerson(),...(c.coTenants?.[i]||{}),full_name:c.coTenants?.[i]?.full_name||c.coTenants?.[i]?.name||'',temp_residence_reg:Boolean(c.coTenants?.[i]?.temp_residence_reg??c.coTenants?.[i]?.registered)})),
    electric_calc_method:contract?(c.split?'split_ratio':'fixed_price'):roomUtilityDefaults(room).electric,
    electric_price:contract?'':str(r.electricity),water_price:contract?'':str(r.waterMeter),default_water_amount:contract?'':str(r.waterMonthly),
    electric_reading:str(c.initialElectric??0),water_reading:meter?str(c.initialWater??0):'',
    notes:c.notes||'',updateRate:false,rateApplyMode:'future',selectedRateBillId:'',effective_from:referenceDate,
  };
}
// Preserve off-screen co-tenant drafts until this form session ends.
const activePeopleCount=num=>Math.min(99,Math.max(0,(Number(num)||1)-1));
export function resizeCoTenantDrafts(people,num){
  const size=activePeopleCount(num);
  return size<=people.length?people:[...people,...Array.from({length:size-people.length},emptyPerson)];
}
export function activeContractValues(form){
  return {...form,co_tenants:form.co_tenants.slice(0,activePeopleCount(form.num_tenants))};
}
export function hasContractChanges(form,initial){
  const active=activeContractValues(form);
  return JSON.stringify(active)!==JSON.stringify(initial)
    || form.co_tenants.slice(active.co_tenants.length).some(person=>Object.values(person).some(Boolean));
}
// Demo invoices reproduce only the eligible-bill selection; no actual billing mutation.
export const previewBills=[
  {id:'preview-dec',month:'12/2026',status:'sent'},
  {id:'preview-nov',month:'11/2026',status:'paid'},
];
export function validateContract(f,{edit,contract,meter,bills}){
  const e={};
  if(!f.full_name.trim())e.full_name='Vui lòng nhập họ tên.';
  if(!/^(0|\+84)[35789]\d{8}$/.test(f.phone.trim()))e.phone='Nhập 10 chữ số bắt đầu 03/05/07/08/09 hoặc dạng +84 tương ứng.';
  if(f.email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()))e.email='Nhập địa chỉ email hợp lệ.';
  const dates=['start_date','end_date',...(f.temp_residence_reg?['temp_residence_start','temp_residence_expiry']:[]),...(edit&&f.updateRate?['effective_from']:[])];
  dates.forEach(k=>{if(!isDate(f[k]))e[k]='Nhập ngày hợp lệ theo dd/mm/yyyy.';});
  const start=f.start_date||(edit?contract?.start:referenceDate);
  if(!start)e.start_date='Vui lòng nhập ngày bắt đầu.';
  if(isDate(f.end_date)&&isDate(start)&&f.end_date&&f.end_date<=start)e.end_date='Ngày kết thúc phải sau ngày bắt đầu.';
  if(f.payment_day!==''&&(+f.payment_day<1||+f.payment_day>31))e.payment_day='Nhập ngày từ 1 đến 31.';
  if(edit&&contract?.initialElectric!=null&&f.electric_reading==='')e.electric_reading='Nhập chỉ số điện ban đầu.';
  if(edit&&meter&&contract?.initialWater!=null&&f.water_reading==='')e.water_reading='Nhập chỉ số nước ban đầu.';
  f.co_tenants.forEach((p,i)=>{if(p.temp_residence_reg){for(const k of ['temp_residence_start','temp_residence_expiry'])if(!isDate(p[k]))e['ct_'+i+'_'+k]='Nhập ngày hợp lệ theo dd/mm/yyyy.';}});
  const moneyFields=['monthly_rent','deposit','service_fee','cleaning_fee','internet_fee','electric_reading',...(meter?['water_reading']:[]),...(!edit||f.updateRate?[...(f.electric_calc_method==='fixed_price'?['electric_price']:[]),meter?'water_price':'default_water_amount']:[])];
  for(const k of moneyFields)if(f[k]!==''&&!hasRate(f[k]))e[k]='Nhập số hợp lệ.';
  const waterKey=meter?'water_price':'default_water_amount',fixed=f.electric_calc_method==='fixed_price';
  if(!edit){
    if(fixed&&!hasRate(f.electric_price))e.electric_price='Nhập đơn giá điện; nhập 0 nếu miễn phí.';
    if(!hasRate(f[waterKey]))e[waterKey]='Nhập đơn giá nước; nhập 0 nếu miễn phí.';
  }else if(fixed&&!rateHistory(contract).some(r=>hasRate(r.electricity))&&!(f.updateRate&&f.rateApplyMode==='future'&&hasRate(f.electric_price))){
    e[f.updateRate?'electric_price':'updateRate']='Cần cập nhật đơn giá điện cho kỳ chưa có hóa đơn; nhập 0 nếu miễn phí.';
  }
  if(edit&&f.updateRate){
    const validBill=bills.find(b=>b.id===f.selectedRateBillId&&['pending','sent'].includes(b.status)&&!b.rent_only);
    const hasElectric=fixed&&f.electric_price!=='',hasWater=f[waterKey]!=='';
    if(!hasElectric&&!hasWater)e.updateRate='Nhập ít nhất một đơn giá cần cập nhật.';
    if(f.rateApplyMode==='bill'){
      if(!validBill)e.selectedRateBillId='Chọn hóa đơn chưa thanh toán cần cập nhật.';
      else if(hasElectric&&validBill.electric_calc_method==='split_ratio')e.electric_price='Hóa đơn đã chọn dùng chia hoá đơn tổng.';
    }else{
      if(!f.effective_from)e.effective_from='Chọn ngày hiệu lực.';
      else if(f.effective_from<start||bills.some(b=>!b.rent_only&&billPeriod(b)>=f.effective_from.slice(0,7)))e.effective_from='Ngày hiệu lực phải thuộc kỳ chưa có hóa đơn và không trước ngày bắt đầu.';
      else if(rateHistory(contract).some(x=>x.effectiveFrom===f.effective_from))e.effective_from='Ngày này đã có đơn giá. Chọn ngày hiệu lực khác.';
    }
  }
  return e;
}
export function toPreviewContract(f,room,previous){
  const meter=room.water==='Nước đồng hồ',split=f.electric_calc_method==='split_ratio';
  const waterKey=meter?'water_price':'default_water_amount',updates={};
  if(!split&&hasRate(f.electric_price))updates.electricity=Number(f.electric_price);
  if(hasRate(f[waterKey]))updates.water=Number(f[waterKey]);
  const start=f.start_date||previous?.start||referenceDate;
  const rates=!previous?[{effectiveFrom:start,electricity:null,water:null,...updates}]:f.updateRate&&f.rateApplyMode==='future'?rateChange(previous,updates,f.effective_from):rateHistory(previous);
  const display=rateAtMonth({rateHistory:rates},[referenceDate.slice(0,7),start.slice(0,7)].sort().at(-1));
  const coTenants=f.co_tenants.filter(p=>p.full_name.trim()).map(p=>({...p,name:p.full_name.trim(),registered:p.temp_residence_reg,temp_residence_start:p.temp_residence_reg?p.temp_residence_start:'',temp_residence_expiry:p.temp_residence_reg?p.temp_residence_expiry:''}));
  return {
    ...previous,name:f.full_name.trim(),phone:f.phone.trim(),email:f.email.trim()||null,
    id_card_number:previous?.id_card_number||f.id_card_number||'',rent:Number(f.monthly_rent)||0,deposit:Number(f.deposit)||0,
    service_fee:Number(f.service_fee)||0,cleaning_fee:Number(f.cleaning_fee)||0,internet_fee:Number(f.internet_fee)||0,
    payment_day:Number(f.payment_day)||previous?.payment_day||5,tenants:Number(f.num_tenants)||1,vehicles:Number(f.num_vehicles)||0,
    registered:f.temp_residence_reg,temp_residence_dec:f.temp_residence_dec,temp_residence_start:f.temp_residence_reg?f.temp_residence_start:'',temp_residence_expiry:f.temp_residence_reg?f.temp_residence_expiry:'',coTenants,
    start:f.start_date||previous?.start||referenceDate,end:f.end_date||null,split,
    electricity:display.electricity,water:display.water,rateHistory:rates,waterMethod:room.water,
    rateRepair:previous&&f.updateRate&&f.rateApplyMode==='bill'?{billId:f.selectedRateBillId,updates}:null,
    initialElectric:f.electric_reading===''?previous?.initialElectric??0:Number(f.electric_reading),
    initialWater:meter?(f.water_reading===''?previous?.initialWater??0:Number(f.water_reading)):null,notes:f.notes.trim(),
    // Keep preview selection separate from actual API/invoice processing.
    rateSelection:previous&&f.updateRate?{mode:f.rateApplyMode,billId:f.selectedRateBillId,effectiveFrom:f.effective_from||f.start_date||previous.start}:previous?.rateSelection,
  };
}
