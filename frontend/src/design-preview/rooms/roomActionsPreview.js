import {electricMethodLabel,waterMethodLabel,utilityRateText,utilityUnits} from '../../components/ui/utilityPresentation.js';
// Storybook-only snapshot logic. Production uses POST /incidents and GET /contracts/{id}/export-word.
export function makeIncident(room,description,handlerInfo){
  if(!description.trim())throw Error('Vui lòng nhập mô tả sự cố.');
  return {room_id:room.id,description:description.trim(),handler_info:handlerInfo.trim()||null,status:'received'};
}

export const contractFilename=room=>'Hợp Đồng Phòng '+String(room.name).replace(/[<>:"/\\|?*\x00-\x1f]/g,'-')+' - Mẫu.docx';
const esc=value=>String(value??'Chưa có thông tin').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
const date=value=>value?value.split('-').reverse().join('/'):'Không xác định';
const money=value=>value==null?'Chưa có thông tin':new Intl.NumberFormat('vi-VN').format(value)+' VNĐ';
const paragraph=(value,bold=false)=>'<w:p><w:r>'+(bold?'<w:rPr><w:b/></w:rPr>':'')+'<w:t xml:space="preserve">'+esc(value)+'</w:t></w:r></w:p>';
// Minimal standards-compliant, stored ZIP: only the three parts required by a simple DOCX.
function crc32(bytes){
  let crc=0xffffffff;
  for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return (crc^0xffffffff)>>>0;
}
export function zip(files,mime="application/vnd.openxmlformats-officedocument.wordprocessingml.document"){
  const enc=new TextEncoder(),local=[],central=[];
  let offset=0,centralSize=0;
  const header=(size,values)=>{const bytes=new Uint8Array(size),v=new DataView(bytes.buffer);for(const [pos,width,num] of values){if(width===4)v.setUint32(pos,num,true);else v.setUint16(pos,num,true);}return bytes;};
  for(const [filename,source] of Object.entries(files)){
    const name=enc.encode(filename),data=enc.encode(source),crc=crc32(data),len=data.length;
    const lh=header(30,[[0,4,0x04034b50],[4,2,20],[14,4,crc],[18,4,len],[22,4,len],[26,2,name.length]]);
    const ch=header(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[16,4,crc],[20,4,len],[24,4,len],[28,2,name.length],[42,4,offset]]);
    local.push(lh,name,data);central.push(ch,name);offset+=lh.length+name.length+len;centralSize+=ch.length+name.length;
  }
  const count=Object.keys(files).length,end=header(22,[[0,4,0x06054b50],[8,2,count],[10,2,count],[12,4,centralSize],[16,4,offset]]);
  return new Blob([...local,...central,end],{type:mime});
}

export function contractSampleDocx(room,house,contract){
  if(!contract)throw Error('Phòng chưa có hợp đồng để xuất.');
  const lines=[
    ['BẢN MẪU – KHÔNG CÓ GIÁ TRỊ KÝ KẾT',true],
    ['THÔNG TIN HỢP ĐỒNG THUÊ PHÒNG '+room.name,true],
    ['Nhà: '+house.name],['Địa chỉ: '+(house.address||'Chưa có thông tin')],
    ['Khách thuê đại diện: '+(contract.name||'Chưa có thông tin')],['Số điện thoại: '+(contract.phone||'Chưa có thông tin')],
    ['Ngày bắt đầu: '+date(contract.start)],['Ngày kết thúc: '+date(contract.end)],
    ['Tiền thuê: '+money(contract.rent)+' / tháng'],['Tiền đặt cọc: '+money(contract.deposit)],
    ['Số người ở: '+(contract.tenants??'Chưa có thông tin')],['Số xe: '+(contract.vehicles??'Chưa có thông tin')],
    ['Người ở cùng: '+((contract.coTenants??[]).map(p=>p.name).join(', ')||'Không có')],
    ['Phương thức tính tiền điện: '+electricMethodLabel(contract.split)],
    ...(!contract.split?[['Đơn giá điện: '+utilityRateText(contract.electricity,utilityUnits.electric)]]:[]),
    ['Phương thức tính tiền nước: '+waterMethodLabel(room.water==='Nước đồng hồ')],
    ['Đơn giá nước: '+utilityRateText(contract.water,room.water==='Nước đồng hồ'?utilityUnits.waterMeter:utilityUnits.waterFixed)],
    ['Chỉ số điện ban đầu: '+(contract.initialElectric??'Chưa có thông tin')+' kWh'],
    ...(room.water==='Nước đồng hồ'?[['Chỉ số nước ban đầu: '+(contract.initialWater??'Chưa có thông tin')+' m³']]:[]),
    ['Đặc điểm & nội thất: '+((room.amenities??[]).join(', ')||'Không có')],
    ['Ghi chú: '+(contract.notes||'Không có')],['Tài liệu minh họa từ Storybook. Bản sản phẩm sử dụng mẫu Word được cấu hình theo nhà.']
  ];
  const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return zip({
    '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':xml+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+lines.map(([line,bold])=>paragraph(line,bold)).join('')+'<w:sectPr/></w:body></w:document>'
  });
}
