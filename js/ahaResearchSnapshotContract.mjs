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
 return {schema:input.schema,exportedAt:input.exportedAt,live:false,publicationAllowed:false,collections};
}
