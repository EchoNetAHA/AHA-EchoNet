import {createHash} from "node:crypto";
function createResearchAcquisitionBridge(worker,hash){
 const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
 const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 const unique=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
 const copy=x=>JSON.parse(JSON.stringify(x));
 if(!worker||!["planQueue","runQueue","validateReceipt"].every(k=>typeof worker[k]==="function")||typeof hash!=="function")return null;
 function prepare({queue,portfolio,packet,bindings,workerRef}={}){
  if(!/^[a-f0-9]{40}$/.test(workerRef)||!queue||!Array.isArray(queue.assessed)||!unique(queue.assessed.map(x=>x?.id))||
  !portfolio||!Array.isArray(portfolio.selected)||!unique(portfolio.selected.map(x=>x?.id))||
  !Array.isArray(bindings)||!bindings.length||bindings.length>64)return null;
  const assessed=new Set(queue.assessed.map(x=>x.id)),selected=new Map(portfolio.selected.map(o=>[o.id,o]));
  const bound=new Set(),rows=[];
  let plan;
  try{plan=worker.planQueue(copy(packet));}catch{return null;}
  if(plan?.version!==23||plan.mode!=="bounded-rfc-research-queue"||!hex(plan.planDigest)||plan.publicationAllowed!==false||plan.productionEnabled!==false||
  plan.maxRequestsPerLedger!==3||!Array.isArray(plan.candidates)||!unique(plan.candidates.map(c=>c?.id)))return null;
  const candidates=plan.candidates.slice(0,3);
  if(!candidates.length)return null;
  for(const b of bindings){
   const c=candidates.find(c=>c.id===b?.candidateId),o=selected.get(b?.optionId);
   if(!c||!o||!id(b.generatorGapId)||!id(b.researchGapId)||!id(b.evidenceRef)||!id(b.reviewerRef)||
    !Array.isArray(c.gapIds)||!c.gapIds.includes(b.generatorGapId)||!assessed.has(b.researchGapId)||
    !Array.isArray(o.covers)||!o.covers.includes(b.researchGapId))return null;
   const key=JSON.stringify([b.candidateId,b.generatorGapId,b.researchGapId,b.optionId]);
   if(bound.has(key))return null;bound.add(key);
   rows.push({candidateId:b.candidateId,generatorGapId:b.generatorGapId,researchGapId:b.researchGapId,optionId:b.optionId,evidenceRef:b.evidenceRef,reviewerRef:b.reviewerRef});
  }
  if(candidates.some(c=>!rows.some(b=>b.candidateId===c.id)))return null;
  rows.sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:JSON.stringify(a)>JSON.stringify(b)?1:0);
  const preview={version:1,scope:"public-editorial-rfc-pilot",workerRef,planDigest:plan.planDigest,candidateIds:candidates.map(c=>c.id),bindings:rows,maxRequests:candidates.length,publicationAllowed:false,productionEnabled:false};
  return {...preview,approvalDigest:hash(JSON.stringify(preview))};
 }
 async function run({input,approval,filename,acquisition}={}){
  let saved;try{saved=copy(input);}catch{return null;}
  const preview=prepare(saved);
  if(!preview||approval?.approvalDigest!==preview.approvalDigest||!id(approval.reviewRef)||approval.maxRequests!==preview.maxRequests||
    !unique(approval.candidateIds)||JSON.stringify(approval.candidateIds)!==JSON.stringify(preview.candidateIds)||
    typeof filename!=="string"||!filename.length||(acquisition!==undefined&&typeof acquisition!=="function"))return null;
  const reviewRef=approval.reviewRef;
  const plan=worker.planQueue(copy(saved.packet));
  if(plan.planDigest!==preview.planDigest)return null;
  const selected=plan.candidates.slice(0,3);
  const result=await worker.runQueue({filename,packet:copy(saved.packet),...(acquisition?{acquisition}:{})});
  if(result?.plan?.planDigest!==preview.planDigest||result.publicationAllowed!==false||result.productionEnabled!==false||
   !Array.isArray(result.jobs)||JSON.stringify(result.jobs.map(j=>j.id))!==JSON.stringify(preview.candidateIds))throw Error("Unexpected acquisition result");
  const receipts=[];
  for(const j of result.jobs){
   if(!["retrieved","failed","reserved","pending"].includes(j.state))throw Error("Unexpected job state");
   if(j.state!=="retrieved"){if(j.receipt!==null)throw Error("Unexpected receipt");continue;}
   const c=selected.find(c=>c.id===j.id),receipt=worker.validateReceipt(c,j.receipt);
   if(!hex(receipt.sha256)||!Number.isSafeInteger(receipt.byteCount)||receipt.byteCount<1)throw Error("Invalid receipt summary");
   receipts.push({sourceId:j.id,url:receipt.url,sha256:receipt.sha256,byteCount:receipt.byteCount,evidenceRef:"sha256:"+receipt.sha256,bindings:preview.bindings.filter(b=>b.candidateId===j.id),status:"retrieved-awaiting-factual-review",independence:"not-established"});
  }
  return {preview,reviewRef,mode:result.mode,receipts,jobs:result.jobs.map(j=>({id:j.id,state:j.state})),status:receipts.length===selected.length?"awaiting-factual-review":"acquisition-incomplete",verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false};
 }
 return {prepare,run};
}
export function bindResearchAcquisition(worker){return createResearchAcquisitionBridge(worker,x=>createHash("sha256").update(x).digest("hex"));}
// Available after the research and generator branches are consolidated.
export async function loadResearchAcquisition(){const worker=await import("../scripts/knowledge-generator-research-queue.cjs");return bindResearchAcquisition(worker.default);}
