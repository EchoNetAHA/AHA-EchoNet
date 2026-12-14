"use strict";
const {createHash}=require("node:crypto");
const {validatePacket}=require("./knowledge-generator-review-entry.cjs");
const {assessEvaluation}=require("./knowledge-generator-evaluation.cjs");
const dossier=require("../data/kunnskapsgenerator/model-dossier.v13.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const MAX_CANDIDATES=40,MAX_LOCATIONS=8;
function scanReferences(source){
 const refs=new Map(),lines=source.text.split(/\r?\n/);
 for(let i=0;i<lines.length;i++){
  // Explicit RFC numbers in original text; do not follow arbitrary URLs or instructions.
  for(const m of lines[i].matchAll(/\bRFC[ \t]*(\d{1,5})\b/gi)){
   const number=Number(m[1]);
   if(!Number.isSafeInteger(number)||number<1||number>99999||"rfc"+number===source.id)continue;
   let entry=refs.get(number);if(!entry){entry={number,count:0,lines:[]};refs.set(number,entry);}
   entry.count++;
   if(entry.lines.length<MAX_LOCATIONS&&!entry.lines.includes(i+1))entry.lines.push(i+1);
  }
 }
 return [...refs.values()];
}
function discoverSources(packet,{result,review}={}){
 const p=validatePacket(packet),known=new Set(p.sources.map(s=>s.id)),bySource=new Map(p.sources.map(s=>[s.id,scanReferences(s)]));
 let gaps;
 if(result!==undefined||review!==undefined){
  if(!result||!review)throw Error("Both model result and review required");
  const assessed=assessEvaluation(packet,result,review);
  gaps=assessed.insightBridge.gaps.filter(g=>g.sourceIds.length).map(g=>({id:g.id,kind:g.kind,question:g.question,sourceIds:g.sourceIds}));
 }else{
  gaps=dossier.premises.map(m=>({id:"kg-v22:"+m.id,kind:"premise-followup",question:"Hvilke refererte originaldokumenter kan belyse, avgrense eller motsi dette premisset: "+m.text,sourceIds:m.sourceIds}));
 }
 const candidates=new Map();
 for(const gap of gaps)for(const id of gap.sourceIds)for(const ref of bySource.get(id)||[]){
  const candidateId="rfc"+ref.number;
  if(known.has(candidateId))continue;
  let c=candidates.get(candidateId);
  if(!c){c={id:candidateId,rfcNumber:ref.number,url:"https://www.rfc-editor.org/rfc/rfc"+ref.number+".txt",gapIds:[],discoveredFrom:[],status:"reference-observed-not-retrieved",relevance:"not-assessed",independence:"not-established",publicationAllowed:false};candidates.set(candidateId,c);}
  if(!c.gapIds.includes(gap.id))c.gapIds.push(gap.id);
  if(!c.discoveredFrom.some(x=>x.sourceId===id)){const source=p.sources.find(s=>s.id===id);c.discoveredFrom.push({sourceId:id,sourceSha256:source.sha256,lineNumbers:ref.lines,mentionCount:ref.count});}
 }
 const ranked=[...candidates.values()].sort((a,b)=>b.gapIds.length-a.gapIds.length||b.discoveredFrom.length-a.discoveredFrom.length||a.rfcNumber-b.rfcNumber);
 const selected=ranked.slice(0,MAX_CANDIDATES);
 const report={version:22,mode:"bounded-reference-discovery",reviewPacketDigest:p.reviewPacketDigest,gaps,knownSources:[...known],distinctReferenceCandidates:ranked.length,candidates:selected,truncated:ranked.length>selected.length,ranking:"gap-link-count-then-source-document-count-then-rfc-number-not-relevance",newSourceDocumentsRetrieved:0,independentApprovals:0,modelCalls:0,publicationAllowed:false,writeEnabled:false,productionEnabled:false};
 return {...report,discoveryDigest:hash(report)};
}
module.exports={discoverSources,scanReferences};
if(require.main===module){
 try{const fs=require("node:fs");if(process.argv.length!==3)throw Error("Usage: node scripts/knowledge-generator-source-discovery.cjs REVIEW_PACKET");
 const stat=fs.statSync(process.argv[2]);if(!stat.isFile()||stat.size>4*1024*1024)throw Error("Invalid packet size");
 const packet=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));console.log(JSON.stringify(discoverSources(packet),null,2));
 }catch(e){console.error("Source discovery stopped: "+e.message);process.exitCode=1;}
}
