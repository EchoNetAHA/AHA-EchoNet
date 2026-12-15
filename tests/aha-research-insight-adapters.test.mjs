import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {adaptInsightReviewBridge} from "../server/ahaResearchInsightAdapters.js";
import {detectResearchGaps} from "../server/ahaResearchGapDetector.js";
const f=JSON.parse(await readFile(new URL("./fixtures/aha-research-insight-snapshot.json",import.meta.url),"utf8"));
test("actual public V9 bridge yields two review candidates, not live insights",()=>{
 const out=adaptInsightReviewBridge(f.policy,f.bridge,f.ref);
 assert.deepEqual(out.stats,f.expected);
 assert.equal(out.liveInsightInspection,false);
 assert.equal(out.writeEnabled,false);
 const scan=detectResearchGaps(out.items,"2026-12-14");
 assert.equal(scan.gaps.length,2);
 assert.ok(scan.gaps.every(g=>g.scope==="public-editorial-qa"));
});
test("privacy, provenance and activation guards fail closed",()=>{
 for(const mutate of [p=>p.scope="private",p=>p.writeEnabled=true,p=>p.inputs[0].blob="main",p=>p.extra="private",p=>p.allowedGapKinds.push("causality")]){
  const p=structuredClone(f.policy);mutate(p);assert.equal(adaptInsightReviewBridge(p,f.bridge,f.ref),null);
 }
 for(const mutate of [b=>b.writeEnabled=true,b=>b.productionJobs=1,b=>b.gaps[0].productionAllowed=true,b=>b.gaps[0].sourceIds.push("unknown"),b=>b.gaps[0].evidence[0].blob="0".repeat(40),b=>b.gaps.push({...b.gaps[0],id:"duplicate"}),b=>b.qaReferences[0].runtimeAllowed=true,b=>b.qaReferences[0].trainingAllowed=true,b=>b.gaps[0].personal="private",b=>b.gapOrigin="live-insight"]){
  const b=structuredClone(f.bridge);mutate(b);assert.equal(adaptInsightReviewBridge(f.policy,b,f.ref),null);
 }
});
