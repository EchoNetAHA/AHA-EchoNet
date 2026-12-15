import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {adaptAcademyCoverage} from "../server/ahaResearchAcademyAdapters.js";
import {detectResearchGaps} from "../server/ahaResearchGapDetector.js";
const fixture=JSON.parse(await readFile(new URL("./fixtures/aha-research-academy-snapshot.json",import.meta.url),"utf8"));
test("actual pinned foundation metadata has expected coverage",()=>{
 const out=adaptAcademyCoverage(fixture.input);
 assert.deepEqual(out.stats,fixture.expected.stats);assert.deepEqual(out.issues,fixture.expected.issues);
 const scan=detectResearchGaps(out.items,"2026-12-14");assert.ok(scan);
 assert.equal(scan.counts.items,5);
 assert.equal(out.stats.reduce((n,s)=>n+s.chapters,0),77);
 assert.equal(out.stats.reduce((n,s)=>n+s.stages,0),15);
});
test("missing bank is unknown, missing chapter in inspected bank is a gap",()=>{
 const a=structuredClone(fixture.input);delete a.banks.skrivekunst;
 let scan=detectResearchGaps(adaptAcademyCoverage(a).items,"2026-12-14");
 assert.equal(scan.findings[0].checks.find(c=>c.ruleId==="stage-tests").status,"unknown");
 const b=structuredClone(fixture.input);b.banks.skrivekunst=[];
 scan=detectResearchGaps(adaptAcademyCoverage(b).items,"2026-12-14");
 assert.equal(scan.findings[0].checks.find(c=>c.ruleId==="chapter-test-coverage").status,"gap");
});
test("bad study sequence, malformed distractors and missing practical chapter detected",()=>{
 const a=structuredClone(fixture.input);a.plans[0].stages[0].to--;
 a.banks.skrivekunst[0].questions[0].distractors=["same","same","same"];
 a.workshops.skrivekunst=a.workshops.skrivekunst.filter(w=>w.chapter!==1);
 const scan=detectResearchGaps(adaptAcademyCoverage(a).items,"2026-12-14");
 const first=scan.findings[0].checks;
 for(const id of ["study-plan","stage-order","question-shape","practical-workshops"])assert.equal(first.find(c=>c.ruleId===id).status,"gap");
});
