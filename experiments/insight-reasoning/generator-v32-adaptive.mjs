// Adapt the existing V28 portfolio to current source-review decisions.
// A reviewed link is not a solved research question or accepted premise.
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {resolve,isAbsolute} from "node:path";
import {snapshotFromV32} from "./generator-v32-bridge.mjs";
import {validateMatchingPlan} from "./generator-v32-matching.mjs";
import {planV32Priorities} from "./generator-v32-priorities.mjs";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
import {currentResearch} from "./research-agenda.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/u.test(x);
const str=(x,n)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const dispositions=["supports","qualifies","contradicts","unrelated","insufficient"];
const fail=r=>{throw Error(r);};
export function planV32AdaptiveResearch({report,approvals,plan,discovery,agenda,routing,reviews=[],reviewBudget=6,acquisitionBudget=3,allowTestReport=false}={}){
 if(!Array.isArray(reviews)||reviews.length>512)fail("adaptive_review_budget");
 const snapshot=snapshotFromV32({report,approvals,allowTestReport});
 validateMatchingPlan(report,plan,discovery);
 const rows=currentResearch({agenda,documents:snapshot.documents}).filter(r=>r.state==="queued");
 const requests=new Map();
 for(const row of rows){
  const result=prepareGeneratorRequest({...routing,agenda,documents:snapshot.documents,id:row.id,editorialApproval:true});
  if(result.status!=="ready_for_generator_review")fail("adaptive_current_request_required");
  requests.set(row.id,result.request);
 }
 const valid=[],stale=[],seen=new Set();
 for(const r of reviews){
  if(r?.schema!=="aha_v32_link_review_v1"||r.editorialAssessment!==true||!str(r.reviewerReference,96)||!str(r.researchId,30000)||!str(r.sourceId,20)||!str(r.reason,1500)||!str(r.limitation,1000)||!dispositions.includes(r.disposition)||!Number.isSafeInteger(r.reviewedAt)||r.reviewedAt<0||![r.requestDigest,r.checkpointDigest,r.planDigest,r.sourceSha256,r.itemDigest].every(hex)||!Array.isArray(r.excerptDigests)||r.excerptDigests.length>6||new Set(r.excerptDigests).size!==r.excerptDigests.length||!r.excerptDigests.every(hex))fail("adaptive_review_invalid");
  const request=requests.get(r.researchId);
  const item=report.items.find(i=>i.itemDigest===r.itemDigest&&i.sourceId===r.sourceId);
  const document=report.documents.find(d=>d.id===r.sourceId);
  const candidate=plan.candidates.find(c=>c.id===r.sourceId);
  if(!request||hash(request)!==r.requestDigest||r.checkpointDigest!==report.checkpointDigest||r.planDigest!==report.planDigest||!document||document.sha256!==r.sourceSha256||!item||item.sourceSha256!==r.sourceSha256||!candidate||!candidate.gapIds.includes(item.gapId)||request.source_refs.some(ref=>ref.url===document.url)||!r.excerptDigests.every(h=>item.excerpts.some(e=>e.excerptDigest===h))){
   stale.push({researchId:r.researchId,sourceId:r.sourceId});continue;
  }
  // A substantive judgment needs at least one exact excerpt. An empty
  // item can only record insufficient material, never positive or negative evidence.
  if(!r.excerptDigests.length&&(r.disposition!=="insufficient"||item.excerpts.length!==0))fail("adaptive_review_excerpt_required");
  const key=JSON.stringify([r.researchId,r.sourceId]);
  if(seen.has(key))fail("adaptive_duplicate_current_review");
  seen.add(key);
  valid.push({researchId:r.researchId,sourceId:r.sourceId,disposition:r.disposition,itemDigest:r.itemDigest,excerptDigests:[...r.excerptDigests]});
 }
 const reviewedLinks=valid.map(({researchId,sourceId})=>({researchId,sourceId}));
 const portfolio=planV32Priorities({report,approvals,plan,discovery,agenda,routing,reviewBudget,acquisitionBudget,allowTestReport,reviewedLinks});
 const synthesis=rows.flatMap(row=>{
  const relevant=valid.filter(r=>r.researchId===row.id&&["supports","qualifies","contradicts"].includes(r.disposition));
  if(!relevant.length)return [];
  return [{researchId:row.id,action:relevant.some(r=>r.disposition==="contradicts")?"reassess_hypothesis":"review_hypothesis_in_light_of_evidence",reviews:relevant,requiresEditorialReview:true,conclusion:"not_established"}];
 });
 const counts=Object.fromEntries(dispositions.map(d=>[d,valid.filter(r=>r.disposition===d).length]));
 return {status:"adaptive_research_plan_proposed",checkpointDigest:report.checkpointDigest,planDigest:report.planDigest,reportDigest:report.reportDigest,agendaDigest:hash(agenda),reviewInputDigest:hash(reviews),currentReviewedLinks:valid.length,staleReviewCount:stale.length,reviewCounts:counts,editorialSynthesis:synthesis,portfolio,unresolvedResearch:rows.length,reviewAuthority:"editorial_declaration_not_independently_verified",informationGain:"not_estimated",modelCalls:0,networkRequests:0,canonicalWrite:false,publicationAllowed:false};
}
export async function planGeneratorV32AdaptiveResearch({generatorRoot,cycleDirectory,readCurrent,reviewBudget=6,acquisitionBudget=3}={}){
 if(![generatorRoot,cycleDirectory].every(x=>typeof x==="string"&&isAbsolute(x))||typeof readCurrent!=="function")fail("adaptive_configuration");
 const require=createRequire(import.meta.url);
 const {readResearchCheckpoint}=require(resolve(generatorRoot,"scripts/knowledge-generator-coordinated-cycle.cjs"));
 const {discoverSources}=require(resolve(generatorRoot,"scripts/knowledge-generator-source-discovery.cjs"));
 const {planQueue}=require(resolve(generatorRoot,"scripts/knowledge-generator-research-queue.cjs"));
 const {continueResearch}=require(resolve(generatorRoot,"scripts/knowledge-generator-research-continuation.cjs"));
 const c=readResearchCheckpoint(cycleDirectory),plan=planQueue(c.packet),discovery=discoverSources(c.packet),report=await continueResearch({directory:cycleDirectory,maxRequests:0});
 if(report.checkpointDigest!==c.checkpointDigest)fail("adaptive_checkpoint_changed");
 return planV32AdaptiveResearch({...await readCurrent(),report,plan,discovery,reviewBudget,acquisitionBudget});
}
