import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const gen = readFileSync(new URL('../src/components/rooms/GenerateBillModal.jsx', import.meta.url),'utf8');
const edit = readFileSync(new URL('../src/components/rooms/EditBillModal.jsx', import.meta.url),'utf8');
const router= readFileSync(new URL('../../backend/app/routers/bill_router.py', import.meta.url),'utf8');
const schema= readFileSync(new URL('../../backend/app/schemas/bill_schema.py', import.meta.url),'utf8');
test('FE01: Frontend submits fixed water amount when entered',()=>assert.match(gen,/fixed_water_amount:\s*!room\?\.is_water_meter && fixedWaterAmount !== "" \? Number\(fixedWaterAmount\) : null/));
test('FE01: Backend schema declares optional override',()=>assert.match(schema,/fixed_water_amount: float \| None = Field\(default=None, ge=0\)/));
test('FE01: Backend uses override before UtilityRate default',()=>{
 const a=router.indexOf('if payload.fixed_water_amount is not None:'); const b=router.indexOf('if rate.default_water_amount is None:',a);assert.ok(a>0 && b>a);assert.match(router.slice(a,b),/Decimal\(str\(payload.fixed_water_amount\)\)/);
});
test('FE01: Does not modify UtilityRate value',()=>assert.doesNotMatch(router,/rate\.default_water_amount\s*=/));
test('FE01: Negative water amount rejected in frontend',()=>assert.match(gen,/Number\(fixedWaterAmount\) < 0/));
test('FE02: Loading failure shows backend error and stops',()=>{
 const start=edit.indexOf('const res = await api.get(`/bills/${bill.id}/utility-reading`)');const end=edit.indexOf('const currentBillingMonth',start);const part=edit.slice(start,end);assert.match(part,/error\.response\?\.data\?\.detail/);assert.match(part,/setError\(/);assert.match(part,/setReadingLoaded\(false\)/);assert.match(part,/initialFormRef\.current = null/);assert.match(part,/return;/);
});
test('FE02: The success path still sets readingLoaded',()=>assert.match(edit,/setForm\(initialForm\);\s*setReadingLoaded\(true\)/));
test('FE02: Submit rejects unloaded reading',()=>assert.match(edit,/if \(!readingLoaded \|\| !original\)/));
