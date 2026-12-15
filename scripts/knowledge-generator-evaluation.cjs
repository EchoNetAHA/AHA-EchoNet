"use strict";
const {createHash}=require("node:crypto");
const {validatePacket}=require("./knowledge-generator-review-entry.cjs");
const {prepare}=require("./knowledge-generator-model-rehearsal.cjs");
const {envelope}=require("./knowledge-generator-model-worker.cjs");
const dossier=require("../data/kunnskapsgenerator/model-dossier.v13.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const text=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
function buildEvaluation(packet,result){
 const p=validatePacket(packet),e=prepare(p.report),execution=result?.execution;
 if(result?.version!==17||result.stage!=="candidate-awaiting-independent-review"||result.independentReview!=="not-reviewed"||result.publicationAllowed!==false||result.productionEnabled!==false||result.evidenceDigest!==p.evidenceDigest||result.dossierDigest!==p.dossierDigest||!equal(result.evidence,e.evidence)||execution?.modelCalls!==1||!text(execution.model,100)||!text(execution.budgetId,96)||!(execution.providerResponseId===null||text(execution.providerResponseId,256)))throw Error("Model result does not match review packet");
 const original=envelope(dossier,result.draft?.content,"provider-response");
 if(!equal(original,result.draft))throw Error("Model draft envelope mismatch");
 return buildContentEvaluation(p,original.content,result);
}
function buildContentEvaluation(packet,content,result){
 const p=validatePacket(packet),e=prepare(p.report);
 const sourceById=new Map(e.evidence.map(s=>[s.id,s])),premiseById=new Map(dossier.premises.map(s=>[s.id,s]));
 const items=[];
 function add(key,content,premiseIds){
  const premises=premiseIds.map(id=>premiseById.get(id));
  const sources=[...new Set(premises.flatMap(x=>x.sourceIds))].map(id=>sourceById.get(id));
  items.push({key,itemDigest:hash({key,content,premiseIds}),content,premiseIds,premises,sources,status:"pending-review"});
 }
 add("title",content.title,[]);
 for(const field of ["article","terms","quiz","limitations"])content[field].forEach((item,i)=>add(field+":"+i,item,field==="limitations"?[]:item.premiseIds));
 const evaluationDigest=hash({reviewPacketDigest:p.reviewPacketDigest,resultDigest:hash(result),items});
 return {version:19,mode:"editorial-evaluation-queue",evaluationDigest,reviewPacketDigest:p.reviewPacketDigest,resultDigest:hash(result),items,reviewedItems:0,independentApprovals:0,publicationAllowed:false,writeEnabled:false,productionEnabled:false};
}
function assessEvaluation(packet,result,review){
 return assessContentEvaluation(packet,buildEvaluation(packet,result),review);
}
function assessContentEvaluation(packet,q,review){
 const p=validatePacket(packet);
 if(review?.version!==19||review.evaluationDigest!==q.evaluationDigest||!text(review.reviewerId,96)||review.method!=="editorial-attestation-not-independently-authenticated"||!Array.isArray(review.checks)||review.checks.length!==q.items.length)throw Error("Complete bound review required");
 const sourceText=new Map(p.sources.map(s=>[s.id,s.text])),checks=new Map();
 for(const c of review.checks){
  const item=q.items.find(i=>i.key===c?.key);
  if(!item||checks.has(c.key)||c.itemDigest!==item.itemDigest||!["supported-for-draft","needs-revision","unsupported"].includes(c.status)||!text(c.reason,1500)||!Array.isArray(c.evidence)||c.evidence.length>12)throw Error("Invalid review item");
  const evidence=c.evidence.map(a=>{
   if(!a||!item.sources.some(s=>s.id===a.sourceId)||!text(a.locator,200)||!text(a.quote,600)||a.quote.trim().length<20||!sourceText.get(a.sourceId)?.includes(a.quote)||!Array.isArray(a.premiseIds)||!a.premiseIds.length||new Set(a.premiseIds).size!==a.premiseIds.length||!a.premiseIds.every(id=>item.premises.some(m=>m.id===id&&m.sourceIds.includes(a.sourceId))))throw Error("Unverified evidence excerpt or premise mapping");
   return {sourceId:a.sourceId,locator:a.locator,quote:a.quote,premiseIds:[...a.premiseIds]};
  });
  if(c.status==="supported-for-draft"&&!item.premiseIds.every(id=>evidence.some(a=>a.premiseIds.includes(id))))throw Error("Missing premise evidence");
  checks.set(c.key,{key:c.key,itemDigest:c.itemDigest,status:c.status,reason:c.reason,evidence});
 }
 const assessed=q.items.map(i=>({...i,...checks.get(i.key)})),gaps=[],qaReferences=[];
 for(const i of assessed){
  if(i.status!=="supported-for-draft")gaps.push({id:"kg-v19:"+i.itemDigest+":revision",itemKey:i.key,kind:i.status==="unsupported"?"source-support-missing":"revision-required",question:i.reason,sourceIds:i.sources.map(s=>s.id),status:"proposed-review",productionAllowed:false});
  for(const premise of i.premises){
   if(premise.classification==="method-application")gaps.push({id:"kg-v19:"+i.itemDigest+":"+premise.id+":validation",itemKey:i.key,kind:"proposal-not-validated",question:"Hvilke kontroller kan avgrense eller falsifisere denne foreslåtte anvendelsen?",sourceIds:premise.sourceIds,status:"proposed-review",productionAllowed:false});
  }
  if(i.premiseIds.length)qaReferences.push({id:"kg-v19:"+i.itemDigest+":qa",itemKey:i.key,content:i.content,premiseIds:i.premiseIds,sourceRefs:i.sources.map(s=>({id:s.id,url:s.url,locator:s.locator,sha256:s.sha256})),editorialStatus:i.status,independentSourceCount:null,status:"unreviewed-qa-reference",runtimeAllowed:false,trainingAllowed:false});
 }
 const summary={supported:assessed.filter(i=>i.status==="supported-for-draft").length,needsRevision:assessed.filter(i=>i.status==="needs-revision").length,unsupported:assessed.filter(i=>i.status==="unsupported").length};
 return {version:19,mode:"editorial-qa-only",evaluationDigest:q.evaluationDigest,reviewPacketDigest:p.reviewPacketDigest,resultDigest:q.resultDigest,reviewerId:review.reviewerId,reviewedItems:assessed.length,summary,items:assessed,insightBridge:{mode:"editorial-qa-only",gapOrigin:"model-draft-editorial-review-not-live-insight",gaps,qaReferences,approvedInsights:0,productionJobs:0,writeEnabled:false},independentApprovals:0,publicationAllowed:false,writeEnabled:false,productionEnabled:false,blockers:["independent-semantic-review-required","fresh-target-duplicate-check-required","owner-approval-required","target-ci-required"]};
}
module.exports={buildEvaluation,assessEvaluation,buildContentEvaluation,assessContentEvaluation};
