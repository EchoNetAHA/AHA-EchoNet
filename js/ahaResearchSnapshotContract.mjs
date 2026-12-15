// Browser-safe, bounded read-only interchange. Not an authenticated live status.
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/u.test(x);
const text=(x,n)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=8_640_000_000_000_000;
const states=["proposed","queued","collecting","review"];
const outcomes=["supports","qualifies","contradicts","unrelated","insufficient"];
const fail=()=>{throw Error("invalid_research_snapshot");};
const rfc=x=>typeof x==="string"&&/^rfc[1-9][0-9]{0,4}$/u.test(x);
const docId=x=>typeof x==="string"&&x.startsWith("kg-v32:")&&rfc(x.slice(7));
export function validateResearchSnapshot(input){
 if(input?.schema!=="aha_research_view_export_v1"||!time(input.exportedAt)||input.live!==false||input.publicationAllowed!==false||!Array.isArray(input.collections)||input.collections.length>64)fail();
 let questions=0,events=0;const concepts=new Set();
 const collections=input.collections.map(c=>{
  if(!text(c?.concept,100)||concepts.has(c.concept)||!Array.isArray(c.documents)||c.documents.length>64||!Array.isArray(c.questions)||c.questions.length>128)fail();
  concepts.add(c.concept);const ids=new Set();
  const documents=c.documents.map(d=>{
   if(!docId(d?.id)||ids.has(d.id)||!text(d.title,200)||d.url!=="https://www.rfc-editor.org/rfc/"+d.id.slice(7)+".txt")fail();
   ids.add(d.id);return {id:d.id,title:d.title,url:d.url};
  });
  const qids=new Set();
  const qs=c.questions.map(q=>{
   if(!hex(q?.id)||qids.has(q.id)||!text(q.question,3000)||!states.includes(q.state)||!["all_parent_sources","partial_parent_sources"].includes(q.membership)||!Array.isArray(q.memberSourceIds)||q.memberSourceIds.length<1||q.memberSourceIds.length>8||new Set(q.memberSourceIds).size!==q.memberSourceIds.length||q.memberSourceIds.some(id=>!ids.has(id))||!Array.isArray(q.trail)||q.trail.length>512)fail();
   qids.add(q.id);questions++;events+=q.trail.length;
   const eids=new Set();
   const trail=q.trail.map(e=>{
    if(!hex(e?.id)||eids.has(e.id)||!rfc(e.sourceId)||!time(e.at)||!["assess","withdraw"].includes(e.action)||!(e.action==="withdraw"?e.disposition===null:outcomes.includes(e.disposition))||!["current","withdrawn"].includes(e.assessmentStatus))fail();
    eids.add(e.id);return {id:e.id,sourceId:e.sourceId,at:e.at,action:e.action,disposition:e.disposition,assessmentStatus:e.assessmentStatus};
   });
   return {id:q.id,question:q.question,state:q.state,membership:q.membership,memberSourceIds:[...q.memberSourceIds],trail,truthStatus:"not_established"};
  });
  return {concept:c.concept,documents,questions:qs};
 });
 if(questions>512||events>2048)fail();
 const workStatus=input.workStatus===undefined?undefined:validateResearchWorkStatus(input.workStatus,input.exportedAt);
 const networkHistory=input.networkHistory===undefined?undefined:validateNetworkHistory(input.networkHistory,input.exportedAt);
 if(networkHistory){
  const latest=networkHistory.observations.at(-1);
  if(!workStatus||networkHistory.mode!==workStatus.mode||latest.at!==workStatus.observedAt||latest.counts.topics!==collections.length||latest.counts.sources!==collections.reduce((n,c)=>n+c.documents.length,0)||latest.counts.questions!==questions||latest.counts.reviewEvents!==events)fail();
 }
 return {schema:input.schema,exportedAt:input.exportedAt,live:false,publicationAllowed:false,collections,...(workStatus===undefined?{}:{workStatus}),...(networkHistory===undefined?{}:{networkHistory})};
}

const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=1_000_000;
const phases=["review_hypothesis","review_evidence","generator_collection","check_generator_progress","resume_curation","review_source_pair","review_graph_investigation","resume_graph_investigation","investigate_graph_signal","open_source_pair"];
function counts(x,keys){
 if(!x||keys.some(k=>!count(x[k])))fail();
 return Object.fromEntries(keys.map(k=>[k,x[k]]));
}
// Inventory as observed, not proof of host health or actual scholarly progress.
export function validateResearchWorkStatus(s,exportedAt){
 if(s?.schema!=="aha_research_work_view_v1"||!time(s.observedAt)||s.observedAt>exportedAt||exportedAt-s.observedAt>45*60_000||!["public-read-only-continuation","injected-test"].includes(s.mode)||!["ordinary","approved_targeted_only"].includes(s.acquisitionMode)||!["completed","not_reported"].includes(s.localDiscovery)||!count(s.approvedSources)||s.automaticModelCalls!==0||s.publicationAllowed!==false)fail();
 const firstLevel=counts(s.firstLevel,["retrieved","pending","reserved","failed"]);
 if(s.approvedSources>firstLevel.retrieved)fail();
 const continuation=s.continuation;
 if(!continuation||typeof continuation!=="object"||Array.isArray(continuation)||Object.keys(continuation).some(k=>!phases.includes(k)||!count(continuation[k]))||Object.values(continuation).reduce((a,b)=>a+b,0)>6||s.localDiscovery==="not_reported"&&Object.keys(continuation).length)fail();
 const work=counts(s.work,["sourceReviewProposals","targetedAcquisitionProposals","hypothesisReassessments","unmatchedResearch","deferredResearch","approvedMappings","staleMappings","approvedPendingSources","operatorReviewSources","currentReviews","queuedResearch"]);
 let graph;
 if(s.graph?.status==="waiting_for_complete_first_level"){
  graph={status:s.graph.status};
 }else if(s.graph?.status==="graph_review_inventory_ready"){
  if(firstLevel.pending||firstLevel.reserved||firstLevel.failed)fail();
  graph={status:s.graph.status,...counts(s.graph,["retrieved","pending","reserved","failed","reviewItems"])};
  graph.scientificReviewQueue=counts(s.graph.scientificReviewQueue,["assessed","unassessed","conflicted"]);
  if(Object.values(graph.scientificReviewQueue).reduce((a,b)=>a+b,0)!==graph.reviewItems)fail();
  if(s.graph.scientificPlanning!==undefined){
   if(s.graph.scientificPlanning.executionVerified!==false)fail();
   graph.scientificPlanning={...counts(s.graph.scientificPlanning,["currentAssessments","staleAssessments","selected","active"]),executionVerified:false};
  }
 }else fail();
 return {schema:s.schema,observedAt:s.observedAt,mode:s.mode,acquisitionMode:s.acquisitionMode,localDiscovery:s.localDiscovery,approvedSources:s.approvedSources,firstLevel,continuation:Object.fromEntries(phases.filter(k=>Object.hasOwn(continuation,k)).map(k=>[k,continuation[k]])),work,graph,automaticModelCalls:0,publicationAllowed:false};
}


const historyKeys=["topics","sources","questions","edges","edgeSets","questionStates","parentSets","reviewEvents","reviewStates"];
const historyLimits={topics:64,sources:4096,questions:512,edges:2016,edgeSets:2016,questionStates:512,parentSets:512,reviewEvents:2048,reviewStates:2048};
// A bounded aggregate observation series, not an authenticated event ledger.
export function validateNetworkHistory(h,exportedAt){
 if(h?.schema!=="aha_network_history_view_v1"||!["public-read-only-continuation","injected-test"].includes(h.mode)||h.publicationAllowed!==false||!time(exportedAt)||!Array.isArray(h.observations)||h.observations.length<1||h.observations.length>64)fail();
 let previous=null;
 const observations=h.observations.map(o=>{
  if(!time(o?.at)||o.at>exportedAt||previous&&o.at<=previous.at||typeof o.baselineReset!=="boolean")fail();
  const c=counts(o.counts,historyKeys);
  if(historyKeys.some(k=>c[k]>historyLimits[k])||c.edges!==c.edgeSets||c.questions!==c.questionStates||c.questions!==c.parentSets||c.reviewEvents!==c.reviewStates||c.edges>c.topics*(c.topics-1)/2)fail();
  let changes=null;
  if(o.baselineReset){if(o.changes!==null)fail();}
  else{
   if(!o.changes)fail();
   changes=Object.fromEntries(historyKeys.map(k=>{
    const d=counts(o.changes[k],["added","absent"]);
    if(d.added>c[k]||d.absent>historyLimits[k]||previous&&(d.absent>previous.counts[k]||previous.counts[k]+d.added-d.absent!==c[k]))fail();
    return [k,d];
   }));
  }
  const row={at:o.at,baselineReset:o.baselineReset,counts:c,changes};
  previous=row;return row;
 });
 return {schema:h.schema,mode:h.mode,observations,publicationAllowed:false};
}
