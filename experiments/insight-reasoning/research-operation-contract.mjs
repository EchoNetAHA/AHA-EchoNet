// Strict numeric-only status projection. No archive paths, tokens or excerpts.
const int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const date=n=>n===null||int(n,8e15);
const states=["ready","paused","review_required","finished","in_progress_or_interrupted"];
function summary(s){
 if(s===null)return null;
 if(!s||!["ready","paused","blocked","in_progress_or_interrupted","uncertain"].includes(s.cycleStatus))throw Error("invalid_cycle_status");
 if(s.cycleStatus==="uncertain")return {cycleStatus:"uncertain"};
 if(!["processed","completed","held","pending"].every(k=>int(s[k],32)))throw Error("invalid_counts");
 let budget=null;
 if(s.budget!==null){
  const b=s.budget;
  if(!b||!["limit","charged","reserved","available"].every(k=>int(b[k],120))||b.limit<1||b.charged+b.reserved+b.available!==b.limit)throw Error("invalid_budget");
  budget={limit:b.limit,charged:b.charged,reserved:b.reserved,available:b.available};
 }
 return {cycleStatus:s.cycleStatus,processed:s.processed,completed:s.completed,held:s.held,pending:s.pending,budget};
}
export function parseResearchOperation(x){
 if(!x||x.schema!=="aha_research_operation_v1"||x.publicationAllowed!==false||!states.includes(x.status)||!int(x.observedAt,8e15)||!int(x.intervalMinutes,1440)||x.intervalMinutes<5||!int(x.rounds,1000000)||!date(x.nextDue)||!date(x.lastStart)||!Array.isArray(x.history)||x.history.length>12)throw Error("invalid_operation");
 const history=x.history.map(h=>{
  if(!h||!int(h.round,x.rounds)||h.round<1||!int(h.started,8e15)||!["ready","finished","review_required"].includes(h.state))throw Error("invalid_history");
  return {round:h.round,started:h.started,state:h.state,result:summary(h.result)};
 });
 if(new Set(history.map(h=>h.round)).size!==history.length)throw Error("duplicate_round");
 return {schema:x.schema,status:x.status,observedAt:x.observedAt,intervalMinutes:x.intervalMinutes,rounds:x.rounds,nextDue:x.nextDue,lastStart:x.lastStart,lastResult:summary(x.lastResult),history:history.sort((a,b)=>b.round-a.round),publicationAllowed:false};
}
