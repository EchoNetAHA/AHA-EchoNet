// Compare two explicitly opened snapshots. No historical store or inference.
// Removed memberships mean absence from the newer export, never a deletion,
// a withdrawn source, a disproved hypothesis, or a known change of scope.
import {validateResearchSnapshot} from "./ahaResearchSnapshotContract.mjs";
import {projectResearchNetwork} from "./ahaResearchSnapshotFocus.mjs";
const signature=x=>JSON.stringify(x);
const by=(items,key)=>new Map(items.map(x=>[key(x),x]));
const delta=(before,after)=>({added:[...after.keys()].filter(k=>!before.has(k)).length,absent:[...before.keys()].filter(k=>!after.has(k)).length});
const sort=x=>[...x].sort();
const eventKey=e=>signature([e.sourceId,e.at,e.action,e.disposition]);
// V31 event ids include the lineage head and may change for old events
// after an append. Match event signatures as multisets, not by export id.
function compareEvents(a,b){
 const group=events=>{
  const out=new Map();
  for(const e of events){const k=eventKey(e),g=out.get(k)??{current:0,withdrawn:0};g[e.assessmentStatus]++;out.set(k,g);}
  return out;
 };
 const before=group(a),after=group(b);
 let added=0,absent=0,statusChanged=0;
 for(const k of new Set([...before.keys(),...after.keys()])){
  const x=before.get(k)??{current:0,withdrawn:0},y=after.get(k)??{current:0,withdrawn:0};
  const unchanged=Math.min(x.current,y.current)+Math.min(x.withdrawn,y.withdrawn);
  const oldRemaining=x.current+x.withdrawn-unchanged,newRemaining=y.current+y.withdrawn-unchanged;
  const matched=Math.min(oldRemaining,newRemaining);
  statusChanged+=matched;added+=newRemaining-matched;absent+=oldRemaining-matched;
 }
 return {added,absent,statusChanged};
}
function edgeMap(snapshot){
 const n=projectResearchNetwork(snapshot.collections);
 return new Map(n.edges.map(e=>{
  const concepts=sort([n.topics[e.from].concept,n.topics[e.to].concept]);
  return [signature(concepts),{concepts,members:signature([sort(e.sources.map(d=>signature([d.id,d.url]))),sort(e.questions.map(q=>signature([q.id,q.question,q.state])))])}];
 }));
}
const sourceKey=d=>signature([d.id,d.url]);
const questionKey=q=>q.id;
export function compareResearchSnapshots(previous,current){
 const before=validateResearchSnapshot(previous),after=validateResearchSnapshot(current);
 if(before.exportedAt>=after.exportedAt)throw Error("research_comparison_requires_older_snapshot");
 const oldTopics=by(before.collections,c=>c.concept),newTopics=by(after.collections,c=>c.concept);
 const oldEdges=edgeMap(before),newEdges=edgeMap(after);
 const edgeDelta=delta(oldEdges,newEdges);
 const changedEdges=[...newEdges].filter(([k,e])=>oldEdges.has(k)&&oldEdges.get(k).members!==e.members);
 const totals={sourceMembershipsAdded:0,sourceMembershipsAbsent:0,questionsAdded:0,questionsAbsent:0,questionStateChanges:0,questionWordingChanges:0,parentMembershipChanges:0,reviewEventsAdded:0,reviewEventsAbsent:0,reviewStatusChanges:0};
 const topics=[];
 for(const c of after.collections){
  const old=oldTopics.get(c.concept),sources=delta(by(old?.documents??[],sourceKey),by(c.documents,sourceKey)),questions=delta(by(old?.questions??[],questionKey),by(c.questions,questionKey));
  const row={concept:c.concept,newTopic:!old,sourceMembershipsAdded:sources.added,sourceMembershipsAbsent:sources.absent,questionsAdded:questions.added,questionsAbsent:questions.absent,questionStateChanges:0,questionWordingChanges:0,parentMembershipChanges:0,reviewEventsAdded:0,reviewEventsAbsent:0,reviewStatusChanges:0};
  const prior=by(old?.questions??[],questionKey);
  for(const q of c.questions){
   const p=prior.get(q.id);if(!p)continue;
   if(p.question!==q.question){row.questionWordingChanges++;continue;}
   if(p.state!==q.state)row.questionStateChanges++;
   if(p.membership!==q.membership||signature(sort(p.memberSourceIds))!==signature(sort(q.memberSourceIds)))row.parentMembershipChanges++;
   const events=compareEvents(p.trail,q.trail);
   row.reviewEventsAdded+=events.added;row.reviewEventsAbsent+=events.absent;row.reviewStatusChanges+=events.statusChanged;
  }
  for(const k of Object.keys(totals))totals[k]+=row[k];
  topics.push({...row,connectionsAdded:[...newEdges].filter(([k,e])=>e.concepts.includes(c.concept)&&!oldEdges.has(k)).length,connectionsAbsent:[...oldEdges].filter(([k,e])=>e.concepts.includes(c.concept)&&!newEdges.has(k)).length,connectionsChanged:changedEdges.filter(([,e])=>e.concepts.includes(c.concept)).length});
 }
 // Do not publish the text or identities of disappeared topics/questions.
 // Removed topics contribute only counts of their absent memberships.
 for(const c of before.collections)if(!newTopics.has(c.concept)){
  totals.sourceMembershipsAbsent+=c.documents.length;totals.questionsAbsent+=c.questions.length;
 }
 const modes=[before.workStatus?.mode,after.workStatus?.mode];
 return {schema:"aha_research_comparison_v1",previousAt:before.exportedAt,currentAt:after.exportedAt,testData:modes.includes("injected-test"),scopeComparable:"not_established",topics:{...delta(oldTopics,newTopics),current:newTopics.size},connections:{...edgeDelta,changed:changedEdges.length,current:newEdges.size},totals,currentTopics:topics,publicationAllowed:false};
}
