import {chipKey, viewStatuses, waterOptions, electricOptions, incidentOptions, electricRate, typeFilter, floorFilter, choiceValues, isAmenity, floorOf, typeOf, electricityOf, waterOf, waterMeterRate, waterFixedRate, sameChips} from './filterSchema.js';
export {chipKey};
// Preview-only fixtures and selectors. No production API or business mutations.
export const referenceDate = '2026-12-21';
export const statusVariant = { 'Trống': 'neutral', 'Đang thuê': 'success', 'Sắp hết hạn': 'warning' };
export const tabs = ['Tất cả','Trống','Đang thuê','Sắp hết hạn','Phòng Standard','Phòng Deluxe','Phòng VIP'];
export const filterDefs = [['Trạng thái',...viewStatuses],['Tiện ích','Máy lạnh','Bàn','Tủ lạnh']];
export const rangeDefs = [{label:'Giá thuê',unit:'đ'},{label:'Diện tích',unit:'m²'}];
export const initialChips = ['Trống','Máy lạnh','Bàn',{label:'Diện tích',min:20,max:30},{label:'Giá thuê',min:3000000,max:4000000},{label:floorFilter,value:'Tầng 1'},'Nước đồng hồ'];
export const readRange = (chips,label) => chips.find(chip=>typeof chip!=='string'&&chip.label===label&&!('value' in chip))||{};
export const fmt = n => new Intl.NumberFormat('vi-VN').format(n);
const baseRates = { electricity:3000, waterMeter:16000, waterMonthly:130000, allocation:'Theo mức tiêu thụ' };
const templates = [
  {name:'P.101',status:'Đang thuê',floor:'Tầng 1',area:24,price:3500000,water:'Nước đồng hồ',tenant:'Nguyễn Văn A',dateISO:'2027-06-21',amenities:['Máy lạnh','Bàn'],type:'Phòng Standard'},
  {name:'B.301',status:'Trống',floor:'Tầng 3',area:20,price:3200000,water:'Nước đồng hồ',dateISO:'2026-10-21',amenities:['Máy lạnh','Bàn'],type:'Phòng Standard'},
  {name:'Hoàng Gia Cao Cấp',status:'Sắp hết hạn',floor:'Tầng 2',area:30,price:4000000,water:'Nước cố định',tenant:'Trần Ngọc B',dateISO:'2026-12-31',amenities:['Máy lạnh','Tủ lạnh'],type:'Phòng Deluxe',warnings:['Có sự cố chưa xử lý']},
  {name:'Studio Phong Ánh Sáng',status:'Đang thuê',floor:'Tầng 1',area:24,price:3500000,water:'Nước cố định',tenant:'Phan Ngọc Minh',dateISO:'2027-09-01',amenities:['Bàn','Tủ lạnh'],type:'Phòng VIP'},
];
const day = 86400000;
export function contractDaysRemaining(end){
  const days=(Date.parse(end)-Date.parse(referenceDate))/day;
  return Number.isFinite(days)?Math.round(days):null;
}
export const contractStatus=end=>{const days=contractDaysRemaining(end);return days!==null&&days<=30?'Sắp hết hạn':'Đang thuê';};
export const needsResidenceRegistration=c=>Boolean(c&&(!c.registered||(c.coTenants??[]).some(p=>!p.registered)));
export const parseRoomArea=raw=>/^\d+(?:[.,]\d+)?$/.test(String(raw??'').trim())&&Number.isFinite(Number(String(raw).replace(',','.')))?Number(String(raw).replace(',','.')):null;
export const roomTypeChoices=houses=>[...new Set([...tabs.slice(4),...houses.flatMap(h=>h.rooms.map(r=>r.type).filter(Boolean))])];
function durationFor(room){
  const days = contractDaysRemaining(room.dateISO);
  if(room.status==='Trống')return 'Đã trống '+Math.max(0,-days)+' ngày';
  return days<0?'Đã hết hạn '+(-days)+' ngày':days===0?'Hết hạn hôm nay':days<30?'Còn '+days+' ngày':'Còn khoảng '+Math.round(days/30.44)+' tháng';
}
const houses = [
  {id:'px',name:'Nhà Phạm Văn Xảo',address:'15 Phạm Văn Xảo, Phường abc',count:21,rates:{...baseRates}},
  {id:'ls',name:'Nhà Lê Văn Sỹ',address:'429/26 Lê Văn Sỹ, Phường abc',count:12,rates:{...baseRates}},
  {id:'third',name:'Nhà Nguyễn Văn Trỗi',address:'Nguyễn Văn Trỗi, Phường abc',count:17,rates:{...baseRates,electricity:3500,waterMeter:18000,waterMonthly:150000}},
];
const lastNames = ['Nguyễn','Trần','Lê','Phạm','Hoàng','Võ','Đặng','Bùi'];
const givenNames = ['Minh Anh','Thanh Hà','Quang Huy','Thu Trang','Đức Anh','Khánh Linh','Bảo Ngọc','Tuấn Anh'];
export const houseData = houses.map(h=>({...h,rooms:Array.from({length:h.count},(_,i)=>{
  let room={...templates[i%4],id:h.id+'-'+(i+1)};
  if(i>=4){
    const floor=i%4===1?1:1+(i%3);
    room={...room,name:'P.'+floor+String(i+1).padStart(2,'0'),floor:'Tầng '+floor,
      type:tabs[4+i%3],price:room.price+(i%3)*100000,area:room.area+(i%3),
      tenant:room.status==='Trống'?undefined:lastNames[i%8]+' '+givenNames[Math.floor(i/8)%8],
      warnings:room.status==='Trống'?[]:i%8===4?['Chưa đăng ký tạm trú']:i%8===7?['Chưa đăng ký tạm trú','Có sự cố chưa xử lý']:room.warnings||[]};
  }
  return {...room,cost:room.price,price:room.status==='Trống'?null:room.price,location:room.floor,date:room.dateISO.split('-').reverse().join('/'),duration:durationFor(room)};
})}));
export const sameRateHouses = houseData.map(h=>({...h,rates:{...baseRates}}));
export const emptyHouse = {...houseData[0],count:0,rooms:[]};
export function getRateState(houses,selected){
  const scoped=selected==='all'?houses:houses.filter(h=>h.id===selected);
  if(!scoped.length||scoped.some(h=>!h.rates))return {kind:'missing',rates:null};
  const first=scoped[0].rates;
  const same=scoped.every(h=>Object.keys(first).every(k=>h.rates[k]===first[k])&&Object.keys(h.rates).length===Object.keys(first).length);
  return same?{kind:'common',rates:first}:{kind:'mixed',rates:null};
}
const normalize = value => String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/gi,'d').toLowerCase().trim();
function inRange(value,range){
  return (range.min==null&&range.max==null) || (typeof value==='number'&&Number.isFinite(value)&&(range.min==null||value>=range.min)&&(range.max==null||value<=range.max));
}
export function filterRooms(rooms,tab,query,chips,house){
  const selected=chips.filter(c=>typeof c==='string');
  const matchesGroup=(options,value)=>{const active=options.filter(o=>selected.includes(o));return !active.length||active.includes(value);};
  const amenities=selected.filter(isAmenity);
  const types=choiceValues(chips,typeFilter),floors=choiceValues(chips,floorFilter);
  const dates=readRange(chips,'Ngày hiệu lực hợp đồng');
  const activeDuring=r=>{
    if(dates.min==null&&dates.max==null)return true;
    if(r.status==='Trống')return false;
    const end=r.contractPreview?.end??r.dateISO;
    const start=r.contractPreview?.start??(end?String(Number(end.slice(0,4))-1)+end.slice(4):null);
    return Boolean(start)&&(!dates.max||start<=dates.max)&&(!dates.min||!end||end>=dates.min);
  };
  const q=normalize(query);
  return rooms.filter(r=>
    (tab==='Tất cả'||r.status===tab||r.type===tab) &&
    matchesGroup(viewStatuses,r.status) &&
    matchesGroup(incidentOptions,(r.warnings??[]).some(w=>w.toLocaleLowerCase('vi').includes('sự cố'))?incidentOptions[0]:incidentOptions[1]) &&
    (!types.length||types.includes(typeOf(r))) && activeDuring(r) &&
    amenities.every(a=>(r.amenities??[]).includes(a)) &&
    (!floors.length||floors.includes(floorOf(r))) &&
    matchesGroup(waterOptions,r.water) &&
    inRange(r.water===waterOptions[0]?waterOf(r,house).rate:null,readRange(chips,waterMeterRate)) &&
    inRange(r.water===waterOptions[1]?waterOf(r,house).rate:null,readRange(chips,waterFixedRate)) &&
    matchesGroup(electricOptions,electricityOf(r,house).method) &&
    inRange(electricityOf(r,house).rate,readRange(chips,electricRate)) &&
    inRange(r.status==='Trống'?(r.cost??r.price):r.price,readRange(chips,'Giá thuê')) &&
    inRange(r.area,readRange(chips,'Diện tích')) &&
    (!q||[r.name,r.tenant,r.location,r.type].some(v=>normalize(v).includes(q))));
}
export function selectView(tab,chips){
  return {tab,chips:Object.hasOwn(statusVariant,tab)?chips.filter(c=>!Object.hasOwn(statusVariant,c)):chips};
}
export const effectiveChips=(tab,chips)=>Object.hasOwn(statusVariant,tab)?[tab,...chips.filter(c=>c!==tab)]:chips;
export function applyChips(tab,oldChips,nextChips){
  if(tab!=='Tất cả'&&!Object.hasOwn(statusVariant,tab))return {tab:sameChips(oldChips,nextChips)?tab:'Tất cả',chips:nextChips};
  if(Object.hasOwn(statusVariant,tab)){
    const statuses=nextChips.filter(c=>viewStatuses.includes(c));
    if(statuses.length===1&&statuses[0]===tab)return {tab,chips:nextChips.filter(c=>c!==tab)};
    return {tab:'Tất cả',chips:nextChips};
  }
  return {tab,chips:nextChips};
}
export function pageOf(rooms,page,size){
  const pages=Math.ceil(rooms.length/size);
  const current=pages?Math.max(1,Math.min(page,pages)):0;
  return {page:current,pages,rooms:current?rooms.slice((current-1)*size,current*size):[]};
}
