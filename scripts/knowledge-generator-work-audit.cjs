"use strict";
function reconcileWork(registry,queue,audit){
 const fail=m=>{throw Error(m)},str=x=>typeof x==="string"&&x.trim().length>0,sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
 if(!registry||!Array.isArray(registry.surfaces)||!queue||queue.version!==3||queue.mode!=="review-only"||queue.writeEnabled!==false||!Array.isArray(queue.tasks)||!audit||audit.version!=="3.1"||audit.exhaustive!==false||!str(audit.checkedAt)||!Array.isArray(audit.checks))fail("Invalid audit");
 const surfaces=new Map(registry.surfaces.map(s=>[s.id,s])),active=new Set(queue.tasks.map(t=>t.surfaceId)),seen=new Map();
 for(const c of audit.checks){
  if(!c||!active.has(c.surfaceId)||seen.has(c.surfaceId)||!["overlap-found","unknown"].includes(c.status)||!str(c.note)||!Array.isArray(c.references))fail("Invalid check");
  const repo=surfaces.get(c.surfaceId)?.ownerRepository;
  if(!repo)fail("Unknown owner");
  for(const r of c.references){if(!r||r.repository!==repo||!Number.isSafeInteger(r.number)||r.number<=0||!sha(r.head)||!["same-file","related-work"].includes(r.match)||(r.match==="same-file"&&!str(r.path))||(r.match==="related-work"&&r.path!==null))fail("Invalid reference");}
  if(c.status==="overlap-found"&&!c.references.some(r=>r.match==="same-file"&&queue.tasks.some(t=>t.surfaceId===c.surfaceId&&t.evidence.path===r.path)))fail("Same-file evidence required");
  if(c.sourceObservation&&(!sha(c.sourceObservation.commit)||!sha(c.sourceObservation.blob)||!str(c.sourceObservation.path)))fail("Invalid source observation");
  seen.set(c.surfaceId,c);
 }
 const tasks=queue.tasks.map(t=>{if(t.productionAllowed!==false)fail("Unsafe task");const check=seen.get(t.surfaceId)??null;return {id:t.id,surfaceId:t.surfaceId,priorityTier:t.priorityTier,workStatus:check?.status??"unknown",references:check?.references??[],executionStatus:"blocked",productionAllowed:false};});
 return {version:"3.1",mode:"review-only",exhaustive:false,checkedSurfaces:seen.size,overlapSurfaces:[...seen.values()].filter(c=>c.status==="overlap-found").length,overlapTasks:tasks.filter(t=>t.workStatus==="overlap-found").length,unknownTasks:tasks.filter(t=>t.workStatus==="unknown").length,productionJobs:0,tasks};
}
module.exports={reconcileWork};
if(require.main===module){console.log(JSON.stringify(reconcileWork(require("../data/kunnskapsgenerator/registry.v1.json"),require("../data/kunnskapsgenerator/queue.v3.json"),require("../data/kunnskapsgenerator/work-audit.v3.1.json")),null,2));}
