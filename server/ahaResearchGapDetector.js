import {createHash} from "node:crypto";

// Explicit requirements and inspection snapshots only; no inference from absent metadata.
function createGapDetector(makeId){
 const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
 const text=x=>typeof x==="string"&&x.trim().length>0&&x.length<=4000;
 const unique=(a,max=128)=>Array.isArray(a)&&a.length<=max&&a.every(id)&&new Set(a).size===a.length;
 const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 const kinds=["source-evidence","coverage","question","consistency","cross-domain-link","freshness","insight-review"];
 function evaluate(rule,asOf){
  if(!rule||!id(rule.id)||!kinds.includes(rule.kind)||!id(rule.policyRef))return null;
  const v=rule.observed;
  // Unknown is an explicit metadata state, not evidence of missing knowledge.
  if(v===null)return {status:"unknown",detail:"inspection-data-unavailable"};
  if(!v||!id(v.snapshotRef))return null;
  const result=(status,detail,missing=[])=>({status,detail,missing,snapshotRef:v.snapshotRef});
  switch(rule.kind){
   case "source-evidence":{
    if(!Number.isInteger(rule.minimum)||rule.minimum<1||rule.minimum>128||!unique(v.verifiedRefs)||typeof v.complete!=="boolean")return null;
    if(v.verifiedRefs.length>=rule.minimum)return result("satisfied","minimum-verified-reference-count");
    return result(v.complete?"gap":"unknown",v.complete?"insufficient-verified-references":"reference-inventory-incomplete");
   }
   case "coverage":
   case "cross-domain-link":{
    if(!unique(rule.required)||!rule.required.length||!unique(v.present)||typeof v.complete!=="boolean")return null;
    const missing=rule.required.filter(x=>!v.present.includes(x)).sort();
    return result(!missing.length?"satisfied":v.complete?"gap":"unknown",!missing.length?"requirements-met":v.complete?"required-elements-absent":"inventory-incomplete",v.complete?missing:[]);
   }
   case "question":{
    if(!["answered","unanswered","partial","unassessed"].includes(v.state))return null;
    return result(v.state==="answered"?"satisfied":v.state==="unassessed"?"unknown":"gap",v.state);
   }
   case "consistency":{
    if(!["consistent","conflicting","unassessed"].includes(v.state)||!unique(v.evidenceRefs)||(v.state==="conflicting"&&v.evidenceRefs.length<2))return null;
    return result(v.state==="consistent"?"satisfied":v.state==="unassessed"?"unknown":"gap",v.state);
   }
   case "freshness":{
    if(!date(rule.reviewDue)||!["reviewed","not-reviewed","unassessed"].includes(v.state)||
       (v.state==="reviewed"?(!date(v.reviewedOn)||v.reviewedOn>asOf):v.reviewedOn!==undefined))return null;
    if(asOf<rule.reviewDue||v.state==="reviewed"&&v.reviewedOn>=rule.reviewDue)return result("satisfied","review-not-due");
    return result(v.state==="unassessed"?"unknown":"gap",v.state==="unassessed"?"review-history-unavailable":"review-due");
   }
   case "insight-review":{
    if(!["approved","pending","rejected","unassessed"].includes(v.state))return null;
    return result(v.state==="approved"?"satisfied":v.state==="unassessed"?"unknown":"gap",v.state);
   }
  }
 }
 function detect(items,asOf){
  if(!date(asOf)||!Array.isArray(items)||items.length>1000||
    items.some(x=>!x||!id(x.claim)||!id(x.scope)||!text(x.question)||!unique(x.products,32)||!x.products.length||
    !Array.isArray(x.rules)||!x.rules.length||x.rules.length>64||x.rules.some(r=>!r||!id(r.id))||new Set(x.rules.map(r=>r.id)).size!==x.rules.length)||
    new Set(items.map(x=>JSON.stringify([x.claim,x.scope]))).size!==items.length)return null;
  const findings=[],gaps=[];
  for(const item of items){
   const checks=[];
   for(const rule of item.rules){
    const out=evaluate(rule,asOf);
    if(!out)return null;
    checks.push({ruleId:rule.id,kind:rule.kind,policyRef:rule.policyRef,...out});
   }
   const confirmed=checks.filter(c=>c.status==="gap"),unknown=checks.filter(c=>c.status==="unknown");
   const gapId=makeId(item.claim,item.scope);
   findings.push({claim:item.claim,scope:item.scope,gapId,checks,status:confirmed.length?"gap":unknown.length?"unknown":"satisfied"});
   if(confirmed.length)gaps.push({id:gapId,claim:item.claim,scope:item.scope,question:item.question,products:[...item.products].sort(),reasons:confirmed,unknown});
  }
  return {asOf,findings,gaps,counts:{items:items.length,gaps:gaps.length,unknownItems:findings.filter(f=>f.checks.some(c=>c.status==="unknown")).length,
   satisfiedItems:findings.filter(f=>f.status==="satisfied").length},publication:"review-required"};
 }
 async function stage(register,items,asOf,approvedIds=[]){
  if(!register||typeof register.registerGap!=="function"||!unique(approvedIds,1000))return null;
  const scan=detect(items,asOf);
  if(!scan||approvedIds.some(x=>!scan.gaps.some(g=>g.id===x)))return null;
  const results=[];
  for(const g of scan.gaps){
   if(!approvedIds.includes(g.id))continue;
   const {id,claim,scope,question,products}=g;
   try{const out=await register.registerGap({id,claim,scope,question,products});results.push({id,status:out?.status??"invalid-result"});}
   catch{results.push({id,status:"storage-error"});break;}
  }
  return {scan,results,pending:scan.gaps.filter(g=>!results.some(x=>x.id===g.id&&["registered","existing"].includes(x.status))).map(g=>g.id)};
 }
 return {detect,stage};
}
const detector=createGapDetector((claim,scope)=>"gap-"+createHash("sha256").update(JSON.stringify([claim,scope])).digest("hex"));
export const detectResearchGaps=detector.detect;
export const stageResearchGaps=detector.stage;
