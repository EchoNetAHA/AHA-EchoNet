import test from "node:test";
import assert from "node:assert/strict";
import {listMechanismTemplates,assessMechanismCandidate,mechanismEvidenceRequirements,assessExplanatoryBasis,planExplanatoryInvestigation} from "./mechanism-register.mjs";
const templates=listMechanismTemplates();
const scope={population:"synthetic system",setting:"model",outcome:"change",period:"2025",condition:"specified"};
const proposal={mechanism_id:"feedback",domain:"ecology",claim:"A feedback loop may operate.",roles:{driver:"Population",effect:"Resource availability",return_path:"Resource effect on population"},boundary:"Synthetic ecosystem only.",alternative:"External resource shocks.",next_check:"Observe both directions over time."};
const texts=["Synthetic population affects resource availability.","Synthetic resources affect later population.","Synthetic observations establish the order of changes."];
const sources=[{id:"A",url:"https://example.org/a",text:texts.join(" ")},{id:"B",url:"https://example.org/b",text:"Synthetic additional source without assessed evidence."}];
const premises=texts.map((statement,i)=>({id:"p"+i,statement,strength:"observation",scope}));
const assessments=premises.map(p=>({premise_id:p.id,source_id:"A",relation:"supports",reason:"Synthetic editorial assessment.",quotes:[p.statement],scope,strength:"observation"}));
const bindings=["forward_link","return_link","time_order"].map((check_id,i)=>({check_id,premise_id:"p"+i,source_ids:["A"],scope,strength:"observation"}));
const catalog={domain:"ecology",sources,premises,assessments,bindings};
const run=(overrides={})=>assessMechanismCandidate({proposal,...overrides});
test("eight distinct mechanism templates have roles and discriminating tests",()=>{assert.equal(templates.length,8);assert.equal(new Set(templates.map(t=>t.id)).size,8);for(const t of templates){assert.equal(t.roles.length,3);assert.equal(t.checks.length,3);assert.ok(t.distinguish);}});
test("every mechanism template accepts exploratory structured roles",()=>{for(const t of templates){const r=run({proposal:{...proposal,mechanism_id:t.id,roles:Object.fromEntries(t.roles.map((k,i)=>[k,"role "+i]))}});assert.equal(r.status,"exploratory_only");assert.equal(r.missing_checks.length,3);assert.equal(r.policy.mechanism_verified,false);}});
test("template registry cannot be mutated through listing",()=>{assert.throws(()=>templates[0].roles.push("invented"),TypeError);assert.equal(listMechanismTemplates()[0].roles.length,3);});
test("mechanism requires boundaries, alternatives and next investigation",()=>{for(const k of ["boundary","alternative","next_check"])assert.equal(run({proposal:{...proposal,[k]:""}}).reason,"invalid_mechanism_proposal");});
test("unknown mechanisms are rejected",()=>{assert.equal(run({proposal:{...proposal,mechanism_id:"invented"}}).reason,"invalid_mechanism_proposal");});
test("role omission or extra roles blocks the candidate",()=>{assert.equal(run({proposal:{...proposal,roles:{driver:"a",effect:"b"}}}).reason,"missing_or_invalid_roles");assert.equal(run({proposal:{...proposal,roles:{...proposal.roles,extra:"c"}}}).reason,"missing_or_invalid_roles");});
test("indistinct roles cannot masquerade as a mechanism",()=>{assert.equal(run({proposal:{...proposal,roles:{driver:"A",effect:" a ",return_path:"B"}}}).reason,"indistinct_roles");});
test("a template without evidence remains exploratory",()=>{const r=run();assert.equal(r.status,"exploratory_only");assert.deepEqual(r.missing_checks,["forward_link","return_link","time_order"]);});
test("missing feedback return evidence prevents review-ready status",()=>{const r=run({catalog:{...catalog,bindings:bindings.filter(b=>b.check_id!=="return_link")}});assert.equal(r.status,"unknown");assert.deepEqual(r.missing_checks,["return_link"]);});
test("one premise cannot fill multiple mechanism checks",()=>{const r=run({catalog:{...catalog,bindings:[bindings[0],{...bindings[1],premise_id:"p0"}]}});assert.equal(r.reason,"invalid_or_reused_check_binding");});
test("duplicate and foreign mechanism checks are rejected",()=>{assert.equal(run({catalog:{...catalog,bindings:[bindings[0],bindings[0]]}}).reason,"invalid_or_reused_check_binding");assert.equal(run({catalog:{...catalog,bindings:[{...bindings[0],check_id:"invented"}]}}).reason,"invalid_or_reused_check_binding");});
test("different domain catalog cannot justify the mechanism",()=>{assert.equal(run({catalog:{...catalog,domain:"economics"}}).reason,"invalid_mechanism_catalog");});
test("contradicted or scope-mismatched premise blocks the mechanism",()=>{assert.equal(run({catalog:{...catalog,assessments:assessments.map((a,i)=>i===0?{...a,relation:"contradicts"}:a)}}).reason,"mechanism_evidence_rejected");assert.equal(run({catalog:{...catalog,bindings:bindings.map((b,i)=>i===0?{...b,scope:{...scope,period:"2026"}}:b)}}).reason,"mechanism_evidence_rejected");});
test("unassessed evidence remains unknown",()=>{assert.equal(run({catalog:{...catalog,bindings:bindings.map((b,i)=>i===0?{...b,source_ids:["B"]}:b)}}).status,"unknown");});
test("invented quote blocks mechanism evidence",()=>{assert.equal(run({catalog:{...catalog,assessments:assessments.map((a,i)=>i===0?{...a,quotes:["Invented quotation not present."]}:a)}}).reason,"invalid_mechanism_catalog");});
test("all supported editorial checks do not prove the mechanism or causality",()=>{const r=run({catalog});assert.equal(r.status,"needs_semantic_review");assert.equal(r.checks.length,3);assert.equal(r.policy.mechanism_verified,false);assert.equal(r.policy.causal_conclusion_verified,false);assert.equal(r.policy.automatic_promotion,false);});

const stronger=()=>{
 const c=structuredClone(catalog);
 for(const i of [0,1]){c.premises[i].strength="causal";c.assessments[i].strength="causal";c.bindings[i].strength="causal";}
 const statement="Synthetic comparison distinguishes feedback from a shared external driver.";
 c.sources[1].text=statement;
 c.premises.push({id:"rival",statement,scope,strength:"observation"});
 c.assessments.push({premise_id:"rival",source_id:"B",relation:"supports",reason:"Synthetic comparison assessment.",quotes:[statement],scope,strength:"observation"});
 return {proposal,catalog:c,alternative_binding:{premise_id:"rival",source_ids:["B"],scope,strength:"observation",discrimination:"Synthetic comparison of different predictions."}};
};
test("all eight mechanisms declare a conservative evidence rubric",()=>{
 for(const t of templates){
  const r=mechanismEvidenceRequirements(t.id);assert.deepEqual(r.checks.map(x=>x.check_id),t.checks);
  assert.ok(r.checks.every(x=>["observation","association","causal"].includes(x.minimum_strength)));
 }
 assert.equal(mechanismEvidenceRequirements("unknown"),null);
});
test("anchored structure without curated evidence remains a hypothesis",()=>{
 const r=assessExplanatoryBasis({proposal});assert.equal(r.status,"association_or_hypothesis_only");assert.equal(r.missing_checks.length,3);
 assert.equal(run().explanatory_status,"unassessed");assert.equal(run().policy.mechanism_verified,false);
});
test("observations alone do not establish both directions of causal feedback",()=>{
 const r=assessExplanatoryBasis({proposal,catalog});assert.equal(r.reason,"mechanism_evidence_strength_too_low");assert.deepEqual(r.weak_checks.map(q=>q.check_id),["forward_link","return_link"]);
});
test("definitions cannot satisfy an empirical explanatory check",()=>{
 const v=stronger();v.catalog.premises[0].strength="definition";v.catalog.assessments[0].strength="definition";v.catalog.bindings[0].strength="definition";
 assert.equal(assessExplanatoryBasis(v).reason,"mechanism_evidence_strength_too_low");
});
test("supported mechanism checks still require a distinct rival investigation",()=>{
 const v=stronger();delete v.alternative_binding;assert.equal(assessExplanatoryBasis(v).reason,"alternative_not_discriminated");
});
test("existing mechanism premise cannot be reused as alternative comparison",()=>{
 const v=stronger();v.alternative_binding.premise_id="p0";assert.equal(assessExplanatoryBasis(v).reason,"invalid_alternative_binding");
});
test("unassessed rival evidence does not support explanation",()=>{
 const v=stronger();v.alternative_binding.source_ids=["A"];assert.equal(assessExplanatoryBasis(v).reason,"alternative_evidence_not_supported");
});
test("incompatible scope cannot be assembled into a single explanation",()=>{
 const v=stronger();const other={...scope,population:"other system"};
 v.catalog.premises[3].scope=other;v.catalog.assessments[3].scope=other;v.alternative_binding.scope=other;
 assert.equal(assessExplanatoryBasis(v).reason,"incompatible_mechanism_context");
});
test("known contradiction cannot be hidden by excluding the source from binding",()=>{
 const v=stronger();const quote="Synthetic comparison contradicts the alleged feedback direction.";
 v.catalog.sources[1].text+=" "+quote;
 v.catalog.assessments.push({premise_id:"p0",source_id:"B",relation:"contradicts",reason:"Synthetic contrary observation.",quotes:[quote],scope,strength:"causal"});
 const r=assessExplanatoryBasis(v);assert.equal(r.reason,"known_counterevidence");assert.deepEqual(r.contradictions,[{premise_id:"p0",source_id:"B"}]);
});
test("complete curated explanatory basis is ready only for independent review",()=>{
 const r=assessExplanatoryBasis(stronger());assert.equal(r.status,"needs_independent_explanatory_review");assert.equal(r.policy.mechanism_verified,false);assert.equal(r.policy.causal_conclusion_verified,false);assert.equal(r.policy.automatic_promotion,false);
});

test("each exploratory mechanism exposes four research questions, not new evidence",()=>{
 for(const t of templates){
  const p={...proposal,mechanism_id:t.id,roles:Object.fromEntries(t.roles.map((k,i)=>[k,"Role "+i]))};
  const r=planExplanatoryInvestigation({proposal:p});
  assert.equal(r.status,"research_gaps_identified");assert.equal(r.tasks.length,4);
  assert.deepEqual(r.tasks.map(x=>x.check_id),[...t.checks,"rival_explanation"]);
  assert.ok(r.tasks.every(x=>x.state==="not_assessed"&&x.question&&x.evidence_status==="not_resolved"));
  assert.equal(r.automatic_enqueue,false);assert.equal(r.source_retrieval,false);assert.equal(r.policy.model_calls,0);
 }
});
test("research plan differentiates weak evidence from curated support",()=>{
 const r=planExplanatoryInvestigation({proposal,catalog});
 assert.deepEqual(r.tasks.map(x=>x.check_id),["forward_link","return_link","rival_explanation"]);
 assert.deepEqual(r.checks.map(x=>x.state),["weak","weak","curated_support","not_assessed"]);
});
test("research plan retains missing checks alongside weak and rival evidence gaps",()=>{
 const r=planExplanatoryInvestigation({proposal,catalog:{...catalog,bindings:bindings.slice(0,1)}});
 assert.deepEqual(r.checks.map(x=>x.state),["weak","not_assessed","not_assessed","not_assessed"]);
});
test("research plan identifies contrary evidence even before other checks are fulfilled",()=>{
 const v=stronger();const quote="Synthetic comparison contradicts the alleged feedback direction.";
 v.catalog.sources[1].text+=" "+quote;
 v.catalog.assessments.push({premise_id:"p0",source_id:"B",relation:"contradicts",reason:"Synthetic contrary observation.",quotes:[quote],scope,strength:"causal"});
 v.catalog.bindings=v.catalog.bindings.slice(0,1);
 const r=planExplanatoryInvestigation(v);
 assert.equal(r.tasks[0].task_type,"resolve_counterevidence");assert.deepEqual(r.tasks[0].counterevidence,["B"]);
 assert.ok(r.tasks.some(t=>t.check_id==="return_link"));
});
test("research plan flags incompatible contexts and reused rival premise",()=>{
 const v=stronger();const other={...scope,population:"other system"};
 v.catalog.premises[3].scope=other;v.catalog.assessments[3].scope=other;v.alternative_binding.scope=other;
 assert.ok(planExplanatoryInvestigation(v).tasks.some(t=>t.check_id==="comparable_context"));
 const q=stronger();q.alternative_binding.premise_id="p0";
 assert.equal(planExplanatoryInvestigation(q).checks.at(-1).state,"invalid");
});
test("complete editorial basis produces review requirement, never automatic approval",()=>{
 const r=planExplanatoryInvestigation(stronger());
 assert.equal(r.status,"needs_independent_review");assert.equal(r.tasks.length,0);assert.equal(r.policy.mechanism_verified,false);
 assert.equal(r.policy.automatic_promotion,false);
});
test("invalid mechanism or catalog cannot create research tasks",()=>{
 assert.equal(planExplanatoryInvestigation({proposal:{...proposal,mechanism_id:"invented"}}).status,"blocked");
 assert.equal(planExplanatoryInvestigation({proposal,catalog:{...catalog,domain:"economics"}}).status,"blocked");
});
