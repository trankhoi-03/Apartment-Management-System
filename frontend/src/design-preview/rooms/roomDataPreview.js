import {assertWaterMode} from './utilityRules.js';
import {electricMethodLabel,waterMethodLabel} from '../../components/ui/utilityPresentation.js';
// Local-only XLSX preview; production calls /data/template, /data/import and /data/export.
import {zip} from './roomActionsPreview.js';
import {referenceDate,parseRoomArea} from './roomsModel.js';
export const roomColumns=['Tên nhà','Số Phòng','Giá thuê (VNĐ)','Diện tích (m2)','Trạng thái (Trống hoặc Đang thuê)','Đồng hồ nước (Có hoặc Không)','Đặc điểm & Nội thất'];
export const contractColumns=['Tên nhà','Số phòng','Khách thuê','Số điện thoại','Email','Ngày bắt đầu','Ngày kết thúc','Tiền thuê','Tiền cọc','Phí dịch vụ','Phí vệ sinh','Phí internet','Giá điện (đ/kWh)','Giá nước (đ/m3)','Đơn giá nước cố định (đ/người/tháng)','Số người','Người ở cùng','Số xe','Trạng thái (Đang thuê hoặc Đã kết thúc)','Ghi chú','Phương thức tính tiền điện','Phương thức tính tiền nước'];
export const templateFilename='Mẫu Nhập Liệu Phòng Trọ.xlsx';
export const exportFilename='Dữ liệu Phòng Trọ '+referenceDate.split('-').reverse().join('-')+' - Mẫu.xlsx';
const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships',xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
function col(i){let s='';while(i>=0){s=String.fromCharCode(65+i%26)+s;i=Math.floor(i/26)-1;}return s;}
function sheet(rows,template,i){
  const data=rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,c)=>typeof v==='number'&&Number.isFinite(v)?'<c r="'+col(c)+(r+1)+'"><v>'+v+'</v></c>':'<c r="'+col(c)+(r+1)+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>').join('')+'</row>').join('');
  const validation=template?(i===0?'<dataValidations count="2"><dataValidation type="list" allowBlank="1" sqref="E2:E1000"><formula1>"Trống,Đang thuê"</formula1></dataValidation><dataValidation type="list" allowBlank="1" sqref="F2:F1000"><formula1>"Có,Không"</formula1></dataValidation></dataValidations>':'<dataValidations count="3"><dataValidation type="list" allowBlank="1" sqref="S2:S1000"><formula1>"Đang thuê,Đã kết thúc"</formula1></dataValidation><dataValidation type="list" allowBlank="1" sqref="U2:U1000"><formula1>"Theo đồng hồ,Chia hoá đơn tổng"</formula1></dataValidation><dataValidation type="list" allowBlank="1" sqref="V2:V1000"><formula1>"Theo đồng hồ,Cố định theo người"</formula1></dataValidation></dataValidations>'):'';
  return xml+'<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="'+rows[0].length+'" width="24" customWidth="1"/></cols><sheetData>'+data+'</sheetData>'+validation+'</worksheet>';
}
export function workbookBlob(rooms=[],contracts=[],template=false){
  const names=['Phòng','Hợp đồng'];
  return zip({
    '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+names.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>',
    '_rels/.rels':xml+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':xml+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+names.map((n,i)=>'<sheet name="'+n+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
    'xl/_rels/workbook.xml.rels':xml+'<Relationships xmlns="'+pkg+'">'+names.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>',
    'xl/worksheets/sheet1.xml':sheet([roomColumns,...rooms],template,0),
    'xl/worksheets/sheet2.xml':sheet([contractColumns,...contracts],template,1)
  },mime);
}
export function exportRows(houses,details){
  const rooms=[],contracts=[];
  const date=v=>v?v.split('-').reverse().join('/'):'';
  for(const h of houses)for(const r of h.rooms){
    const {cost,contract}=details(r,h),meter=r.water==='Nước đồng hồ';
    rooms.push([h.name,r.name,cost??'',r.area??'',r.status==='Trống'?'Trống':'Đang thuê',meter?'Có':'Không',(r.amenities??[]).join(', ')]);
    for(const c of [...(r.endedContracts??[]),...(contract?[contract]:[])]){
      const cMeter=c.waterMethod?c.waterMethod==='Nước đồng hồ':meter;
      contracts.push([h.name,r.name,c.name??'',c.phone??'',c.email??'',date(c.start),date(c.end),c.rent??0,c.deposit??0,c.service_fee??0,c.cleaning_fee??0,c.internet_fee??0,c.split?'':c.electricity??'',cMeter?c.water??'':'',cMeter?'':c.water??'',c.tenants??'',(c.coTenants??[]).map(p=>p.name).join(', '),c.vehicles??'',c.status==='ended'?'Đã kết thúc':'Đang thuê',c.notes??'',electricMethodLabel(c.split),waterMethodLabel(cMeter)]);
    }
  }
  return {rooms,contracts};
}
export function downloadWorkbook(blob,name){
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);
  try{link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
}
export function checkFile(file){
  if(!file?.name.toLowerCase().endsWith('.xlsx'))throw Error('Vui lòng chọn tệp Excel .xlsx.');
  if(!file.size||file.size>60*1024*1024)throw Error('Tệp phải có dữ liệu và không vượt quá 60 MB.');
}
// Bounded ZIP and XML reading for ordinary Excel files (stored or standard deflate).
async function archive(file){
  checkFile(file);const data=await file.arrayBuffer(),v=new DataView(data),decoder=new TextDecoder();
  let end=-1;for(let i=v.byteLength-22;i>=Math.max(0,v.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break;}
  if(end<0)throw Error('File Excel bị lỗi hoặc không đúng định dạng.');
  let offset=v.getUint32(end+16,true);const entries=new Map(),count=v.getUint16(end+10,true);
  if(count>4096)throw Error('File Excel quá phức tạp cho bản xem trước.');
  for(let i=0;i<count;i++){
    if(offset+46>v.byteLength||v.getUint32(offset,true)!==0x02014b50)throw Error('File Excel bị lỗi cấu trúc.');
    const method=v.getUint16(offset+10,true),packed=v.getUint32(offset+20,true),size=v.getUint32(offset+24,true),n=v.getUint16(offset+28,true),extra=v.getUint16(offset+30,true),comment=v.getUint16(offset+32,true),local=v.getUint32(offset+42,true);
    const name=decoder.decode(new Uint8Array(data,offset+46,n));entries.set(name,{method,packed,size,local});offset+=46+n+extra+comment;
  }
  return async name=>{
    const entry=entries.get(name);if(!entry)return null;
    const {method,packed,size,local}=entry;
    if(size>20*1024*1024||local+30>data.byteLength||v.getUint32(local,true)!==0x04034b50)throw Error('Nội dung Excel quá lớn hoặc bị lỗi.');
    const pos=local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true);
    const bytes=new Uint8Array(data,pos,packed);
    if(method===0)return decoder.decode(bytes);
    if(method!==8)throw Error('Kiểu nén Excel này chưa được hỗ trợ.');
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const chunks=[];let total=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>20*1024*1024){await reader.cancel();throw Error('Nội dung Excel quá lớn cho bản xem trước.');}chunks.push(value);}}
    finally{reader.releaseLock();}
    return new TextDecoder().decode(await new Blob(chunks).arrayBuffer());
  };
}
function parseXml(content){
  if(!content||/<!DOCTYPE/i.test(content))throw Error('Không tìm thấy hoặc không đọc được nội dung Excel.');
  const doc=new DOMParser().parseFromString(content,'application/xml');
  if(doc.querySelector('parsererror'))throw Error('File Excel bị lỗi nội dung.');return doc;
}
const tags=(el,name)=>[...el.getElementsByTagNameNS('*',name)];
export async function readRoomSheet(file){
  const get=await archive(file),book=parseXml(await get('xl/workbook.xml')),subjects=tags(book,'sheet');
  const target=subjects.find(s=>s.getAttribute('name')==='Phòng')??subjects[0];if(!target)throw Error('File Excel không có sheet dữ liệu.');
  const relations=parseXml(await get('xl/_rels/workbook.xml.rels')),id=target.getAttributeNS(rel,'id')||target.getAttribute('r:id');
  const path=tags(relations,'Relationship').find(r=>r.getAttribute('Id')===id)?.getAttribute('Target');
  if(!path||path.includes('..'))throw Error('Không tìm thấy sheet Phòng.');
  const shared=await get('xl/sharedStrings.xml'),strings=shared?tags(parseXml(shared),'si').map(si=>tags(si,'t').map(t=>t.textContent).join('')):[];
  const doc=parseXml(await get(path.startsWith('/')?path.slice(1):'xl/'+path));
  const rows=tags(doc,'row').map(row=>{
    const cells=[];for(const c of tags(row,'c')){
      const ref=c.getAttribute('r')||'',letters=ref.match(/^[A-Z]+/)?.[0];if(!letters)continue;
      let index=0;for(const letter of letters)index=index*26+letter.charCodeAt(0)-64;index--;
      if(index>255)continue;
      const type=c.getAttribute('t'),raw=tags(c,'v')[0]?.textContent??'';
      cells[index]=type==='s'?(strings[Number(raw)]??''):type==='inlineStr'?tags(c,'t').map(t=>t.textContent).join(''):raw;
    }return {line:Number(row.getAttribute('r'))||1,cells};
  });
  return rows;
}
export function planImport(rows,houses){
  const header=rows[0]?.cells??[],find=name=>header.findIndex(v=>String(v??'').trim()===name);
  if(find('Tên nhà')<0||find('Số Phòng')<0)throw Error("Sheet Phòng thiếu cột 'Tên nhà' hoặc 'Số Phòng'.");
  const entries=[],seen=new Set(),newHouses=new Set();let added=0,updated=0;
  for(const {line,cells} of rows.slice(1)){
    if(!cells.some(v=>String(v??'').trim()))continue;
    const val=(...names)=>{for(const n of names){const x=cells[find(n)];if(x!=null&&String(x).trim())return String(x).trim();}return '';};
    const houseName=val('Tên nhà'),name=val('Số Phòng');if(!houseName||!name)throw Error('Dòng '+line+': thiếu tên nhà hoặc số phòng.');
    const key=JSON.stringify([houseName,name]);if(seen.has(key))throw Error('Dòng '+line+': phòng bị trùng trong file.');seen.add(key);
    const matches=houses.filter(h=>h.name===houseName);if(matches.length>1)throw Error('Dòng '+line+': tên nhà không duy nhất.');
    const house=matches[0],existing=house?.rooms.find(r=>r.name===name);if(!house)newHouses.add(houseName);
    const rentVal=val('Giá thuê (VNĐ)'),legacyRent=val('Giá vốn (VNĐ)'),areaVal=val('Diện tích (m2)');
    if(rentVal&&legacyRent&&Number(rentVal)!==Number(legacyRent))throw Error('Dòng '+line+': hai cột giá thuê có giá trị mâu thuẫn.');
    const costVal=rentVal||legacyRent;
    if(!costVal&&!existing)throw Error('Dòng '+line+': nhập giá thuê cho phòng mới.');
    const cost=costVal?Number(costVal):existing?.cost??null,area=areaVal?parseRoomArea(areaVal):existing?.area??null;
    if(costVal&&(!Number.isFinite(cost)||cost<0)||areaVal&&area===null)throw Error('Dòng '+line+': giá thuê hoặc diện tích không hợp lệ.');
    const legacy=val('Đồng hồ nước (Có hoặc Không)','Đồng hồ nước').toLocaleLowerCase('vi'),method=val('Phương thức tính tiền nước').toLocaleLowerCase('vi');
    if(legacy&&!['có','không'].includes(legacy))throw Error('Dòng '+line+': đồng hồ nước phải là Có hoặc Không.');
    if(method&&!['theo đồng hồ','cố định theo người'].includes(method))throw Error('Dòng '+line+': phương thức tính tiền nước không hợp lệ.');
    if(method&&legacy&&(method==='theo đồng hồ')!==(legacy==='có'))throw Error('Dòng '+line+': hai cột phương thức nước mâu thuẫn.');
    if(!method&&!legacy&&!existing)throw Error('Dòng '+line+': chọn phương thức tính nước cho phòng mới.');
    const water=method||legacy?(method==='theo đồng hồ'||legacy==='có'?'Nước đồng hồ':'Nước cố định'):existing.water;
    try{assertWaterMode(existing,water);}catch(e){throw Error('Dòng '+line+': '+e.message);}
    const amenitiesVal=val('Đặc điểm & Nội thất');
    const amenities=amenitiesVal?amenitiesVal.split(',').map(s=>s.trim()).filter(Boolean):[...(existing?.amenities??[])];
    entries.push({houseName,name,cost,area,water,amenities,existing:Boolean(existing)});
    existing?updated++:added++;
    if(entries.length>1000)throw Error('Bản xem trước hỗ trợ tối đa 1.000 phòng mỗi lần nhập.');
  }
  if(!entries.length)throw Error('File chưa có dòng dữ liệu phòng. Hãy điền file mẫu trước khi nhập.');
  return {entries,added,updated,newHouses:newHouses.size};
}
