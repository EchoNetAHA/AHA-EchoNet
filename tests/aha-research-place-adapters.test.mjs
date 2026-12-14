import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {adaptPlaceWorkflows} from "../server/ahaResearchPlaceAdapters.js";
import {detectResearchGaps} from "../server/ahaResearchGapDetector.js";
const f=JSON.parse(await readFile(new URL("./fixtures/aha-research-place-snapshot.json",import.meta.url),"utf8"));
test("real pinned workflow inventory yields two explicit blocked decisions",()=>{
 const a=adaptPlaceWorkflows(f.records,f.ref);assert.deepEqual(a.stats,f.expected);
 const scan=detectResearchGaps(a.batches[0],"2026-12-14");
 assert.equal(scan.gaps.length,2);assert.ok(scan.gaps.every(g=>g.claim.startsWith("place:klassekampen_redaksjon:")));
 assert.ok(a.notes.every(n=>!n.stateConflict));
});
test("justified N/A is satisfied and missing inspection is unknown",()=>{
 const x=structuredClone(f.records);delete x[0].manual_reviews.final_ui;
 const a=adaptPlaceWorkflows(x,f.ref),scan=detectResearchGaps(a.batches[0],"2026-12-14");
 assert.equal(scan.findings.find(x=>x.claim==="place:aftenposten_akersgata:manual:final_ui").status,"unknown");
 assert.equal(scan.findings.find(x=>x.claim==="place:aftenposten_akersgata:module:news").status,"satisfied");
 assert.equal(scan.gaps.length,2);
});
test("invalid identities, unreasoned N/A and conflicting complete status",()=>{
 assert.equal(adaptPlaceWorkflows([...f.records,f.records[0]],f.ref),null);
 const x=structuredClone(f.records);x[0].modules.news.reason="";
 assert.equal(adaptPlaceWorkflows(x,f.ref),null);
 const y=structuredClone(f.records);y.find(x=>x.place_id==="klassekampen_redaksjon").state="complete";
 assert.equal(adaptPlaceWorkflows(y,f.ref).notes.find(x=>x.placeId==="klassekampen_redaksjon").stateConflict,true);
});
