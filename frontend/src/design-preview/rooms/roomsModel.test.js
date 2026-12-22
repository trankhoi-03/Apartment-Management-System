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
