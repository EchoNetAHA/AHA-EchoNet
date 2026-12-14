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
 if(!catalog)return out("exploratory_only","mechanism_template_not_evidence",{candidate,missing_checks:[...t.checks]});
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
