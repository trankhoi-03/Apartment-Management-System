import {test} from 'node:test';
import assert from 'node:assert/strict';
import {houseData,initialChips,sameRateHouses,emptyHouse,getRateState,filterRooms,selectView,applyChips,pageOf} from './roomsModel.js';
const rooms=houseData[0].rooms;
test('fixture counts, unique names, consistent dates, and genuine issues',()=>{
  assert.equal(houseData.reduce((n,h)=>n+h.rooms.length,0),50);
  for(const h of houseData){
    assert.equal(h.rooms.length,h.count);
    assert.equal(new Set(h.rooms.map(r=>r.name)).size,h.count);
    for(const r of h.rooms){
      assert.ok(r.date&&r.duration&&r.floor&&r.type&&r.amenities.length);
      if(r.status==='Trống')assert.ok(!r.tenant&&!r.warnings?.length);
      if(r.status==='Sắp hết hạn')assert.equal(r.duration,'Còn 10 ngày');
    }
  }
});
test('all, status view, custom type, case/diacritic search',()=>{
  assert.equal(filterRooms(rooms,'Tất cả','',[]).length,21);
  assert.equal(filterRooms(rooms,'Đang thuê','',[]).length,11);
  assert.equal(filterRooms(rooms,'Trống','',[]).length,5);
  assert.equal(filterRooms(rooms,'Tất cả',' Hoang Gia ',[]).length,1);
  assert.ok(filterRooms(rooms,'Phòng VIP','',[]).every(r=>r.type==='Phòng VIP'));
});
test('all filter groups, intersection and inclusive range boundaries',()=>{
  const matches=filterRooms(rooms,'Tất cả','',initialChips);
  assert.ok(matches.length>0);
  assert.ok(matches.every(r=>r.status==='Trống'&&r.amenities.includes('Máy lạnh')&&r.amenities.includes('Bàn')&&r.area>=20&&r.area<=30&&r.price>=3000000&&r.price<=4000000&&r.floor==='Tầng 1'&&r.water==='Nước đồng hồ'));
  assert.equal(filterRooms(rooms,'Tất cả','',[{label:'Giá thuê',min:99999999}]).length,0);
  assert.ok(filterRooms(rooms,'Tất cả','',['Trống','Đang thuê']).every(r=>r.status!=='Sắp hết hạn'));
  const exact=filterRooms(rooms,'Tất cả','',[{label:'Giá thuê',min:3500000,max:3500000}]);
  assert.ok(exact.length&&exact.every(r=>r.price===3500000));
});
test('switching presets resolves conflicting status chips, keeps other filters',()=>{
  assert.deepEqual(selectView('Đang thuê',['Trống','Bàn']),{tab:'Đang thuê',chips:['Bàn']});
  assert.deepEqual(applyChips('Đang thuê',['Bàn'],['Bàn','Trống']),{tab:'Tất cả',chips:['Bàn','Trống']});
  assert.equal(applyChips('Phòng VIP',[],['Trống']).tab,'Phòng VIP');
  assert.equal(applyChips('Đang thuê',[],['Bàn']).tab,'Đang thuê');
});
test('pagination clamps, complete last page and empty',()=>{
  assert.equal(pageOf(rooms,1,8).rooms.length,8);
  assert.equal(pageOf(rooms,10,8).page,3);
  assert.equal(pageOf(rooms,3,8).rooms.length,5);
  assert.deepEqual(pageOf([],2,8),{page:0,pages:0,rooms:[]});
});
test('rates: selected house, shared, mixed, missing',()=>{
  assert.equal(getRateState(houseData,'all').kind,'mixed');
  assert.equal(getRateState(sameRateHouses,'all').rates.electricity,3000);
  assert.equal(getRateState(houseData,'third').rates.electricity,3500);
  assert.equal(getRateState([],'all').kind,'missing');
  assert.equal(getRateState([{...emptyHouse,rates:null}],'all').kind,'missing');
});

import {initialCheckout, validateBilling, calculateBill} from './billingPreview.js';
test('checkout: full monthly rent, duplicate period guard, no overdue acknowledgement, meter validation',()=>{
  const contract={start:'2026-01-01',end:'2026-11-30',rent:3500000,payment_day:5,electricity:3000,water:16000,initialElectric:100,initialWater:10};
  const history=[{billing_month:'2026-12',status:'pending',electric_new:220,water_new:18}];
  const {form,existing}=initialCheckout(contract,true,history);
  assert.equal(existing,null);
  assert.equal(form.rent,'3500000');
  assert.equal(form.adjust,false);
  assert.ok(validateBilling(form,contract,true,{endContract:true,history}).month);
  const next={...form,month:'2027-01',electricOld:'220',electricNew:'219',waterOld:'18',waterNew:'23'};
  assert.ok(validateBilling(next,contract,true,{endContract:true,history}).electricNew);
  next.electricNew='270';
  assert.deepEqual(validateBilling(next,contract,true,{endContract:true,history}),{});
  assert.equal(calculateBill(next,contract,true,false).total_amount,3730000);
});

import {makeIncident,contractFilename,contractSampleDocx} from './roomActionsPreview.js';
test('incident requires description and trims optional handler',()=>{
  const room={id:'test-room'};
  assert.throws(()=>makeIncident(room,'  ','Thợ điện'),/Vui lòng nhập/);
  assert.deepEqual(makeIncident(room,' Hỏng đèn ','   '),{room_id:'test-room',description:'Hỏng đèn',handler_info:null,status:'received'});
  assert.equal(makeIncident(room,'Hỏng đèn',' Thợ A ').handler_info,'Thợ A');
});
test('contract export creates Word archive and sanitizes sample filename',async()=>{
  const room={name:'A/101',water:'Nước đồng hồ',amenities:['Máy lạnh']};
  const doc=contractSampleDocx(room,{name:'Nhà A & B'},{name:'Khách <A>',rent:3500000});
  assert.equal(doc.type,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  assert.equal(contractFilename(room),'Hợp Đồng Phòng A-101 - Mẫu.docx');
  const bytes=await doc.arrayBuffer(),view=new DataView(bytes);
  assert.equal(view.getUint32(0,true),0x04034b50);
  assert.equal(view.getUint32(bytes.byteLength-22,true),0x06054b50);
  const contents=new TextDecoder().decode(bytes);
  assert.ok(contents.includes('word/document.xml'));
  assert.ok(contents.includes('Nhà A &amp; B'));
  assert.ok(contents.includes('Khách &lt;A&gt;'));
  assert.throws(()=>contractSampleDocx(room,{},null),/chưa có hợp đồng/);
});

import {roomColumns,planImport,workbookBlob,checkFile,exportRows} from './roomDataPreview.js';
test('room import validates required columns, errors and duplicate room names before mutation',()=>{
  const rows=[{line:1,cells:roomColumns},{line:2,cells:['Nhà Phạm Văn Xảo','P.101','2500000','24','Đang thuê','Có','Bàn']},{line:3,cells:['Nhà mới','P.999','1000000','20','Trống','Không','']}];
  const result=planImport(rows,houseData);
  assert.deepEqual([result.added,result.updated,result.newHouses],[1,1,1]);
  assert.throws(()=>planImport([{line:1,cells:['Số Phòng']}],houseData),/thiếu cột/);
  assert.throws(()=>planImport([...rows,{line:4,cells:rows[2].cells}],houseData),/trùng/);
  assert.throws(()=>planImport([rows[0],{line:2,cells:['Nhà','P.1','abc']}],houseData),/không hợp lệ/);
  assert.throws(()=>checkFile({name:'a.pdf',size:200}),/xlsx/);
});
test('export contains all rooms and historical/active contracts, and produces valid XLSX ZIP',async()=>{
  const {rooms,contracts}=exportRows(houseData,(r)=>({cost:100,contract:r.status==='Trống'?null:{name:r.tenant,rent:r.price}}));
  assert.equal(rooms.length,50);assert.equal(contracts.length,houseData.flatMap(h=>h.rooms).filter(r=>r.status!=='Trống').length);
  const blob=workbookBlob(rooms,contracts);
  assert.equal(blob.type,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  const bytes=await blob.arrayBuffer();assert.equal(new DataView(bytes).getUint32(0,true),0x04034b50);
  assert.ok(new TextDecoder().decode(bytes).includes('xl/worksheets/sheet2.xml'));
});

import {initialViews,visibleViews,validateView,uniqueViewName,moveItem,setViewRange,dateFilter,typeFilter} from './savedViews.js';
test('saved views scope, naming, ordering, and range validation',()=>{
  const views=[...initialViews,{id:'local',name:'Phòng tốt',houseId:'px',chips:['Máy lạnh']}];
  assert.equal(visibleViews(views,'all').length,3);
  assert.equal(visibleViews(views,'px').length,4);
  assert.match(validateView('Phòng tốt',['Máy lạnh'],views,'px'),/đã tồn tại/);
  assert.equal(uniqueViewName('Phòng tốt',views,'px'),'Phòng tốt (bản sao)');
  assert.match(validateView('Mới',setViewRange([],'Diện tích',30,20),views,'px'),/lớn hơn/);
  assert.deepEqual(moveItem(['A','B','C'],0,2),['B','C','A']);
});
test('saved view room filters cover incidents, active contract date, type and extra amenities',()=>{
  const custom=[{...rooms[0],amenities:['Máy lạnh','Bếp'],contractPreview:{start:'2026-03-01',end:'2027-03-01'}}];
  assert.equal(filterRooms(custom,'Tất cả','',['Bếp',{label:dateFilter,min:'2026-12-01',max:'2026-12-31'}]).length,1);
  assert.equal(filterRooms(custom,'Tất cả','',[{label:dateFilter,min:'2028-01-01',max:null}]).length,0);
  assert.equal(filterRooms(custom,'Tất cả','',['Máy giặt']).length,0);
  assert.equal(filterRooms(rooms,'Tất cả','',[{label:typeFilter,value:'Phòng VIP'}]).length,filterRooms(rooms,'Phòng VIP','',[]).length);
  assert.ok(filterRooms(rooms,'Tất cả','',['Có sự cố']).every(r=>r.warnings.some(w=>w.includes('sự cố'))));
});
