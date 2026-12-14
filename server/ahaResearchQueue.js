import {detectResearchGaps} from "./ahaResearchGapDetector.js";
function buildQueueFromScans(scans,assessments=[]){
 const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
 const uniq=a=>Array.isArray(a)&&new Set(a).size===a.length;
 const integer=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max;
 if(!Array.isArray(scans)||scans.length>128||!uniq(scans.map(s=>s?.batchId))||!Array.isArray(assessments)||assessments.length>20000||!uniq(assessments.map(a=>a?.gapId)))return null;
 const entries=new Map(),identities=new Map(),totals={scanned:0,gapOccurrences:0,unknownOccurrences:0,satisfiedOccurrences:0};
 for(const s of scans){
  if(!s||!id(s.batchId)||!id(s.adapter)||!id(s.sourceRef)||!s.scan||!Array.isArray(s.scan.findings)||!Array.isArray(s.scan.gaps))return null;
  totals.scanned+=s.scan.findings.length;totals.gapOccurrences+=s.scan.gaps.length;
  totals.unknownOccurrences+=s.scan.findings.filter(f=>f.status==="unknown").length;
  totals.satisfiedOccurrences+=s.scan.findings.filter(f=>f.status==="satisfied").length;
  const byId=new Map(s.scan.gaps.map(g=>[g.id,g]));
  for(const f of s.scan.findings){
   if(!id(f.gapId)||!id(f.claim)||!id(f.scope)||!Array.isArray(f.checks))return null;
   const identity=JSON.stringify([f.claim,f.scope]);
   if(identities.has(identity)&&identities.get(identity)!==f.gapId)return null;
   identities.set(identity,f.gapId);
   let e=entries.get(f.gapId);
   if(!e){e={id:f.gapId,claim:f.claim,scope:f.scope,questions:new Set(),products:new Set(),observations:[],reasons:[],checks:new Map(),conflicts:[]};entries.set(f.gapId,e);}
   if(e.claim!==f.claim||e.scope!==f.scope)return null;
   const origin={batchId:s.batchId,adapter:s.adapter,sourceRef:s.sourceRef};
   e.observations.push({...origin,status:f.status,checks:f.checks});
   for(const c of f.checks){
    const k=JSON.stringify([c.policyRef,c.ruleId]);
    const old=e.checks.get(k);
    if(old&&((old==="gap"&&c.status==="satisfied")||(old==="satisfied"&&c.status==="gap")))e.conflicts.push({kind:"inconsistent-inspection",policyRef:c.policyRef,ruleId:c.ruleId});
    if(c.status!=="unknown")e.checks.set(k,c.status);
   }
   const g=byId.get(f.gapId);
   if(g){e.questions.add(g.question);for(const p of g.products)e.products.add(p);for(const c of g.reasons)e.reasons.push({...origin,...c});}
  }
 }
 const candidates=[];
 for(const e of entries.values()){
  if(!e.reasons.length)continue;
  if(e.questions.size!==1)e.conflicts.push({kind:"question-disagreement"});
  if(e.products.size>32)e.conflicts.push({kind:"product-capacity"});
  candidates.push({id:e.id,claim:e.claim,scope:e.scope,question:[...e.questions].sort()[0],questions:[...e.questions].sort(),products:[...e.products].sort(),reasons:e.reasons,observations:e.observations,conflicts:e.conflicts});
 }
 const known=new Set(candidates.map(c=>c.id)),meta=new Map();
 for(const a of assessments){
  if(!a||!known.has(a.gapId)||!id(a.evidenceRef)||!id(a.reviewerRef)||
   !integer(a.consequence,4)||!integer(a.knowledgeValue,4)||!integer(a.sourceReadiness,4)||
   !a.resources||!["cost","time","effort"].every(k=>integer(a.resources[k],1e9)))return null;
  meta.set(a.gapId,{consequence:a.consequence,knowledgeValue:a.knowledgeValue,sourceReadiness:a.sourceReadiness,resources:{cost:a.resources.cost,time:a.resources.time,effort:a.resources.effort},evidenceRef:a.evidenceRef,reviewerRef:a.reviewerRef});
 }
 const assessed=[],unassessed=[],conflicted=[];
 for(const c of candidates){
  const row={...c,assessment:meta.get(c.id)??null};
  if(c.conflicts.length)conflicted.push(row);
  else if(row.assessment)assessed.push(row);
  else unassessed.push(row);
 }
 const byIdentity=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
 assessed.sort((a,b)=>b.assessment.consequence-a.assessment.consequence||b.assessment.knowledgeValue-a.assessment.knowledgeValue||
 b.products.length-a.products.length||b.assessment.sourceReadiness-a.assessment.sourceReadiness||
 a.assessment.resources.cost-b.assessment.resources.cost||a.assessment.resources.time-b.assessment.resources.time||
 a.assessment.resources.effort-b.assessment.resources.effort||byIdentity(a,b));
 unassessed.sort(byIdentity);conflicted.sort(byIdentity);
 return {assessed,unassessed,conflicted,counts:{...totals,uniqueCandidates:candidates.length,duplicateOccurrences:totals.gapOccurrences-candidates.length,assessed:assessed.length,unassessed:unassessed.length,conflicted:conflicted.length},
 policy:"consequence-value-product-count-source-readiness-cost-time-effort",publication:"review-required"};
}
export function buildResearchQueue(batches,asOf,assessments=[]){
 if(!Array.isArray(batches)||batches.length>128)return null;
 const scans=[];
 for(const b of batches){if(!b)return null;const scan=detectResearchGaps(b.items,asOf);if(!scan)return null;scans.push({batchId:b.batchId,adapter:b.adapter,sourceRef:b.sourceRef,scan});}
 return buildQueueFromScans(scans,assessments);
}
export async function stageQueue(queue,approvedIds,register){
 if(!queue||!Array.isArray(queue.assessed)||!Array.isArray(queue.unassessed)||!Array.isArray(queue.conflicted)||
 !Array.isArray(approvedIds)||approvedIds.length>1000||new Set(approvedIds).size!==approvedIds.length||typeof register?.registerGap!=="function")return null;
 const candidates=[...queue.assessed,...queue.unassessed];
 if(approvedIds.some(id=>!candidates.some(c=>c.id===id)))return null;
 const results=[];
 for(const c of candidates){
  if(!approvedIds.includes(c.id))continue;
  try{
   const out=await register.registerGap({id:c.id,claim:c.claim,scope:c.scope,question:c.question,products:c.products});
   results.push({id:c.id,status:out?.status??"invalid-result"});
   if(["busy","capacity","invalid-result"].includes(out?.status??"invalid-result"))break;
  }catch{results.push({id:c.id,status:"storage-error"});break;}
 }
 return {results,notStaged:[...candidates,...queue.conflicted].filter(c=>!results.some(r=>r.id===c.id&&["registered","existing"].includes(r.status))).map(c=>c.id),publication:"review-required"};
}
