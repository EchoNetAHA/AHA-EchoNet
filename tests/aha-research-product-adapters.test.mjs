import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {adaptFagverkRelease,adaptHistoryEvaluation} from "../server/ahaResearchProductAdapters.js";
import {detectResearchGaps} from "../server/ahaResearchGapDetector.js";
const fixture=JSON.parse(await readFile(new URL("./fixtures/aha-research-product-snapshot.json",import.meta.url),"utf8"));
const {bridge,release,matrix,report}=fixture,ref=bridge.canonical_source.source_ref;
test("pinned real product snapshots yield only scoped findings",()=>{
 const a=adaptFagverkRelease(bridge,release,ref),b=adaptHistoryEvaluation(matrix,report,ref);
 assert.equal(a.items.length,20);assert.equal(a.chapterCount,190);
 assert.equal(b.requiredChapters,23);assert.equal(b.passedChapters,23);
 const scan=detectResearchGaps([...a.items,...b.items],"2026-12-14");
 assert.equal(scan.counts.items,21);assert.equal(scan.counts.gaps,0);assert.equal(scan.counts.unknownItems,0);
 assert.equal(a.notes.filter(x=>x.kind==="chapter-not-materialized").length,2);
 assert.equal(adaptFagverkRelease(bridge,release,"0".repeat(40)),null);
 assert.equal(adaptHistoryEvaluation(matrix,{...report,source_ref:"0".repeat(40)},ref),null);
});
test("explicit missing required fields and files are gaps, optional ones are not",()=>{
 const mutated=structuredClone(release),s=mutated.subjects.historie;
 s.present_manifest_fields=s.present_manifest_fields.filter(x=>x!=="pensum");
 s.missing_manifest_fields=["pensum"];s.missing_required_files=["data/fag/historie/pensum.json"];
 s.missing_optional_files=["optional.json"];
 const a=adaptFagverkRelease(bridge,mutated,ref);
 const scan=detectResearchGaps(a.items,"2026-12-14");
 assert.equal(scan.gaps.length,1);assert.equal(scan.gaps[0].reasons.length,2);
 assert.ok(a.notes.some(x=>x.path==="optional.json"));
 s.missing_manifest_fields=[];assert.equal(adaptFagverkRelease(bridge,mutated,ref),null);
});
test("evaluation failure is not a missing chapter; incomplete report is unknown",()=>{
 const bad=structuredClone(report),c=bad.cases.find(c=>c.id===matrix.positive_cases[0].id);
 c.passed=false;bad.summary.passed--;bad.summary.failed++;
 const a=adaptHistoryEvaluation(matrix,bad,ref);
 assert.equal(detectResearchGaps(a.items,"2026-12-14").gaps.length,1);
 bad.cases=bad.cases.filter(x=>x.id!==c.id);bad.summary.failed--;bad.summary.total--;
 const b=adaptHistoryEvaluation(matrix,bad,ref);
 assert.equal(detectResearchGaps(b.items,"2026-12-14").findings[0].status,"unknown");
});
