"use strict";
const roles=Object.freeze({
  "fagverk": "fagverk",
  "hg-knowledge": "sted",
  "hg-stories": "sted",
  "leksikon": "leksikon",
  "akademi-skrivekunst": "akademi",
  "regjeringsbibliotek": "research",
  "klisjebibliotek": "quality",
  "sprakbibliotek": "leksikon",
  "atlas-dikotomi": "atlas"
});
function createWorkerState(queue,work){
 if(!queue||queue.version!==3||queue.mode!=="review-only"||queue.writeEnabled!==false||queue.productionJobs!==0||!Array.isArray(queue.tasks)||!work||work.version!=="3.1"||work.productionJobs!==0||!Array.isArray(work.tasks))throw Error("Unsafe queue");
 const ids=new Set(),audits=new Map(work.tasks.map(t=>[t.id,t]));
 if(audits.size!==work.tasks.length||audits.size!==queue.tasks.length)throw Error("Incomplete audit");
 const jobs=queue.tasks.map(t=>{
 const a=audits.get(t.id),role=roles[t.surfaceId];
 if(!a||!role||ids.has(t.id)||a.surfaceId!==t.surfaceId||a.productionAllowed!==false||t.productionAllowed!==false||t.executionStatus!=="blocked"||!Array.isArray(t.dependencies)||!Array.isArray(t.blockers)||!t.evidence||typeof t.evidence.path!=="string"||t.evidence.repository!==t.ownerRepository||!Number.isInteger(t.priorityTier))throw Error("Invalid job");
 ids.add(t.id);
 return {id:t.id,role,priority:t.priorityTier,resource:t.ownerRepository+":"+t.evidence.path,evidence:{...t.evidence},dependencies:[...t.dependencies],productionBlockers:[...new Set([...t.blockers,"dry-run-only"])],workStatus:a.workStatus,productionAllowed:false,status:"pending",attempt:0,lease:null,receipt:null};
 });
 const map=new Map(jobs.map(j=>[j.id,j]));
 function visit(id,trail){if(trail.has(id)||!map.has(id))throw Error("Invalid dependency graph");for(const d of map.get(id).dependencies)visit(d,new Set([...trail,id]));}
 for(const j of jobs)visit(j.id,new Set());
 return {version:7,mode:"simulation-only",revision:0,lastTime:0,maxParallel:3,writeEnabled:false,productionJobs:0,jobs};
}
function transition(state,command){
 const fail=m=>{throw Error(m)},str=x=>typeof x==="string"&&x.trim().length>0,integer=x=>Number.isSafeInteger(x)&&x>=0;
 if(!state||state.version!==7||state.mode!=="simulation-only"||state.writeEnabled!==false||state.productionJobs!==0||!integer(state.revision)||!integer(state.lastTime)||state.maxParallel!==3||!Array.isArray(state.jobs)||!command||command.expectedRevision!==state.revision||!integer(command.now)||command.now<state.lastTime)fail("Invalid state, stale revision or time");
 const s=JSON.parse(JSON.stringify(state));const now=command.now;const active=j=>j.status==="leased"&&j.lease&&j.lease.until>now;
 const ids=new Set();for(const j of s.jobs){if(!j||!str(j.id)||ids.has(j.id)||j.productionAllowed!==false||!Object.values(roles).includes(j.role)||!str(j.resource)||!integer(j.attempt)||!Array.isArray(j.dependencies)||!["pending","leased","simulated"].includes(j.status))fail("Unsafe job state");ids.add(j.id);if(j.status==="leased"&&(!j.lease||!str(j.lease.worker)||!integer(j.lease.until)||j.lease.token!==j.id+"#"+j.attempt))fail("Invalid lease");if(j.status!=="leased"&&j.lease!==null)fail("Unexpected lease");}
 const leases=s.jobs.filter(active);if(leases.length>s.maxParallel||new Set(leases.map(j=>j.resource)).size!==leases.length||new Set(leases.map(j=>j.lease.worker)).size!==leases.length)fail("Conflicting live leases");
 for(const j of s.jobs)if(j.status==="leased"&&!active(j)){j.status="pending";j.lease=null;}
 let result=null;
 if(command.type==="claim"){
  if(!str(command.worker)||!Object.values(roles).includes(command.role)||!integer(command.ttl)||command.ttl<1||command.ttl>300||!Number.isSafeInteger(now+command.ttl))fail("Invalid worker or ttl");
  const live=s.jobs.filter(active);
  if(live.some(j=>j.lease.worker===command.worker))fail("Worker already leased");
  const locked=new Set(live.map(j=>j.resource));
  if(live.length<s.maxParallel){
   const eligible=s.jobs.filter(j=>j.status==="pending"&&j.role===command.role&&!locked.has(j.resource)&&j.dependencies.every(d=>s.jobs.some(x=>x.id===d&&x.status==="simulated"))).sort((a,b)=>a.priority-b.priority||(a.id<b.id?-1:a.id>b.id?1:0));
   const j=eligible[0];if(j){if(!Number.isSafeInteger(j.attempt+1))fail("Attempt overflow");j.attempt++;j.status="leased";j.lease={worker:command.worker,token:j.id+"#"+j.attempt,until:now+command.ttl};result={jobId:j.id,...j.lease};}
  }
 }else if(["renew","finish","release"].includes(command.type)){
  const j=s.jobs.find(x=>x.id===command.jobId);
  if(!j||!active(j)||j.lease.worker!==command.worker||j.lease.token!==command.token)fail("Stale or foreign lease");
  if(command.type==="renew"){if(!integer(command.ttl)||command.ttl<1||command.ttl>300||!Number.isSafeInteger(now+command.ttl)||now+command.ttl<=j.lease.until)fail("Invalid renewal");j.lease.until=now+command.ttl;result={jobId:j.id,...j.lease};}
  else if(command.type==="release"){j.status="pending";j.lease=null;result={jobId:j.id,status:"pending"};}
  else {if(command.outcome!=="simulation-complete")fail("No production completion accepted");j.status="simulated";j.receipt={worker:command.worker,token:command.token,at:now,outcome:command.outcome};j.lease=null;result={jobId:j.id,status:"simulated"};}
 }else if(command.type!=="expire")fail("Unknown command");
 s.lastTime=now;s.revision++;return {state:s,result};
}
function simulate(initial){
 let state=initial;const events=[];
 const apply=(c)=>{const r=transition(state,{...c,expectedRevision:state.revision});state=r.state;events.push({type:c.type,now:c.now,result:r.result,active:state.jobs.filter(j=>j.status==="leased").length});return r.result;};
 const a=apply({type:"claim",worker:"fagverk-1",role:"fagverk",now:1,ttl:20});
 const b=apply({type:"claim",worker:"sted-1",role:"sted",now:1,ttl:20});
 const c=apply({type:"claim",worker:"leksikon-1",role:"leksikon",now:1,ttl:20});
 apply({type:"claim",worker:"atlas-1",role:"atlas",now:1,ttl:20});
 for(const x of [a,b,c])apply({type:"finish",worker:x.worker,jobId:x.jobId,token:x.token,now:2,outcome:"simulation-complete"});
 let t=3;
 for(const role of ["sted","akademi","research","quality","leksikon","atlas","quality"]){
 const x=apply({type:"claim",worker:role+"-2",role,now:t,ttl:20});if(!x)throw Error("Simulation did not find expected job");apply({type:"finish",worker:x.worker,jobId:x.jobId,token:x.token,now:t+1,outcome:"simulation-complete"});t+=2;
 }
 return {version:7,mode:"simulation-only",events,peakConcurrent:Math.max(...events.map(e=>e.active)),simulatedJobs:state.jobs.filter(j=>j.status==="simulated").length,productionJobs:0,finalState:state};
}
module.exports={createWorkerState,transition,simulate};
if(require.main===module){console.log(JSON.stringify(simulate(createWorkerState(require("../data/kunnskapsgenerator/queue.v3.json"),require("../data/kunnskapsgenerator/work-report.v3.1.json"))),null,2));}
