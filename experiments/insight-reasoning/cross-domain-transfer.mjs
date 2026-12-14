// Research-only cross-domain transfer. Analogy generates questions, never proof.
// All evidence assessments and mapping descriptions remain editorial inputs.
import {prepareConceptReuse} from "./concept-memory.mjs";
import {buildPremiseRegister,checkAttribution} from "./premise-register.mjs";
const nonempty=(x,n=2000)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const norm=x=>x.normalize("NFKC").trim().toLowerCase();
const dimensions=["level","quantity_kind","unit"];
const modes=["analogy","hypothesis","empirical_application"];
const policy=()=>({canonical_write:false,automatic_promotion:false,semantic_conclusion_verified:false,source_independence_verified:false,model_calls:0});
const result=(status,reason,extra={})=>({status,reason,...extra,policy:policy()});
export function assessCrossDomainTransfer({memory,source_record_id,target_record_id,current_sources,proposal,evidence_catalog}={}){
 if(!proposal||!modes.includes(proposal.mode)||!["claim","shared_structure","boundary","alternative","next_check"].every(k=>nonempty(proposal[k]))||!nonempty(source_record_id,120)||!nonempty(target_record_id,120)||source_record_id===target_record_id)return result("blocked","invalid_transfer_proposal");
 let source,target;
 try{
  source=prepareConceptReuse({memory,record_id:source_record_id,current_sources});
  target=prepareConceptReuse({memory,record_id:target_record_id,current_sources});
 }catch{return result("blocked","invalid_memory");}
 if(source.status!=="needs_context_review"||target.status!=="needs_context_review")return result("blocked","unavailable_concept_evidence",{source_status:source.status,target_status:target.status,source_reason:source.reason,target_reason:target.reason});
 const a=source.record,b=target.record;
 if(norm(a.domain)===norm(b.domain))return result("blocked","not_cross_domain");
 const differences=dimensions.filter(k=>a.concept[k]!==b.concept[k]).map(k=>({dimension:k,source:a.concept[k],target:b.concept[k]}));
 const context={source_record_id:a.id,target_record_id:b.id,source_domain:a.domain,target_domain:b.domain,dimensions_differ:differences,proposal:{mode:proposal.mode,claim:proposal.claim,shared_structure:proposal.shared_structure,boundary:proposal.boundary,alternative:proposal.alternative,next_check:proposal.next_check}};
 if(proposal.mode!=="empirical_application")return result("exploratory_only","analogy_or_hypothesis_not_evidence",context);
 // A new domain requires its own explicitly attributed empirical premise.
 // Distinct URLs only reduce direct reuse; they do not establish independence.
 if(!evidence_catalog)return result("unknown","target_domain_evidence_required",context);
 try{
  const c=evidence_catalog;
  if(norm(c.domain)!==norm(b.domain)||!["observation","association","causal"].includes(c.strength)||!nonempty(c.premise_id,120)||!Array.isArray(c.source_ids))return result("blocked","invalid_target_evidence_request",context);
  const register=buildPremiseRegister({sources:c.sources,premises:c.premises,assessments:c.assessments});
  const check=checkAttribution({register,premise_id:c.premise_id,source_ids:c.source_ids,scope:c.scope,strength:c.strength});
  if(check.status!=="supported")return result(check.status==="unknown"?"unknown":"blocked","target_attribution_not_supported",{...context,check});
  const originUrls=new Set(a.concept.evidence.map(e=>e.url));
  const available=c.sources.filter(s=>c.source_ids.includes(s.id));
  if(!available.some(s=>!originUrls.has(s.url)))return result("unknown","new_target_source_required",context);
  if(!available.every(s=>current_sources.some(t=>t.url===s.url&&t.text===s.text)))return result("blocked","target_evidence_snapshot_mismatch",context);
  return result("needs_semantic_review","target_premise_supported_transfer_unverified",{...context,check,target_premise:register.premises[c.premise_id].statement,target_evidence_strength:c.strength});
 }catch{return result("blocked","invalid_target_evidence_catalog",context);}
}
