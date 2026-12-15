import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {prepareHeatCase} from "../experiments/insight-reasoning/hosted-tankekraft-heat.mjs";
import {heatCase} from "../experiments/insight-reasoning/public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,changeResearch} from "../experiments/insight-reasoning/research-agenda.mjs";
import {previewCognitiveResearchQueue} from "../server/ahaResearchCognitiveHandoff.js";
const require=createRequire(import.meta.url);
const {validateRegistry}=require("../scripts/knowledge-generator-registry.cjs");
const registry=JSON.parse(await readFile(new URL("../data/kunnskapsgenerator/registry.v1.json",import.meta.url),"utf8"));
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce older residents' exposure.",bridge:"The two sources describe cooling and vulnerability.",limitation:"No measured local health outcome.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare exposure and health outcomes for different cooling measures."};
const targets=[{surface_id:"innsiktsmotor",product:"premisser"},{surface_id:"regjeringsbibliotek",product:"forskning"}];
async function fixture(){
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal};
 const a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 assert.equal(a.status,"registered");
 const b=changeResearch({agenda:a.agenda,documents:c.documents,id:a.id,to:"queued",now:4});
 assert.equal(b.status,"updated");
 return {agenda:b.agenda,documents:c.documents,registry,validateRegistry,selections:[{id:a.id,targets}],asOf:"2026-12-15",editorialApproval:true};
}
test("approved cognitive question reaches real shared queue and actual registry, without evidence or writes",async()=>{
 const c=await fixture(),before=JSON.stringify(c.agenda),r=previewCognitiveResearchQueue(c);
 assert.equal(r.status,"awaiting_resource_assessment");assert.equal(r.queue.unassessed.length,1);assert.equal(r.queue.assessed.length,0);
 assert.equal(r.queue.unassessed[0].question,proposal.next_check);assert.equal(r.queue.unassessed[0].products.length,2);
 assert.equal(r.bindings[0].gapId,r.queue.unassessed[0].id);assert.equal(r.bindings[0].researchId,c.selections[0].id);
 assert.equal(r.verifiedObservations,0);assert.equal(r.modelCalls,0);assert.equal(r.sourceRequests,0);assert.equal(r.writeEnabled,false);assert.equal(r.publicationAllowed,false);
 assert.equal(JSON.stringify(c.agenda),before);
});
test("exact repeated request and reordered routes preserve identities",async()=>{
 const c=await fixture(),a=previewCognitiveResearchQueue(c),b=previewCognitiveResearchQueue({...c,selections:[{...c.selections[0],targets:[...targets].reverse()}]});
 assert.deepEqual(a,b);
});
test("changed budget keeps gap identity but changes request digest",async()=>{
 const c=await fixture(),a=previewCognitiveResearchQueue(c),b=previewCognitiveResearchQueue({...c,selections:[{...c.selections[0],sourceBudget:5}]});
 assert.equal(a.bindings[0].gapId,b.bindings[0].gapId);assert.notEqual(a.bindings[0].requestDigest,b.bindings[0].requestDigest);
});
test("private, revoked, edited or incomplete source inventory cannot project a gap",async()=>{
 const c=await fixture();
 for(const patch of [{public_research_approved:false},{revision:"different"},{meta:{private:true}}]){
  const r=previewCognitiveResearchQueue({...c,documents:[{...c.documents[0],...patch},c.documents[1]]});
  assert.equal(r.status,"blocked");assert.equal(r.queue,null);
 }
 assert.equal(previewCognitiveResearchQueue({...c,documents:c.documents.slice(0,1)}).status,"blocked");
});
test("unapproved and nonqueued tasks never reach shared queue",async()=>{
 const c=await fixture();
 assert.equal(previewCognitiveResearchQueue({...c,editorialApproval:false}).status,"blocked");
 assert.equal(previewCognitiveResearchQueue({...c,agenda:{...c.agenda,rows:c.agenda.rows.map(r=>({...r,state:"proposed"}))}}).status,"blocked");
});
test("unknown destination, repeated or unknown task and invalid date fail closed",async()=>{
 const c=await fixture();
 for(const patch of [{selections:[{...c.selections[0],targets:[{surface_id:"missing",product:"premisser"}]}]},{selections:[...c.selections,...c.selections]},{selections:[{...c.selections[0],id:"unknown"}]},{asOf:"bad"}]){
  const r=previewCognitiveResearchQueue({...c,...patch});assert.equal(r.status,"blocked");assert.equal(r.queue,null);assert.deepEqual(r.bindings,[]);
 }
});
