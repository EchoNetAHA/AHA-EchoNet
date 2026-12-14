import test from "node:test";
import assert from "node:assert/strict";
import {buildConceptRelations,assessConceptTransfer} from "./concept-relations.mjs";
const scope={population:"synthetic",setting:"example",outcome:"example",period:"2025",condition:"specified"};
const concept=(id,level="economy",quantity_kind="money",unit="NOK")=>({id,definition:"Synthetic definition of "+id,level,quantity_kind,unit});
const concepts=[concept("gdp"),concept("output"),concept("production"),concept("income","household"),concept("price","economy","index","1"),concept("sector"),concept("policy","economy","category","1")];
const relations=[
 ["gdp","output","equivalent"],["output","production","equivalent"],["gdp","income","distinct_from"],["gdp","income","associated_with"],["gdp","price","measured_by"],["sector","gdp","component_of"],["policy","gdp","causes"]
].map(([from,to,kind],i)=>({from,to,kind,premise_id:"p"+i}));
const strength=e=>e.kind==="causes"?"causal":e.kind==="associated_with"?"association":"definition";
const premises=relations.map(e=>({id:e.premise_id,statement:"Synthetic relation "+e.from+" "+e.kind+" "+e.to,strength:strength(e),scope}));
const sources=[{id:"A",url:"https://example.org/a",text:premises.map(p=>p.statement).join(". ")},{id:"B",url:"https://example.org/b",text:"Synthetic second source without assessed evidence."}];
const assessments=premises.map(p=>({premise_id:p.id,source_id:"A",relation:"supports",reason:"Synthetic curated assessment, not real evidence",quotes:[p.statement],scope,strength:p.strength}));
const make=(overrides={})=>buildConceptRelations({concepts,relations,sources,premises,assessments,...overrides});
const run=(from,to,operation,overrides={})=>assessConceptTransfer({graph:make(),from,to,operation,source_ids:["A"],scope,...overrides});
test("direct equivalent concept is a candidate, not a verified conclusion",()=>{
 const r=run("gdp","output","substitution");assert.equal(r.status,"needs_semantic_review");assert.equal(r.semantic_conclusion,"not_verified");assert.equal(r.checks[0].check.checks[0].evidence.url,sources[0].url);
});
test("equivalence is symmetric but not automatically transitive",()=>{
 assert.equal(run("output","gdp","substitution").status,"needs_semantic_review");
 assert.equal(run("gdp","production","substitution").reason,"no_direct_required_relation");
});
test("GDP cannot be substituted for household income",()=>{
 assert.equal(run("gdp","income","substitution").reason,"distinct_concepts");
 assert.equal(run("income","gdp","substitution").reason,"distinct_concepts");
});
test("association permits review but is not causal evidence",()=>{
 assert.equal(run("gdp","income","association").status,"needs_semantic_review");
 assert.equal(run("gdp","income","causal").reason,"no_direct_required_relation");
});
test("measurement relation cannot authorize substitution",()=>{
 assert.equal(run("gdp","price","measurement").status,"needs_semantic_review");
 assert.equal(run("gdp","price","substitution").status,"unknown");
});
test("component relation is directional and does not certify aggregation",()=>{
 const r=run("sector","gdp","aggregation");assert.equal(r.status,"needs_semantic_review");assert.equal(r.semantic_conclusion,"not_verified");
 assert.equal(run("gdp","sector","aggregation").status,"unknown");
});
test("causal relation is directional and requires causal evidence",()=>{
 assert.equal(run("policy","gdp","causal").status,"needs_semantic_review");
 assert.equal(run("gdp","policy","causal").status,"unknown");
 const graph=make({assessments:assessments.map(a=>a.premise_id==="p6"?{...a,strength:"association"}:a)});
 assert.equal(run("policy","gdp","causal",{graph}).status,"blocked");
});
test("unassessed source or missing scope cannot authorize transfer",()=>{
 assert.equal(run("gdp","output","substitution",{source_ids:["A","B"]}).status,"unknown");
 assert.equal(run("gdp","output","substitution",{scope:{...scope,period:null}}).status,"unknown");
 assert.equal(run("gdp","output","substitution",{scope:{...scope,period:"2024"}}).status,"blocked");
});
test("contradiction blocks a direct relation",()=>{
 const graph=make({assessments:assessments.map(a=>a.premise_id==="p0"?{...a,relation:"contradicts"}:a)});
 assert.equal(run("gdp","output","substitution",{graph}).status,"blocked");
});
test("incompatible level cannot be registered as equivalent",()=>{
 assert.throws(()=>make({relations:[{from:"gdp",to:"income",kind:"equivalent",premise_id:"p0"}]}),/incompatible_equivalent_concepts/);
});
test("fabricated graph or unknown relation premise is rejected",()=>{
 assert.equal(run("gdp","output","substitution",{graph:{...make()}}).status,"invalid");
 assert.throws(()=>make({relations:[{from:"gdp",to:"output",kind:"equivalent",premise_id:"absent"}]}),/invalid_relation/);
});
test("duplicate symmetric edges and unanchored evidence are rejected",()=>{
 assert.throws(()=>make({relations:[relations[0],{...relations[0],from:"output",to:"gdp"}]}),/duplicate_relation/);
 assert.throws(()=>make({assessments:[{...assessments[0],quotes:["This quotation never appeared in source A."]}]}),/unanchored_premise_evidence/);
});
