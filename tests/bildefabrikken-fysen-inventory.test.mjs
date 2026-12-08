import test from 'node:test';
import assert from 'node:assert/strict';
import {importFysenInventory} from '../scripts/bildefabrikken-fysen-inventory.mjs';
const revision='a'.repeat(40);
const row=(id,status,hold=null)=>({id,name:id,status,imageId:status==='missing'?null:id,candidateHold:hold});
function fixture(){
 const rows=[row('a','master'),row('b','thumbnail'),row('c','broken'),row('d','missing',{id:'d',evidence:'prior candidate',reason:'recover'}),row('e','missing'),row('f','missing')];
 return {rows,catalog:{total:6,master:1,thumbnail:1,broken:1,missing:3},queue:rows.slice(1),held:[rows[3]],productionQueue:rows.slice(4)};
}
test('preserves completed, thumbnail, broken and held assets; exposes only review candidates',()=>{
 const p=importFysenInventory(fixture(),{revision,externalHolds:['f']});
 assert.deepEqual(p.rows.map(r=>r.action),['preserve','upgrade','repair','recover','review-new','recover']);
 assert.deepEqual(p.existing.map(x=>x.id),['a','b','c','d','f']);
 assert.deepEqual(p.reviewQueue.map(x=>x.id),['e']);
 assert.equal(p.minimumMasterPixels,1600);
 assert.equal(p.productionEnabled,false);
 assert.deepEqual(p.candidates,[]);
});
test('rejects incomplete reports, wrong counts and inconsistent production rows',()=>{
 for(const modify of [r=>delete r.held,r=>r.catalog.missing++,r=>r.productionQueue.push(r.rows[3]),r=>r.queue.pop(),r=>r.productionQueue[0]={...r.productionQueue[0],status:'master'}]){
  const r=fixture();modify(r);assert.throws(()=>importFysenInventory(r,{revision}));
 }
});
test('rejects missing revision, duplicate IDs, invalid candidate holds and unknown external reservations',()=>{
 assert.throws(()=>importFysenInventory(fixture()));
 const a=fixture();a.rows[1].id='a';assert.throws(()=>importFysenInventory(a,{revision}));
 const b=fixture();b.rows[3].candidateHold.reason='';assert.throws(()=>importFysenInventory(b,{revision}));
 assert.throws(()=>importFysenInventory(fixture(),{revision,externalHolds:['unknown']}));
});
test('a held broken reference remains recoverable but never eligible for generation',()=>{
 const r=fixture();r.rows[2].candidateHold={id:'c',evidence:'original archive',reason:'verify'};r.held.push(r.rows[2]);
 const p=importFysenInventory(r,{revision});assert.equal(p.rows[2].action,'recover');assert.deepEqual(p.candidates,[]);
});
