"use strict";
const {createHash}=require("node:crypto");
const {TextDecoder}=require("node:util");
const {planQueue,validateReceipt}=require("./knowledge-generator-research-queue.cjs");
const {discoverSources}=require("./knowledge-generator-source-discovery.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const validText=(x,n)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const cuePatterns={rfc8493:/\b(?:hash(?:es|ing)?|checksum(?:s)?|digest(?:s)?|integrity|authentic(?:ation|ity)|signature(?:s)?|collision(?:s)?|security|sha-?\d+|md5)\b/gi,rfc8785:/\b(?:json|canonical(?:ization)?|serializ(?:ation|e)|unicode|number(?:s)?|sorting|signature(?:s)?|hash(?:es|ing)?|interoperability)\b/gi};
function passages(text,sourceIds){
 const lines=text.split(/\r?\n/),matches=[];
 for(let i=0;i<lines.length;i++){
  const quote=lines.slice(i,Math.min(i+3,lines.length)).join("\n");
  if(quote.trim().length<35||quote.length>650)continue;
  const hits=new Set();
  for(const id of sourceIds){const pattern=cuePatterns[id];if(pattern)for(const m of quote.matchAll(pattern))hits.add(m[0].toLowerCase());}
  if(hits.size)matches.push({startLine:i+1,endLine:Math.min(i+3,lines.length),quote,signals:[...hits].sort()});
 }
 matches.sort((a,b)=>b.signals.length-a.signals.length||a.startLine-b.startLine);
 const selected=[];
 for(const x of matches){if(selected.some(y=>x.startLine<=y.endLine&&y.startLine<=x.endLine))continue;selected.push(x);if(selected.length===6)break;}
 return selected.map(x=>({...x,excerptDigest:hash(x)}));
}
function buildSourceReview(packet,queue,options={}){
 const plan=planQueue(packet,options),d=discoverSources(packet,options),selected=plan.candidates.slice(0,plan.maxRequestsPerLedger);
 if(queue?.version!==23||!["live-rfc-source-inspection","injected-test"].includes(queue.mode)||!equal(queue.plan,plan)||queue.modelCalls!==0||queue.independentApprovals!==0||queue.publicationAllowed!==false||queue.productionEnabled!==false||queue.selectedJobs!==selected.length||queue.retrieved!==selected.length||queue.failed!==0||queue.reserved!==0||queue.deferred!==plan.candidates.length-selected.length||!Array.isArray(queue.jobs)||queue.jobs.length!==selected.length)throw Error("Complete bound source queue required");
 const items=[],documents=[];
 selected.forEach((c,i)=>{
  const j=queue.jobs[i];
  if(j?.id!==c.id||j.priority!==c.priority||j.state!=="retrieved")throw Error("Source job mismatch");
  const receipt=validateReceipt(c,j.receipt);
  const text=new TextDecoder("utf-8",{fatal:true}).decode(Buffer.from(receipt.bytesBase64,"base64"));
  documents.push({id:c.id,url:c.url,sha256:receipt.sha256,byteCount:receipt.byteCount,identityStatus:"rfc-number-marker-observed",currency:"not-assessed",securitySuitability:"not-assessed",independence:"not-established"});
  for(const id of c.gapIds){
   const g=d.gaps.find(x=>x.id===id);if(!g)throw Error("Unknown gap");
   const excerpts=passages(text,g.sourceIds),item={sourceId:c.id,sourceSha256:receipt.sha256,gapId:g.id,question:g.question,originalSourceIds:g.sourceIds,excerpts,status:"awaiting-semantic-review"};
   items.push({...item,itemDigest:hash(item)});
  }
 });
 const q={version:24,mode:"source-review-queue",sourceQueueMode:queue.mode,planDigest:plan.planDigest,reviewPacketDigest:plan.reviewPacketDigest,documents,items,reviewedItems:0,acceptedNewPremises:0,independentApprovals:0,modelCalls:0,publicationAllowed:false,writeEnabled:false,productionEnabled:false};
 return {...q,reviewDigest:hash(q)};
}
function assessSourceReview(packet,queue,review,options={}){
 const q=buildSourceReview(packet,queue,options);
 if(review?.version!==24||review.reviewDigest!==q.reviewDigest||review.method!=="editorial-attestation-not-independently-authenticated"||!validText(review.reviewerId,96)||!Array.isArray(review.checks)||review.checks.length!==q.items.length)throw Error("Complete bound source review required");
 const checks=new Map();
 for(const c of review.checks){
  const i=q.items.find(x=>x.itemDigest===c?.itemDigest);
  if(!i||checks.has(c.itemDigest)||!["supports","qualifies","contradicts","unrelated","insufficient"].includes(c.status)||!validText(c.reason,1500)||!validText(c.limitation,1000)||!Array.isArray(c.excerptDigests)||new Set(c.excerptDigests).size!==c.excerptDigests.length||!c.excerptDigests.every(h=>i.excerpts.some(e=>e.excerptDigest===h))||(["supports","qualifies","contradicts"].includes(c.status)&&!c.excerptDigests.length))throw Error("Invalid source review item");
  checks.set(c.itemDigest,{status:c.status,reason:c.reason,limitation:c.limitation,excerptDigests:c.excerptDigests});
 }
 const items=q.items.map(i=>({...i,assessment:checks.get(i.itemDigest)}));
 const proposedPremises=items.filter(i=>["supports","qualifies","contradicts"].includes(i.assessment.status)).map(i=>({id:"kg-v24:"+i.itemDigest,sourceId:i.sourceId,sourceSha256:i.sourceSha256,gapId:i.gapId,relation:i.assessment.status,proposedInterpretation:i.assessment.reason,limitation:i.assessment.limitation,excerptDigests:i.assessment.excerptDigests,status:"pending-independent-factual-and-currency-review",publicationAllowed:false}));
 return {version:24,mode:"editorial-source-assessment",reviewDigest:q.reviewDigest,reviewerId:review.reviewerId,items,reviewedItems:items.length,proposedPremises,acceptedNewPremises:0,independentApprovals:0,publicationAllowed:false,writeEnabled:false,productionEnabled:false};
}
module.exports={buildSourceReview,assessSourceReview,passages};
if(require.main===module){
 try{const fs=require("node:fs");if(process.argv.length!==4)throw Error("Usage: node scripts/knowledge-generator-source-review.cjs PACKET QUEUE");
 const load=f=>{const s=fs.statSync(f);if(!s.isFile()||s.size<1||s.size>8*1024*1024)throw Error("Invalid input size");return JSON.parse(fs.readFileSync(f,"utf8"));};
 console.log(JSON.stringify(buildSourceReview(load(process.argv[2]),load(process.argv[3])),null,2));
 }catch(e){console.error("Source review stopped: "+e.message);process.exitCode=1;}
}
