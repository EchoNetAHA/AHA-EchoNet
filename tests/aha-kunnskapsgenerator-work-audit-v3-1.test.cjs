"use strict";
const {reconcileWork}=require("../scripts/knowledge-generator-work-audit.cjs");
const registry=require("../data/kunnskapsgenerator/registry.v1.json"),queue=require("../data/kunnskapsgenerator/queue.v3.json"),audit=require("../data/kunnskapsgenerator/work-audit.v3.1.json"),report=require("../data/kunnskapsgenerator/work-report.v3.1.json");
const runTests=function runTests(){
 let n=0;const ok=v=>{if(!v)throw Error("Assertion "+(n+1));n++},clone=x=>JSON.parse(JSON.stringify(x)),reject=mut=>{const a=clone(audit);mut(a);let b=false;try{reconcileWork(registry,queue,a)}catch{b=true}ok(b)};
 const r=reconcileWork(registry,queue,audit);ok(r.checkedSurfaces===9);ok(r.overlapSurfaces===4);ok(r.overlapTasks===5);ok(r.unknownTasks===5);ok(r.productionJobs===0&&r.tasks.every(t=>t.executionStatus==="blocked"&&!t.productionAllowed));ok(JSON.stringify(r)===JSON.stringify(report));ok(JSON.stringify(reconcileWork(registry,queue,{...audit,checks:[...audit.checks].reverse()}))===JSON.stringify(r));
 reject(a=>a.exhaustive=true);reject(a=>a.checks.push(a.checks[0]));reject(a=>a.checks[0].references[0].head="main");reject(a=>a.checks[0].references[0].repository="wrong/repo");reject(a=>a.checks[0].references[0].path="unrelated.json");reject(a=>a.checks[0].references=[]);reject(a=>a.checks[0].status="no-overlap-observed");reject(a=>a.checks[2].sourceObservation.blob="unknown");return n;
};
console.log("Knowledge generator V3.1: "+runTests()+" checks passed");
