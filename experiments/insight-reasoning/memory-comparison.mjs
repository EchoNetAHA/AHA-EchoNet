// Paired V11 research-route evaluation. No persisted agenda, no automatic retries.
// The memory arm uses existing scoped memory; the control uses the same
// instructions and empty memory fields. Only the memory content varies.
import {createHash,createHmac} from "node:crypto";
import {prepareInvestigationCatalog,checkInvestigationDraft} from "./investigation-catalog.mjs";
import {prepareCognitiveResearchContext} from "./cognitive-cycle.mjs";
import {runCatalogCase} from "./hosted-catalog-proposal.mjs";
const MODEL="gpt-4.1-mini-2025-04-14";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const blocked=(reason,calls=0)=>({status:"comparison_blocked",reason,requests:calls,canonical_write:false,publicationAllowed:false});
const publicDoc=d=>d?.approved_for_local_analysis===true&&d.public_research_approved===true&&d.local_discovery_only!==true&&[d,d.meta].every(x=>!x||!(x.private||x.sensitive||x.private_psychology||x.deleted||x.deleted_at||x.deletedAt||x.archived||["deleted","archived","rejected"].includes(x.status)));
export function freezeMemoryComparisonContext(context){
 const c=prepareInvestigationCatalog(context);
 if(c.status!=="ready_for_proposal"||!context.opened_sources.every(s=>context.documents.some(d=>d.id===s.record_id&&publicDoc(d))))throw Error("current_public_catalog_required");
 const memory=prepareCognitiveResearchContext(context);
 if(!memory.previous_work.length&&!memory.previous_hypotheses.length)throw Error("nonempty_current_memory_required");
 return {input:c.input,memory,identity:hash({task:context.task_id,agenda:context.agenda,input:c.input,memory})};
}
export async function compareResearchMemory({caseId,readCurrent,fetcher,publicResearchOptIn=false,comparisonOptIn=false,orderKey,now=Date.now()}={}){
 if(publicResearchOptIn!==true||comparisonOptIn!==true)return blocked("explicit_comparison_opt_in_required");
 if(typeof caseId!=="string"||!caseId.trim()||caseId.length>100||typeof readCurrent!=="function"||typeof fetcher!=="function"||typeof orderKey!=="string"||orderKey.length<16||!Number.isSafeInteger(now)||now<0)return blocked("invalid_comparison_configuration");
 let original;
 try{original=freezeMemoryComparisonContext(await readCurrent());}catch(e){return blocked(e.message==="nonempty_current_memory_required"?e.message:"current_public_catalog_required");}
 const order=createHmac("sha256",orderKey).update(caseId).digest()[0]%2?["memory","control"]:["control","memory"];
 const arms={};let requests=0;
 const unchanged=async()=>{try{return freezeMemoryComparisonContext(await readCurrent()).identity===original.identity;}catch{return false;}};
 for(const arm of order){
  if(!await unchanged())return blocked("comparison_context_changed",requests);
  const researchContext=arm==="memory"?original.memory:{previous_work:[],previous_hypotheses:[],verification:"review_context_only_not_evidence"};
  let count=0;
  const started=performance.now();
  const out=await runCatalogCase(structuredClone(original.input),{researchContext:structuredClone(researchContext),fetcher:async(...args)=>{
   if(count!==0||requests>=2)throw Error("comparison_request_limit");
   count++;requests++;return fetcher(...args);
  }});
  if(!await unchanged())return blocked("comparison_context_changed",requests);
  if(out.status!=="completed"||out.result?.status!=="proposal"||count!==1||out.trace?.[0]?.model!==MODEL)return blocked("comparison_arm_unavailable",requests);
  let checked;
  try{const current=await readCurrent();if(freezeMemoryComparisonContext(current).identity!==original.identity)return blocked("comparison_context_changed",requests);checked=checkInvestigationDraft({...current,proposal:out.result.research_proposal});}
  catch{return blocked("comparison_context_changed",requests);}
  if(checked.status!=="proposal"||!await unchanged())return blocked("comparison_context_changed",requests);
  arms[arm]={proposal:structuredClone(out.result.research_proposal),elapsed_ms:Math.max(0,Math.round(performance.now()-started)),semantic_conclusion:"not_verified"};
 }
 return {status:"comparison_ready_for_blind_review",caseId,model:MODEL,order,arms,requests,review_input:structuredClone(original.input),input_sha256:hash(original.input),memory_sha256:hash(original.memory),context_sha256:original.identity,canonical_write:false,publicationAllowed:false};
}
// Coordinator retains arm mapping outside reviewer sheet. No correctness claim.
export function blindMemoryComparison({comparison,secret}={}){
 if(comparison?.status!=="comparison_ready_for_blind_review"||typeof secret!=="string"||secret.length<16||!comparison.review_input||hash(comparison.review_input)!==comparison.input_sha256)throw Error("invalid_memory_review_input");
 const {question,sources,premises,assessments,steps}=comparison.review_input;
 if(typeof question!=="string"||!Array.isArray(sources)||sources.length!==2)throw Error("invalid_memory_review_input");
 const order=createHmac("sha256",secret).update(comparison.caseId).digest()[0]%2?["memory","control"]:["control","memory"];
 const answers=order.map((arm,i)=>{
  const p=comparison.arms[arm].proposal;
  return {label:["X","Y"][i],text:["Svarstatus: "+p.stance,p.claim,p.bridge,p.limitation,p.alternative,p.next_check,"Grunnlag: "+p.basis_ids.join(", ")].join("\n\n")};
 });
 return {sheet:{id:comparison.caseId,question,sources:structuredClone(sources),catalog:structuredClone({premises,assessments,steps}),answers},key:{id:comparison.caseId,X:order[0],Y:order[1],input_sha256:comparison.input_sha256,memory_sha256:comparison.memory_sha256}};
}
