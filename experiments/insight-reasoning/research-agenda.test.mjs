import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {heatCase} from "./public-heat-case.mjs";
import {emptyResearchAgenda,validateResearchAgenda,enqueueResearch,enqueueMechanismResearch,currentResearch,reconcileResearchAgenda,changeResearch} from "./research-agenda.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Local cooling may reduce heat exposure among older residents.",bridge:"The sources describe cooling and vulnerability separately.",limitation:"No measured local health effect.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare local exposure and health outcomes."};
const context=async()=>({...((await prepareHeatCase()).context),curation:heatCase.reference,proposal});
test("checked follow-up enters proposed queue without automatic approval",async()=>{
 const c=await context(),r=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 assert.equal(r.status,"registered");assert.equal(r.agenda.rows[0].state,"proposed");assert.equal(r.agenda.rows[0].question,proposal.next_check);
 assert.equal(r.agenda.rows[0].source_refs.length,2);
 assert.equal(currentResearch({agenda:r.agenda,documents:c.documents}).length,1);
});
test("repeat questions for the same source revision are deduplicated",async()=>{
 const c=await context(),a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 const b=enqueueResearch({...c,proposal:{...proposal,next_check:"  COMPARE local exposure and health outcomes? "},agenda:a.agenda,now:4});
 assert.equal(b.status,"already_registered");assert.equal(b.agenda.rows.length,1);
});
test("reviewed task follows bounded lifecycle, cannot skip review",async()=>{
 const c=await context(),a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 const advance=(agenda,to,now)=>changeResearch({agenda,id:a.id,documents:c.documents,to,now});
 assert.equal(advance(a.agenda,"closed",4).status,"blocked");
 const b=advance(a.agenda,"queued",4),d=advance(b.agenda,"collecting",5),e=advance(d.agenda,"review",6),f=advance(e.agenda,"closed",7);
 assert.equal(f.agenda.rows[0].state,"closed");assert.equal(advance(f.agenda,"queued",8).status,"blocked");
});
test("missing partial snapshot suspends work, explicit revocation removes it",async()=>{
 const c=await context(),a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 const partial=c.documents.slice(0,1);
 assert.equal(reconcileResearchAgenda({agenda:a.agenda,documents:partial}).rows.length,1);
 assert.equal(currentResearch({agenda:a.agenda,documents:partial}).length,0);
 assert.equal(reconcileResearchAgenda({agenda:a.agenda,documents:partial,completeSnapshot:true}).rows.length,0);
 for(const patch of [{approved_for_local_analysis:false},{revision:"2"},{meta:{private:true}}]){
  const documents=[c.documents[0],{...c.documents[1],...patch}];
  assert.equal(reconcileResearchAgenda({agenda:a.agenda,documents}).rows.length,0);
 }
});
test("unreviewed model mapping or false basis cannot register research",async()=>{
 const c=await context();
 for(const patch of [{curation:c.curation.map(r=>({...r,confirmed:false}))},{proposal:{...proposal,basis_ids:["made_up"]}}]){
  const r=enqueueResearch({...c,...patch,agenda:emptyResearchAgenda(),now:3});
  assert.equal(r.status,"blocked");assert.equal(r.agenda.rows.length,0);
 }
});
test("oldest round first, priority within round and no duplicate or forged IDs",async()=>{
 const c=await context(),a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 const b=enqueueResearch({...c,proposal:{...proposal,next_check:"Compare access to indoor cooling."},agenda:a.agenda,now:3,priority:3});
 assert.equal(currentResearch({agenda:b.agenda,documents:c.documents})[0].priority,3);
 assert.throws(()=>validateResearchAgenda({...a.agenda,rows:[...a.agenda.rows,...a.agenda.rows]}),/duplicate_research_id/);
 assert.throws(()=>validateResearchAgenda({...a.agenda,rows:[{...a.agenda.rows[0],id:"forged"}]}),/invalid_research_id/);
});

const mechanism={mechanism_id:"bottleneck",domain:"urban heat",claim:proposal.claim,roles:{system:"Urban cooling",limiting_resource:"Accessible cooling",throughput:"Residents reached"},boundary:proposal.limitation,alternative:proposal.alternative,next_check:proposal.next_check};
const mechanismRequest=async()=>({...await context(),agenda:emptyResearchAgenda(),mechanism,editorialApproval:true,now:3});
test("mechanism gap questions enter the existing agenda as proposals, not evidence",async()=>{
 const c=await mechanismRequest(),r=enqueueMechanismResearch(c);
 assert.equal(r.status,"registered");assert.equal(r.registered,4);assert.equal(r.agenda.rows.length,4);
 assert.equal(new Set(r.ids).size,4);assert.ok(r.agenda.rows.every(row=>row.state==="proposed"&&row.source_refs.length===2&&row.question.includes(mechanism.claim)&&row.known_limitation.includes("not_assessed")));
 assert.ok(r.agenda.rows.some(row=>row.question.includes("rival_explanation")));
 assert.equal(r.automatic_collection,false);assert.equal(r.model_calls,0);assert.equal(r.source_requests,0);
});
test("mechanism admission requires explicit approval and a checked current hypothesis",async()=>{
 const c=await mechanismRequest();
 for(const patch of [{editorialApproval:false},{proposal:{...proposal,basis_ids:["fake"]}},{mechanism:{...mechanism,claim:"Different claim"}},{mechanism:{...mechanism,roles:{}}}]){
  const r=enqueueMechanismResearch({...c,...patch});
  assert.equal(r.status,"blocked");assert.equal(r.agenda.rows.length,0);
 }
});
test("mechanism admission excludes stale and nonpublic sources",async()=>{
 const c=await mechanismRequest();
 for(const patch of [{public_research_approved:false},{revision:"changed"},{meta:{private:true}}]){
  const r=enqueueMechanismResearch({...c,documents:[{...c.documents[0],...patch},c.documents[1]]});
  assert.equal(r.status,"blocked");assert.equal(r.agenda.rows.length,0);
 }
});
test("mechanism question identity deduplicates exact work and distinguishes changed role context",async()=>{
 const c=await mechanismRequest(),a=enqueueMechanismResearch(c);
 const b=enqueueMechanismResearch({...c,agenda:a.agenda,now:4});
 assert.equal(b.status,"already_registered");assert.equal(b.registered,0);
 const d=enqueueMechanismResearch({...c,agenda:b.agenda,now:4,mechanism:{...mechanism,roles:{...mechanism.roles,limiting_resource:"Transport access"}}});
 assert.equal(d.registered,4);assert.equal(d.agenda.rows.length,8);
});
test("mechanism tasks use existing review transitions and lose visibility on revocation",async()=>{
 const c=await mechanismRequest(),a=enqueueMechanismResearch(c);
 const b=changeResearch({agenda:a.agenda,documents:c.documents,id:a.ids[0],to:"queued",now:4});
 assert.equal(b.status,"updated");assert.equal(b.agenda.rows.filter(r=>r.state==="queued").length,1);
 assert.equal(changeResearch({agenda:a.agenda,documents:c.documents,id:a.ids[0],to:"collecting",now:4}).status,"blocked");
 const documents=c.documents.map((d,i)=>i===0?{...d,approved_for_local_analysis:false}:d);
 assert.equal(reconcileResearchAgenda({agenda:b.agenda,documents}).rows.length,0);
});
