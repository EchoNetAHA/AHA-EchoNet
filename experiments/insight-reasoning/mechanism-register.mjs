// Research-only mechanism templates. Structural fit is not empirical proof.
// Templates specify questions to investigate, not established causal laws.
import {buildPremiseRegister,checkAttribution} from "./premise-register.mjs";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const templates=freeze({
 feedback:{label:"Tilbakekobling",roles:["driver","effect","return_path"],checks:["forward_link","return_link","time_order"],distinguish:"Observe both directions over time; distinguish feedback from a common external driver."},
 reinforcement:{label:"Selvforsterkning",roles:["initial_change","amplifier","repeated_effect"],checks:["amplification","repeated_cycle","time_order"],distinguish:"Test whether an earlier change increases a subsequent change through the proposed pathway."},
 threshold:{label:"Terskeleffekt",roles:["input","boundary","response"],checks:["below_boundary","above_boundary","boundary_stability"],distinguish:"Compare observations on both sides; distinguish a discontinuity from a smooth nonlinear response."},
 bottleneck:{label:"Flaskehals",roles:["system","limiting_resource","throughput"],checks:["capacity_constraint","throughput_response","alternative_constraint"],distinguish:"Test whether relaxing the proposed constraint changes throughput while other constraints are accounted for."},
 path_dependence:{label:"Stiavhengighet",roles:["prior_choice","constraint","later_outcome"],checks:["historical_sequence","persistent_constraint","alternative_history"],distinguish:"Compare otherwise similar histories and distinguish persistence from continuing external conditions."},
 emergence:{label:"Emergens",roles:["components","interaction","system_property"],checks:["component_behavior","interaction_pattern","aggregate_property"],distinguish:"Compare interacting and non-interacting components and distinguish collective behavior from simple aggregation."},
 unintended_consequence:{label:"Utilsiktet konsekvens",roles:["action","intended_outcome","other_outcome"],checks:["documented_intent","observed_other_outcome","action_link"],distinguish:"Establish intent separately from observed effects; test whether the action contributed to the other outcome."},
 systemic_tension:{label:"Systemisk motsetning",roles:["process_a","process_b","shared_constraint"],checks:["first_process","second_process","tradeoff_under_constraint"],distinguish:"Identify the actual shared constraint and test whether both objectives can be achieved simultaneously."}
});
const nonempty=(x,n=2000)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const policy=()=>({canonical_write:false,automatic_promotion:false,mechanism_verified:false,causal_conclusion_verified:false,model_calls:0});
const out=(status,reason,extra={})=>({status,reason,...extra,policy:policy()});
export function listMechanismTemplates(){return Object.entries(templates).map(([id,t])=>({id,...t}));}
export function assessMechanismCandidate({proposal,catalog}={}){
 if(!proposal||!Object.hasOwn(templates,proposal.mechanism_id)||!["domain","claim","boundary","alternative","next_check"].every(k=>nonempty(proposal[k])))return out("blocked","invalid_mechanism_proposal");
 const t=templates[proposal.mechanism_id];
 if(!proposal.roles||typeof proposal.roles!=="object"||Array.isArray(proposal.roles)||Object.keys(proposal.roles).length!==t.roles.length||!t.roles.every(k=>Object.hasOwn(proposal.roles,k)&&nonempty(proposal.roles[k])))return out("blocked","missing_or_invalid_roles");
 if(new Set(t.roles.map(k=>proposal.roles[k].trim().toLowerCase())).size!==t.roles.length)return out("blocked","indistinct_roles");
 const candidate={mechanism_id:proposal.mechanism_id,domain:proposal.domain,claim:proposal.claim,roles:Object.fromEntries(t.roles.map(k=>[k,proposal.roles[k]])),boundary:proposal.boundary,alternative:proposal.alternative,next_check:proposal.next_check,distinguishing_test:t.distinguish};
 if(!catalog)return out("exploratory_only","mechanism_template_not_evidence",{candidate,missing_checks:[...t.checks],explanatory_status:"unassessed",explanatory_requirements:mechanismEvidenceRequirements(proposal.mechanism_id)});
 if(catalog.domain!==proposal.domain||!Array.isArray(catalog.bindings)||catalog.bindings.length>t.checks.length)return out("blocked","invalid_mechanism_catalog",{candidate});
 try{
  const register=buildPremiseRegister({sources:catalog.sources,premises:catalog.premises,assessments:catalog.assessments});
  const seen=new Set(),premiseIds=new Set(),checks=[];
  for(const b of catalog.bindings){
   if(!b||!t.checks.includes(b.check_id)||seen.has(b.check_id)||!nonempty(b.premise_id,120)||premiseIds.has(b.premise_id)||!["observation","association","causal","definition"].includes(b.strength))return out("blocked","invalid_or_reused_check_binding",{candidate});
   seen.add(b.check_id);premiseIds.add(b.premise_id);
   const check=checkAttribution({register,premise_id:b.premise_id,source_ids:b.source_ids,scope:b.scope,strength:b.strength});
   checks.push({check_id:b.check_id,premise_id:b.premise_id,premise:register.premises[b.premise_id]?.statement??null,check});
  }
  const missing=t.checks.filter(k=>!seen.has(k));
  const details={candidate,checks,missing_checks:missing};
  if(checks.some(c=>["invalid","contradicted","unsupported"].includes(c.check.status)))return out("blocked","mechanism_evidence_rejected",details);
  if(missing.length||checks.some(c=>c.check.status!=="supported"))return out("unknown","mechanism_evidence_incomplete",details);
  return out("needs_semantic_review","all_curated_checks_supported_mechanism_unverified",details);
 }catch{return out("blocked","invalid_mechanism_catalog",{candidate});}
}


// Conservative research rubric, not a universal scientific standard.
// These minima prevent definitions and temporal order alone from being
// presented as explanatory evidence. Semantic mappings remain editorial.
const explanatoryChecks=freeze({
 feedback:{forward_link:"causal",return_link:"causal",time_order:"observation"},
 reinforcement:{amplification:"causal",repeated_cycle:"observation",time_order:"observation"},
 threshold:{below_boundary:"observation",above_boundary:"observation",boundary_stability:"association"},
 bottleneck:{capacity_constraint:"observation",throughput_response:"causal",alternative_constraint:"observation"},
 path_dependence:{historical_sequence:"observation",persistent_constraint:"causal",alternative_history:"association"},
 emergence:{component_behavior:"observation",interaction_pattern:"observation",aggregate_property:"observation"},
 unintended_consequence:{documented_intent:"observation",observed_other_outcome:"observation",action_link:"causal"},
 systemic_tension:{first_process:"observation",second_process:"observation",tradeoff_under_constraint:"association"}
});
const rank={observation:0,association:1,causal:2};
const fits=(actual,required)=>Object.hasOwn(rank,actual)&&Object.hasOwn(rank,required)&&rank[actual]>=rank[required];
export function mechanismEvidenceRequirements(id){
 if(!Object.hasOwn(explanatoryChecks,id))return null;
 return {checks:Object.entries(explanatoryChecks[id]).map(([check_id,minimum_strength])=>({check_id,minimum_strength})),
  alternative_check:{minimum_strength:"observation",distinct_premise:true},
  common_scope_fields:["population","setting","period","condition"],
  policy:"conservative_research_rubric_not_semantic_verification"};
}
export function assessExplanatoryBasis({proposal,catalog,alternative_binding}={}){
 const structural=assessMechanismCandidate({proposal,catalog});
 const result=(status,reason,extra={})=>out(status,reason,{structural_status:structural.status,explanatory_requirements:mechanismEvidenceRequirements(proposal?.mechanism_id),...extra});
 if(structural.status==="blocked")return result("blocked",structural.reason);
 if(structural.status==="exploratory_only")return result("association_or_hypothesis_only","no_curated_mechanism_evidence",{missing_checks:structural.missing_checks});
 const requirements=mechanismEvidenceRequirements(proposal.mechanism_id);
 if(structural.status!=="needs_semantic_review")return result("insufficient_explanatory_basis","mechanism_checks_incomplete",{missing_checks:structural.missing_checks??[],checks:structural.checks??[]});
 const weak=requirements.checks.filter(q=>!fits(catalog.bindings.find(b=>b.check_id===q.check_id)?.strength,q.minimum_strength));
 if(weak.length)return result("insufficient_explanatory_basis","mechanism_evidence_strength_too_low",{weak_checks:weak});
 if(!alternative_binding)return result("insufficient_explanatory_basis","alternative_not_discriminated");
 const a=alternative_binding;
 if(!nonempty(a.premise_id,120)||catalog.bindings.some(b=>b.premise_id===a.premise_id)||!fits(a.strength,requirements.alternative_check.minimum_strength)||!nonempty(a.discrimination,2000))return result("blocked","invalid_alternative_binding");
 const all=[...catalog.bindings,a];
 if(!requirements.common_scope_fields.every(k=>nonempty(all[0].scope?.[k])&&all.every(b=>b.scope?.[k]===all[0].scope[k])))return result("insufficient_explanatory_basis","incompatible_mechanism_context");
 try{
  const register=buildPremiseRegister({sources:catalog.sources,premises:catalog.premises,assessments:catalog.assessments});
  const alternative=checkAttribution({register,premise_id:a.premise_id,source_ids:a.source_ids,scope:a.scope,strength:a.strength});
  if(alternative.status!=="supported")return result(alternative.status==="contradicted"||alternative.status==="invalid"?"blocked":"insufficient_explanatory_basis","alternative_evidence_not_supported",{alternative});
  // Do not let an attribution omit a known, scope-compatible contradiction.
  const contradictions=[];
  for(const binding of all){
   for(const id of register.source_ids){
    const check=checkAttribution({register,premise_id:binding.premise_id,source_ids:[id],scope:binding.scope,strength:binding.strength});
    if(check.status==="contradicted")contradictions.push({premise_id:binding.premise_id,source_id:id});
   }
  }
  if(contradictions.length)return result("blocked","known_counterevidence",{contradictions});
  return result("needs_independent_explanatory_review","curated_requirements_met_not_explanation_verified",{checks:structural.checks,alternative,discrimination:a.discrimination});
 }catch{return result("blocked","invalid_explanatory_catalog");}
}

// Questions for missing evidence; not observations, findings or retrieval jobs.
const investigationQuestions=freeze({
 forward_link:"Hva dokumenterer påvirkning fra driver til effekt?",
 return_link:"Hva dokumenterer at effekten igjen påvirker driveren?",
 time_order:"Hvilke tidsdata etablerer rekkefølgen?",
 amplification:"Hva dokumenterer at en tidligere endring forsterker en senere endring?",
 repeated_cycle:"Hvor er gjentakelsen dokumentert?",
 below_boundary:"Hvilke sammenlignbare observasjoner finnes under terskelen?",
 above_boundary:"Hvilke sammenlignbare observasjoner finnes over terskelen?",
 boundary_stability:"Er terskelen stabil, eller er responsen gradvis?",
 capacity_constraint:"Hvilke målinger viser at ressursen faktisk begrenser kapasiteten?",
 throughput_response:"Hva skjer med gjennomstrømningen når begrensningen endres?",
 alternative_constraint:"Hvilke andre begrensninger er undersøkt?",
 historical_sequence:"Hvilke kilder dokumenterer rekkefølgen mellom valgene?",
 persistent_constraint:"Hva dokumenterer at det tidligere valget skaper en vedvarende begrensning for senere valg?",
 alternative_history:"Hva viser sammenlignbare forløp med andre tidligere valg?",
 component_behavior:"Hvordan oppfører delene seg hver for seg?",
 interaction_pattern:"Hvilke observerte samspill mellom delene er dokumentert?",
 aggregate_property:"Hvordan skiller systemegenskapen seg fra en enkel summering av delene?",
 documented_intent:"Hva dokumenterer intensjonen før handlingen?",
 observed_other_outcome:"Hva dokumenterer den andre virkningen?",
 action_link:"Hva dokumenterer at handlingen bidro til virkningen?",
 first_process:"Hva dokumenterer den første prosessen?",
 second_process:"Hva dokumenterer den andre prosessen?",
 tradeoff_under_constraint:"Hva dokumenterer en faktisk målkonflikt under den samme begrensningen?"
});
export function planExplanatoryInvestigation({proposal,catalog,alternative_binding}={}){
 const structure=assessMechanismCandidate({proposal,catalog});
 const assessment=assessExplanatoryBasis({proposal,catalog,alternative_binding});
 if(structure.status==="blocked"&&structure.reason!=="mechanism_evidence_rejected")return out("blocked",structure.reason);
 const req=mechanismEvidenceRequirements(proposal.mechanism_id),tasks=[],checks=[];
 let register=null;
 if(catalog){
  try{register=buildPremiseRegister({sources:catalog.sources,premises:catalog.premises,assessments:catalog.assessments});}
  catch{return out("blocked","invalid_mechanism_catalog");}
 }
 function record(id,minimum,state,reason,question,counterevidence=[]){
  const row={check_id:id,minimum_strength:minimum,state,reason,...(counterevidence.length?{counterevidence}:{})};
  checks.push(row);
  if(state!=="curated_support")tasks.push({...row,question,task_type:state==="contradicted"?"resolve_counterevidence":"investigate_evidence_gap",evidence_status:"not_resolved"});
 }
 function gap(id,minimum,binding,question){
  if(!binding||!register)return record(id,minimum,"not_assessed","missing_binding",question);
  const check=checkAttribution({register,premise_id:binding.premise_id,source_ids:binding.source_ids,scope:binding.scope,strength:binding.strength});
  const contrary=register.source_ids.filter(id=>checkAttribution({register,premise_id:binding.premise_id,source_ids:[id],scope:binding.scope,strength:binding.strength}).status==="contradicted");
  if(contrary.length)return record(id,minimum,"contradicted","known_counterevidence",question,contrary);
  if(check.status!=="supported")return record(id,minimum,check.status,check.reason??"attribution_not_supported",question);
  if(!fits(binding.strength,minimum))return record(id,minimum,"weak","evidence_strength_too_low",question);
  return record(id,minimum,"curated_support","editorial_mapping_only",question);
 }
 for(const q of req.checks)gap(q.check_id,q.minimum_strength,catalog?.bindings?.find(b=>b.check_id===q.check_id),investigationQuestions[q.check_id]);
 const question="Hvilken separat undersøkelse kan skille den foreslåtte forklaringen fra alternativet?";
 const a=alternative_binding;
 if(a&&(!catalog||!nonempty(a.premise_id,120)||catalog.bindings.some(b=>b.premise_id===a.premise_id)||!fits(a.strength,"observation")||!nonempty(a.discrimination,2000)))record("rival_explanation","observation","invalid","invalid_alternative_binding",question);
 else gap("rival_explanation","observation",a,question);
 const bound=[...(catalog?.bindings??[]),...(a?[a]:[])];
 if(bound.length>1&&req.common_scope_fields.some(k=>new Set(bound.map(b=>b.scope?.[k]).filter(x=>nonempty(x))).size>1))tasks.push({check_id:"comparable_context",state:"incompatible",reason:"incompatible_mechanism_context",question:"Hvilke undersøkelser kan sammenligne mekanismen og alternativet i samme kontekst?",task_type:"reconcile_context",evidence_status:"not_resolved"});
 if(!tasks.length&&assessment.status!=="needs_independent_explanatory_review")tasks.push({check_id:"unresolved_assessment",state:"unresolved",reason:assessment.reason,question:"Hvilket vurderingsgrunnlag må avklares før faglig gjennomgang?",task_type:"investigate_evidence_gap",evidence_status:"not_resolved"});
 return out(tasks.length?"research_gaps_identified":"needs_independent_review",assessment.reason,{mechanism_id:proposal.mechanism_id,domain:proposal.domain,hypothesis:proposal.claim,roles:structure.candidate?.roles??{...proposal.roles},boundary:proposal.boundary,alternative:proposal.alternative,checks,tasks,assessment_status:assessment.status,automatic_enqueue:false,source_retrieval:false,task_status:"proposed_only"});
}
