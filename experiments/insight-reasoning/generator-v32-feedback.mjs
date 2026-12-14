// Return an editorially mapped cognitive gap to the EXISTING V32 ledger.
// A mapping is permission to inspect fixed RFC references, never proof of relevance.
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {resolve,isAbsolute} from "node:path";
import {snapshotFromV32} from "./generator-v32-bridge.mjs";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=r=>{throw Error(r)};
const str=x=>typeof x==="string"&&x.trim().length>0;

export function planV32Feedback({report,approvals,plan,agenda,routing,mapping,allowTestReport=false}={}){
 const snapshot=snapshotFromV32({report,approvals,allowTestReport});
 if(!plan||plan.version!==23||plan.mode!=="bounded-rfc-research-queue"||plan.publicationAllowed!==false||plan.productionEnabled!==false||!Array.isArray(plan.candidates))fail("feedback_plan_required");
 const {planDigest,...body}=plan;
 if(hash(body)!==planDigest||planDigest!==report.planDigest||plan.candidates.length!==report.jobs.length||plan.candidates.some((c,i)=>c.id!==report.jobs[i].id||c.priority!==report.jobs[i].priority||!Array.isArray(c.gapIds)))fail("feedback_plan_mismatch");
 if(mapping?.schema!=="aha_v32_feedback_mapping_v1"||mapping.editorialApproval!==true||!str(mapping.researchId)||!str(mapping.reason)||mapping.reason.length>2000||mapping.checkpointDigest!==report.checkpointDigest||mapping.planDigest!==planDigest||!str(mapping.gapId)||!Array.isArray(mapping.candidateIds)||!mapping.candidateIds.length||new Set(mapping.candidateIds).size!==mapping.candidateIds.length)fail("feedback_mapping_required");
 // Rebuild the existing registry-validated handoff using current V32-approved documents.
 const routed=prepareGeneratorRequest({...routing,agenda,documents:snapshot.documents,id:mapping.researchId,editorialApproval:true});
 if(routed.status!=="ready_for_generator_review")fail("feedback_research_not_current_or_approved");
 const request=routed.request,requestDigest=hash(request);
 if(requestDigest!==mapping.requestDigest||mapping.candidateIds.length>request.source_budget)fail("feedback_request_changed_or_budget_exceeded");
 const candidates=plan.candidates.filter(c=>mapping.candidateIds.includes(c.id));
 if(candidates.length!==mapping.candidateIds.length||candidates.some(c=>!c.gapIds.includes(mapping.gapId)))fail("feedback_candidate_not_mapped_to_gap");
 const jobs=candidates.map(c=>report.jobs.find(j=>j.id===c.id));
 // Stable identity across retrieval waves: excludes mutable job status.
 const authorizationDigest=hash({mapping,requestDigest,sourceRevisions:request.source_refs});
 return {status:"feedback_planned",authorizationDigest,requestDigest,planDigest,checkpointDigest:report.checkpointDigest,candidateIds:candidates.map(c=>c.id),pending:jobs.filter(j=>j.state==="pending").map(j=>j.id),retrieved:jobs.filter(j=>j.state==="retrieved").map(j=>j.id),reserved:jobs.filter(j=>j.state==="reserved").map(j=>j.id),failed:jobs.filter(j=>j.state==="failed").map(j=>j.id),evidenceStatus:"awaiting_semantic_review",publicationAllowed:false};
}

// Trusted local caller supplies the latest agenda, routing and mapping.
// Rechecks before every single-job wave and after it. Revocation during an
// HTTP request cannot undo that request; no result becomes accepted knowledge.
export async function runV32Feedback({readInputs,continueTargeted,maxRequests=0,publicAcquisitionOptIn=false,allowTestReport=false}={}){
 if(typeof readInputs!=="function"||typeof continueTargeted!=="function"||!Number.isInteger(maxRequests)||maxRequests<0||maxRequests>3||maxRequests>0&&publicAcquisitionOptIn!==true)fail("feedback_configuration_or_opt_in_required");
 const read=async()=>planV32Feedback({...await readInputs(),allowTestReport});
 let current=await read(),identity=current.authorizationDigest,waves=0;
 const verify=async()=>{const next=await read();if(next.authorizationDigest!==identity)fail("feedback_authorization_changed");return next;};
 while(waves<maxRequests){
  current=await verify();
  if(!current.pending.length)break;
  // The generator atomically reserves only this approved ID from its old plan.
  await continueTargeted({maxRequests:1,candidateIds:[current.pending[0]],expectedPlanDigest:current.planDigest,expectedCheckpointDigest:current.checkpointDigest});
  waves++;
  current=await verify();
 }
 return {status:current.pending.length?"feedback_pending":current.reserved.length||current.failed.length?"feedback_needs_operator_review":"feedback_awaiting_evidence_review",requestDigest:current.requestDigest,mappedCandidates:current.candidateIds.length,pending:current.pending.length,retrieved:current.retrieved.length,reserved:current.reserved.length,failed:current.failed.length,wavesInvoked:waves,modelCalls:0,canonicalWrite:false,publicationAllowed:false,evidenceStatus:"awaiting_semantic_review"};
}

// Real integrated generator adapter. No new queues or arbitrary search/URLs.
// readCurrent must be backed by a trusted current local cognitive snapshot,
// not an old cached export. It returns agenda, approvals, routing and mapping.
export async function runGeneratorV32Feedback({generatorRoot,cycleDirectory,readCurrent,maxRequests=0,publicAcquisitionOptIn=false}={}){
 if(![generatorRoot,cycleDirectory].every(p=>typeof p==="string"&&isAbsolute(p))||typeof readCurrent!=="function")fail("feedback_configuration_or_opt_in_required");
 const require=createRequire(import.meta.url);
 const {readResearchCheckpoint}=require(resolve(generatorRoot,"scripts/knowledge-generator-coordinated-cycle.cjs"));
 const {planQueue}=require(resolve(generatorRoot,"scripts/knowledge-generator-research-queue.cjs"));
 const {continueResearch}=require(resolve(generatorRoot,"scripts/knowledge-generator-research-continuation.cjs"));
 return runV32Feedback({maxRequests,publicAcquisitionOptIn,readInputs:async()=>{
  const checkpoint=readResearchCheckpoint(cycleDirectory),plan=planQueue(checkpoint.packet);
  const report=await continueResearch({directory:cycleDirectory,maxRequests:0});
  if(report.checkpointDigest!==checkpoint.checkpointDigest)fail("feedback_plan_mismatch");
  return {...await readCurrent(),plan,report};
 },continueTargeted:args=>continueResearch({directory:cycleDirectory,...args})});
}
