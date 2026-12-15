// Derive a bounded research portfolio from V27 suggestions, not another queue.
// Coverage means a candidate suggestion exists, not that a gap is resolved.
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {resolve,isAbsolute} from "node:path";
import {snapshotFromV32} from "./generator-v32-bridge.mjs";
import {suggestV32Matches,validateMatchingPlan} from "./generator-v32-matching.mjs";
import {currentResearch} from "./research-agenda.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=r=>{throw Error(r);};
const older=(a,b)=>a.created_at-b.created_at||b.priority-a.priority||a.id.localeCompare(b.id);
const bounded=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
function choose(items,budget,utility){
 // At most 40 existing V32 candidate IDs, at most three acquisition slots.
 // Enumerate all subsets, including the empty set, not a greedy estimate.
 let best=[],bestValue=utility(best),examined=0;
 function visit(start,selected){
  examined++;
  const value=utility(selected);
  if(value>bestValue||value===bestValue&&selected.length<best.length){
   best=selected.slice();bestValue=value;
  }
  if(selected.length===budget)return;
  for(let i=start;i<items.length;i++)visit(i+1,[...selected,items[i]]);
 }
 visit(0,[]);
 return {selected:best,value:bestValue,examined};
}
export function planV32Priorities({report,approvals,plan,discovery,agenda,routing,reviewBudget=6,acquisitionBudget=3,allowTestReport=false,reviewedLinks=[]}={}){
 if(!bounded(reviewBudget,24)||!bounded(acquisitionBudget,3))fail("priority_budget_invalid");
 const snapshot=snapshotFromV32({report,approvals,allowTestReport});
 validateMatchingPlan(report,plan,discovery);
 if(plan.candidates.length>40)fail("priority_candidate_budget");
 const rows=currentResearch({agenda,documents:snapshot.documents});
 const queued=rows.filter(r=>r.state==="queued").sort(older);
 if(!Array.isArray(reviewedLinks)||reviewedLinks.length>512||reviewedLinks.some(l=>!l||!queued.some(r=>r.id===l.researchId)||!plan.candidates.some(c=>c.id===l.sourceId)))fail("priority_exclusion_invalid");
 const matches=[],unmatched=[];
 // V27 validates the exact plan, discovery, and registry for every request.
 for(const row of queued){
  const result=suggestV32Matches({report,approvals,plan,discovery,agenda,routing,researchId:row.id,limit:24,allowTestReport,excludeSourceIds:[...new Set(reviewedLinks.filter(l=>l.researchId===row.id).map(l=>l.sourceId))]});
  if(!result.suggestions.length){unmatched.push(row.id);continue;}
  matches.push({row,suggestions:result.suggestions});
 }
 const candidates=new Map();
 for(const {row,suggestions} of matches)for(const s of suggestions){
  if(!candidates.has(s.sourceId))candidates.set(s.sourceId,{sourceId:s.sourceId,jobState:s.jobState,priority:s.priority,links:[]});
  const c=candidates.get(s.sourceId);
  if(c.jobState!==s.jobState)fail("priority_candidate_state_conflict");
  c.links.push({researchId:row.id,editorialPriority:row.priority,createdAt:row.created_at,gapId:s.gapId,matchScore:s.score,mappingDraft:s.mappingDraft});
 }
 const items=[...candidates.values()].sort((a,b)=>a.priority-b.priority||a.sourceId.localeCompare(b.sourceId));
 const covered=new Set();
 const reviews=[];
 // Reuse first: greedily maximize additional weighted agenda coverage
 // among existing receipts, up to a separate human review budget.
 const weights=new Map(queued.map(r=>[r.id,r.priority]));
 const weight=id=>weights.get(id);
 const marginal=c=>c.links.filter(l=>!covered.has(l.researchId)).reduce((n,l)=>n+weight(l.researchId),0);
 const existing=items.filter(c=>c.jobState==="retrieved");
 while(reviews.length<reviewBudget){
  const remaining=existing.filter(c=>!reviews.includes(c)).sort((a,b)=>marginal(b)-marginal(a)||Math.min(...a.links.map(l=>l.createdAt))-Math.min(...b.links.map(l=>l.createdAt))||a.priority-b.priority);
  if(!remaining.length||marginal(remaining[0])===0)break;
  const next=remaining[0];reviews.push(next);for(const l of next.links)covered.add(l.researchId);
 }
 const pending=items.filter(c=>c.jobState==="pending");
 const utility=selection=>{
  const ids=new Set(selection.flatMap(c=>c.links.map(l=>l.researchId)).filter(id=>!covered.has(id)));
  return [...ids].reduce((n,id)=>n+weight(id),0);
 };
 const optimized=choose(pending,acquisitionBudget,utility);
 const acquisitions=optimized.selected;
 const acquisitionCovered=new Set(acquisitions.flatMap(c=>c.links.map(l=>l.researchId)));
 const allCovered=new Set([...covered,...acquisitionCovered]);
 const describe=(c,action)=>({sourceId:c.sourceId,action,linkedResearch:c.links.length,links:c.links.map(l=>({...l,mappingDraft:structuredClone(l.mappingDraft)}))});
 return {status:"research_portfolio_proposed",checkpointDigest:report.checkpointDigest,planDigest:report.planDigest,reportDigest:report.reportDigest,agendaDigest:hash(agenda),queuedResearch:queued.length,matchedResearch:matches.length,unmatchedResearch:unmatched,notSelectedResearch:queued.filter(r=>!allCovered.has(r.id)&&!unmatched.includes(r.id)).map(r=>r.id),reviewBudget,acquisitionBudget,
  reviews:reviews.map(c=>describe(c,"review_existing_receipt")),acquisitions:acquisitions.map(c=>describe(c,"consider_targeted_retrieval")),
  coverage:{reviewLinked:covered.size,additionalAcquisitionLinked:[...acquisitionCovered].filter(id=>!covered.has(id)).length,totalLinked:allCovered.size,weightedAdditionalCoverage:optimized.value,subsetsExamined:optimized.examined},
  method:"review_first_greedy_then_exact_bounded_weighted_coverage",semanticRelevance:"not_assessed",informationGain:"not_estimated",requiresEditorialReview:true,networkRequests:0,modelCalls:0,canonicalWrite:false,publicationAllowed:false};
}
export async function planGeneratorV32Priorities({generatorRoot,cycleDirectory,readCurrent,reviewBudget=6,acquisitionBudget=3}={}){
 if(![generatorRoot,cycleDirectory].every(x=>typeof x==="string"&&isAbsolute(x))||typeof readCurrent!=="function")fail("priority_configuration");
 const require=createRequire(import.meta.url);
 const {readResearchCheckpoint}=require(resolve(generatorRoot,"scripts/knowledge-generator-coordinated-cycle.cjs"));
 const {discoverSources}=require(resolve(generatorRoot,"scripts/knowledge-generator-source-discovery.cjs"));
 const {planQueue}=require(resolve(generatorRoot,"scripts/knowledge-generator-research-queue.cjs"));
 const {continueResearch}=require(resolve(generatorRoot,"scripts/knowledge-generator-research-continuation.cjs"));
 const c=readResearchCheckpoint(cycleDirectory),plan=planQueue(c.packet),discovery=discoverSources(c.packet),report=await continueResearch({directory:cycleDirectory,maxRequests:0});
 if(report.checkpointDigest!==c.checkpointDigest)fail("priority_checkpoint_changed");
 return planV32Priorities({...await readCurrent(),report,plan,discovery,reviewBudget,acquisitionBudget});
}
