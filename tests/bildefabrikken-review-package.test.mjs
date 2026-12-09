import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {rehearseReviewPackage} from '../scripts/bildefabrikken-review-package.mjs';
const source=JSON.parse(await readFile(new URL('../data/bildefabrikken/fysen.json',import.meta.url),'utf8'));
test('second numbered Fysen package executes 97 exact non-live review tasks',async()=>{
 const report=await rehearseReviewPackage(source,{count:100,packageNumber:2,durationMinutes:2,expectedRevision:source.revision});
 assert.equal(report.completed,97);assert.equal(report.realImages,0);assert.equal(report.providerCalls,0);
 assert.deepEqual(report.selectedIds,source.rows.filter(r=>r.action==='review-new').slice(100).map(r=>r.id));
 assert.deepEqual(report.tasks.map(t=>t.id),report.selectedIds.map(id=>'fysen:'+id));
 assert.ok(report.tasks.every(t=>t.status==='ready'));
 assert.equal(report.productionEnabled,false);
});
test('package rehearsal rejects stale revision and invalid number',async()=>{
 await assert.rejects(rehearseReviewPackage(source,{count:100,packageNumber:2,durationMinutes:2,expectedRevision:'a'.repeat(40)}),/revision changed/);
 await assert.rejects(rehearseReviewPackage(source,{count:100,packageNumber:3,durationMinutes:2,expectedRevision:source.revision}),/finnes ikke/);
});
