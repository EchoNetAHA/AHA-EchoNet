import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {heatCase} from "./public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,changeResearch} from "./research-agenda.mjs";
import {openResearchJournal,runPreparationRound} from "./research-worker-journal.mjs";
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
