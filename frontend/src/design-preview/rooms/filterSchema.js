import {roomUtilityDefaults} from './utilityRules.js';
import {utilityMethodLabels,utilityUnits} from '../../components/ui/utilityPresentation.js';
// Preview-only shared filter definitions for the toolbar, drawer and saved views.
export const dateFilter='Ngày hiệu lực hợp đồng',typeFilter='Loại phòng',floorFilter='Tầng';
export const electricMethod='Tiền điện',electricRate='Đơn giá điện';
export const waterMethod='Tiền nước',waterMeterRate='Đơn giá nước đồng hồ',waterFixedRate='Đơn giá nước cố định';
export const electricOptions=['Điện theo đơn giá cố định','Điện theo hóa đơn tổng'];
export const incidentOptions=['Có sự cố','Không có sự cố'];
export const viewStatuses=['Trống','Đang thuê','Sắp hết hạn'];
export const waterOptions=['Nước đồng hồ','Nước cố định'];
export const unknown='Chưa xác định';
export const amenityExamples=['Máy lạnh','Máy giặt','Ban công','Cửa sổ','Gác lửng','Bàn','Bếp','Cho phép thú cưng','Tủ lạnh','Bãi ô tô','Giờ giới nghiêm'];
export const sections=[
  ['Thông tin phòng',['Tình trạng phòng',typeFilter,floorFilter,'Diện tích']],
  ['Chi phí',['Giá thuê',electricMethod,waterMethod]],
  ['Hợp đồng và vận hành',[dateFilter,'Tiện ích','Sự cố']]
];
export const viewGroups=sections.flatMap(([,groups])=>groups);
export const rangeUnits={'Giá thuê':'₫','Diện tích':'m²',[electricRate]:utilityUnits.electric,[waterMeterRate]:utilityUnits.waterMeter,[waterFixedRate]:utilityUnits.waterFixed,[dateFilter]:''};
export const rangeLabels=Object.keys(rangeUnits);
const typedGroups=[typeFilter,floorFilter];
export const chipKey=c=>typeof c==='string'?c:('value' in c?JSON.stringify([c.label,c.value]):c.label);
export const chipGroup=c=>typeof c==='string'?c:c.label;
export const choiceChip=(group,value)=>typedGroups.includes(group)?{label:group,value}:value;
export const choiceValues=(chips,group)=>chips.filter(c=>typeof c==='object'&&c.label===group&&'value' in c).map(c=>c.value);
export const hasChoice=(chips,group,value)=>chips.some(c=>chipKey(c)===chipKey(choiceChip(group,value)));
export const setChoices=(chips,group,values,enabled)=>{
  const keys=new Set(values.map(v=>chipKey(choiceChip(group,v))));
  const next=chips.filter(c=>!keys.has(chipKey(c)));
  return enabled?[...next,...values.map(v=>choiceChip(group,v))]:next;
};
export const floorOf=r=>r.floor?.trim()||unknown;
export const typeOf=r=>r.type?.trim()||unknown;
const unique=xs=>[...new Set(xs)].sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}));
export const floorOptions=houses=>unique(houses.flatMap(h=>h.rooms.map(floorOf)));
export const typeOptions=houses=>unique(houses.flatMap(h=>h.rooms.map(typeOf)));
// Labels used by both utility filter panels; existing stored choice values are retained.
export const utilityGroups={
  [electricMethod]:{options:electricOptions,labels:[utilityMethodLabels.meter,utilityMethodLabels.split],rates:[electricRate,null]},
  [waterMethod]:{options:waterOptions,labels:[utilityMethodLabels.meter,utilityMethodLabels.perPerson],rates:[waterMeterRate,waterFixedRate]}
};
// Group prefix disambiguates the two 'Theo đồng hồ' choices in chips and saved views.
export function utilityChoiceLabel(value){
  for(const [group,def] of Object.entries(utilityGroups)){
    const index=def.options.indexOf(value);
    if(index!==-1)return (group===electricMethod?'Điện':'Nước')+': '+def.labels[index];
  }
  return value;
}
export const utilityRateLabels=Object.values(utilityGroups).flatMap(g=>g.rates.filter(Boolean));
export function utilityRateFor(group,chips,rangeFor){
  const def=utilityGroups[group],selected=def.options.filter(o=>hasChoice(chips,group,o));
  if(selected.length===1)return def.rates[def.options.indexOf(selected[0])];
  if(selected.length===0)return def.rates.find(r=>r&&[rangeFor(r)?.min,rangeFor(r)?.max].some(v=>v!=null&&v!==''))??null;
  return null;
}
export function utilityChoiceChange(group,chips,value){
  const next=setChoices(chips,group,[value],!hasChoice(chips,group,value));
  const keep=utilityRateFor(group,next,()=>({}));
  return next.filter(c=>typeof c==='string'||!utilityGroups[group].rates.includes(c.label)||c.label===keep);
}
export function waterOf(room,house){
  const meter=room.water===waterOptions[0],c=room.status==='Trống'?null:room.contractPreview;
  return {method:room.water,rate:c?c.water:house?.rates?.[meter?'waterMeter':'waterMonthly']};
}
export const fixedOptions={'Tình trạng phòng':viewStatuses,'Tiền nước':waterOptions,[electricMethod]:electricOptions,'Sự cố':incidentOptions};
export const reservedOptions=new Set(Object.values(fixedOptions).flat());
export const isAmenity=c=>typeof c==='string'&&!reservedOptions.has(c);
export function groupOptions(group,houses,tags,chips=[]){
  if(group===floorFilter||group===typeFilter)return unique([...(group===floorFilter?floorOptions(houses):typeOptions(houses)),...choiceValues(chips,group)]);
  if(group==='Tiện ích')return [...new Set([...amenityExamples,...tags,...chips.filter(isAmenity)])].filter(isAmenity);
  return fixedOptions[group]??null;
}
export const normalize=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/gi,'d').toLocaleLowerCase('vi').trim();
export function electricityOf(room,house){
  // Existing preview fixtures model expiring contracts as split billing.
  const c=room.status==='Trống'?null:room.contractPreview;
  const split=room.status==='Trống'?roomUtilityDefaults(room).electric==='split_ratio':(c?Boolean(c.split):room.status==='Sắp hết hạn');
  return {method:electricOptions[split?1:0],rate:split?null:c?c.electricity:house?.rates?.electricity};
}
export const sameChips=(a,b)=>JSON.stringify(a.map(c=>typeof c==='string'?c:[chipKey(c),c.min??null,c.max??null]).map(c=>JSON.stringify(c)).sort())===JSON.stringify(b.map(c=>typeof c==='string'?c:[chipKey(c),c.min??null,c.max??null]).map(c=>JSON.stringify(c)).sort());
