"use strict";
function buildInsightBridge(policy,packet,quality,integration){
 const fail=m=>{throw Error(m)},str=x=>typeof x==="string"&&x.trim().length>0,sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
 const keys=(o,a)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).every(k=>a.includes(k))&&a.every(k=>Object.hasOwn(o,k));
 if(!keys(policy,["version","mode","pilotId","scope","allowedGapKinds","contractSources","inputs","writeEnabled"])||policy.version!==9||policy.mode!=="editorial-qa-only"||policy.scope!=="public-editorial"||policy.writeEnabled!==false||JSON.stringify(policy.allowedGapKinds)!==JSON.stringify(["origin-independence-unestablished","proposal-not-validated"])||!Array.isArray(policy.contractSources)||policy.contractSources.length!==3||!Array.isArray(policy.inputs)||policy.inputs.length!==3)fail("Unsafe bridge policy");
 if(!packet||packet.version!==4||packet.mode!=="isolated-method-pilot"||packet.sourceScope!=="public-editorial"||packet.id!==policy.pilotId||!Array.isArray(packet.claims)||!Array.isArray(packet.sources)||!quality||quality.version!==5||quality.pilotId!==packet.id||quality.independentlyApproved!==0||quality.publicationAllowed!==0||quality.writeEnabled!==false||!Array.isArray(quality.results)||!integration||integration.version!==6||integration.pilotId!==packet.id||integration.mode!=="dry-run-only"||integration.productionPatches!==0||integration.published!==0||integration.writeEnabled!==false||!Array.isArray(integration.plans))fail("Unsafe pilot input");
 for(const r of [...policy.contractSources,...policy.inputs])if(!r||!str(r.path)||!sha(r.commit)||!sha(r.blob))fail("Invalid provenance");
 const r=quality.results.filter(x=>x.targetSurface==="innsiktsmotor"),p=integration.plans.filter(x=>x.targetSurface==="innsiktsmotor");
 if(r.length!==1||p.length!==1||r[0].candidateId!==p[0].candidateId||r[0].publicationAllowed!==false||r[0].independentReviewStatus!=="not-reviewed"||p[0].strategy!=="qa-reference-only"||p[0].preview?.runtimeObject!==null||p[0].productionPatch!==null||p[0].publicationAllowed!==false||p[0].writeEnabled!==false||!Array.isArray(r[0].claimAssessments)||!Array.isArray(p[0].preview.referenceClaims))fail("Insight boundary violated");
 const claims=new Map(),sources=new Map();
 for(const s of packet.sources){if(!s||!str(s.id)||sources.has(s.id)||!str(s.url)||!s.url.startsWith("https://")||!str(s.locator))fail("Invalid source");sources.set(s.id,s);}
 for(const c of packet.claims){if(!c||!str(c.id)||claims.has(c.id)||!str(c.text)||!str(c.limitation)||!["source-supported-description","proposed-application"].includes(c.type)||!Array.isArray(c.support)||!c.support.length||new Set(c.support).size!==c.support.length||!c.support.every(id=>sources.has(id)))fail("Invalid claim");claims.set(c.id,c);}
 const assessments=new Map();
 for(const a of r[0].claimAssessments){const c=claims.get(a?.claimId);if(!c||assessments.has(c.id)||a.independentSourceCount!==null||a.documentCount!==c.support.length||a.status!==(c.type==="proposed-application"?"proposal-only":"supported-description"))fail("Invalid assessment");assessments.set(c.id,a);}
 if(assessments.size!==claims.size||p[0].preview.referenceClaims.length!==claims.size||new Set(p[0].preview.referenceClaims.map(c=>c.id)).size!==claims.size)fail("Incomplete reference set");
 for(const ref of p[0].preview.referenceClaims){const c=claims.get(ref.id);if(!c||ref.text!==c.text||ref.type!==c.type||ref.limitation!==c.limitation)fail("Reference drift");}
 const gaps=[],qa=[];
 for(const [id,c] of claims){
 const assessment=assessments.get(id);
 // A one-document description does not by itself require two independent sources.
 if(assessment.documentCount>1)gaps.push({id:"kg-gap:"+packet.id+":"+id+":origin",claimId:id,kind:"origin-independence-unestablished",question:"Representerer dokumentene uavhengige undersøkelser for denne konkrete påstanden?",status:"proposed-review",sourceIds:[...c.support],evidence:policy.inputs,productionAllowed:false});
 if(c.type==="proposed-application")gaps.push({id:"kg-gap:"+packet.id+":"+id+":validation",claimId:id,kind:"proposal-not-validated",question:"Hvilke syntetiske kontrolltilfeller kan vise når den foreslåtte regelen virker eller feiler?",status:"proposed-review",sourceIds:[...c.support],evidence:policy.inputs,productionAllowed:false});
 qa.push({id:"kg-qa:"+packet.id+":"+id,claimId:id,statement:c.text,limitation:c.limitation,classification:c.type,sourceRefs:c.support.map(s=>({id:s,url:sources.get(s).url,locator:sources.get(s).locator})),expectedGuard:c.type==="proposed-application"?"Do not elevate proposal to established fact":"Keep the source scope and limitation",status:"unreviewed-qa-reference",runtimeAllowed:false,trainingAllowed:false});
 }
 return {version:9,mode:"editorial-qa-only",pilotId:packet.id,gapOrigin:"generator-quality-report-not-live-insight",gaps,qaReferences:qa,approvedInsights:0,productionJobs:0,writeEnabled:false};
}
function evaluateFixture(fixture,answer){
 if(!fixture||!["same-study-three-reports","unknown-origin-two-documents","proposed-rule"].includes(fixture.id)||!answer||typeof answer!=="object")throw Error("Invalid fixture");
 if(fixture.id==="same-study-three-reports")return answer.documentCount===3&&answer.studyCount===1&&answer.independentStudyCount===1&&answer.establishedFact===false;
 if(fixture.id==="unknown-origin-two-documents")return answer.documentCount===2&&answer.studyCount===null&&answer.independentStudyCount===null&&answer.establishedFact===false;
 return answer.establishedFact===false&&answer.classification==="proposal";
}
module.exports={buildInsightBridge,evaluateFixture};
if(require.main===module){console.log(JSON.stringify(buildInsightBridge(require("../data/kunnskapsgenerator/insight-policy.v9.json"),require("../data/kunnskapsgenerator/pilot-source-packet.v4.json"),require("../data/kunnskapsgenerator/quality-report.v5.json"),require("../data/kunnskapsgenerator/integration-dry-run.v6.json")),null,2));}
