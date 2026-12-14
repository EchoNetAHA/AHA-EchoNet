// Explicitly approved, current review context for an EXISTING curated case.
// No source excerpts, reviewer references, private reasons, or new basis IDs
// are sent to the model. Assessments are workflow context, not truth.
import {createHash} from "node:crypto";
import {isAbsolute} from "node:path";
import {snapshotFromV32} from "./generator-v32-bridge.mjs";
import {runV32ReviewHistory} from "./generator-v32-review-history.mjs";
import {currentResearch} from "./research-agenda.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=()=>{throw Error("current_review_context_required");};
const outcomes=["supports","qualifies","contradicts"];
const refKey=r=>JSON.stringify([r.record_id,r.revision,r.url]);
const samePair=(a,b)=>a.length===2&&b.length===2&&new Set(a.map(refKey)).size===2&&a.every(r=>b.some(s=>refKey(r)===refKey(s)));
export async function readV32ReasoningReviewContext({directory,context,allowTestReviewContext=false}={}){
 if(typeof directory!=="string"||!isAbsolute(directory)||!context?.generatorReview||!Array.isArray(context.opened_sources)||context.opened_sources.length!==2||!Array.isArray(context.documents))fail();
 const g=context.generatorReview;
 // No ability for the caller to replace the agenda or allow synthetic input
 // indirectly through generatorReview. The trusted case owns both.
 const local={report:g.report,approvals:g.approvals,plan:g.plan,discovery:g.discovery,routing:g.routing,agenda:context.agenda,allowTestReport:g.allowTestReport===true&&allowTestReviewContext===true};
 const docs=snapshotFromV32(local).documents;
 if(!context.opened_sources.every(s=>docs.some(d=>d.id===s.record_id&&d.revision===s.revision&&d.url===s.url&&d.text===s.text)&&context.documents.some(d=>d.id===s.record_id&&d.revision===s.revision&&d.url===s.url&&d.text===s.text&&d.public_research_approved===true&&d.approved_for_local_analysis===true)))fail();
 const rows=currentResearch({agenda:context.agenda,documents:docs}).filter(r=>r.parent_task_id===context.task_id&&r.state==="queued"&&samePair(r.source_refs,context.opened_sources)).slice(-4);
 const view=await runV32ReviewHistory({directory,readCurrent:async()=>local});
 const summaries=[];
 for(const row of rows){
  const synthesis=view.plan.editorialSynthesis.find(s=>s.researchId===row.id);
  const counts=Object.fromEntries(outcomes.map(o=>[o,0]));
  for(const review of synthesis?.reviews??[]){
   // A local review is NOT consent for model processing. Require the exact
   // reviewed item and all its used excerpts to be independently included
   // in the current V25 approved discovery scope, even for metadata only.
   const approval=g.approvals.entries.find(a=>a.sourceId===review.sourceId&&a.itemDigest===review.itemDigest);
   if(!approval||!review.excerptDigests.length||!review.excerptDigests.every(h=>approval.excerptDigests.includes(h)))continue;
   if(outcomes.includes(review.disposition))counts[review.disposition]++;
  }
  if(Object.values(counts).some(Boolean))summaries.push({question:row.question.slice(0,500),editorial_review_counts:counts,action:counts.contradicts?"reconsider_hypothesis":"reconsider_scope_and_alternatives",verification:"editorial_assessments_not_independently_verified"});
 }
 return {context:{review_summaries:summaries,verification:"review_context_only_not_evidence"},identity:hash([view.head,g.report.reportDigest,g.approvals,context.agenda,summaries])};
}
