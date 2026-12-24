// Preview rules only: never call production APIs or mutate historical bill snapshots.
export const hasRate=v=>v!=null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0;
export const fixedWaterCharge=(rate,people=1)=>hasRate(rate)?Math.round(Number(rate)*Math.max(1,Number(people)||1)*100)/100:null;
export const billPeriod=b=>b.service_month||b.billing_month||(b.month?.includes('/')?b.month.split('/').reverse().join('-'):b.month);
export const rateHistory=c=>c.rateHistory??[{effectiveFrom:c.start||'0000-01-01',electricity:c.electricity??null,water:c.water??null}];
export function rateAtMonth(c,month){
  const entry=[...rateHistory(c)].filter(r=>r.effectiveFrom.slice(0,7)<=month).sort((a,b)=>b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
  return {...c,electricity:entry?.electricity??null,water:entry?.water??null};
}
export function rateChange(c,updates,effectiveFrom){
  const history=rateHistory(c),prior=[...history].filter(r=>r.effectiveFrom<=effectiveFrom).sort((a,b)=>b.effectiveFrom.localeCompare(a.effectiveFrom))[0]??{};
  return [...history,{electricity:prior.electricity??null,water:prior.water??null,...updates,effectiveFrom}].sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));
}
export function splitUsageError(usage,total,cost,month,otherBills=[]){
  if(!Number.isFinite(usage)||usage<0||!hasRate(total)||Number(total)<=0)return '';
  const same=otherBills.filter(b=>billPeriod(b)===month&&!b.rent_only);
  const recorded=same.reduce((sum,b)=>sum+Math.max(0,Number(b.electric_consumed)||0),0);
  if(usage>Number(total)||recorded+usage>Number(total)+1e-8)return 'Tổng điện tiêu thụ các phòng đã ghi nhận vượt tổng điện của nhà.';
  if(same.some(b=>b.electric_calc_method==='split_ratio'&&(Number(b.electric_total_consumed)!==Number(total)||Number(b.electric_total_cost)!==Number(cost))))return 'Tổng điện và tiền điện phải khớp hóa đơn tổng đã ghi nhận trong kỳ.';
  return '';
}
// Room defaults are separate from the active contract's billing methods.
export function roomUtilityDefaults(room){
  const split=room?.status!=='Trống'&&(room?.contractPreview?Boolean(room.contractPreview.split):room?.status==='Sắp hết hạn');
  return {electric:room?.electricMethodDefault??(split?'split_ratio':'fixed_price'),water:room?.waterMethodDefault??room?.water??'Nước đồng hồ'};
}
export function roomUtilityUpdate(room,electric,water){
  if(!['fixed_price','split_ratio'].includes(electric)||!['Nước đồng hồ','Nước cố định'].includes(water))throw Error('Chọn phương thức tính điện và nước hợp lệ.');
  const active=Boolean(room&&room.status!=='Trống');
  return {electricMethodDefault:electric,waterMethodDefault:active?water:undefined,water:active?room.water:water};
}
export function releaseRoomUtilities(room){
  const defaults=roomUtilityDefaults(room);
  return roomUtilityUpdate({...room,status:'Trống'},defaults.electric,defaults.water);
}
export function assertWaterMode(room,next){
  if(room&&room.status!=='Trống'&&room.water!==next)throw Error('Phòng đang có hợp đồng. Không thể đổi phương thức tính nước; thực hiện khi kết thúc hợp đồng hiện tại.');
}
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
export function repairBillRates(b,updates,meter,people){
  if(!['pending','sent'].includes(b.status)||b.rent_only)throw Error('Chỉ cập nhật đơn giá trên hóa đơn chưa thanh toán đã chọn.');
  if('electricity' in updates&&b.electric_calc_method==='split_ratio')throw Error('Hóa đơn chia hoá đơn tổng không có đơn giá điện cố định.');
  const next={...b};
  if('electricity' in updates){next.electric_unit_price=updates.electricity;next.electric_amount=round(Number(b.electric_consumed)*updates.electricity);}
  if('water' in updates){
    next.water_amount=meter?round(Number(b.water_consumed)*updates.water):fixedWaterCharge(updates.water,b.tenant_count??people);
    if(meter)next.water_unit_price=updates.water;else next.water_person_rate=updates.water;
  }
  next.total_amount=Math.max(0,round(['rent_amount','electric_amount','water_amount','service_fee','cleaning_fee','internet_fee','additional_fee'].reduce((a,k)=>a+(Number(next[k])||0),0)-(Number(next.discount_amount)||0)));
  return next;
}
