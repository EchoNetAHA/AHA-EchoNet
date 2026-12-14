// One derived work-control view; never create a second research queue.
import {planV32Feedback} from "./generator-v32-feedback.mjs";
import {snapshotFromV32} from "./generator-v32-bridge.mjs";
import {currentResearch} from "./research-agenda.mjs";
const fail=()=>{throw Error("work_control_invalid");};
const count=n=>Number.isSafeInteger(n)&&n>=0;
export function validateWorkControl(policy){
 if(policy?.schema!=="aha_work_control_v1"||!["ordinary","approved_targeted_only"].includes(policy.acquisitionMode)||!Array.isArray(policy.mappings)||policy.mappings.length>16||policy.acquisitionMode==="ordinary"&&policy.mappings.length||policy.mappings.some(m=>m?.schema!=="aha_v32_feedback_mapping_v1"||m.editorialApproval!==true||typeof m.researchId!=="string"||!m.researchId||!Array.isArray(m.candidateIds)||m.candidateIds.length<1||m.candidateIds.length>12))fail();
 return policy;
}
export function selectApprovedWork({policy,report,approvals,plan,agenda,routing,allowTestReport=false}={}){
 validateWorkControl(policy);
 const snapshot=snapshotFromV32({report,approvals,allowTestReport});
 const rows=currentResearch({agenda,documents:snapshot.documents}).filter(r=>r.state==="queued");
 const byId=new Map(rows.map(r=>[r.id,r]));
 const current=[],stale=[];
 for(const mapping of policy.mappings){
  if(!byId.has(mapping.researchId)){stale.push(mapping);continue;}
  // An invalid mapping for an active row blocks acquisition rather than
  // silently falling back to a less restrictive collection strategy.
  const checked=planV32Feedback({report,approvals,plan,agenda,routing,mapping,allowTestReport});
  current.push({mapping,checked,row:byId.get(mapping.researchId)});
 }
 current.sort((a,b)=>a.row.created_at-b.row.created_at||b.row.priority-a.row.priority||a.row.id.localeCompare(b.row.id)||a.checked.authorizationDigest.localeCompare(b.checked.authorizationDigest));
 const selected=current.find(c=>c.checked.pending.length);
 return {selected:selected?{mapping:selected.mapping,authorizationDigest:selected.checked.authorizationDigest,sourceId:selected.checked.pending[0]}:null,currentMappings:current.length,staleMappings:stale.length,pendingSources:new Set(current.flatMap(c=>c.checked.pending)).size,operatorReviewSources:new Set(current.flatMap(c=>[...c.checked.failed,...c.checked.reserved])).size};
}
export function summarizeWorkControl({continuation,history,graph,firstLevel,policy,approvedWork=null}={}){
 validateWorkControl(policy);
 if(!history?.plan?.portfolio||!firstLevel||!Object.values(continuation??{}).every(count))fail();
 const p=history.plan.portfolio;
 return {schema:"aha_work_control_status_v1",acquisitionMode:policy.acquisitionMode,
  localDiscovery:continuation===undefined?"not_reported":"completed",continuation:{...continuation},
  sourceReviewProposals:p.reviews.length,targetedAcquisitionProposals:p.acquisitions.length,
  hypothesisReassessments:history.plan.editorialSynthesis.filter(s=>s.action==="reassess_hypothesis").length,
  unmatchedResearch:p.unmatchedResearch.length,deferredResearch:p.notSelectedResearch.length,
  approvedMappings:approvedWork?.currentMappings??0,staleMappings:approvedWork?.staleMappings??0,
  approvedPendingSources:approvedWork?.pendingSources??0,
  operatorReviewSources:approvedWork?.operatorReviewSources??0,
  ordinaryPendingSources:firstLevel.pending+(graph.pending??0),
  scientificReviewItems:graph.reviewItems??0,
  reasoning:"explicit_curated_reservation_required",automaticModelCalls:0,publicationAllowed:false};
}
