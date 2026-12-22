// Preview-only fixtures and selectors. No production API or business mutations.
export const referenceDate = '2026-12-21';
export const statusVariant = { 'Trống': 'neutral', 'Đang thuê': 'success', 'Sắp hết hạn': 'warning' };
export const tabs = ['Tất cả','Trống','Đang thuê','Sắp hết hạn','Phòng Standard','Phòng Deluxe','Phòng VIP'];
export const filterDefs = [['Trạng thái','Trống','Đang thuê','Sắp hết hạn'],['Tiện ích','Máy lạnh','Bàn','Tủ lạnh']];
export const rangeDefs = [{label:'Giá thuê',unit:'đ'},{label:'Diện tích',unit:'m²'}];
export const extraFilters = [['Tầng','Tầng 1','Tầng 2','Tầng 3'],['Tiền nước','Nước đồng hồ','Nước cố định']];
export const initialChips = ['Trống','Máy lạnh','Bàn',{label:'Diện tích',min:20,max:30},{label:'Giá thuê',min:3000000,max:4000000},'Tầng 1','Nước đồng hồ'];
export const chipKey = chip => typeof chip==='string'?chip:chip.label;
export const readRange = (chips,label) => chips.find(chip=>typeof chip!=='string'&&chip.label===label)||{};
export const fmt = n => new Intl.NumberFormat('vi-VN').format(n);
const baseRates = { electricity:3000, waterMeter:16000, waterMonthly:130000, allocation:'Theo mức tiêu thụ' };
const templates = [
  {name:'P.101',status:'Đang thuê',floor:'Tầng 1',area:24,price:3500000,water:'Nước đồng hồ',tenant:'Nguyễn Văn A',dateISO:'2027-06-21',amenities:['Máy lạnh','Bàn'],type:'Phòng Standard'},
  {name:'B.301',status:'Trống',floor:'Tầng 3',area:20,price:3200000,water:'Nước đồng hồ',dateISO:'2026-10-21',amenities:['Máy lạnh','Bàn'],type:'Phòng Standard'},
  {name:'Hoàng Gia Cao Cấp',status:'Sắp hết hạn',floor:'Tầng 2',area:30,price:4000000,water:'Nước cố định',tenant:'Trần Ngọc B',dateISO:'2026-12-31',amenities:['Máy lạnh','Tủ lạnh'],type:'Phòng Deluxe',warnings:['Có sự cố chưa xử lý']},
  {name:'Studio Phong Ánh Sáng',status:'Đang thuê',floor:'Tầng 1',area:24,price:3500000,water:'Nước cố định',tenant:'Phan Ngọc Minh',dateISO:'2027-09-01',amenities:['Bàn','Tủ lạnh'],type:'Phòng VIP'},
];
const day = 86400000;
function durationFor(room){
  const days = Math.round((Date.parse(room.dateISO)-Date.parse(referenceDate))/day);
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
  return {...room,location:room.floor,date:room.dateISO.split('-').reverse().join('/'),duration:durationFor(room)};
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
export function filterRooms(rooms,tab,query,chips){
  const selected=chips.filter(c=>typeof c==='string');
  const matchesGroup=(options,value)=>{const active=options.filter(o=>selected.includes(o));return !active.length||active.includes(value);};
  const statuses=[...filterDefs[0].slice(1),'Có sự cố'];
  const reserved=new Set([...statuses,...extraFilters.flatMap(([, ...options])=>options)]);
  const amenities=selected.filter(o=>!reserved.has(o));
  const statusSelection=statuses.filter(o=>selected.includes(o));
  const type=chips.find(c=>typeof c==='object'&&c.label==='Loại phòng')?.value;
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
    (!statusSelection.length||statusSelection.includes(r.status)||statusSelection.includes('Có sự cố')&&(r.warnings??[]).some(w=>w.toLocaleLowerCase('vi').includes('sự cố'))) &&
    (!type||r.type===type) && activeDuring(r) &&
    amenities.every(a=>(r.amenities??[]).includes(a)) &&
    matchesGroup(extraFilters[0].slice(1),r.floor) &&
    matchesGroup(extraFilters[1].slice(1),r.water) &&
    inRange(r.price,readRange(chips,'Giá thuê')) &&
    inRange(r.area,readRange(chips,'Diện tích')) &&
    (!q||[r.name,r.tenant,r.location,r.type].some(v=>normalize(v).includes(q))));
}
export function selectView(tab,chips){
  return {tab,chips:Object.hasOwn(statusVariant,tab)?chips.filter(c=>!Object.hasOwn(statusVariant,c)):chips};
}
export function applyChips(tab,oldChips,nextChips){
  const statusKey=chips=>chips.filter(c=>typeof c==='string'&&Object.hasOwn(statusVariant,c)).sort().join('|');
  return {tab:Object.hasOwn(statusVariant,tab)&&statusKey(oldChips)!==statusKey(nextChips)?'Tất cả':tab,chips:nextChips};
}
export function pageOf(rooms,page,size){
  const pages=Math.ceil(rooms.length/size);
  const current=pages?Math.max(1,Math.min(page,pages)):0;
  return {page:current,pages,rooms:current?rooms.slice((current-1)*size,current*size):[]};
}
