import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {heatCase} from "./public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,changeResearch} from "./research-agenda.mjs";
import {extendGeneratorReviewQueue,planGeneratorReviewWithResearch} from "./generator-review-bridge.mjs";
const target={surface_id:"regjeringsbibliotek",product:"forskning"};
const surface={id:target.surface_id,products:[target.product],ownerRepository:"Paradispartiet/Paradispartiet",sourceRequirements:["traceable-source","claim-evidence","revision"],publicationGate:"owner-review-and-required-ci",writeEnabled:false,adapter:null,schemaStatus:"unverified",coverage:null,blocker:"Inventory and schema unverified."};
const registry={version:1,mode:"inventory-only",policy:{writeEnabled:false,networkEnabled:false,privateDataEnabled:false},surfaces:[surface]};
const task={id:"kg-review:regjeringsbibliotek:existing",surfaceId:surface.id,ownerRepository:surface.ownerRepository,taskType:"review",executionStatus:"blocked",productionAllowed:false,reviewStatus:"reviewed",history:[{detail:"Previous observation"}],evidence:{commit:"a".repeat(40),blob:"b".repeat(40)}};
const queue={version:3,mode:"review-only",writeEnabled:false,productionJobs:0,tasks:[task]};
const validateRegistry=()=>true;
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce older residents' exposure.",bridge:"The sources describe cooling and vulnerability.",limitation:"No local health effect measured.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare cooling measures and local health outcomes."};
async function context(){
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal};
 const a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 const b=changeResearch({agenda:a.agenda,documents:c.documents,id:a.id,to:"queued",now:4,priority:3});
 return {agenda:b.agenda,documents:c.documents,id:a.id,targets:[target],editorialApproval:true};
}
const build=requests=>extendGeneratorReviewQueue({queue,registry,validateRegistry,requests});
test("real review tasks remain unchanged and research is distinctly typed",async()=>{
 const c=await context(),before=JSON.stringify(queue),r=build([c]);
 assert.equal(JSON.stringify(queue),before);assert.deepEqual(r.inventoryQueue,queue);
 assert.equal(r.summary.inventoryReviews,1);assert.equal(r.summary.researchReviews,1);
 const item=r.researchReviews[0];
 assert.equal(item.taskType,"research-request");assert.equal(item.reviewStatus,"pending-owner-review");
 assert.equal(item.productionAllowed,false);assert.equal(item.targets[0].overlapStatus,"not_assessed");
 assert.deepEqual(item.targets[0].existingReviewTaskIds,[task.id]);
 assert.equal(r.productionJobs,0);assert.equal(r.policy.persistent_write,false);
});
test("duplicate submissions deduplicate, conflicting budget does not silently overwrite",async()=>{
 const c=await context();
 assert.equal(build([c,c]).researchReviews.length,1);
 assert.throws(()=>build([c,{...c,sourceBudget:8}]),/conflicting_research_request/);
});
test("stale or unapproved source requests are rejected before queue view",async()=>{
 const c=await context(),r=build([c,{...c,editorialApproval:false},{...c,documents:c.documents.map(d=>({...d,revision:"changed"}))}]);
 assert.equal(r.researchReviews.length,1);assert.equal(r.rejected.length,2);
 assert.equal(r.rejected[0].reason,"explicit_editorial_approval_required");
});
test("unsafe inventory queue and mismatched owner fail closed",async()=>{
 const c=await context();
 for(const q of [{...queue,productionJobs:1},{...queue,tasks:[{...task,ownerRepository:"Other/repo"}]},{...queue,tasks:[{...task,productionAllowed:true}]}])
 assert.throws(()=>extendGeneratorReviewQueue({queue:q,registry,validateRegistry,requests:[c]}),/unsafe_/);
});
test("planner wrapper delegates existing inventory work unchanged",async()=>{
 const c=await context(),snapshot={version:"2.2",observations:[]},previous=queue,checks=[];
 let calls=0;
 const r=planGeneratorReviewWithResearch({registry,snapshot,previous,workChecks:checks,validateRegistry,requests:[c],planQueue:(...args)=>{calls++;assert.deepEqual(args,[registry,snapshot,previous,checks]);return queue;}});
 assert.equal(calls,1);assert.deepEqual(r.inventoryQueue,queue);assert.equal(r.researchReviews.length,1);
});
test("actual V3 generator planner and queue from pinned main",{skip:!process.env.AHA_GENERATOR_REGISTRY_ROOT},async()=>{
 const root=resolve(process.env.AHA_GENERATOR_REGISTRY_ROOT),require=createRequire(import.meta.url);
 const read=async name=>JSON.parse(await readFile(resolve(root,"data/kunnskapsgenerator",name),"utf8"));
 const actual=await read("registry.v1.json"),snapshot=await read("inventory.v2.2.json"),previous=await read("queue.v3.json");
 const {validateRegistry}=require(resolve(root,"scripts/knowledge-generator-registry.cjs"));
 const {planQueue}=require(resolve(root,"scripts/knowledge-generator-queue.cjs"));
 const c=await context(),expected=planQueue(actual,snapshot,previous,[]);
 const r=planGeneratorReviewWithResearch({registry:actual,snapshot,previous,validateRegistry,planQueue,requests:[c]});
 assert.deepEqual(r.inventoryQueue,expected);
 assert.equal(r.summary.inventoryReviews,10);assert.equal(r.summary.researchReviews,1);
 assert.ok(r.researchReviews[0].targets[0].existingReviewTaskIds.includes("kg-review:regjeringsbibliotek:measurement-review"));
 assert.equal(r.productionJobs,0);
});
