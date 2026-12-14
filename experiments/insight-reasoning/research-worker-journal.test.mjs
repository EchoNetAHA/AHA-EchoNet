import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {heatCase} from "./public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,enqueueMechanismResearch,changeResearch} from "./research-agenda.mjs";
import {openResearchJournal,runPreparationRound,runSourceCollectionRound} from "./research-worker-journal.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce heat exposure.",bridge:"Cooling and vulnerability are distinct.",limitation:"No measured local outcome.",alternative:"Indoor cooling may help.",next_check:"Compare local cooling interventions."};
const surface={id:"innsiktsmotor",products:["premisser"],ownerRepository:"EchoNetAHA/AHA-EchoNet",sourceRequirements:["traceable-source","claim-evidence","revision"],publicationGate:"owner-review-and-required-ci",adapter:null,schemaStatus:"unverified",coverage:null,writeEnabled:false,blocker:"Unverified adapter."};
async function context(p=proposal){
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal:p};
 const a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 const b=changeResearch({agenda:a.agenda,documents:c.documents,id:a.id,to:"queued",now:4});
 return {agenda:b.agenda,documents:c.documents,id:a.id,targets:[{surface_id:surface.id,product:"premisser"}],editorialApproval:true,registry:{version:1,mode:"inventory-only",policy:{writeEnabled:false,networkEnabled:false,privateDataEnabled:false},surfaces:[surface]},validateRegistry:()=>true};
}
async function fixture(t,options={}){
 const directory=await mkdtemp(join(tmpdir(),"aha-research-journal-"));
 let journal=await openResearchJournal(directory,options);
 t.after(async()=>{await journal.close();await rm(directory,{recursive:true,force:true});});
 return {directory,get journal(){return journal;},async reopen(){await journal.close();journal=await openResearchJournal(directory,options);return journal;}};
}
test("Node preparation survives reopen and records no source text or production",async t=>{
 const f=await fixture(t),c=await context(),q=f.journal;
 assert.equal((await q.enqueue(c)).status,"registered");
 assert.equal((await q.enqueue(c)).status,"already_registered");
 const r=await runPreparationRound(q,[c]);assert.equal(r.prepared,1);assert.equal(r.model_calls,0);assert.equal(r.source_requests,0);
 const raw=await readFile(join(f.directory,"research.json"),"utf8");assert.ok(!raw.includes(c.documents[0].text));assert.ok(!raw.includes(proposal.next_check));
 const reopened=await f.reopen();assert.equal((await reopened.snapshot()).rows[0].state,"prepared");
 assert.equal((await runPreparationRound(reopened,[c])).prepared,0);
});
test("exclusive process lock and single reservation",async t=>{
 const f=await fixture(t),c=await context(),q=f.journal;
 await assert.rejects(()=>openResearchJournal(f.directory),e=>e.code==="EEXIST");
 await q.enqueue(c);const r=await q.reserve([c]);assert.ok(r);
 assert.equal(await q.reserve([c]),null);
 await assert.rejects(()=>q.finish({...r,reservation:"wrong",outcome:"prepared"}),/reservation_mismatch/);
 await q.finish({...r,outcome:"prepared"});
});
test("interrupted reservation is held after reopening, not replayed",async t=>{
 const f=await fixture(t),c=await context();await f.journal.enqueue(c);await f.journal.reserve([c]);
 const q=await f.reopen(),s=await q.snapshot();assert.equal(s.rows[0].state,"held");assert.equal(s.stopped,true);assert.equal(s.attempts,1);
 assert.equal(await q.reserve([c]),null);
});
test("revoked, stale and same-revision changed text cannot be reserved",async t=>{
 const f=await fixture(t),c=await context(),q=f.journal;await q.enqueue(c);
 for(const patch of [{public_research_approved:false},{revision:"2"},{text:"Changed excerpt."}]){
  assert.equal(await q.reserve([{...c,documents:[{...c.documents[0],...patch},c.documents[1]]}]),null);
 }
 assert.equal((await q.snapshot()).attempts,0);
 assert.ok(await q.reserve([c]));
});
test("attempt budget and manual stop are durable",async t=>{
 const f=await fixture(t,{maxAttempts:1}),a=await context(),b=await context({...proposal,next_check:"Compare indoor cooling."});
 await f.journal.enqueue(a);await f.journal.enqueue(b);
 assert.equal((await runPreparationRound(f.journal,[a,b])).prepared,1);
 assert.equal((await f.journal.snapshot()).attempts,1);
 assert.equal(await f.journal.reserve([a,b]),null);
 await f.journal.stop();assert.equal((await (await f.reopen()).snapshot()).stopped,true);
});
test("conflicting request parameters cannot silently replace a durable identity",async t=>{
 const f=await fixture(t),c=await context();await f.journal.enqueue(c);
 await assert.rejects(()=>f.journal.enqueue({...c,sourceBudget:8}),/research_identity_conflict/);
});

const mockSource=()=>new Response("<html><body>Public test material. Not a real source.</body></html>",{status:200,headers:{"content-type":"text/html"}});
test("collection is bound to the approved plan and is not repeated after reopening",async t=>{
 const f=await fixture(t),c={...await context(),sourcePlan:["epa-adapting-heat"]},q=f.journal;
 await q.enqueue(c);assert.equal((await runPreparationRound(q,[c])).prepared,0);
 let calls=0;const options={archiveDirectory:join(f.directory,"archive"),networkApproved:true,fetcher:async(url,opts)=>{calls++;assert.equal(url,"https://www.epa.gov/heatislands/adapting-heat");assert.equal(opts.redirect,"error");assert.equal(opts.credentials,"omit");assert.equal((await q.snapshot()).attempts,1);return mockSource();}};
 const r=await runSourceCollectionRound(q,[c],options);assert.equal(r.archived,1);assert.equal(r.source_requests,1);assert.equal(r.receipts[0].claim_status,"not_reviewed");
 assert.equal((await q.snapshot()).rows[0].state,"collected");assert.match(await readFile(join(options.archiveDirectory,r.receipts[0].archive_ref),"utf8"),/Public test material/);
 assert.equal((await runSourceCollectionRound(await f.reopen(),[c],options)).archived,0);assert.equal(calls,1);
});
test("collection refuses unapproved plans, changed context and missing network authorization",async t=>{
 const f=await fixture(t),c={...await context(),sourcePlan:["epa-adapting-heat"]},q=f.journal;
 await assert.rejects(async()=>q.enqueue({...c,sourcePlan:["http://127.0.0.1"]}),/unapproved_source_plan/);
 await q.enqueue(c);
 const options={archiveDirectory:join(f.directory,"archive"),fetcher:async()=>{throw Error("unexpected request");}};
 await assert.rejects(()=>runSourceCollectionRound(q,[c],options),/explicit_source_retrieval/);
 const r=await runSourceCollectionRound(q,[{...c,sourceBudget:2}],{...options,networkApproved:true});
 assert.equal(r.source_requests,0);assert.equal((await q.snapshot()).attempts,0);
});
test("failed network response consumes the reservation, holds and stops without retry",async t=>{
 const f=await fixture(t),c={...await context(),sourcePlan:["epa-adapting-heat"]},q=f.journal;await q.enqueue(c);
 let calls=0;const options={archiveDirectory:join(f.directory,"archive"),networkApproved:true,fetcher:async()=>{calls++;return new Response("Forbidden",{status:403});}};
 const r=await runSourceCollectionRound(q,[c],options);assert.equal(r.archived,0);assert.equal(r.held,1);
 assert.equal((await q.snapshot()).rows[0].state,"held");assert.equal((await q.snapshot()).stopped,true);
 assert.equal((await runSourceCollectionRound(q,[c],options)).source_requests,0);assert.equal(calls,1);
});

test("mechanism investigation traverses reviewed queue and approved source collector without model calls",async t=>{
 const f=await fixture(t),q=f.journal,base=await context();
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal};
 const mechanism={mechanism_id:"bottleneck",domain:"urban heat",claim:proposal.claim,roles:{system:"Urban cooling",limiting_resource:"Cooling access",throughput:"Residents reached"},boundary:proposal.limitation,alternative:proposal.alternative,next_check:proposal.next_check};
 const a=enqueueMechanismResearch({...c,agenda:emptyResearchAgenda(),mechanism,editorialApproval:true,now:3});
 assert.equal(a.registered,4);
 const task=a.agenda.rows.find(row=>row.question.includes("Kontroll: capacity_constraint."));
 assert.ok(task);
 const request={...base,agenda:a.agenda,documents:c.documents,id:task.id,sourcePlan:["epa-adapting-heat"],sourceBudget:1};
 assert.throws(()=>q.enqueue(request),/research_not_approved_for_collection/);
 const approved=changeResearch({agenda:a.agenda,documents:c.documents,id:task.id,to:"queued",now:4});
 const ready={...request,agenda:approved.agenda};
 assert.equal((await q.enqueue(ready)).status,"registered");
 let calls=0;
 const options={archiveDirectory:join(f.directory,"archive"),networkApproved:true,fetcher:async(url,opts)=>{
  calls++;assert.equal(url,"https://www.epa.gov/heatislands/adapting-heat");
  assert.equal(opts.method,"GET");assert.equal(opts.body,undefined);return mockSource();
 }};
 const result=await runSourceCollectionRound(q,[ready],options);
 assert.equal(result.archived,1);assert.equal(result.model_calls,0);assert.equal(result.source_requests,1);
 assert.equal(result.receipts[0].claim_status,"not_reviewed");assert.equal(result.publication_allowed,false);
 assert.equal(approved.agenda.rows.filter(row=>row.state==="proposed").length,3);
 assert.equal((await runSourceCollectionRound(await f.reopen(),[ready],options)).source_requests,0);
 assert.equal(calls,1);
});
