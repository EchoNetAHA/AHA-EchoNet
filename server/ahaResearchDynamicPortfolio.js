import {planResearchPortfolio} from "./ahaResearchPortfolio.js";
function createDynamicResearchPlanner(plan){
 const keys=["cost","time","effort"],id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x,qty=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9,vec=x=>x&&keys.every(k=>qty(x[k])),unique=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
 const zero=()=>Object.fromEntries(keys.map(k=>[k,0])),sum=(a,b)=>Object.fromEntries(keys.map(k=>[k,a[k]+b[k]])),sub=(a,b)=>Object.fromEntries(keys.map(k=>[k,a[k]-b[k]])),fits=(a,b)=>keys.every(k=>a[k]<=b[k]),pick=x=>Object.fromEntries(keys.map(k=>[k,x[k]])),cmp=(a,b)=>a<b?-1:a>b?1:0;
 function replay(budgets,events){
  if(!vec(budgets)||!Array.isArray(events)||events.length>2000||!unique(events.map(e=>e?.id)))return null;
  let spent=zero(),reserved=zero();const runs=new Map(),used=new Set();
  for(const e of events){
   if(!id(e.runId)||!id(e.reviewRef))return null;
   if(e.action==="start"){
    const o=e.option;
    if(runs.has(e.runId)||!o||!id(o.id)||used.has(o.id)||!id(o.evidenceRef)||!id(o.reviewerRef)||!vec(o.resources)||!unique(o.covers)||!o.covers.length||o.covers.length>64||!fits(o.resources,sub(sub(budgets,spent),reserved)))return null;
    used.add(o.id);
    const run={runId:e.runId,optionId:o.id,covers:[...o.covers].sort(cmp),reserved:pick(o.resources),evidenceRef:o.evidenceRef,reviewerRef:o.reviewerRef,startEvent:e.id,startReviewRef:e.reviewRef,status:"running"};
    runs.set(e.runId,run);reserved=sum(reserved,run.reserved);
   }else if(["complete","failed","cancel-confirmed"].includes(e.action)){
    const run=runs.get(e.runId);
    if(!run||run.status!=="running"||!vec(e.consumed)||!fits(e.consumed,run.reserved)||!id(e.outcomeRef))return null;
    reserved=sub(reserved,run.reserved);spent=sum(spent,e.consumed);
    Object.assign(run,{status:e.action,consumed:pick(e.consumed),outcomeRef:e.outcomeRef,endEvent:e.id,endReviewRef:e.reviewRef});
   }else return null;
  }
  return {spent,reserved,available:sub(sub(budgets,spent),reserved),runs:[...runs.values()],eventIds:events.map(e=>e.id)};
 }
 function replan({queue,investigations,budgets,units,events=[],previousSelectedIds=[]}={}){
  const ledger=replay(budgets,events);
  if(!ledger||!queue||!Array.isArray(queue.assessed)||!unique(queue.assessed.map(x=>x?.id))||
   !Array.isArray(investigations)||investigations.length>16||!unique(investigations.map(i=>i?.id))||!unique(previousSelectedIds)||previousSelectedIds.length>16||
   !units||!keys.every(k=>id(units[k])))return null;
  // Validate all supplied options against the original assessed queue before trimming coverage.
  const assessed=new Set(queue.assessed.map(x=>x.id));
  if(investigations.some(i=>!vec(i.resources)||!id(i.evidenceRef)||!id(i.reviewerRef)||!unique(i.covers)||!i.covers.length||i.covers.length>64||i.covers.some(g=>!assessed.has(g))))return null;
  const used=new Set(ledger.runs.map(r=>r.optionId)),active=ledger.runs.filter(r=>r.status==="running"),activeCoverage=new Set(active.flatMap(r=>r.covers)),deferred=[],excluded=[],options=[];
  // Active options remain reserved even if their targets leave the latest queue.
  for(const o of investigations){
   if(used.has(o.id)){excluded.push({id:o.id,reason:"previously-started-use-new-option-id-for-retry"});continue;}
   const covers=o.covers.filter(g=>!activeCoverage.has(g));
   if(!covers.length){excluded.push({id:o.id,reason:"all-targets-already-in-progress"});continue;}
   options.push({...o,covers});
  }
  for(const t of queue.assessed)if(activeCoverage.has(t.id))deferred.push(t.id);
  const next=plan({...queue,assessed:queue.assessed.filter(t=>!activeCoverage.has(t.id))},options,ledger.available,units);
  if(!next)return null;
  const selected=next.selected.map(o=>({...o,originalCoverage:[...investigations.find(i=>i.id===o.id).covers].sort(cmp)})),selectedIds=new Set(selected.map(o=>o.id)),activeIds=new Set(active.map(r=>r.optionId));
  const prior=new Set(previousSelectedIds);
  return {ledger,activeOptionIds:[...activeIds].sort(cmp),deferredGapIds:deferred.sort(cmp),excluded,plan:{...next,selected},
   changes:{added:selected.filter(o=>!prior.has(o.id)).map(o=>o.id),retained:selected.filter(o=>prior.has(o.id)).map(o=>o.id),removed:previousSelectedIds.filter(i=>!selectedIds.has(i)&&!activeIds.has(i)).sort(cmp),startedSincePrevious:previousSelectedIds.filter(i=>activeIds.has(i)).sort(cmp)},
   policy:"defer-in-progress-targets-optimize-residual-queue",publication:"review-required"};
 }
 return {replay,replan};
}
const planner=createDynamicResearchPlanner(planResearchPortfolio);
export const replayResearchBudget=planner.replay;
export const replanResearchPortfolio=planner.replan;
