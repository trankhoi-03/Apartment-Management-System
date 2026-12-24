import {hasRate,fixedWaterCharge,rateAtMonth,splitUsageError} from './utilityRules.js';
// Storybook-only snapshots. Production resolves historical rates/readings and commits via /bills/generate.
import {referenceDate} from './roomsModel.js';
const str=n=>n==null?'':String(n);
export const monthLabel=m=>m?m.slice(5,7)+'/'+m.slice(0,4):'';
export const dateLabel=d=>d?d.slice(0,10).split('-').reverse().join('/'):'—';
export const daysInMonth=m=>{const [y,n]=m.split('-').map(Number);return new Date(Date.UTC(y,n,0)).getUTCDate();};
export function nextMonth(m,step=1){const [y,n]=m.split('-').map(Number),d=new Date(Date.UTC(y,n-1+step,1));return d.toISOString().slice(0,7);}
export function dueDate(month,paymentDay=5,start,first=false){
  let target=month,day=Number(paymentDay)||5;
  if(first&&start?.slice(0,7)===target&&Number(start.slice(8,10))>day)target=nextMonth(target);
  const dateFor=m=>m+'-'+String(Math.min(day,daysInMonth(m))).padStart(2,'0');
  if(start&&dateFor(target)<start)target=nextMonth(target);
  return dateFor(target);
}
export function finalMonth(start,end){
  if(!start||!end)return '';
  const m=end.slice(0,7);return Number(end.slice(8,10))<=Number(start.slice(8,10))?nextMonth(m,-1):m;
}
export function phaseFor(month,c){const last=finalMonth(c.start,c.end);return !last?'':month>last?'overdue':month===last?'final':'';}
const period=b=>b.service_month||b.billing_month;
const latestFirst=bills=>[...bills].sort((a,b)=>period(b).localeCompare(period(a)));
export function readingDefaults(bills,month,c,meter){
  const prev=latestFirst(bills).find(b=>period(b)<month&&!b.rent_only);
  return {electricOld:str(prev?.electric_new??c.initialElectric),waterOld:meter?str(prev?.water_new??c.initialWater):''};
}
export function adjustedRent(c,month,days,combo){
  return Math.round((Number(c.rent)||0)/daysInMonth(month)*Number(days))+(combo?Number(c.rent)||0:0);
}
export function initialBilling(c,meter,bills){
  const latest=latestFirst(bills)[0],first=!latest,month=latest?(latest.status==='pending'?period(latest):nextMonth(period(latest))):(c.start||referenceDate).slice(0,7);
  const startDay=Number(c.start?.slice(8,10))||1,pDay=c.payment_day||5;
  const days=first?(startDay>pDay?daysInMonth(month)-startDay:pDay-startDay):0;
  const adjust=days>0,combo=adjust&&startDay>pDay;
  return {first,existing:latest?.status==='pending'?latest:null,form:{
    month,adjust,combo,days:adjust?str(days):'',rent:str(adjust?adjustedRent(c,month,days,combo):c.rent),
    ...readingDefaults(bills,month,c,meter),electricNew:'',waterNew:'',electricTotal:'',electricCost:'',
    fixedWater:meter?'':str(fixedWaterCharge(rateAtMonth(c,month).water,c.tenants)),
    service:str(c.service_fee),cleaning:str(c.cleaning_fee),internet:str(c.internet_fee),
    additional:'',additionalReason:'',discount:'',discountReason:'',ackMonth:''
  }};
}
export function initialCheckout(c,meter,bills){
  const initial=initialBilling(c,meter,bills);
  return {...initial,existing:null,form:{...initial.form,adjust:false,combo:false,days:'',rent:str(c.rent)}};
}
export function validateBilling(f,c,meter,{endContract=false,history=[],otherBills=[]}={}){

  const e={};const nonnegative=k=>f[k]!==''&&Number.isFinite(Number(f[k]))&&Number(f[k])>=0;
  if(history.some(b=>period(b)===f.month&&!b.rent_only))e.month='Kỳ này đã có hóa đơn. Chọn kỳ khác hoặc kết thúc trực tiếp nếu đã chốt đủ công nợ.';
  if(c.start&&f.month<c.start.slice(0,7))e.month='Kỳ hóa đơn không được trước tháng bắt đầu hợp đồng.';
  if(!endContract&&phaseFor(f.month,c)==='overdue'&&f.ackMonth!==f.month)e.ackMonth='Xác nhận khách vẫn đang ở hoặc chọn gia hạn/kết thúc hợp đồng.';
  if(!nonnegative('rent'))e.rent='Nhập tiền thuê hợp lệ (từ 0 ₫).';
  if(f.adjust&&(f.days===''||!Number.isFinite(Number(f.days))||Number(f.days)<0||Number(f.days)>daysInMonth(f.month)))e.days='Nhập số ngày từ 0 đến '+daysInMonth(f.month)+'.';
  for(const [old,newer,unit] of [['electricOld','electricNew','điện'],...(meter?[['waterOld','waterNew','nước']]:[])]){
    if(!nonnegative(old))e[old]='Nhập chỉ số '+unit+' đầu kỳ.';
    if(!nonnegative(newer))e[newer]='Nhập chỉ số '+unit+' cuối kỳ.';
    else if(nonnegative(old)&&Number(f[newer])<Number(f[old]))e[newer]='Chỉ số cuối kỳ không được nhỏ hơn đầu kỳ.';
  }
  if(c.split){if(!nonnegative('electricTotal')||Number(f.electricTotal)<=0)e.electricTotal='Nhập tổng số điện cả nhà lớn hơn 0.';if(!nonnegative('electricCost'))e.electricCost='Nhập tổng tiền điện cả nhà (từ 0 ₫).';}
  if(!c.split&&nonnegative('electricOld')&&nonnegative('electricNew')){const split=otherBills.find(b=>period(b)===f.month&&b.electric_calc_method==='split_ratio');if(split){const issue=splitUsageError(Number(f.electricNew)-Number(f.electricOld),split.electric_total_consumed,split.electric_total_cost,f.month,otherBills);if(issue)e.electricNew=issue;}}
  if(c.split&&nonnegative('electricOld')&&nonnegative('electricNew')&&nonnegative('electricTotal')&&nonnegative('electricCost')){const issue=splitUsageError(Number(f.electricNew)-Number(f.electricOld),f.electricTotal,f.electricCost,f.month,otherBills);if(issue)e.electricTotal=issue;}
  for(const k of ['fixedWater','service','cleaning','internet','additional','discount'])if(f[k]!==''&&!nonnegative(k))e[k]='Nhập số tiền không âm.';
  return e;
}
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
export function calculateBill(f,c,meter,first){
  c=rateAtMonth(c,f.month);
  if((!c.split&&!hasRate(c.electricity))||(meter&&!hasRate(c.water))||(!meter&&f.fixedWater===''&&!hasRate(c.water)))throw Error('Chưa có đơn giá điện/nước áp dụng cho kỳ này. Hãy cập nhật đơn giá hợp đồng hoặc nhập mức nước cố định.');
  const electric=Number(f.electricNew)-Number(f.electricOld),water=meter?Number(f.waterNew)-Number(f.waterOld):0;
  if(c.split){const issue=splitUsageError(electric,f.electricTotal,f.electricCost,f.month);if(issue)throw Error(issue);}
  const electricAmount=c.split?round(electric/Number(f.electricTotal)*Number(f.electricCost)):round(electric*Number(c.electricity));
  const waterAmount=meter?round(water*Number(c.water)):Number(f.fixedWater===''?fixedWaterCharge(c.water,c.tenants):f.fixedWater);
  const rent=Number(f.rent),service=Number(f.service),cleaning=Number(f.cleaning),internet=Number(f.internet),additional=Number(f.additional),discount=Number(f.discount);
  return {id:'preview-bill-'+f.month,tenant_count:c.tenants??1,water_person_rate:meter?null:c.water,billing_month:f.month,service_month:f.month,due_date:dueDate(f.month,c.payment_day,c.start,first),status:'pending',
    electric_old:Number(f.electricOld),electric_new:Number(f.electricNew),water_old:meter?Number(f.waterOld):0,water_new:meter?Number(f.waterNew):0,
    electric_consumed:electric,water_consumed:water,electric_amount:electricAmount,water_amount:waterAmount,electric_calc_method:c.split?'split_ratio':'fixed_price',
    electric_total_consumed:c.split?Number(f.electricTotal):null,electric_total_cost:c.split?Number(f.electricCost):null,electric_unit_price:c.split?null:c.electricity,water_unit_price:meter?c.water:null,
    rent_amount:rent,service_fee:service,cleaning_fee:cleaning,internet_fee:internet,additional_fee:additional,additional_fee_reason:f.additionalReason,discount_amount:discount,discount_reason:f.discountReason,
    total_amount:Math.max(0,round(rent+electricAmount+waterAmount+service+cleaning+internet+additional-discount)),
    rent_days:f.adjust?Number(f.days):null,combo:f.adjust&&f.combo,meter};
}
// Example bills are scoped to this preview only; no changes to existing card fixtures.
export function seedBillingHistory(room,c,meter){
  if(room.billingPreviewBills)return room.billingPreviewBills;
  if(room.id==='px-5'||(c.start||referenceDate).slice(0,7)>'2026-11')return [];
  const month=room.id==='px-3'?'2026-10':room.id==='ls-4'?'2026-12':'2026-11';
  const f={...initialBilling(c,meter,[]).form,month,adjust:false,combo:false,rent:str(c.rent),electricOld:str(c.initialElectric??0),electricNew:str((c.initialElectric??0)+120),waterOld:str(c.initialWater??0),waterNew:str((c.initialWater??0)+8),electricTotal:'800',electricCost:'2500000',fixedWater:meter?'':str(fixedWaterCharge(rateAtMonth(c,month).water,c.tenants))};
  try{return [{...calculateBill(f,c,meter,false),status:room.id==='ls-4'?'pending':'sent'}];}catch{return [];}
}
