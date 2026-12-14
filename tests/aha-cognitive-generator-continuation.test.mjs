import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {snapshotFromContinuation,runContinuationCognitiveCycle} from "../experiments/insight-reasoning/generator-continuation-bridge.mjs";
const root=process.env.AHA_GENERATOR_V32_ROOT?resolve(process.env.AHA_GENERATOR_V32_ROOT):undefined;
const require=createRequire(import.meta.url);
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
async function fixture(t){
 const dir=await mkdtemp(join(tmpdir(),"aha-kg-v32-bridge-"));t.after(()=>rm(dir,{recursive:true,force:true}));
 const {catalog,acquire}=require(resolve(root,"scripts/knowledge-generator-source-acquisition.cjs"));
 const {fetchCandidate}=require(resolve(root,"scripts/knowledge-generator-research-queue.cjs"));
 const {runCoordinatedCycle,readResearchCheckpoint}=require(resolve(root,"scripts/knowledge-generator-coordinated-cycle.cjs"));
 const {continueResearch}=require(resolve(root,"scripts/knowledge-generator-research-continuation.cjs"));
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 1321 RFC 3174 RFC 6234 RFC 6920":"JSON serialization RFC 8259 RFC 7493 RFC 3629 RFC 7515"));};
 const sourceAcquisition=(id,o)=>acquire(id,{...o,transport});
 const sourceReport=async()=>{
  const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
  for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquire(s.id,{transport})});return report;
 };
 let calls=0;
 const acquisition=c=>{calls++;return fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic JSON serialization and hash integrity security discussion.\nSynthetic fixture, not actual evidence.")});};
 await runCoordinatedCycle({directory:dir,maxStages:3,testDependencies:{sourceReport,sourceAcquisition,candidateAcquisition:acquisition,targetCapture:async()=>{throw Error("not needed")}}});
 const checkpoint=readResearchCheckpoint(dir);
 const wave=maxRequests=>continueResearch({directory:dir,acquisition,maxRequests});
 const approval=report=>({schema:"aha_generator_v32_local_approval_v1",checkpointDigest:report.checkpointDigest,planDigest:report.planDigest,documents:report.documents.map(d=>({id:d.id,sha256:d.sha256,excerptDigests:[report.items.find(i=>i.sourceId===d.id&&i.excerpts.length).excerpts[0].excerptDigest]}))});
 const approvalFile=join(dir,"approval.json"),directory=join(dir,"cognitive");
 const args={directory,cycleDirectory:dir,approvalFile,generatorRoot:root,testAcquisition:acquisition,allowTestReport:true};
 const writeApproval=a=>writeFile(approvalFile,JSON.stringify(a),{mode:0o600});
 return {dir,checkpoint,readResearchCheckpoint,wave,approval,writeApproval,args,calls:()=>calls};
}
test("V32 actual continuation expands approved snapshot from three to eight documents without bridge fetches", {skip:!root},async t=>{
 const f=await fixture(t),a=await f.wave(0);assert.equal(a.retrieved,3);
 const first=f.approval(a);await f.writeApproval(first);
 const x=await runContinuationCognitiveCycle({...f.args,now:1});assert.equal(x.approved,3);assert.equal(x.revision,1);assert.equal(f.calls(),3);
 const b=await f.wave(3),c=await f.wave(3);assert.equal(b.retrieved,6);assert.equal(c.retrieved,8);
 const next=f.approval(c);await f.writeApproval(next);
 const y=await runContinuationCognitiveCycle({...f.args,now:2});assert.equal(y.approved,8);assert.equal(y.retrieved,8);assert.equal(y.revision,2);assert.equal(f.calls(),8);assert.equal(y.sourceRequests,0);assert.equal(y.modelCalls,0);assert.equal(y.freshness,"not_assessed");
 const checkpoint=JSON.parse(await readFile(join(f.args.directory,"generator-v32","cognitive.json"),"utf8"));assert.equal(checkpoint.fingerprints.filter(x=>x.kind==="document").length,8);
 assert.ok(!JSON.stringify(checkpoint).includes("Synthetic JSON serialization"));
 assert.deepEqual(f.readResearchCheckpoint(f.dir),f.checkpoint);
 const removed=next.documents.pop();await f.writeApproval(next);
 const z=await runContinuationCognitiveCycle({...f.args,now:3});assert.equal(z.approved,7);assert.equal(f.calls(),8);
 const after=JSON.parse(await readFile(join(f.args.directory,"generator-v32","cognitive.json"),"utf8"));assert.ok(!after.fingerprints.some(x=>x.id==="kg-v32:"+removed.id));
});
test("explicit selection, report integrity and test mode are checked before discovery", {skip:!root},async t=>{
 const f=await fixture(t),report=await f.wave(0),approval=f.approval(report);
 assert.throws(()=>snapshotFromContinuation({report,approval}),/invalid_continuation_report/);
 const snap=snapshotFromContinuation({report,approval,allowTestReport:true});assert.equal(snap.documents.length,3);assert.ok(snap.documents.every(d=>d.provenance.truth_status==="not_reviewed"&&d.provenance.currency==="not_assessed"));
 const tampered=structuredClone(report);tampered.items[0].excerpts[0].quote+=" changed";
 assert.throws(()=>snapshotFromContinuation({report:tampered,approval,allowTestReport:true}),/continuation_digest_mismatch/);
 const {reportDigest,...body}=tampered;tampered.reportDigest=hash(body);
 assert.throws(()=>snapshotFromContinuation({report:tampered,approval,allowTestReport:true}),/invalid_continuation_item/);
 const bad=structuredClone(approval);bad.documents[0].sha256="0".repeat(64);
 await f.writeApproval(bad);
 await assert.rejects(()=>runContinuationCognitiveCycle({...f.args,now:1}),/continuation_excerpt_not_approved/);
 assert.equal(f.calls(),3);
 await assert.rejects(()=>readFile(join(f.args.directory,"generator-v32","cognitive.json")),/ENOENT/);
});
test("new retrieved documents stay excluded until explicitly selected", {skip:!root},async t=>{
 const f=await fixture(t),a=await f.wave(0),approval=f.approval(a);await f.writeApproval(approval);
 await f.wave(3);
 const x=await runContinuationCognitiveCycle({...f.args,now:1});
 assert.equal(x.retrieved,6);assert.equal(x.approved,3);assert.equal(f.calls(),6);
});
