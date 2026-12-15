import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {heatCase} from "./public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,changeResearch} from "./research-agenda.mjs";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce older residents' exposure.",bridge:"The two sources describe cooling and vulnerability.",limitation:"No measured local health outcome.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare exposure and health outcomes for different cooling measures."};
const surface=(id,product,ownerRepository)=>({id,products:[product],ownerRepository,sourceRequirements:["traceable-source","claim-evidence","revision"],publicationGate:"owner-review-and-required-ci",adapter:null,schemaStatus:"unverified",coverage:null,writeEnabled:false,blocker:"Inventory and schema unverified."});
const registry={version:1,mode:"inventory-only",policy:{writeEnabled:false,networkEnabled:false,privateDataEnabled:false},surfaces:[surface("innsiktsmotor","premisser","EchoNetAHA/AHA-EchoNet"),surface("regjeringsbibliotek","forskning","Paradispartiet/Paradispartiet")]};
const targets=[{surface_id:"innsiktsmotor",product:"premisser"},{surface_id:"regjeringsbibliotek",product:"forskning"}];
const ctx=async()=>{
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal};
 const a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 assert.equal(a.status,"registered");
 const b=changeResearch({agenda:a.agenda,documents:c.documents,id:a.id,to:"queued",now:4,priority:3});
 assert.equal(b.status,"updated");
 return {agenda:b.agenda,documents:c.documents,id:a.id,registry,validateRegistry:()=>true,targets,editorialApproval:true};
};
test("one approved question routes to several registered products without starting production",async()=>{
 const c=await ctx(),r=prepareGeneratorRequest(c);
 assert.equal(r.status,"ready_for_generator_review");assert.equal(r.request.routes.length,2);assert.equal(r.request.priority,3);
 assert.equal(r.request.evidence_status,"not_collected");assert.equal(r.request.coverage_status,"unknown");
 assert.ok(r.request.routes.every(x=>x.coverage===null&&x.adapter===null));
 assert.equal(r.policy.write_enabled,false);assert.equal(r.policy.model_calls,0);
 assert.doesNotMatch(JSON.stringify(r.request),/Trees and vegetation \(e.g./);
});
test("route order does not change request identity",async()=>{
 const c=await ctx();assert.equal(prepareGeneratorRequest(c).request.id,prepareGeneratorRequest({...c,targets:[...targets].reverse()}).request.id);
});
test("unknown products, duplicate targets and invalid budgets are rejected",async()=>{
 const c=await ctx();
 for(const patch of [{targets:[{surface_id:"fake",product:"premisser"}]},{targets:[{surface_id:"innsiktsmotor",product:"fake"}]},{targets:[targets[0],targets[0]]},{sourceBudget:13}])assert.equal(prepareGeneratorRequest({...c,...patch}).status,"blocked");
});
test("no export without explicit editorial approval and public source permission",async()=>{
 const c=await ctx();
 assert.equal(prepareGeneratorRequest({...c,editorialApproval:false}).reason,"explicit_editorial_approval_required");
 assert.equal(prepareGeneratorRequest({...c,documents:c.documents.map(d=>({...d,public_research_approved:false}))}).reason,"public_editorial_sources_required");
});
test("stale sources and nonqueued research cannot be forwarded",async()=>{
 const c=await ctx();
 assert.equal(prepareGeneratorRequest({...c,documents:c.documents.map(d=>({...d,revision:"2"}))}).reason,"research_not_approved_for_collection");
 const agenda={...c.agenda,rows:c.agenda.rows.map(r=>({...r,state:"proposed"}))};
 assert.equal(prepareGeneratorRequest({...c,agenda}).reason,"research_not_approved_for_collection");
});
test("invalid or activated registry fails closed",async()=>{
 const c=await ctx();
 assert.equal(prepareGeneratorRequest({...c,validateRegistry:()=>{throw Error("unsafe")}}).reason,"registry_invalid");
 assert.equal(prepareGeneratorRequest({...c,registry:{...registry,policy:{...registry.policy,writeEnabled:true}}}).reason,"registry_not_read_only");
});
test("actual generator registry and validator from pinned main checkout",{skip:!process.env.AHA_GENERATOR_REGISTRY_ROOT},async()=>{
 const root=resolve(process.env.AHA_GENERATOR_REGISTRY_ROOT),require=createRequire(import.meta.url);
 const actual=JSON.parse(await readFile(resolve(root,"data/kunnskapsgenerator/registry.v1.json"),"utf8"));
 const {validateRegistry}=require(resolve(root,"scripts/knowledge-generator-registry.cjs"));
 const c=await ctx(),r=prepareGeneratorRequest({...c,registry:actual,validateRegistry});
 assert.equal(r.status,"ready_for_generator_review");assert.equal(actual.surfaces.length,18);assert.equal(r.request.routes.length,2);
 assert.equal(r.request.routes[0].owner_repository,"EchoNetAHA/AHA-EchoNet");
});
