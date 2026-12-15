import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,readFile,rm,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {createRequire} from "node:module";
import {snapshotFromGeneratorReport} from "../experiments/insight-reasoning/generator-receipt-snapshot.mjs";
import {runGeneratorCognitiveCycle,runScheduledGeneratorCognitiveCycle,generatorScheduleEnvelope} from "../experiments/insight-reasoning/run-generator-cognitive-cycle.mjs";
const root=process.env.AHA_GENERATOR_ROOT?resolve(process.env.AHA_GENERATOR_ROOT):undefined;
const require=createRequire(import.meta.url);
async function fixture(t){
 const dir=await mkdtemp(join(tmpdir(),"aha-kg-bridge-"));t.after(()=>rm(dir,{recursive:true,force:true}));
 const {acquire,catalog}=require(resolve(root,"scripts/knowledge-generator-source-acquisition.cjs"));
 const {runCycle,validReceipt}=require(resolve(root,"scripts/knowledge-generator-cycle.cjs"));
 let calls=0;
 const report=await runCycle({filename:join(dir,"cycle.sqlite"),acquisition:async id=>{calls++;const s=catalog.find(x=>x.id===id);return acquire(id,{transport:async()=>{const r=new Response(s.title+"\n"+s.anchor,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:s.url});return r;}});}});
 const approvedHashes=Object.fromEntries(report.sources.map(s=>[s.id,s.receipt.sha256]));
 return {dir,report,catalog,validateReceipt:validReceipt,approvedHashes,allowTestReport:true,calls};
}
test("real V16 generator contract becomes bounded public snapshot without fabricated links",{skip:!root},async t=>{
 const f=await fixture(t);const s=snapshotFromGeneratorReport(f);
 assert.equal(f.calls,2);assert.equal(s.documents.length,2);assert.deepEqual(s.graph,{nodes:[],edges:[]});
 for(const d of s.documents){const r=f.report.sources.find(x=>"kg-v16:"+x.id===d.id).receipt;assert.equal(d.text,r.excerpt);assert.ok(d.revision.endsWith(r.sha256));assert.equal(d.provenance.truth_status,"not_reviewed");assert.equal(d.provenance.evidence_scope,"anchor_excerpt_only");}
});
test("incomplete report and unapproved or altered receipts fail closed",{skip:!root},async t=>{
 const f=await fixture(t);
 assert.throws(()=>snapshotFromGeneratorReport({...f,allowTestReport:false}),/not_complete_or_read_only/);
 assert.throws(()=>snapshotFromGeneratorReport({...f,report:{...f.report,completedSources:1}}),/incomplete/);
 assert.throws(()=>snapshotFromGeneratorReport({...f,approvedHashes:{}}),/approval_required/);
 const wrong={...f.approvedHashes,[f.catalog[0].id]:"0".repeat(64)};assert.throws(()=>snapshotFromGeneratorReport({...f,approvedHashes:wrong}),/not_approved/);
 const tampered=structuredClone(f.report);tampered.sources[0].receipt.excerpt+=" fabricated";
 assert.throws(()=>snapshotFromGeneratorReport({...f,report:tampered}),/Invalid acquisition receipt/);
});
test("approved generator report drives actual offline worker and resumes isolated checkpoint",{skip:!root},async t=>{
 const f=await fixture(t),reportFile=join(f.dir,"report.json"),approvalFile=join(f.dir,"approval.json");
 await writeFile(reportFile,JSON.stringify(f.report));await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 const args={directory:f.dir,reportFile,approvalFile,generatorRoot:root,allowTestReport:true};
 const a=await runGeneratorCognitiveCycle({...args,now:1}),b=await runGeneratorCognitiveCycle({...args,now:2});
 assert.equal(a.revision,1);assert.equal(b.revision,2);assert.equal(b.added.associations,0);assert.equal(b.policy.model_calls,0);
 const raw=await readFile(join(f.dir,"generator-v16","cognitive.json"),"utf8");for(const s of f.report.sources)assert.ok(!raw.includes(s.receipt.excerpt));
 await writeFile(approvalFile,"{}");await assert.rejects(()=>runGeneratorCognitiveCycle({...args,now:3}),/approval_required/);
 assert.equal(await readFile(join(f.dir,"generator-v16","cognitive.json"),"utf8"),raw);
});


test("scheduled generator round uses oldest receipt timestamp and reuses isolated worker",{skip:!root},async t=>{
 const f=await fixture(t),reportFile=join(f.dir,"report.json"),approvalFile=join(f.dir,"approval.json");
 const oldest=Math.min(...f.report.sources.map(s=>Date.parse(s.receipt.retrievedAt)));
 const newest=Math.max(...f.report.sources.map(s=>Date.parse(s.receipt.retrievedAt)));
 await writeFile(reportFile,JSON.stringify(f.report));await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 const args={directory:f.dir,reportFile,approvalFile,generatorRoot:root,allowTestReport:true};
 const a=await runScheduledGeneratorCognitiveCycle({...args,clock:()=>newest+1});
 const b=await runScheduledGeneratorCognitiveCycle({...args,clock:()=>newest+30*60_000});
 assert.equal(a.snapshotGeneratedAt,oldest);assert.equal(a.status,"round_completed");
 assert.equal(b.revision,2);assert.equal(b.added.associations,0);assert.equal(b.modelCalls,0);
 const checkpoint=join(f.dir,"generator-v16","cognitive.json"),raw=await readFile(checkpoint,"utf8");
 await writeFile(reportFile,JSON.stringify(f.report)); // a fresh file is not fresh evidence
 await assert.rejects(()=>runScheduledGeneratorCognitiveCycle({...args,clock:()=>newest+46*60_000}),/schedule_snapshot_not_fresh/);
 assert.equal(await readFile(checkpoint,"utf8"),raw);
 await writeFile(approvalFile,"{}");
 await assert.rejects(()=>runScheduledGeneratorCognitiveCycle({...args,clock:()=>newest+31*60_000}),/approval_required/);
 assert.equal(await readFile(checkpoint,"utf8"),raw);
});
test("one future receipt blocks entire batch even if oldest receipt is current",{skip:!root},async t=>{
 const f=await fixture(t),now=Math.max(...f.report.sources.map(s=>Date.parse(s.receipt.retrievedAt)));
 const report=structuredClone(f.report);
 report.sources[0].receipt.retrievedAt=new Date(now+1000).toISOString();
 assert.throws(()=>generatorScheduleEnvelope({...f,report,now}),/schedule_snapshot_not_fresh/);
});
test("oldest receipt governs freshness and test reports remain opt-in",{skip:!root},async t=>{
 const f=await fixture(t),now=Math.max(...f.report.sources.map(s=>Date.parse(s.receipt.retrievedAt)));
 const report=structuredClone(f.report);
 report.sources[0].receipt.retrievedAt=new Date(now-60*60_000).toISOString();
 const envelope=generatorScheduleEnvelope({...f,report,now});
 assert.equal(envelope.generated_at,now-60*60_000);
 assert.throws(()=>generatorScheduleEnvelope({...f,report,now,allowTestReport:false}),/not_complete_or_read_only/);
 const reportFile=join(f.dir,"report.json"),approvalFile=join(f.dir,"approval.json");
 await writeFile(reportFile,JSON.stringify(report));await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 await assert.rejects(()=>runScheduledGeneratorCognitiveCycle({directory:f.dir,reportFile,approvalFile,generatorRoot:root,allowTestReport:true,clock:()=>now}),/schedule_snapshot_not_fresh/);
});


import {runFreshGeneratorRound} from "../experiments/insight-reasoning/run-fresh-generator-round.mjs";
function freshTransport(f,onFetch=async()=>{}){
 let calls=0;
 const transport=async url=>{
  calls++;await onFetch(calls);const s=f.catalog.find(x=>x.url===url);
  if(!s)throw Error("unexpected_source");
  const response=new Response(s.title+"\n"+s.anchor,{headers:{"content-type":"text/plain"}});
  Object.defineProperty(response,"url",{value:s.url});return response;
 };
 return {transport,calls:()=>calls};
}
test("fresh generator rounds reacquire every source while preserving the cognitive checkpoint",{skip:!root},async t=>{
 const f=await fixture(t),approvalFile=join(f.dir,"approval.json");
 await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 const x=freshTransport(f);
 const args={directory:f.dir,approvalFile,generatorRoot:root,publicAcquisitionOptIn:true,testTransport:x.transport,allowTestReport:true};
 const a=await runFreshGeneratorRound(args),b=await runFreshGeneratorRound(args);
 assert.equal(x.calls(),2*f.catalog.length);
 assert.equal(a.acquiredSources,f.catalog.length);assert.equal(b.acquiredSources,f.catalog.length);
 assert.equal(a.revision,1);assert.equal(b.revision,2);assert.equal(b.added.associations,0);
 assert.equal(b.modelCalls,0);assert.equal(b.canonicalWrite,false);assert.equal(b.acquisitionMode,"injected-test");
 assert.ok(b.snapshotGeneratedAt>=a.snapshotGeneratedAt);
 assert.ok(!(await readdir(f.dir)).some(n=>n.startsWith("acquisition-")||n==="fresh-generator.lock"));
});
test("fresh round requires opt-in and matching approval before checkpoint writes",{skip:!root},async t=>{
 const f=await fixture(t),approvalFile=join(f.dir,"approval.json"),x=freshTransport(f);
 await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 const args={directory:f.dir,approvalFile,generatorRoot:root,publicAcquisitionOptIn:true,testTransport:x.transport,allowTestReport:true};
 await assert.rejects(()=>runFreshGeneratorRound({...args,publicAcquisitionOptIn:false}),/explicit_public_acquisition_opt_in_required/);
 assert.equal(x.calls(),0);
 await runFreshGeneratorRound(args);
 const path=join(f.dir,"generator-v16","cognitive.json"),before=await readFile(path,"utf8");
 await writeFile(approvalFile,JSON.stringify({...f.approvedHashes,[f.catalog[0].id]:"0".repeat(64)}));
 await assert.rejects(()=>runFreshGeneratorRound(args),/source_receipt_not_approved/);
 assert.equal(await readFile(path,"utf8"),before);
 await writeFile(approvalFile,"{}");
 const calls=x.calls();await assert.rejects(()=>runFreshGeneratorRound(args),/explicit_source_hash_approval_required/);assert.equal(x.calls(),calls);
});
test("fresh round detects approval replacement and overlapping scheduler",{skip:!root},async t=>{
 const f=await fixture(t),approvalFile=join(f.dir,"approval.json");
 await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 const x=freshTransport(f,async n=>{if(n===1)await writeFile(approvalFile,JSON.stringify({...f.approvedHashes,[f.catalog[0].id]:"0".repeat(64)}));});
 const args={directory:f.dir,approvalFile,generatorRoot:root,publicAcquisitionOptIn:true,testTransport:x.transport,allowTestReport:true};
 await assert.rejects(()=>runFreshGeneratorRound(args),/source_approval_changed_during_round/);
 await assert.rejects(()=>readFile(join(f.dir,"generator-v16","cognitive.json")),/ENOENT/);
 await writeFile(join(f.dir,"fresh-generator.lock"),"reserved");
 const calls=x.calls();await assert.rejects(()=>runFreshGeneratorRound(args),/EEXIST/);assert.equal(x.calls(),calls);
});


import {runMonitoredGeneratorRound,readOperationsHealth,assessOperations} from "../experiments/insight-reasoning/generator-operations.mjs";
test("monitored rounds retain successful checkpoint status across rejected source approval",{skip:!root},async t=>{
 const f=await fixture(t),approvalFile=join(f.dir,"approval.json"),x=freshTransport(f);
 await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 const args={directory:f.dir,approvalFile,generatorRoot:root,publicAcquisitionOptIn:true,testTransport:x.transport,allowTestReport:true};
 assert.equal((await readOperationsHealth({directory:f.dir})).health,"not_started");
 const a=await runMonitoredGeneratorRound(args);assert.equal(a.health,"test_only");assert.equal(a.revision,1);
 const h=await readOperationsHealth({directory:f.dir});
 assert.equal(h.completed,1);assert.equal(h.attempts,1);assert.equal(h.lastSuccess.acquiredSources,2);
 const raw=JSON.parse(await readFile(join(f.dir,"operations.json"),"utf8"));
 assert.equal(assessOperations(raw,{now:raw.finishedAt+41*60_000}).health,"overdue");
 assert.equal(assessOperations(raw,{now:raw.finishedAt-1}).health,"clock_regression");
 await writeFile(approvalFile,"{}");
 const b=await runMonitoredGeneratorRound(args);assert.equal(b.status,"round_blocked");assert.equal(b.reason,"explicit_source_hash_approval_required");
 const blocked=await readOperationsHealth({directory:f.dir});assert.equal(blocked.health,"blocked");assert.equal(blocked.lastSuccess.revision,1);assert.equal(blocked.attempts,2);assert.equal(blocked.consecutiveFailures,1);
 await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 const c=await runMonitoredGeneratorRound(args);assert.equal(c.revision,2);
 const recovered=await readOperationsHealth({directory:f.dir});assert.equal(recovered.completed,2);assert.equal(recovered.blocked,1);assert.equal(recovered.consecutiveFailures,0);assert.equal(recovered.attempts,3);
 const persisted=await readFile(join(f.dir,"operations.json"),"utf8");
 for(const source of f.report.sources){assert.ok(!persisted.includes(source.receipt.sha256));assert.ok(!persisted.includes(source.receipt.excerpt));}
});
test("status distinguishes in-flight and overdue attempts and blocks overlapping monitored calls",{skip:!root},async t=>{
 const f=await fixture(t),approvalFile=join(f.dir,"approval.json");await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 let signal,release;const started=new Promise(r=>signal=r),pause=new Promise(r=>release=r);
 const x=freshTransport(f,async n=>{if(n===1){signal();await pause;}});
 const args={directory:f.dir,approvalFile,generatorRoot:root,publicAcquisitionOptIn:true,testTransport:x.transport,allowTestReport:true};
 const active=runMonitoredGeneratorRound(args);await started;
 try{
  const s=JSON.parse(await readFile(join(f.dir,"operations.json"),"utf8"));
  assert.equal(assessOperations(s,{now:s.startedAt}).health,"running");
  assert.equal(assessOperations(s,{now:s.startedAt+6*60_000}).health,"interrupted_or_overdue");
  await assert.rejects(()=>runMonitoredGeneratorRound(args),/EEXIST/);
 }finally{release();await active;}
 assert.equal((await readOperationsHealth({directory:f.dir})).attempts,1);
});
test("interrupted record is counted on explicit recovery and invalid state never silently resets",{skip:!root},async t=>{
 const f=await fixture(t),approvalFile=join(f.dir,"approval.json"),p=join(f.dir,"operations.json"),x=freshTransport(f);
 await writeFile(approvalFile,JSON.stringify(f.approvedHashes));
 const args={directory:f.dir,approvalFile,generatorRoot:root,publicAcquisitionOptIn:true,testTransport:x.transport,allowTestReport:true};
 await writeFile(p,JSON.stringify({schema:"aha_cognitive_operations_v1",status:"running",attempts:1,completed:0,blocked:0,interrupted:0,consecutiveFailures:0,startedAt:Date.now()-10*60_000,finishedAt:null,reason:null,lastSuccess:null}));
 assert.equal((await readOperationsHealth({directory:f.dir})).health,"interrupted_or_overdue");
 await runMonitoredGeneratorRound(args);
 const h=await readOperationsHealth({directory:f.dir});assert.equal(h.interrupted,1);assert.equal(h.completed,1);assert.equal(h.attempts,2);
 await writeFile(p,"{}");const calls=x.calls();
 await assert.rejects(()=>runMonitoredGeneratorRound(args),/invalid_operations_status/);assert.equal(x.calls(),calls);
});
