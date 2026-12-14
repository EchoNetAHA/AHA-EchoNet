import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {adaptAtlasDrafts,adaptNewsAtlasReview} from "../server/ahaResearchAtlasAdapters.js";
import {detectResearchGaps} from "../server/ahaResearchGapDetector.js";
const f=JSON.parse(await readFile(new URL("./fixtures/aha-research-atlas-snapshot.json",import.meta.url),"utf8"));
test("pinned atlas inventories preserve editorial status",()=>{
 const a=adaptAtlasDrafts(f.batch,f.ref),b=adaptNewsAtlasReview(f.news);
 assert.deepEqual(a.stats,f.expected.drafts);assert.deepEqual(b.stats,f.expected.news);
 const s=detectResearchGaps([...a.items,...b.items],"2026-12-14");
 assert.ok(s);assert.equal(s.gaps.length,a.stats.articles+b.stats.pendingReview);
 assert.ok(s.gaps.every(g=>g.reasons.some(r=>r.kind==="insight-review")));
});
test("malformed pair fails structure without promoting excerpt evidence",()=>{
 const x=structuredClone(f.batch);x.articles[0].poles=["same","same"];
 const a=adaptAtlasDrafts(x,f.ref),s=detectResearchGaps(a.items,"2026-12-14");
 assert.equal(a.stats.structured,11);assert.equal(a.stats.excerptOnly,12);
 assert.equal(s.gaps[0].reasons.find(r=>r.ruleId==="draft-structure").status,"gap");
 x.articles[0].status="verified";assert.equal(adaptAtlasDrafts(x,f.ref),null);
});
test("matching record key does not authenticate candidate approval",()=>{
 const x=structuredClone(f.news),c=x.candidates.candidates[0];
 x.register.records.push({id:c.id,atlas_id:c.atlas_id,key:c.key,revisions:[{}]});
 assert.equal(adaptNewsAtlasReview(x).stats.pendingReview,f.expected.news.pendingReview);
 c.related_candidates=["missing"];assert.equal(adaptNewsAtlasReview(x),null);
});
