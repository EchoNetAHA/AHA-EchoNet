"use strict";
function buildCandidates(registry,p){
 const fail=m=>{throw Error(m)},str=x=>typeof x==="string"&&x.trim().length>0,arr=x=>Array.isArray(x)&&x.length>0;
 if(!registry||registry.mode!=="inventory-only"||registry.policy?.writeEnabled!==false||!Array.isArray(registry.surfaces)||!p||p.version!==4||p.mode!=="isolated-method-pilot"||p.requestedBy!=="assistant-selected-demonstration"||p.sourceScope!=="public-editorial"||p.retrievalMode!=="manual-web-retrieval"||!str(p.id)||!str(p.topic)||!str(p.question)||!str(p.observedAt)||!arr(p.sources)||!arr(p.claims)||!arr(p.targets))fail("Invalid pilot contract");
 const sources=new Map(),claims=new Map(),targets=new Set(),registered=new Set(registry.surfaces.map(s=>s.id));
 for(const s of p.sources){if(!s||!str(s.id)||sources.has(s.id)||!str(s.url)||!/^https:\/\/[^/\s]+\/\S+$/.test(s.url)||!str(s.publisher)||!str(s.title)||!str(s.revision)||!str(s.locator)||!str(s.originGroup)||!str(s.evidenceSummary)||s.retrievalStatus!=="relevant-section-inspected")fail("Invalid source record");sources.set(s.id,s);}
 for(const c of p.claims){if(!c||!str(c.id)||claims.has(c.id)||!["source-supported-description","proposed-application"].includes(c.type)||!str(c.text)||!str(c.limitation)||!arr(c.support)||new Set(c.support).size!==c.support.length||!c.support.every(id=>sources.has(id)))fail("Invalid claim record");claims.set(c.id,c);}
 const formats={"fagverk":"method-article-draft","akademi-skrivekunst":"learning-card-draft","innsiktsmotor":"premise-draft"};
 const candidates=[];
 for(const t of p.targets){
 if(!t||!registered.has(t.id)||targets.has(t.id)||!Object.hasOwn(formats,t.id)||formats[t.id]!==t.format||!str(t.title)||!arr(t.claimIds)||new Set(t.claimIds).size!==t.claimIds.length||!t.claimIds.every(id=>claims.has(id)))fail("Invalid target");
 targets.add(t.id);
 const selected=t.claimIds.map(id=>claims.get(id)),sourceIds=[...new Set(selected.flatMap(c=>c.support))].sort();
 let exercise=null;
 if(t.id==="akademi-skrivekunst"){const e=t.exercise;if(!e||!str(e.question)||!Array.isArray(e.options)||e.options.length!==4||!e.options.every(str)||new Set(e.options).size!==4||!Number.isInteger(e.answerIndex)||e.answerIndex<0||e.answerIndex>=4||!str(e.explanation)||!t.claimIds.includes(e.claimId))fail("Invalid exercise");exercise={...e};}
 else if(t.exercise!==undefined)fail("Unexpected exercise");
 candidates.push({id:p.id+":"+t.id,targetSurface:t.id,format:t.format,title:t.title,content:selected.map(c=>({...c})),sources:sourceIds.map(id=>({...sources.get(id)})),exercise,status:"editorial-candidate",independentReviewStatus:"not-reviewed",duplicateCheckStatus:"not-performed",sourceIndependenceStatus:"not-established",publicationAllowed:false,writeEnabled:false});
 }
 return {version:4,pilotId:p.id,mode:p.mode,retrievalMode:p.retrievalMode,candidateCount:candidates.length,uniqueClaims:claims.size,registeredSources:sources.size,approvedCount:0,productionJobsStarted:0,writeEnabled:false,candidates};
}
module.exports={buildCandidates};
if(require.main===module){console.log(JSON.stringify(buildCandidates(require("../data/kunnskapsgenerator/registry.v1.json"),require("../data/kunnskapsgenerator/pilot-source-packet.v4.json")),null,2));}
