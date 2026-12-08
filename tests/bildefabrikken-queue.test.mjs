import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openImageQueue } from '../scripts/bildefabrikken-queue.mjs';
const manifest = { model:'gpt-image-2.5-flare', background:'transparent', quality:'medium', maxImages:2, existing:[], candidates:['a','b'].map(id => ({project:'fysen',id,prompt:'Verified dish'})) };
async function fixture(fn) {
  const dir = await mkdtemp(join(tmpdir(),'aha-image-queue-'));
  let q;
  try { q = await openImageQueue(dir); await fn(q,dir); }
  finally { await q?.close(); await rm(dir,{recursive:true,force:true}); }
}
test('concurrent enqueue reserves each asset once; only one running task', async () => fixture(async q => {
  const [a,b] = await Promise.all([q.enqueue(manifest),q.enqueue(manifest)]);
  assert.equal(a.tasks.length,2); assert.equal(b.skippedReserved,2);
  const [t,u] = await Promise.all([q.claim(a.id),q.claim(a.id)]);
  assert.equal(t.status,'running'); assert.equal(u,null);
  await assert.rejects(q.finish(a.id,'bad','ready','asset.png'));
  await q.finish(a.id,t.id,'ready','asset.png');
  assert.equal((await q.claim(a.id)).request.custom_id,'fysen:b');
}));
test('stop cancels pending work but does not pretend to cancel an in-flight call', async () => fixture(async q => {
  const j = await q.enqueue(manifest); const t = await q.claim(j.id);
  const s = await q.stop(j.id);
  assert.deepEqual(s.tasks.map(x=>x.status),['running','cancelled']);
  assert.equal(await q.claim(j.id),null);
  await q.finish(j.id,t.id,'uncertain');
  assert.equal((await q.enqueue(manifest)).tasks.length,1);
}));
test('state survives close and reopen; interrupted claims become uncertain', async () => fixture(async (q,dir) => {
  const j = await q.enqueue(manifest); await q.claim(j.id);
  await q.close();
  const reopened = await openImageQueue(dir);
  try {
    const s = await reopened.snapshot();
    assert.deepEqual(s.jobs[0].tasks.map(x=>x.status),['uncertain','queued']);
    assert.equal((await reopened.enqueue(manifest)).tasks.length,0);
  } finally { await reopened.close(); }
}));
test('second process handle cannot open same queue', async () => fixture(async(q,dir) => {
  await assert.rejects(openImageQueue(dir), {code:'EEXIST'});
}));
test('time limit stops new claims, not an in-flight request', async () => fixture(async q => {
  const j = await q.enqueue(manifest,{maxDurationMs:1}); const t=await q.claim(j.id);
  await new Promise(r=>setTimeout(r,10));
  await q.finish(j.id,t.id,'ready','asset.png');
  assert.equal(await q.claim(j.id),null);
  assert.equal((await q.snapshot()).jobs[0].tasks[1].status,'cancelled');
}));
