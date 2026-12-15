// Bridge generator V35 editorial review inventory into the existing scientific
// research queue. No registry write, acquisition, assessment or truth inference.
import {createHash} from "node:crypto";
import {buildResearchQueue} from "./ahaResearchQueue.js";
import {replanResearchPortfolio,replayResearchBudget} from "./ahaResearchDynamicPortfolio.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=160;
const seal=(x,k)=>{if(!x)return false;const {[k]:digest,...body}=x;return hex(digest)&&hash(body)===digest;};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const bounded=(x,n)=>Array.isArray(x)&&x.length<=n;
const fail=()=>{throw Error("invalid_public_graph_review_inventory");};
export function adaptGeneratorGraphReview({graph,analysis,bridge,asOf,planning}={}){
 if(graph?.version!==34||graph.mode!=="read-only-evidence-graph"||analysis?.version!==35||analysis.mode!=="read-only-graph-analysis"||bridge?.version!==35||bridge.mode!=="editorial-qa-only"||bridge.gapOrigin!=="knowledge-generator-graph-analysis-not-live-insight"||
 !seal(graph,"graphDigest")||!seal(analysis,"analysisDigest")||!seal(bridge,"bridgeDigest")||
 analysis.graphDigest!==graph.graphDigest||bridge.graphDigest!==graph.graphDigest||bridge.analysisDigest!==analysis.analysisDigest||
 !["public-read-only-continuation","injected-test"].includes(graph.sourceMode)||analysis.sourceMode!==graph.sourceMode||bridge.sourceMode!==graph.sourceMode||
 graph.acceptedPremises!==0||graph.independentApprovals!==0||analysis.independentApprovals!==0||graph.modelCalls!==0||analysis.modelCalls!==0||graph.productionEnabled!==false||analysis.productionEnabled!==false||
 bridge.approvedInsights!==0||bridge.productionJobs!==0||bridge.writeEnabled!==false||bridge.runtimeAllowed!==false||bridge.trainingAllowed!==false||[graph,analysis,bridge].some(x=>x.publicationAllowed!==false)||
 !bounded(graph.nodes,5000)||!bounded(graph.edges,50000)||!bounded(analysis.reviewTasks,1000)||!bounded(bridge.reviewItems,1000)||analysis.reviewTasks.length!==bridge.reviewItems.length)fail();
 const nodes=new Map(graph.nodes.map(n=>[n.id,n])),edges=new Map(graph.edges.map(e=>[e.id,e])),tasks=new Map(analysis.reviewTasks.map(t=>[t.id,t]));
 if(nodes.size!==graph.nodes.length||edges.size!==graph.edges.length||tasks.size!==analysis.reviewTasks.length||new Set(bridge.reviewItems.map(x=>x.id)).size!==bridge.reviewItems.length)fail();
 const items=[],notes=[],seen=new Set(),sourceRef="kg-v35:"+bridge.bridgeDigest;
 for(const r of bridge.reviewItems){
  const t=tasks.get(r.id),source=nodes.get(t?.sourceId),gap=nodes.get(t?.gapId);
  if(!t||!id(r.id)||r.kind!=="public-research-review"||t.kind!=="review-source-excerpts"||r.status!=="proposed-review"||t.status!==r.status||r.productionAllowed!==false||t.productionAllowed!==false||r.runtimeAllowed!==false||r.trainingAllowed!==false||
   !source||source.kind!=="source"||source.status!=="retrieved-not-factually-reviewed"||!hex(source.sha256)||source.sha256!==t.sourceSha256||r.sourceSha256!==t.sourceSha256||
   !gap||gap.kind!=="gap"||gap.status!=="open"||r.gapId!==t.gapId||!eq(r.sourceIds,[t.sourceId.slice(7)])||
   !eq(r.excerptIds,t.excerptIds)||!bounded(t.excerptIds,6)||!t.excerptIds.length||new Set(t.excerptIds).size!==t.excerptIds.length||
   typeof r.question!=="string"||!r.question.trim()||r.question.length>3000||r.question!==t.question||!eq(r.referencePath,t.referencePath))fail();
  for(const eid of r.excerptIds){
   const e=nodes.get(eid);
   if(e?.kind!=="excerpt"||e.status!=="lexical-candidate-not-reviewed"||e.sourceId!==r.sourceIds[0]||e.sourceSha256!==source.sha256||"gap:"+e.gapId!==r.gapId||!hex(e.excerptDigest))fail();
  }
  const path=t.referencePath;
  if(path!==null){
   if(!bounded(path?.edgeIds,2)||!bounded(path?.nodes,3)||path.nodes.length!==path.edgeIds.length+1||path.nodes.at(-1)!==source.id||!graph.edges.some(e=>e.from===path.nodes[0]&&e.to===gap.id&&e.kind==="baseline-gap-source"))fail();
   for(const [i,eid] of path.edgeIds.entries()){
    const e=edges.get(eid);if(e?.kind!=="explicit-rfc-reference"||e.from!==path.nodes[i]||e.to!==path.nodes[i+1])fail();
   }
  }
  const identity=hash([r.gapId,source.id,source.sha256]);if(seen.has(identity))fail();seen.add(identity);
  // A confirmed pending review is a workflow requirement, not proof that a
  // scientific knowledge gap exists. It must remain unassessed by the queue.
  const claim="generator-review:"+identity,scope="public-editorial-qa";
  items.push({claim,scope,question:r.question,products:["AHA Innsiktsmotor","Kunnskapsgeneratoren"],rules:[{id:"source-excerpt-review",kind:"insight-review",policyRef:"kg-v35:editorial-qa-only",observed:{snapshotRef:sourceRef,state:"pending"}}]});
  notes.push({claim,reviewItemId:r.id,generatorGapId:r.gapId,sourceId:r.sourceIds[0],sourceSha256:r.sourceSha256,excerptIds:[...r.excerptIds],semanticStatus:"not_reviewed",productionAllowed:false});
 }
 const batches=[{batchId:sourceRef,adapter:"generator-graph-review-v35",sourceRef,items}];
 const queue=buildResearchQueue(batches,asOf,[]);
 if(!queue||queue.assessed.length||queue.conflicted.length||queue.unassessed.length!==items.length)fail();
 for(const note of notes){note.gapId=queue.unassessed.find(q=>q.claim===note.claim).id;note.reviewBindingDigest=hash([note.gapId,note.reviewItemId,note.sourceSha256,note.excerptIds]);}
 const planned=planning===undefined?null:planScientificReview({queue,notes,batches,asOf,planning});
 return {status:"scientific_review_queue_preview",sourceMode:graph.sourceMode,graphDigest:graph.graphDigest,bridgeDigest:bridge.bridgeDigest,queue:planned?.queue??queue,notes,...(planned?{planning:planned.result}:{}),approvedObservations:0,stagedGaps:0,sourceRequests:0,modelCalls:0,canonicalWrite:false,publicationAllowed:false};
}


// Persisted operator-supplied planning input, not evidence or an execution log
// verified by AHA. Bind assessments to the exact current review item, not the
// mutable whole graph, so unrelated newly retrieved sources do not erase work.
const keys=["cost","time","effort"],qty=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9;
const vector=x=>x&&keys.every(k=>qty(x[k]));
const unique=(a,max)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length;
export function validateScientificPlanning(p){
 if(p?.schema!=="aha_scientific_graph_planning_v1"||p.editorialPlanningApproved!==true||!vector(p.budgets)||!p.units||!keys.every(k=>id(p.units[k]))||
 !bounded(p.assessments,1000)||!unique(p.assessments.map(a=>a?.gapId),1000)||!bounded(p.investigations,16)||!unique(p.investigations.map(o=>o?.id),16)||
 !bounded(p.events,2000)||!replayResearchBudget(p.budgets,p.events)||!unique(p.previousSelectedIds,16)||!p.previousSelectedIds.every(id))fail();
 for(const a of p.assessments){
  if(!id(a?.gapId)||!hex(a.reviewBindingDigest)||!id(a.evidenceRef)||!id(a.reviewerRef)||![a.consequence,a.knowledgeValue,a.sourceReadiness].every(n=>Number.isInteger(n)&&n>=0&&n<=4)||!vector(a.resources))fail();
 }
 for(const o of p.investigations){
  if(!id(o?.id)||!id(o.evidenceRef)||!id(o.reviewerRef)||!vector(o.resources)||!bounded(o.targets,64)||!o.targets.length||!unique(o.targets.map(t=>t?.gapId),64)||o.targets.some(t=>!id(t.gapId)||!hex(t.assessmentDigest)))fail();
 }
 return p;
}
function planScientificReview({queue,notes,batches,asOf,planning}){
 const p=validateScientificPlanning(planning),bindings=new Map(notes.map(n=>[n.gapId,n.reviewBindingDigest]));
 const current=p.assessments.filter(a=>bindings.get(a.gapId)===a.reviewBindingDigest);
 const assessed=buildResearchQueue(batches,asOf,current.map(({reviewBindingDigest,...a})=>a));
 if(!assessed||assessed.assessed.length!==current.length)fail();
 const digests=new Map(current.map(a=>[a.gapId,hash(a)]));
 const options=p.investigations.filter(o=>o.targets.every(t=>digests.get(t.gapId)===t.assessmentDigest));
 const investigations=options.map(({targets,...o})=>({...o,covers:targets.map(t=>t.gapId)}));
 const next=replanResearchPortfolio({queue:assessed,investigations,budgets:p.budgets,units:p.units,events:p.events,previousSelectedIds:p.previousSelectedIds});
 if(!next)fail();
 return {queue:assessed,result:{status:"editorial_portfolio_proposed",currentAssessments:current.length,staleAssessments:p.assessments.length-current.length,staleInvestigations:p.investigations.length-options.length,selected:next.plan.selected,ledger:next.ledger,changes:next.changes,activeOptionIds:next.activeOptionIds,deferredGapIds:next.deferredGapIds,declaredBudgetOnly:true,executionVerified:false,publicationAllowed:false}};
}
