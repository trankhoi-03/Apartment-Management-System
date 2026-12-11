import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(name)=>readFileSync(new URL(`../src/${name}`,import.meta.url),'utf8');
const gen=read('components/rooms/GenerateBillModal.jsx');
const edit=read('components/rooms/EditBillModal.jsx');
const page=read('pages/BillPage.jsx');
const utility=read('components/rooms/UtilityFormModal.jsx');
const axios=read('api/axios.js');
const base='BILL FRONTEND CONTRACT: ';
test(base+'generate sends readings atomically with the bill', () => {
  assert.match(gen, /await api\.post\("\/bills\/generate", \{[\s\S]*?readings: \{/);
  assert.doesNotMatch(gen, /await api\.(?:put|post)\(["\x60]\/utility(?:\/|["\x60])/);
});
test(base+'generate sends electric method and split totals',()=>{for(const k of ['electric_calc_method:   electricCalcMethod','electric_total_consumed:','electric_total_cost:'])assert.ok(gen.includes(k),k)});
test(base+'generate sends new readings in utility payload',()=>{for(const k of ['electric_new: Number(electricNew)','water_new: room?.is_water_meter ? Number(waterNew) : 0'])assert.ok(gen.includes(k))});
test(base+'edit sends only changed electric/water readings',()=>{assert.ok(edit.includes('putNumber("electric_new")'));assert.ok(edit.includes('if (isWaterMeter) putNumber("water_new")'))});
test(base+'edit supports both electrical methods',()=>{assert.ok(edit.includes('form.electric_calc_method === "split_ratio"'));assert.ok(edit.includes('form.electric_calc_method === "fixed_price"'))});
test(base+'edit explicitly confirms legacy prices',()=>{assert.ok(edit.includes('payload.electric_unit_price = Number(form.electric_unit_price)'));assert.ok(edit.includes('payload.water_unit_price = Number(form.water_unit_price)'))});
test(base+'edit uses PATCH bill edit endpoint',()=>assert.match(edit,/await api\.patch\(`\/bills\/\$\{bill\.id\}\/edit`, payload\)/));
test(base+'edit displays API errors',()=>{assert.ok(edit.includes('err.response?.data?.detail')); assert.ok(edit.includes('{error &&'))});
test(base+'create displays API errors',()=>{assert.ok(gen.includes('err.response?.data?.detail')); assert.ok(gen.includes('{error &&'))});
test(base+'owner-only edit controls and refresh after save',()=>{assert.match(page,/userRole === "owner"/);assert.ok(page.includes('loadBills();'))});
test(base+'utility direct creation displays API errors',()=>{assert.ok(utility.includes('await api.post("/utility", payload)'));assert.ok(utility.includes('err.response?.data?.detail'))});
test(base+'401 clears session; 403 retains display handling',()=>{assert.ok(axios.includes('status === 401'));assert.ok(!axios.includes('status === 403'))});
test(base+'generate submits an ordinary invoice with explicit meter readings', () => {
  assert.doesNotMatch(gen, /rent_only:|Thu trước tiền phòng, chốt điện\/nước sau/);
  assert.match(gen, /readings: \{\s*electric_old: Number\(electricOld\)/);
});

test(base+'invoice scheduling prefers service month after financial move', () => {
  assert.match(gen, /const latestPeriod = latest.service_month \|\| latest.billing_month/);
  assert.match(gen, /getNextMonth\(latestPeriod\)/);
});

test(base+'generate prefills and submits the fixed water total for all tenants', () => {
  for (const expression of [
    'const numTenants = contract.num_tenants ?? 1;',
    'setFixedWaterAmount(String(Number(pricePerPerson) * numTenants))',
    'fillFixedWaterAmount(currentPrice)',
    'fillFixedWaterAmount(sortedRates[0].default_water_amount)',
    'value={fixedWaterAmount}',
    'fixed_water_amount: !room?.is_water_meter && fixedWaterAmount !== "" ? Number(fixedWaterAmount) : null',
  ]) assert.ok(gen.includes(expression), expression);
});

test(base+'bill card uses the period rate for fixed water and displays the saved total separately', () => {
  assert.ok(page.includes('api.get("/utility-rates")'));
  const start = page.indexOf("const serviceMonth = bill");
  const end = page.indexOf("    );", start);
  const lookup = page.slice(start, end + 6);
  const findRate = new Function('bill', 'room', 'utilityRates', lookup + '\nreturn rate?.default_water_amount;');
  const rates = [
    { room_id: 1, effective_from: '2026-12-01', default_water_amount: 150000 },
    { room_id: 2, effective_from: '2026-11-01', default_water_amount: 180000 },
    { room_id: 1, effective_from: '2026-11-15', default_water_amount: 130000 },
  ];
  assert.equal(findRate({ billing_month: '2026-12', service_month: '2026-11' }, { id: 1 }, rates), 130000);
  assert.equal(findRate({ billing_month: '2026-10' }, { id: 1 }, rates), undefined);
  assert.ok(page.includes('hasWaterMeter ? bill.water_unit_price : bill.computed_fixed_water_price'));
  assert.ok(page.includes('Number(bill.water_amount).toLocaleString("vi-VN")'));
});
