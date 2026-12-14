"use strict";
const {createHash}=require("node:crypto");
const {recordHistory}=require("./knowledge-generator-premise-history.cjs");
const currency=require("../data/kunnskapsgenerator/source-currency.v26.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=(x,n)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
function currencyFor(id,sha256){
 const c=currency.documents.find(d=>d.id===id&&d.sha256===sha256);
 return c?{...c,observedAt:currency.observedAt,method:currency.mode,independent:false}:{id,sha256,status:"currency-unverified",allowedScope:"none",updatedBy:[],references:[],limitation:"No matching source-version currency observation."};
}
function revisionAgenda(args){
 const history=recordHistory(args),items=history.activePremises.map(p=>{
  const observations=history.events.filter(e=>e.payload.kind==="source-observations").flatMap(e=>e.payload.observations.filter(o=>o.premiseId===p.id).map(o=>({sourceId:o.sourceId,sourceSha256:o.sourceSha256,excerptCount:o.excerpts.length,observationKey:e.eventKey,currency:currencyFor(o.sourceId,o.sourceSha256)})));
  const proposals=history.proposedRevisions.filter(r=>r.premiseId===p.id).map(r=>({...r,proposalId:hash(r),currency:currencyFor(r.sourceId,r.sourceSha256)}));
  const relations=[...new Set(proposals.map(r=>r.relation))].sort();
  const conflicts=relations.includes("contradicts")&&(relations.includes("supports")||relations.includes("qualifies"));
  return {premiseId:p.id,baseline:p,observations,proposals,relations,conflictingRelations:conflicts,status:!proposals.length?"awaiting-semantic-source-review":conflicts?"conflicting-evidence-needs-resolution":"awaiting-revision-decision",activeChanged:false};
 });
 const agenda={version:26,mode:"premise-revision-agenda",baselineDigest:history.baselineDigest,historyHead:history.headDigest,currencyDigest:hash(currency),items,acceptedRevisions:0,independentApprovals:0,publicationAllowed:false,productionEnabled:false};
 return {...agenda,agendaDigest:hash(agenda)};
}
function previewRevision(args,decision){
 const a=revisionAgenda(args);
 if(decision?.version!==26||decision.agendaDigest!==a.agendaDigest||decision.method!=="editorial-decision-not-independently-authenticated"||!str(decision.reviewerId,96)||!Array.isArray(decision.items)||decision.items.length!==a.items.length)throw Error("Complete current revision decision required");
 const seen=new Set(),working=[];
 for(const item of a.items){
  const choices=decision.items.filter(d=>d?.premiseId===item.premiseId),d=choices[0];
  if(choices.length!==1||seen.has(d.premiseId)||!["retain","defer","propose-replacement","propose-suspension"].includes(d.action)||!str(d.reason,1500)||!Array.isArray(d.dispositions)||d.dispositions.length!==item.proposals.length)throw Error("Invalid premise decision");
  seen.add(d.premiseId);
  const dispositions=new Map();
  for(const x of d.dispositions){
   const p=item.proposals.find(y=>y.proposalId===x?.proposalId);
   if(!p||dispositions.has(x.proposalId)||!["considered","not-used","unresolved"].includes(x.status)||!str(x.reason,1500))throw Error("Invalid proposal disposition");
   dispositions.set(x.proposalId,x);
  }
  let replacement=null;
  if(d.action==="propose-replacement"){
   if(!item.proposals.length||[...dispositions.values()].some(x=>x.status==="unresolved")||!str(d.replacementText,1000)||!str(d.limitation,1000)||!Array.isArray(d.evidence)||!d.evidence.length||new Set(d.evidence.map(e=>e.proposalId)).size!==d.evidence.length)throw Error("Replacement requires resolved review and bounded evidence");
   const evidence=d.evidence.map(e=>{
    const p=item.proposals.find(x=>x.proposalId===e.proposalId);
    if(!p||dispositions.get(p.proposalId)?.status!=="considered"||p.currency.allowedScope==="none"||e.scope!==p.currency.allowedScope||!str(e.scopeLimitation,1000))throw Error("Source currency or scope not cleared");
    return {proposalId:p.proposalId,sourceId:p.sourceId,sourceSha256:p.sourceSha256,relation:p.relation,excerptDigests:p.excerptDigests,scope:e.scope,scopeLimitation:e.scopeLimitation,currencyLimitation:p.currency.limitation};
   });
   replacement={text:d.replacementText,limitation:d.limitation,evidence,status:"proposed-not-active"};
  }else if(d.replacementText!==undefined||d.evidence!==undefined||d.limitation!==undefined)throw Error("Unexpected replacement fields");
  if(d.action==="propose-suspension"&&!item.proposals.some(p=>p.relation==="contradicts"&&dispositions.get(p.proposalId)?.status==="considered"))throw Error("Suspension needs considered contradictory evidence");
  working.push({premiseId:item.premiseId,action:d.action,reason:d.reason,dispositions:[...dispositions.values()],replacement,baseline:item.baseline,activeChanged:false});
 }
 return {version:26,mode:"revision-decision-preview-only",agendaDigest:a.agendaDigest,decisionDigest:hash({agendaDigest:a.agendaDigest,reviewerId:decision.reviewerId,working}),working,activePremises:a.items.map(i=>i.baseline),acceptedRevisions:0,independentApprovals:0,publicationAllowed:false,productionEnabled:false,blockers:["independent-semantic-review-required","fresh-currency-and-errata-check-required","active-premise-update-not-enabled"]};
}
module.exports={currencyFor,revisionAgenda,previewRevision};
if(require.main===module){
 try{const fs=require("node:fs");if(![5,6,7].includes(process.argv.length))throw Error("Usage: node scripts/knowledge-generator-premise-revision.cjs PACKET QUEUE ABSOLUTE_LEDGER [REVIEW [DECISION]]");
 const load=f=>{const s=fs.statSync(f);if(!s.isFile()||s.size<1||s.size>8*1024*1024)throw Error("Invalid input size");return JSON.parse(fs.readFileSync(f,"utf8"));};
 const [packet,queue,filename,review,decision]=process.argv.slice(2),args={packet:load(packet),queue:load(queue),filename,...(review?{review:load(review)}:{})};
 console.log(JSON.stringify(decision?previewRevision(args,load(decision)):revisionAgenda(args),null,2));
 }catch(e){console.error("Premise revision stopped: "+e.message);process.exitCode=1;}
}
