// Public research-only hypothesis history. Append-only hash-linked snapshots,
// not signed attestations, scientific proof, or a canonical insight store.
import {createHash} from "node:crypto";
import {checkProposal} from "./catalog-proposal.mjs";
import {reviewOutcomeClaim} from "./outcome-claim-review.mjs";
import {assessOutcomeChallenge} from "./outcome-challenge.mjs";
const SCHEMA="aha_hypothesis_history_v1",MAX=32;
const str=(x,n=3000)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=s=>{throw Error(s)};
const policy={canonical_write:false,publication_allowed:false,independent_review:"required",claim_verified:false,model_calls:0};
const statusOf=d=>({contested:"contested",counterevidence_requires_review:"counterevidence_requires_review",support_requires_review:"support_requires_review",direct_outcome_evidence_not_established:"not_established"}[d]);
export function emptyHypothesisHistory(caseId){
 if(!str(caseId,100))fail("invalid_hypothesis_case");
 return {schema:SCHEMA,case_id:caseId,entries:[]};
}
export function validateHypothesisHistory(history){
 if(history?.schema!==SCHEMA||!str(history.case_id,100)||!Array.isArray(history.entries)||history.entries.length>MAX)fail("invalid_hypothesis_history");
 let parent=null,time=-1;
 for(const [i,e] of history.entries.entries()){
  if(!e||typeof e!=="object"||Array.isArray(e))fail("invalid_revision_entry");
  const {id,...body}=e;
  if(e.case_id!==history.case_id||e.index!==i+1||e.parent!==parent||!Number.isSafeInteger(e.created_at)||e.created_at<time||!["draft","review","qualify","withdraw"].includes(e.action)||i===0&&e.action!=="draft"||id!==hash(body))fail("revision_chain_mismatch");
  parent=id;time=e.created_at;
 }
 return structuredClone(history);
}
function snapshot({input,documents,sourceBindings}){
 if(!Array.isArray(input?.sources)||input.sources.length<2||input.sources.length>8||!Array.isArray(documents)||documents.length>64||new Set(documents.map(d=>d?.id)).size!==documents.length||!Array.isArray(sourceBindings)||sourceBindings.length!==input.sources.length)fail("invalid_revision_sources");
 const refs=[];
 for(const s of input.sources){
  const bs=sourceBindings.filter(b=>b?.source_id===s.id),b=bs[0],d=documents.find(d=>d.id===b?.record_id);
  if(bs.length!==1||!str(d?.id,200)||!str(d.revision,200)||d.revision!==b.revision||d.url!==s.url||d.text!==s.text||!str(s.text,8000)||d.approved_for_local_analysis!==true||d.public_research_approved!==true||[d,d.meta].some(x=>x&&(x.private===true||x.private_psychology===true||x.sensitive===true||x.deleted===true||x.deleted_at||x.deletedAt||x.archived===true||["deleted","archived","rejected"].includes(x.status))))fail("revision_source_not_current_or_public");
  const u=new URL(s.url);if(u.protocol!=="https:"||u.username||u.password)fail("invalid_revision_url");
  refs.push({source_id:s.id,record_id:d.id,revision:d.revision,url:d.url,excerpt_sha256:createHash("sha256").update(d.text,"utf8").digest("hex")});
 }
 if(new Set(refs.map(r=>r.record_id)).size!==refs.length||new Set(refs.map(r=>r.url)).size!==refs.length)fail("duplicate_revision_sources");
 const data=structuredClone(input);
 if(JSON.stringify(data).length>256000)fail("revision_snapshot_budget");
 return {input:data,source_refs:refs};
}
export function appendHypothesisRevision({history,expectedHead=null,input,documents,sourceBindings,action,proposal,review,challengeReview,replacement,replacementReview,editorialApproval=false,reviewer,reason,now}={}){
 const h=validateHypothesisHistory(history),prev=h.entries.at(-1);
 if((prev?.id??null)!==expectedHead)fail("revision_head_changed");
 if(editorialApproval!==true||!str(reviewer,200)||!str(reason)||!Number.isSafeInteger(now)||now<0||now<(prev?.created_at??0)||!["draft","review","qualify","withdraw"].includes(action)||!prev&&action!=="draft"||h.entries.length>=MAX)fail("invalid_revision_decision");
 if(prev?.status==="withdrawn")fail("withdrawn_history_requires_new_case");
 const evidence=snapshot({input,documents,sourceBindings});
 // A source revision may change in an explicit new snapshot, but identical
 // record ID and revision must not silently acquire new text or URL.
 for(const old of prev?.source_refs??[]){
  const current=evidence.source_refs.find(x=>x.record_id===old.record_id&&x.revision===old.revision);
  if(current&&(current.excerpt_sha256!==old.excerpt_sha256||current.url!==old.url))fail("same_revision_source_changed");
 }
 let active,status,assessment=null,priorAssessment=null;
 if(action==="draft"){
  if(checkProposal(input,proposal).status!=="proposal"||prev&&proposal.claim===prev.proposal.claim)fail("invalid_revision_draft");
  active=structuredClone(proposal);status="draft";
 }else{
  if(proposal!==undefined&&JSON.stringify(proposal)!==JSON.stringify(prev.proposal))fail("revision_claim_mismatch");
  const checked=assessOutcomeChallenge({input,proposal:prev.proposal,review,challengeReview});
  if(checked.status!=="challenge_reviewed")fail("revision_challenge_unavailable");
  priorAssessment={review:structuredClone(review),challenge_review:structuredClone(challengeReview),result:checked};
  active=structuredClone(prev.proposal);
  if(action==="review"){status=statusOf(checked.disposition);}
  else if(action==="withdraw"){
   // Withdrawal is an editorial decision, not proof of falsity.
   status="withdrawn";
  }else{
   if(replacement?.claim===prev.proposal.claim||replacement?.stance!=="hypothesis"||!["planning_proposal","hypothesis"].includes(replacementReview?.kind))fail("invalid_qualified_replacement");
   assessment=reviewOutcomeClaim({input,proposal:replacement,review:replacementReview});
   if(assessment.status!=="needs_semantic_review")fail("replacement_not_reviewable");
   active=structuredClone(replacement);status="replacement_hypothesis";
   assessment={review:structuredClone(replacementReview),result:assessment};
  }
 }
 const body={case_id:h.case_id,index:h.entries.length+1,parent:prev?.id??null,created_at:now,action,status,reviewer,reason,proposal:active,prior_claim:prev?.proposal.claim??null,...evidence,prior_assessment:priorAssessment,replacement_assessment:assessment,policy:{...policy}};
 const entry={id:hash(body),...body};
 h.entries.push(entry);
 return {history:validateHypothesisHistory(h),entry,policy:{...policy}};
}


// Derived timeline from trusted editorial histories, never a second archive.
// If any historical source is no longer current, withhold the entire lineage:
// later reasons or claims may quote earlier, no-longer-approved material.
export function deriveHypothesisMemory({histories,documents}={}){
 const policy={derived_only:true,canonical_write:false,claim_verified:false,model_calls:0};
 if(histories===undefined||histories===null)return {status:"unavailable",cases:[],withheld:0,policy};
 if(!Array.isArray(histories)||histories.length>32||JSON.stringify(histories).length>4_000_000||!Array.isArray(documents)||documents.length>64||new Set(documents.map(d=>d?.id)).size!==documents.length)fail("invalid_hypothesis_memory_snapshot");
 const index=new Map(documents.map(d=>[d.id,d])),ids=new Set(),cases=[];
 let withheld=0;
 const statuses=["draft","contested","counterevidence_requires_review","support_requires_review","not_established","withdrawn","replacement_hypothesis"];
 for(const raw of histories){
  const h=validateHypothesisHistory(raw);
  if(ids.has(h.case_id))fail("duplicate_hypothesis_case");ids.add(h.case_id);
  if(!h.entries.length)continue;
  const current=h.entries.every(e=>{
   if(!statuses.includes(e.status)||!str(e.proposal?.claim)||!str(e.reason)||!Array.isArray(e.source_refs)||e.source_refs.length<2||e.source_refs.length>8||new Set(e.source_refs.map(r=>r?.record_id)).size!==e.source_refs.length)fail("invalid_hypothesis_memory_entry");
   return e.source_refs.every(r=>{
    const d=index.get(r.record_id);
    return d?.approved_for_local_analysis===true&&d.public_research_approved===true&&d.revision===r.revision&&d.url===r.url&&typeof d.text==="string"&&d.text.length<=8000&&[d,d.meta].every(x=>!x||!(x.private||x.private_psychology||x.sensitive||x.deleted||x.deleted_at||x.deletedAt||x.archived||["deleted","archived","rejected"].includes(x.status)))&&createHash("sha256").update(d.text,"utf8").digest("hex")===r.excerpt_sha256;
   });
  });
  if(!current){withheld++;continue;}
  const last=h.entries.at(-1);
  cases.push({case_id:h.case_id,head:last.id,status:last.status,claim:last.proposal.claim,
   revisions:h.entries.map(e=>({index:e.index,action:e.action,status:e.status,created_at:e.created_at,claim:e.proposal.claim,reason:e.reason})),
   requires_independent_review:true});
 }
 return {status:"derived_review_only",cases,withheld,policy};
}
