import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openImageQueue } from '../scripts/bildefabrikken-queue.mjs';
import { runImageJob } from '../scripts/bildefabrikken-worker.mjs';

const manifest = { model:'gpt-image-2.5-flare', background:'transparent', quality:'medium', maxImages:3, existing:[], candidates:['a','b','c'].map(id => ({project:'fysen',id,prompt:'Verified dish'})) };
// Synthetic test amounts only; not vendor pricing.
const quote = (overrides={}) => ({currency:'USD', limitMicros:250000, perImageMicros:100000, quoteId:'test-quote', approvedBy:'test-operator', expiresAt:Date.now()+60000,...overrides});
async function fixture(fn) {
  const dir = await mkdtemp(join(tmpdir(),'aha-image-budget-'));
  let q;
  try { q = await openImageQueue(dir); await fn(q,dir); }
  finally { await q?.close(); await rm(dir,{recursive:true,force:true}); }
}
test('paid claim needs authorization; paid jobs cannot bypass budget via simulation', async()=>fixture(async q=>{
  const a=await q.enqueue(manifest);
  await assert.rejects(q.claim(a.id,{paid:true}),/authorization/);
  await q.stop(a.id);
  const b=await q.enqueue(manifest,{budget:quote()});
  await assert.rejects(q.claim(b.id),/authorization/);
}));
test('reserve before return and stop before exceeding approved amount',async()=>fixture(async q=>{
  const j=await q.enqueue(manifest,{budget:quote()});
  for(let i=0;i<2;i++){
    const t=await q.claim(j.id,{paid:true});
    assert.equal(t.reservedMicros,100000);
    assert.equal((await q.snapshot()).jobs[0].budget.reservedMicros,(i+1)*100000);
    await q.finish(j.id,t.id,'ready','private/result-'+i);
  }
  assert.equal(await q.claim(j.id,{paid:true}),null);
  const job=(await q.snapshot()).jobs[0];
  assert.equal(job.stopReason,'budget-limit');
  assert.equal(job.budget.reservedMicros,200000);
  assert.equal(job.tasks[2].status,'cancelled');
}));
test('uncertain attempts retain reservation on reopening',async()=>fixture(async(q,dir)=>{
  const j=await q.enqueue(manifest,{budget:quote()});
  await q.claim(j.id,{paid:true});
  await q.close();
  const reopened=await openImageQueue(dir);
  try{
    const job=(await reopened.snapshot()).jobs[0];
    assert.equal(job.tasks[0].status,'uncertain');
    assert.equal(job.budget.reservedMicros,100000);
  }finally{await reopened.close();}
}));
test('reject invalid authorizations and expired quotes',async()=>fixture(async q=>{
  for(const b of [quote({currency:'NOK'}),quote({limitMicros:0}),quote({perImageMicros:1.5}),quote({approvedBy:''}),quote({expiresAt:0})]){
    assert.throws(()=>q.enqueue(manifest,{budget:b}),/Invalid/);
  }
}));
test('simulation completes the queue with an injected non-live adapter',async()=>fixture(async q=>{
  const j=await q.enqueue(manifest);
  let calls=0;
  const result=await runImageJob(q,j.id,{adapter:{live:false,generate:async()=>++calls,store:async n=>'mock/'+n}});
  assert.equal(result.completed,3);
  assert.equal(calls,3);
  assert.ok((await q.snapshot()).jobs[0].tasks.every(t=>t.status==='ready'));
}));
test('ambiguous adapter result stops worker without retry',async()=>fixture(async q=>{
  const j=await q.enqueue(manifest);
  let calls=0;
  const result=await runImageJob(q,j.id,{adapter:{live:false,generate:async()=>{calls++;throw Error('unknown outcome')},store:async()=>{throw Error('unexpected')}}});
  assert.equal(result.reason,'uncertain');
  assert.equal(calls,1);
  assert.deepEqual((await q.snapshot()).jobs[0].tasks.map(t=>t.status),['uncertain','cancelled','cancelled']);
}));
test('simulation rejects live adapter before claim',async()=>fixture(async q=>{
  const j=await q.enqueue(manifest);
  await assert.rejects(runImageJob(q,j.id,{adapter:{live:true,generate:async()=>{},store:async()=>{}}}),/Simulation/);
  assert.equal((await q.snapshot()).jobs[0].tasks[0].status,'queued');
}));
