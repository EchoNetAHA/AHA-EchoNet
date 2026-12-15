"use strict";
const {createWorkerState,transition,simulate}=require("../scripts/knowledge-generator-workers.cjs");
const queue=require("../data/kunnskapsgenerator/queue.v3.json"),work=require("../data/kunnskapsgenerator/work-report.v3.1.json"),report=require("../data/kunnskapsgenerator/worker-simulation.v7.json"),initial=createWorkerState(queue,work);
function tests(){
 let n=0;const ok=x=>{if(!x)throw Error("Assertion "+(n+1));n++},reject=f=>{let b=false;try{f()}catch{b=true}ok(b)},clone=x=>JSON.parse(JSON.stringify(x));
 const claim=(s,worker,role,now=1,ttl=10)=>transition(s,{type:"claim",worker,role,now,ttl,expectedRevision:s.revision});
 const end=(s,l,now=2)=>transition(s,{type:"finish",worker:l.worker,jobId:l.jobId,token:l.token,now,outcome:"simulation-complete",expectedRevision:s.revision});
 ok(initial.jobs.length===10);ok(new Set(initial.jobs.map(j=>j.role)).size===7);ok(initial.jobs.every(j=>!j.productionAllowed&&j.productionBlockers.length));ok(report.simulatedJobs===10&&report.peakConcurrent===3&&report.productionJobs===0);ok(JSON.stringify(simulate(initial))===JSON.stringify(report));
 let a=claim(initial,"a","quality");ok(a.result.jobId==="kg-review:klisjebibliotek:source-review");let b=claim(a.state,"b","quality");ok(b.result===null);let c=end(b.state,a.result);let d=claim(c.state,"b","quality",3);ok(d.result.jobId==="kg-review:klisjebibliotek:draft-review");
 reject(()=>end(d.state,a.result,4));reject(()=>claim(d.state,"b","quality",4));reject(()=>transition(d.state,{type:"expire",expectedRevision:0,now:4}));reject(()=>transition(d.state,{type:"expire",expectedRevision:d.state.revision,now:0}));
 a=claim(initial,"a","fagverk",1,2);b=claim(a.state,"b","fagverk",3,5);ok(b.result.token!==a.result.token);reject(()=>end(b.state,a.result,4));ok(end(b.state,b.result,4).state.jobs.find(j=>j.id===b.result.jobId).status==="simulated");
 const r=transition(b.state,{type:"renew",expectedRevision:b.state.revision,now:4,ttl:20,...{worker:b.result.worker,jobId:b.result.jobId,token:b.result.token}});ok(r.result.until===24);
 const released=transition(r.state,{type:"release",expectedRevision:r.state.revision,now:5,worker:r.result.worker,jobId:r.result.jobId,token:r.result.token});ok(released.state.jobs.find(j=>j.id===r.result.jobId).status==="pending");
 reject(()=>transition(b.state,{type:"finish",expectedRevision:b.state.revision,now:4,worker:b.result.worker,jobId:b.result.jobId,token:b.result.token,outcome:"published"}));
 const bad=clone(queue);bad.tasks[0].productionAllowed=true;reject(()=>createWorkerState(bad,work));
 const cyc=clone(queue);cyc.tasks[0].dependencies=[cyc.tasks[0].id];reject(()=>createWorkerState(cyc,work));
 const missing=clone(work);missing.tasks.pop();reject(()=>createWorkerState(queue,missing));
 const conflict=clone(initial);conflict.jobs.find(j=>j.role==="sted").resource=conflict.jobs.find(j=>j.role==="fagverk").resource;const x=claim(conflict,"a","fagverk"),y=claim(x.state,"b","sted");ok(y.result.jobId!==conflict.jobs.find(j=>j.role==="sted").id);
 ok(initial.revision===0&&initial.jobs.every(j=>j.status==="pending"));return n;
}
console.log("Knowledge generator V7: "+tests()+" checks passed");
