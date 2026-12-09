import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBatchPlan, toJsonl } from '../scripts/bildefabrikken-plan.mjs';
const item = (id, project = 'fysen') => ({ id, project, prompt: 'Whole dish, verified reference.' });
const base = { model: 'gpt-image-2.5-flare', background: 'transparent', quality: 'medium', maxImages: 2, existing: [item('old')], candidates: [item('old'), item('new'), item('new'), item('new','historygo'), item('extra')] };
test('deduplicates by stable project and asset ID and limits requests', () => {
  const p = buildBatchPlan(base);
  assert.equal(p.count, 2);
  assert.deepEqual(p.requests.map(r => r.custom_id), ['fysen:new', 'historygo:new']);
  assert.deepEqual(p.skipped.map(r => r.reason), ['existing-or-duplicate','existing-or-duplicate','count-limit']);
});
test('creates valid newline-separated image batch requests', () => {
  const p = buildBatchPlan(base);
  const rows = toJsonl(p).trim().split('\n').map(JSON.parse);
  assert.deepEqual(rows, p.requests);
  assert.equal(rows[0].url, '/v1/images/generations');
  assert.equal(rows[0].body.background, 'transparent');
  assert.equal(rows[0].body.output_format, 'png');
  assert.equal(rows[0].body.n, 1);
  assert.equal(p.mode, 'dry-run');
});
test('fails closed for missing inventory, unsupported model, invalid IDs and invalid limits', () => {
  for (const bad of [{existing: undefined},{model:'unknown'},{maxImages:-1},{maxImages:1001},{candidates:[item('../bad')]},{background:'auto'},{quality:'auto'}]) {
    assert.throws(() => buildBatchPlan({...base,...bad}));
  }
});
test('zero limit produces no requests', () => {
  const p = buildBatchPlan({...base,maxImages:0});
  assert.equal(p.count,0);
  assert.equal(toJsonl(p),'');
});
