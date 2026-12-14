// Local, research-only concept memory. Editorial decisions are explicit inputs,
// not authentication or proof of expertise. No persistence or model calls.
import {checkConceptDiscovery} from "./concept-discovery.mjs";
const nonempty=(x,n=1000)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const normalize=x=>x.normalize("NFKC").trim().toLowerCase();
const clone=x=>JSON.parse(JSON.stringify(x));
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const trusted=new WeakSet();
const fail=code=>{throw Error(code);};
const dimensions=["level","quantity_kind","unit"];
const policy={local_only:true,canonical_write:false,automatic_promotion:false,semantic_verification:false};
function snapshot(records){
 const m=freeze({schema:"aha_concept_memory_v1",records,policy:{...policy}});trusted.add(m);return m;
}
export function createConceptMemory(){return snapshot([]);}
function requireMemory(memory){if(!trusted.has(memory))fail("unvalidated_concept_memory");}
function reviewDecision(d){
 if(!d||!nonempty(d.reviewer_id,120)||d.reviewer_kind!=="human_editor"||!nonempty(d.reason,2000)||!nonempty(d.review_id,120)||!["accepted","rejected","uncertain"].includes(d.verdict))fail("invalid_editorial_decision");
 return {review_id:d.review_id,reviewer_id:d.reviewer_id,reviewer_kind:d.reviewer_kind,verdict:d.verdict,reason:d.reason};
}
function sameConcept(a,b){return normalize(a.label)===normalize(b.label)&&dimensions.every(k=>a[k]===b[k]);}
function complete(c){return dimensions.every(k=>normalize(c[k])!=="unknown");}
export function reviewDiscoveredConcept({memory,input,proposal,concept_id,decision,record_id,domain,replace_id=null}={}){
 requireMemory(memory);
 const d=reviewDecision(decision);
 if(!nonempty(record_id,120)||!nonempty(domain,120)||memory.records.length>=1000||memory.records.some(r=>r.id===record_id||r.review.review_id===d.review_id||r.withdrawal?.review_id===d.review_id))fail("invalid_memory_record");
 const checked=checkConceptDiscovery(input,proposal);
 const c=checked.concepts?.find(c=>c.id===concept_id);
 if(checked.status!=="candidate_only"||!c)fail("invalid_discovery_candidate");
 if(d.verdict==="accepted"&&!complete(c))fail("unresolved_concept_dimensions");
 const existing=memory.records.filter(r=>r.state==="active"&&normalize(r.domain)===normalize(domain)&&sameConcept(r.concept,c));
 let records=clone(memory.records);
 if(replace_id!==null){
  if(d.verdict!=="accepted"||existing.length!==1||existing[0].id!==replace_id)fail("invalid_supersession");
  records=records.map(r=>r.id===replace_id?{...r,state:"superseded",superseded_by:record_id}:r);
 }else if(d.verdict==="accepted"&&existing.length)fail("explicit_revision_required");
 const state=d.verdict==="accepted"?"active":d.verdict;
 records.push({id:record_id,domain,concept:clone(c),state,review:d,replaces:replace_id,verification:"editorial_decision_not_independent_validation"});
 return snapshot(records);
}
export function lookupConceptMemory({memory,label,domain,level,quantity_kind,unit}={}){
 requireMemory(memory);
 if(!nonempty(label,200)||![domain,level,quantity_kind,unit].every(x=>x===undefined||nonempty(x,200)))fail("invalid_memory_query");
 const matches=memory.records.filter(r=>r.state==="active"&&normalize(r.concept.label)===normalize(label)&&
 (domain===undefined||normalize(r.domain)===normalize(domain))&&
 [["level",level],["quantity_kind",quantity_kind],["unit",unit]].every(([k,v])=>v===undefined||r.concept[k]===v));
 return {status:matches.length===0?"unknown":matches.length===1?"candidate_for_reuse":"ambiguous",matches:clone(matches),transfer_requires_review:true,policy:{...policy}};
}
// Reuse is permitted only as a reference, after the caller supplies the current
// source snapshots. Changed/unavailable quotes invalidate the handoff.
export function prepareConceptReuse({memory,record_id,current_sources}={}){
 requireMemory(memory);
 const r=memory.records.find(r=>r.id===record_id&&r.state==="active");
 if(!r)return {status:"blocked",reason:"inactive_or_unknown_record"};
 if(!Array.isArray(current_sources)||current_sources.length>100||current_sources.some(s=>!nonempty(s?.url,2000)||!nonempty(s?.text,12000))||new Set(current_sources.map(s=>s.url)).size!==current_sources.length)return {status:"blocked",reason:"invalid_current_sources"};
 const missing=r.concept.evidence.filter(e=>!current_sources.some(s=>s.url===e.url&&s.text.includes(e.quote)));
 if(missing.length)return {status:"blocked",reason:"stale_or_unavailable_evidence",missing:clone(missing)};
 return {status:"needs_context_review",record:clone(r),source_check:"quotation_presence_only",semantic_conclusion:"not_verified",policy:{...policy}};
}
export function withdrawConcept({memory,record_id,decision}={}){
 requireMemory(memory);
 const d=reviewDecision(decision);
 if(d.verdict!=="rejected"||memory.records.some(r=>r.review.review_id===d.review_id||r.withdrawal?.review_id===d.review_id)||!memory.records.some(r=>r.id===record_id&&r.state==="active"))fail("invalid_withdrawal");
 return snapshot(clone(memory.records).map(r=>r.id===record_id?{...r,state:"withdrawn",withdrawal:d}:r));
}
