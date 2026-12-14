"use strict";
const {buildCandidates}=require("../scripts/knowledge-generator-candidates.cjs");
const registry=require("../data/kunnskapsgenerator/registry.v1.json"),packet=require("../data/kunnskapsgenerator/pilot-source-packet.v4.json"),output=require("../data/kunnskapsgenerator/pilot-candidates.v4.json");
const runTests=function runTests(){
 let n=0;const ok=v=>{if(!v)throw Error("Assertion "+(n+1));n++},clone=x=>JSON.parse(JSON.stringify(x)),reject=mut=>{const p=clone(packet);mut(p);let b=false;try{buildCandidates(registry,p)}catch{b=true}ok(b)};
 const o=buildCandidates(registry,packet);
 ok(o.candidateCount===3);ok(o.uniqueClaims===3&&o.registeredSources===2);ok(o.approvedCount===0&&o.productionJobsStarted===0&&!o.writeEnabled);ok(o.candidates.every(c=>!c.publicationAllowed&&!c.writeEnabled&&c.independentReviewStatus==="not-reviewed"));ok(o.candidates.every(c=>c.sourceIndependenceStatus==="not-established"));ok(o.candidates.every(c=>c.content.every(x=>x.support.every(id=>c.sources.some(s=>s.id===id)))));ok(o.candidates.find(c=>c.targetSurface==="akademi-skrivekunst").exercise.answerIndex===0);ok(JSON.stringify(o)===JSON.stringify(output));ok(o.candidates.some(c=>c.content.some(x=>x.type==="proposed-application")));
 reject(p=>p.mode="production");reject(p=>p.retrievalMode="autonomous");reject(p=>p.sourceScope="private");reject(p=>p.sources[0].url="file:///secret");reject(p=>p.sources[0].locator="");reject(p=>p.sources.push(p.sources[0]));reject(p=>p.claims[0].support=["not-found"]);reject(p=>p.claims[0].support=[]);reject(p=>p.claims[0].limitation="");reject(p=>p.claims[2].type="verified-fact");reject(p=>p.targets.push(p.targets[0]));reject(p=>p.targets[0].id="hg-place");reject(p=>p.targets[0].claimIds=["missing"]);reject(p=>p.targets[1].exercise.answerIndex=4);reject(p=>p.targets[1].exercise.claimId="missing");return n;
};
console.log("Knowledge generator V4: "+runTests()+" checks passed");
