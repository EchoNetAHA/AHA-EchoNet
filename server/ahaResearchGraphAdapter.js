// Bridge generator V35 editorial review inventory into the existing scientific
// research queue. No registry write, acquisition, assessment or truth inference.
import {createHash} from "node:crypto";
import {buildResearchQueue} from "./ahaResearchQueue.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=160;
const seal=(x,k)=>{if(!x)return false;const {[k]:digest,...body}=x;return hex(digest)&&hash(body)===digest;};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const bounded=(x,n)=>Array.isArray(x)&&x.length<=n;
const fail=()=>{throw Error("invalid_public_graph_review_inventory");};
export function adaptGeneratorGraphReview({graph,analysis,bridge,asOf}={}){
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
 const queue=buildResearchQueue([{batchId:sourceRef,adapter:"generator-graph-review-v35",sourceRef,items}],asOf,[]);
 if(!queue||queue.assessed.length||queue.conflicted.length||queue.unassessed.length!==items.length)fail();
 return {status:"scientific_review_queue_preview",sourceMode:graph.sourceMode,graphDigest:graph.graphDigest,bridgeDigest:bridge.bridgeDigest,queue,notes,approvedObservations:0,stagedGaps:0,sourceRequests:0,modelCalls:0,canonicalWrite:false,publicationAllowed:false};
}
