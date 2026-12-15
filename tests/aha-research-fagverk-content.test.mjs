import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {adaptFagverkClaimTrace} from "../server/ahaResearchFagverkContent.js";
import {detectResearchGaps} from "../server/ahaResearchGapDetector.js";
const samples=JSON.parse(await readFile(new URL("./fixtures/aha-research-fagverk-trace.json",import.meta.url),"utf8"));
test("actual pinned chapter trace metadata retains counts and issues",()=>{
 for(const sample of samples){
  const out=adaptFagverkClaimTrace(sample.input);
  assert.deepEqual(out.stats,sample.expected);
  assert.deepEqual(out.issues,sample.issues);
  const scan=detectResearchGaps(out.items,"2026-12-14");
  assert.ok(scan);assert.equal(scan.gaps.length,Number(sample.issues.length>0));
 }
});
test("missing, unknown and unverified links do not pass",()=>{
 const base=samples[0].input;
 for(const change of ["missing","unknown-claim","unknown-source","unverified","extra-row"]){
  const x=structuredClone(base),m=x.modules[x.chapter.moduleFiles[0]],s=m.sections[0];
  if(change==="missing")s.paragraphClaimIds[0]=[];
  if(change==="unknown-claim")s.paragraphClaimIds[0]=["nonexistent"];
  if(change==="unknown-source")x.claimsRegistry.claims.find(c=>c.id===s.paragraphClaimIds[0][0]).source_ids=["nonexistent"];
  if(change==="unverified")x.claimsRegistry.claims.find(c=>c.id===s.paragraphClaimIds[0][0]).status="pending";
  if(change==="extra-row")s.paragraphClaimIds.push(["extra"]);
  const out=adaptFagverkClaimTrace(x);
  assert.ok(out.issues.length>0);assert.equal(detectResearchGaps(out.items,"2026-12-14").gaps.length,1);
 }
 const x=structuredClone(base);delete x.modules[x.chapter.moduleFiles[0]];
 const out=adaptFagverkClaimTrace(x);assert.equal(out.stats.modulesInspected,2);
 assert.ok(detectResearchGaps(out.items,"2026-12-14").findings[0].checks.some(c=>c.status==="unknown"));
});
test("malformed or foreign registry is rejected",()=>{
 const x=structuredClone(samples[1].input);x.claimsRegistry.subject_id="other";
 assert.equal(adaptFagverkClaimTrace(x),null);
 const y=structuredClone(samples[0].input);y.claimsRegistry.claims.push(y.claimsRegistry.claims[0]);
 assert.equal(adaptFagverkClaimTrace(y),null);
});
