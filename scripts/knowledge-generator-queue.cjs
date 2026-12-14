"use strict";
// Pure review planner; no network, storage or production writes.
const policy=Object.freeze({
  "registry-reconciliation": {
    "tier": 1,
    "reason": "Resolve registry identity before new content"
  },
  "manifest-path-reconciliation": {
    "tier": 1,
    "reason": "Resolve source reference before production"
  },
  "manifest-reconciliation": {
    "tier": 1,
    "reason": "Resolve manifest reference before production"
  },
  "existing-review-queue": {
    "tier": 1,
    "reason": "Reuse existing review work rather than duplicate"
  },
  "import-snapshot-review": {
    "tier": 2,
    "reason": "Establish current content before planning"
  },
  "historical-plan-reconciliation": {
    "tier": 2,
    "reason": "Check newer results before commissioning work"
  },
  "declared-registry-count-shortfall": {
    "tier": 2,
    "reason": "Reconcile declared target against existing work"
  },
  "candidate-review": {
    "tier": 3,
    "reason": "Review existing candidates before expansion"
  },
  "source-status-review": {
    "tier": 3,
    "reason": "Review missing recorded source status"
  },
  "editorial-status-review": {
    "tier": 4,
    "reason": "Review editorial quality after source and registry checks"
  }
});
function planQueue(registry,snapshot,previous=null,workChecks=[]){
 const fail=m=>{throw Error(m)},str=x=>typeof x==="string"&&x.trim().length>0,hex=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
 if(!registry||registry.mode!=="inventory-only"||registry.policy?.writeEnabled!==false||!Array.isArray(registry.surfaces)||!snapshot||!Array.isArray(snapshot.observations)||!Array.isArray(workChecks))fail("Invalid inputs");
 const surfaces=new Map(registry.surfaces.map(s=>[s.id,s]));if(surfaces.size!==registry.surfaces.length)fail("Duplicate surface");
 const prev=new Map();if(previous){if(previous.version!==3||previous.mode!=="review-only"||previous.writeEnabled!==false||!Array.isArray(previous.tasks))fail("Unsafe previous queue");for(const t of previous.tasks){if(!t||!str(t.id)||prev.has(t.id)||t.taskType!=="review"||t.productionAllowed!==false||!Array.isArray(t.history)||!t.evidence||!hex(t.evidence.commit)||!hex(t.evidence.blob))fail("Invalid previous task");prev.set(t.id,t);}}
 const checks=new Map();for(const c of workChecks){if(!c||!surfaces.has(c.surfaceId)||checks.has(c.surfaceId)||!["overlap-found","no-overlap-observed","unknown"].includes(c.status)||!str(c.checkedAt)||!str(c.reference))fail("Invalid work check");checks.set(c.surfaceId,c);}
 const tasks=[],seen=new Map(),observed=new Set();
 const evidenceKey=e=>[e.repository,e.path,e.commit,e.blob].join("|");
 for(const o of snapshot.observations){
  if(!o||!surfaces.has(o.surfaceId)||observed.has(o.surfaceId)||o.status!=="inventory-observed"||o.writeEnabled!==false||o.coverage!==null||!Array.isArray(o.findings))fail("Unsafe observation");
  observed.add(o.surfaceId);const s=surfaces.get(o.surfaceId);
  for(const f of o.findings){
   if(!f||!str(f.id)||!f.id.startsWith(o.surfaceId+":")||!Object.hasOwn(policy,f.kind)||!str(f.detail)||f.disposition!=="review-required")fail("Invalid finding");
   const e=f.provenance;if(!e||e.repository!==s.ownerRepository||!str(e.path)||!hex(e.commit)||!hex(e.blob)||!o.provenance||evidenceKey(e)!==evidenceKey(o.provenance))fail("Invalid finding provenance");
   const id="kg-review:"+f.id,signature=JSON.stringify([f.kind,f.detail,evidenceKey(e)]);
   if(seen.has(id)){if(seen.get(id)!==signature)fail("Conflicting finding identity");continue;}seen.set(id,signature);
   const old=prev.get(id);const same=old&&evidenceKey(old.evidence)===evidenceKey(e)&&old.detail===f.detail&&old.kind===f.kind;
   const history=old?[...old.history]:[];
   if(old&&!same)history.push({evidence:old.evidence,detail:old.detail,kind:old.kind,reviewStatus:old.reviewStatus,...(old.reviewDecision?{reviewDecision:old.reviewDecision}:{})});
   const check=checks.get(o.surfaceId)??null;
   const reviewStatus=same?old.reviewStatus:"pending-review";
   if(!["pending-review","reviewed","dismissed"].includes(reviewStatus))fail("Invalid review status");
   tasks.push({id,surfaceId:o.surfaceId,ownerRepository:s.ownerRepository,kind:f.kind,detail:f.detail,taskType:"review",priorityTier:policy[f.kind].tier,priorityReason:policy[f.kind].reason,evidence:e,history,reviewStatus,...(same&&old.reviewDecision?{reviewDecision:old.reviewDecision}:{}),observationStatus:"observed",workCheck:check,dependencies:[],executionStatus:"blocked",blockers:["manual-review-only",...(check?.status==="overlap-found"?["existing-work-overlap"]:["current-work-reconciliation-required"])],productionAllowed:false});
  }
 }
 for(const old of prev.values())if(!seen.has(old.id))tasks.push({...old,observationStatus:observed.has(old.surfaceId)?"not-reobserved":"surface-not-reobserved",executionStatus:"blocked",blockers:["revalidation-required"],productionAllowed:false});
 // Dependencies only within a surface, and only from a specific upstream source-review task.
 const ids=new Set(tasks.map(t=>t.id));
 for(const t of tasks){if(t.kind==="editorial-status-review"){const dep="kg-review:"+t.surfaceId+":source-review";if(ids.has(dep))t.dependencies=[dep];}}
 tasks.sort((a,b)=>a.priorityTier-b.priorityTier||(a.id<b.id?-1:a.id>b.id?1:0));
 return {version:3,mode:"review-only",writeEnabled:false,productionJobs:0,sourceInventoryVersion:snapshot.version,summary:{total:tasks.length,observed:tasks.filter(t=>t.observationStatus==="observed").length,blocked:tasks.length,withDependencies:tasks.filter(t=>t.dependencies.length).length,byTier:Object.fromEntries([1,2,3,4].map(n=>[n,tasks.filter(t=>t.priorityTier===n).length]))},tasks};
}
function recordReview(queue,taskId,decision){
 if(!queue||queue.version!==3||queue.mode!=="review-only"||queue.writeEnabled!==false||!Array.isArray(queue.tasks)||!decision||!["reviewed","dismissed"].includes(decision.status)||typeof decision.reviewer!=="string"||!decision.reviewer.trim()||typeof decision.reason!=="string"||!decision.reason.trim()||typeof decision.reference!=="string"||!decision.reference.trim())throw Error("Explicit review evidence required");
 const task=queue.tasks.find(t=>t.id===taskId);
 if(!task||task.observationStatus!=="observed"||task.reviewStatus!=="pending-review"||decision.commit!==task.evidence.commit||decision.blob!==task.evidence.blob||task.dependencies.some(id=>!queue.tasks.some(t=>t.id===id&&t.reviewStatus==="reviewed"&&t.observationStatus==="observed")))throw Error("Task not reviewable at this revision");
 return {...queue,tasks:queue.tasks.map(t=>t.id===taskId?{...t,reviewStatus:decision.status,reviewDecision:{...decision},executionStatus:"blocked",productionAllowed:false}:t)};
}
module.exports={policy,planQueue,recordReview};
if(require.main===module){const registry=require("../data/kunnskapsgenerator/registry.v1.json");const snapshot=require("../data/kunnskapsgenerator/inventory.v2.2.json");console.log(JSON.stringify(planQueue(registry,snapshot),null,2));}
