// Storybook-only saved view definitions and helpers.
export const defaultViews=['Tất cả','Trống','Đang thuê','Sắp hết hạn'];
import {dateFilter,typeFilter,floorFilter,chipKey,rangeUnits,utilityRateLabels,utilityChoiceLabel} from './filterSchema.js';
export {dateFilter,typeFilter,viewGroups,viewStatuses,waterOptions,amenityExamples} from './filterSchema.js';
export const initialViews=['Phòng Standard','Phòng Deluxe','Phòng VIP'].map(name=>({id:name,name,houseId:'all',chips:[{label:typeFilter,value:name}]}));
export const visibleViews=(views,house)=>views.filter(v=>v.houseId==='all'||v.houseId===house);
export const moveItem=(items,from,to)=>{const next=[...items];if(from<0||to<0||from>=next.length||to>=next.length)return items;next.splice(to,0,next.splice(from,1)[0]);return next;};
export function uniqueViewName(name,views,scope,exclude){
  const used=new Set([...defaultViews,...views.filter(v=>v.id!==exclude&&(v.houseId===scope||v.houseId==='all'||scope==='all')).map(v=>v.name)].map(s=>s.trim().toLocaleLowerCase('vi')));
  if(!used.has(name.trim().toLocaleLowerCase('vi')))return name.trim();
  for(let i=1;;i++){const candidate=name.trim()+(i===1?' (bản sao)':' (bản sao '+i+')');if(!used.has(candidate.toLocaleLowerCase('vi')))return candidate;}
}
export const selectionKey=chipKey;
const displayDate=v=>v?v.split('-').reverse().join('/'):'';
const amount=(v,unit)=>unit==='đ'&&v>=1e6&&v%1000===0?new Intl.NumberFormat('vi-VN').format(v/1e6)+' triệu':new Intl.NumberFormat('vi-VN').format(v)+' '+unit;
export function viewChipText(c){
  if(typeof c==='string')return utilityChoiceLabel(c);
  if(c.label===typeFilter)return 'Loại phòng: '+c.value;
  if(c.label===floorFilter)return c.value==='Chưa xác định'?'Tầng: Chưa xác định':c.value;
  if(c.label===dateFilter)return c.min&&c.max?displayDate(c.min)+' – '+displayDate(c.max):c.min?'Từ '+displayDate(c.min):'Đến '+displayDate(c.max);
  const unit=c.label==='Giá thuê'?'đ':rangeUnits[c.label],format=v=>amount(v,unit);
  const summary=c.min!=null&&c.max!=null?format(c.min)+' – '+format(c.max):c.min!=null?'≥ '+format(c.min):'≤ '+format(c.max);
  return utilityRateLabels.includes(c.label)?c.label+': '+summary:summary;
}
export function setViewRange(chips,label,min,max){
  const index=chips.findIndex(c=>selectionKey(c)===label);
  if(min==null&&max==null)return chips.filter(c=>selectionKey(c)!==label);
  const item={label,min,max};return index===-1?[...chips,item]:chips.map((c,i)=>i===index?item:c);
}
export function validateView(name,chips,views,houseId,editId){
  if(!name.trim())return 'Vui lòng nhập tên chế độ xem.';
  if(name.trim().length>60)return 'Tên chế độ xem tối đa 60 ký tự.';
  if(uniqueViewName(name,views,houseId,editId)!==name.trim())return 'Tên chế độ xem đã tồn tại.';
  if(!chips.length)return 'Chọn ít nhất một điều kiện lọc.';
  for(const c of chips){
    if(typeof c==='string'||'value' in c)continue;
    if(c.label!==dateFilter&&[c.min,c.max].some(v=>v!=null&&(!Number.isFinite(v)||v<0)))return c.label+': nhập giá trị không âm.';
    if(c.min!=null&&c.max!=null&&c.min>c.max)return c.label+': giá trị Từ không được lớn hơn Đến.';
  }
  return '';
}
