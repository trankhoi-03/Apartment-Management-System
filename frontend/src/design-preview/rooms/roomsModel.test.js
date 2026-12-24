import {test} from 'node:test';
import assert from 'node:assert/strict';
import {houseData,initialChips,sameRateHouses,emptyHouse,getRateState,filterRooms,selectView,applyChips,effectiveChips,pageOf} from './roomsModel.js';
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
  assert.ok(matches.every(r=>r.status==='Trống'&&r.amenities.includes('Máy lạnh')&&r.amenities.includes('Bàn')&&r.area>=20&&r.area<=30&&r.cost>=3000000&&r.cost<=4000000&&r.floor==='Tầng 1'&&r.water==='Nước đồng hồ'));
  assert.equal(filterRooms(rooms,'Tất cả','',[{label:'Giá thuê',min:99999999}]).length,0);
  assert.ok(filterRooms(rooms,'Tất cả','',['Trống','Đang thuê']).every(r=>r.status!=='Sắp hết hạn'));
  const exact=filterRooms(rooms,'Tất cả','',[{label:'Giá thuê',min:3500000,max:3500000}]);
  assert.ok(exact.length&&exact.every(r=>(r.status==='Trống'?r.cost:r.price)===3500000));
});
test('switching presets resolves conflicting status chips, keeps other filters',()=>{
  assert.deepEqual(selectView('Đang thuê',['Trống','Bàn']),{tab:'Đang thuê',chips:['Bàn']});
  assert.deepEqual(applyChips('Đang thuê',['Bàn'],['Bàn','Trống']),{tab:'Tất cả',chips:['Bàn','Trống']});
  assert.equal(applyChips('Phòng VIP',[],['Trống']).tab,'Tất cả');
  assert.equal(applyChips('Đang thuê',['Đang thuê'],['Đang thuê','Bàn']).tab,'Đang thuê');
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

import {electricMethod,electricRate,electricOptions,floorFilter,floorOptions,groupOptions,choiceChip,setChoices,unknown,incidentOptions,electricityOf,sameChips} from './filterSchema.js';
test('electric filters respect contract rate, vacant house default, split billing and missing prices',()=>{
  const house={rates:{electricity:3500}};
  const fixtures=[
    {id:'contract',status:'Đang thuê',contractPreview:{electricity:3000,split:false}},
    {id:'vacant',status:'Trống'},
    {id:'split',status:'Đang thuê',contractPreview:{electricity:3000,split:true}},
    {id:'missing',status:'Đang thuê',contractPreview:{electricity:null,split:false}},
  ];
  const ids=chips=>filterRooms(fixtures,'Tất cả','',chips,house).map(r=>r.id);
  assert.deepEqual(ids([{label:electricRate,min:3000,max:3500}]),['contract','vacant']);
  assert.deepEqual(ids([electricOptions[1]]),['split']);
  assert.deepEqual(ids([electricOptions[1],{label:electricRate,min:0}]),[]);
  assert.deepEqual(ids([electricOptions[0],{label:electricRate,min:3500,max:3500}]),['vacant']);
  assert.equal(electricityOf(fixtures[1],{}).rate,undefined);
});
test('floor and type choices are dynamic, multi-select OR, intersect with separate incidents',()=>{
  const a={id:'a',floor:'Tầng 10',type:'Phòng VIP',status:'Đang thuê',warnings:['Có sự cố chưa xử lý']};
  const b={id:'b',floor:'Tầng trệt',type:'Phòng Standard',status:'Trống',warnings:[]};
  const c={id:'c',status:'Đang thuê',warnings:[]};
  const houses=[{rooms:[a,b,c]}];
  assert.deepEqual(new Set(floorOptions(houses)),new Set(['Tầng 10','Tầng trệt',unknown]));
  assert.ok(groupOptions(typeFilter,houses,[]).includes(unknown));
  const chips=[choiceChip(floorFilter,'Tầng 10'),choiceChip(floorFilter,'Tầng trệt'),choiceChip(typeFilter,'Phòng VIP'),choiceChip(typeFilter,'Phòng Standard')];
  assert.deepEqual(filterRooms([a,b,c],'Tất cả','',chips).map(r=>r.id),['a','b']);
  assert.deepEqual(filterRooms([a,b,c],'Tất cả','',[...chips,'Trống',incidentOptions[0]]),[]);
  assert.deepEqual(filterRooms([a,b,c],'Tất cả','',[choiceChip(floorFilter,unknown)]).map(r=>r.id),['c']);
  assert.equal(setChoices(chips,floorFilter,['Tầng 10'],false).length,3);
});
test('effective default status is inherited and saved view detaches only for actual filter changes',()=>{
  assert.deepEqual(effectiveChips('Trống',['Bàn']),['Trống','Bàn']);
  assert.deepEqual(applyChips('Trống',['Trống','Bàn'],['Trống','Bàn','Có sự cố']),{tab:'Trống',chips:['Bàn','Có sự cố']});
  assert.equal(applyChips('custom',['Bàn','Trống'],['Trống','Bàn']).tab,'custom');
  assert.equal(applyChips('custom',['Bàn'],['Bàn','Trống']).tab,'Tất cả');
  assert.equal(sameChips([{label:electricRate,min:3000}], [{label:electricRate,min:3000,max:null}]),true);
});

import {waterMethod,waterMeterRate,waterFixedRate,utilityRateFor,utilityChoiceChange,waterOf,waterOptions} from './filterSchema.js';
test('water rate filters separate meter and per-person monthly units, using current contract or house default',()=>{
  const house={rates:{waterMeter:16000,waterMonthly:130000}};
  const fixtures=[
    {id:'meter',status:'Trống',water:waterOptions[0]},
    {id:'fixed',status:'Trống',water:waterOptions[1]},
    {id:'contract',status:'Đang thuê',water:waterOptions[0],contractPreview:{water:20000}},
    {id:'missing',status:'Đang thuê',water:waterOptions[1],contractPreview:{water:null}},
  ];
  const ids=chips=>filterRooms(fixtures,'Tất cả','',chips,house).map(r=>r.id);
  assert.deepEqual(ids([{label:waterMeterRate,min:16000,max:20000}]),['meter','contract']);
  assert.deepEqual(ids([{label:waterFixedRate,min:130000,max:130000}]),['fixed']);
  assert.deepEqual(ids([waterOptions[1],{label:waterMeterRate,min:0}]),[]);
  assert.equal(waterOf(fixtures[3],house).rate,null);
});
test('shared utility format retains only compatible range after method change',()=>{
  const chips=[waterOptions[0],{label:waterMeterRate,min:10000,max:20000},'Trống'];
  assert.equal(utilityRateFor(waterMethod,chips,()=>({})),waterMeterRate);
  const next=utilityChoiceChange(waterMethod,chips,waterOptions[1]);
  assert.ok(!next.some(c=>c.label===waterMeterRate));
  assert.equal(utilityRateFor(waterMethod,next,()=>({})),null);
  const single=utilityChoiceChange(waterMethod,next,waterOptions[0]);
  assert.equal(utilityRateFor(waterMethod,single,()=>({})),waterFixedRate);
});

import {utilityMethodLabels,utilityUnits,roomWaterLabel,utilityRateText} from '../../components/ui/utilityPresentation.js';
import {viewChipText} from './savedViews.js';
test('utility labels and units are consistent and distinguish same-name methods without changing stored values',()=>{
  assert.equal(viewChipText('Điện theo đơn giá cố định'),'Điện: Theo đồng hồ');
  assert.equal(viewChipText('Điện theo hóa đơn tổng'),'Điện: Chia hoá đơn tổng');
  assert.equal(viewChipText('Nước đồng hồ'),'Nước: Theo đồng hồ');
  assert.equal(viewChipText('Nước cố định'),'Nước: Cố định theo người');
  assert.equal(roomWaterLabel('Nước cố định'),utilityMethodLabels.perPerson);
  assert.equal(utilityRateText(0,utilityUnits.waterFixed),'0 ₫/người/tháng');
  assert.equal(utilityRateText(null,utilityUnits.waterFixed),'Chưa thiết lập');
});

import {initialBilling} from './billingPreview.js';
import {hasRate,rateAtMonth,rateChange,splitUsageError,assertWaterMode,repairBillRates,roomUtilityDefaults,roomUtilityUpdate,releaseRoomUtilities} from './utilityRules.js';
import {initialContract,validateContract,toPreviewContract} from './contractPreview.js';
test('V29 fixed water: regular and checkout use rate × people, blank fallback and explicit zero',()=>{
  const c={start:'2026-12-01',rent:1000,electricity:0,water:100,tenants:3,initialElectric:0};
  const bill={...initialBilling(c,false,[]).form,month:'2026-12',electricOld:'0',electricNew:'1'};
  assert.equal(initialCheckout(c,false,[]).form.fixedWater,'300');
  assert.equal(calculateBill(bill,c,false,true).water_amount,300);
  assert.equal(calculateBill({...bill,fixedWater:''},c,false,true).water_amount,300);
  assert.equal(calculateBill({...bill,fixedWater:'0'},c,false,true).water_amount,0);
  assert.throws(()=>calculateBill({...bill,fixedWater:''},{...c,water:null},false,true),/Chưa có đơn giá/);
});
test('V29 split totals reject individual and combined excess, conflicting shared totals',()=>{
  const b={billing_month:'2026-12',electric_consumed:400,electric_calc_method:'split_ratio',electric_total_consumed:500,electric_total_cost:1000};
  assert.match(splitUsageError(501,500,1000,'2026-12'),/vượt/);
  assert.match(splitUsageError(101,500,1000,'2026-12',[b]),/vượt/);
  assert.equal(splitUsageError(100,500,1000,'2026-12',[b]),'');
  assert.match(splitUsageError(100,600,1000,'2026-12',[b]),/khớp/);
});
test('V29 missing price distinct from free; change water only when vacant; import retains blank and rejects occupied change',()=>{
  assert.equal(hasRate(null),false);assert.equal(hasRate(''),false);assert.equal(hasRate(0),true);
  const h=houseData[0],r=h.rooms[0];
  assert.throws(()=>assertWaterMode(r,'Nước cố định'),/đang có hợp đồng/);
  assert.doesNotThrow(()=>assertWaterMode({...r,status:'Trống'},'Nước cố định'));
  const rows=[{line:1,cells:['Tên nhà','Số Phòng','Đồng hồ nước']},{line:2,cells:[h.name,r.name,'']}];
  assert.equal(planImport(rows,houseData).entries[0].water,r.water);
  assert.throws(()=>planImport([rows[0],{line:2,cells:[h.name,r.name,'Không']}],houseData),/đang có hợp đồng/);
  assert.throws(()=>planImport([rows[0],{line:2,cells:[h.name,'P.999','']}],houseData),/phòng mới/);
  const f={...initialContract(r,{rates:null},null),full_name:'A',phone:'0912345678'};
  assert.ok(validateContract(f,{edit:false,meter:true,bills:[]}).electric_price);
  const zero={...f,electric_price:'0',water_price:'0'};
  assert.deepEqual(validateContract(zero,{edit:false,meter:true,bills:[]}),{});
  assert.equal(toPreviewContract(zero,r,null).water,0);
});
test('V29 historical rate resolution and selected bill repair preserve earlier and paid snapshots',()=>{
  const c={start:'2026-10-01',electricity:3000,water:100,tenants:3};
  const updated={...c,rateHistory:rateChange(c,{electricity:4000,water:120},'2027-01-01')};
  assert.equal(rateAtMonth(updated,'2026-12').electricity,3000);
  assert.equal(rateAtMonth(updated,'2027-01').electricity,4000);
  const b={status:'sent',electric_consumed:10,water_consumed:0,tenant_count:3,electric_amount:30000,water_amount:300,rent_amount:1000,total_amount:31300,electric_calc_method:'fixed_price'};
  const repaired=repairBillRates(b,{water:120},false,5);
  assert.equal(repaired.water_amount,360);assert.equal(b.water_amount,300);
  assert.throws(()=>repairBillRates({...b,status:'paid'},{water:120},false,3),/chưa thanh toán/);
  assert.throws(()=>repairBillRates({...b,electric_calc_method:'split_ratio'},{electricity:4000},false,3),/không có đơn giá/);
});

test('V31 room defaults persist for vacant rooms and defer active contract methods until checkout',()=>{
  const house=houseData[0],active={...house.rooms[0],status:'Đang thuê',water:'Nước đồng hồ',contractPreview:{split:false,electricity:3000,water:16000}};
  const staged={...active,...roomUtilityUpdate(active,'split_ratio','Nước cố định')};
  assert.deepEqual(roomUtilityDefaults(staged),{electric:'split_ratio',water:'Nước cố định'});
  assert.equal(staged.water,'Nước đồng hồ');
  assert.equal(electricityOf(staged,house).method,electricOptions[0]);
  assert.equal(staged.contractPreview,active.contractPreview);
  const vacant={...staged,...releaseRoomUtilities(staged),status:'Trống',contractPreview:null};
  assert.equal(vacant.water,'Nước cố định');
  assert.equal(electricityOf(vacant,house).method,electricOptions[1]);
  assert.equal(electricityOf(vacant,house).rate,null);
  assert.equal(initialContract(vacant,house,null).electric_calc_method,'split_ratio');
  assert.equal(initialContract(vacant,house,null).water_reading,'');
  const created={status:'Trống',...roomUtilityUpdate(null,'split_ratio','Nước cố định')};
  assert.deepEqual(roomUtilityDefaults(created),roomUtilityDefaults(vacant));
  const changed={...created,...roomUtilityUpdate(created,'fixed_price','Nước đồng hồ')};
  assert.equal(initialContract(changed,house,null).electric_calc_method,'fixed_price');
  assert.equal(changed.water,'Nước đồng hồ');
});

import {contractStatus,contractDaysRemaining,needsResidenceRegistration,parseRoomArea,roomTypeChoices} from './roomsModel.js';
test('V39 area accepts decimal dot and comma only; zero is valid',()=>{
  for(const v of ['25.5','25,5'])assert.equal(parseRoomArea(v),25.5);
  assert.equal(parseRoomArea('0'),0);
  for(const v of ['','-1','25..5','25,5.1','25.','abc'])assert.equal(parseRoomArea(v),null);
});
test('V39 contract group matches main threshold; overdue remains in expiry group',()=>{
  for(const [d,days] of [['2027-01-20',30],['2026-12-28',7],['2026-12-21',0],['2026-12-20',-1]]){
    assert.equal(contractDaysRemaining(d),days);assert.equal(contractStatus(d),'Sắp hết hạn');
  }
  assert.equal(contractStatus('2027-01-21'),'Đang thuê');
  assert.equal(contractStatus(null),'Đang thuê');
});
test('V39 aggregate residence warning includes co-tenants',()=>{
  assert.equal(needsResidenceRegistration({registered:true,coTenants:[{registered:false}]}),true);
  assert.equal(needsResidenceRegistration({registered:false,coTenants:[{registered:true}]}),true);
  assert.equal(needsResidenceRegistration({registered:true,coTenants:[{registered:true}]}),false);
  assert.equal(needsResidenceRegistration(null),false);
});
test('V39 import preserves blank fields and accepts current and legacy rent headers',()=>{
  const h=houseData[0],r=h.rooms[0];
  const header={line:1,cells:roomColumns};
  const get=cells=>planImport([header,{line:2,cells}],houseData).entries[0];
  const blank=get([h.name,r.name,'','','','','']);
  assert.equal(blank.cost,r.cost);assert.equal(blank.area,r.area);assert.deepEqual(blank.amenities,r.amenities);
  const zero=get([h.name,r.name,'0','0']);
  assert.equal(zero.cost,0);assert.equal(zero.area,0);
  assert.equal(get([h.name,r.name,'0','25,5']).area,25.5);
  assert.throws(()=>get([h.name,'new','','','','Có']),/giá thuê/);
  assert.equal(planImport([{line:1,cells:['Tên nhà','Số Phòng','Giá vốn (VNĐ)']},{line:2,cells:[h.name,r.name,'1000']}],houseData).entries[0].cost,1000);
  assert.throws(()=>planImport([{line:1,cells:['Tên nhà','Số Phòng','Giá thuê (VNĐ)','Giá vốn (VNĐ)']},{line:2,cells:[h.name,r.name,'1000','2000']}],houseData),/mâu thuẫn/);
});
test('V40 vacant room rent participates in price filters; room type choices preserved',()=>{
  const vacant={status:'Trống',cost:3000000,price:null};
  assert.equal(filterRooms([vacant],'Tất cả','',[{label:'Giá thuê',min:2000000}]).length,1);
  assert.equal(filterRooms([vacant],'Tất cả','',[{label:'Giá thuê',max:2000000}]).length,0);
  assert.ok(houseData.flatMap(h=>h.rooms).filter(r=>r.status==='Trống').every(r=>r.cost!=null&&r.price===null));
  assert.ok(roomTypeChoices([{rooms:[{type:'Phòng mới'}]}]).includes('Phòng mới'));
});
