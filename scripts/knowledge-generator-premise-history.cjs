"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash}=require("node:crypto");
const {isAbsolute}=require("node:path");
const {validatePacket}=require("./knowledge-generator-review-entry.cjs");
const {buildSourceReview,assessSourceReview}=require("./knowledge-generator-source-review.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const ZERO="0".repeat(64);
function baseline(packet){
 const p=validatePacket(packet);
 return {dossierId:p.dossier.id,dossierDigest:p.dossierDigest,premises:p.dossier.premises,sources:p.sources.map(s=>({id:s.id,sha256:s.sha256,byteCount:s.byteCount})),status:"pilot-baseline-not-independently-approved"};
}
function prepareEvents(packet,queue,review){
 const b=baseline(packet),q=buildSourceReview(packet,queue);
 const byGap=new Map(b.premises.map(p=>["kg-v22:"+p.id,p.id]));
 const observations=q.items.map(i=>{
  const premiseId=byGap.get(i.gapId);
  if(!premiseId)throw Error("Unknown baseline premise");
  return {premiseId,sourceId:i.sourceId,sourceSha256:i.sourceSha256,gapId:i.gapId,question:i.question,excerpts:i.excerpts,status:"awaiting-semantic-review"};
 });
 const observed={kind:"source-observations",baselineDigest:hash(b),documents:q.documents,observations,publicationAllowed:false};
 const events=[observed];
 if(review!==undefined){
  const assessed=assessSourceReview(packet,queue,review);
  const revisions=assessed.items.map(i=>{
   const premiseId=byGap.get(i.gapId);
   if(!premiseId)throw Error("Unknown baseline premise");
   const before=b.premises.find(p=>p.id===premiseId);
   const a=i.assessment;
   return {premiseId,before,sourceId:i.sourceId,sourceSha256:i.sourceSha256,relation:a.status,proposedInterpretation:a.reason,limitation:a.limitation,excerptDigests:a.excerptDigests,status:["supports","qualifies","contradicts"].includes(a.status)?"pending-independent-factual-and-currency-review":"no-premise-change-proposed"};
  });
  events.push({kind:"editorial-revision-proposals",baselineDigest:hash(b),observationDigest:hash(observed),reviewerId:assessed.reviewerId,method:"editorial-attestation-not-independently-authenticated",revisions,publicationAllowed:false});
 }
 return {b,events};
}
function readEvents(db,b){
 const rows=db.prepare("SELECT seq,event_key,previous_digest,event_digest,payload FROM kg_v25_events ORDER BY seq").all(),events=[];
 let prev=ZERO;
 for(const [i,r] of rows.entries()){
  const payload=JSON.parse(r.payload);
  const eventKey=hash(payload),eventDigest=hash({seq:i+1,previousDigest:prev,eventKey,payload});
  if(r.seq!==i+1||r.event_key!==eventKey||r.previous_digest!==prev||r.event_digest!==eventDigest||payload.baselineDigest!==hash(b)||payload.publicationAllowed!==false||!["source-observations","editorial-revision-proposals"].includes(payload.kind))throw Error("Premise history integrity mismatch");
  if(payload.kind==="editorial-revision-proposals"&&!events.some(e=>e.eventKey===payload.observationDigest&&e.payload.kind==="source-observations"))throw Error("Missing parent observation");
  events.push({seq:r.seq,eventKey,previousDigest:prev,eventDigest,payload});prev=eventDigest;
 }
 return events;
}
function recordHistory({filename,packet,queue,review}){
 if(typeof filename!=="string"||!isAbsolute(filename))throw Error("Absolute premise ledger required");
 const {b,events:incoming}=prepareEvents(packet,queue,review),db=new DatabaseSync(filename);
 try{
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kg_v25_baseline(id INTEGER PRIMARY KEY CHECK(id=1),digest TEXT NOT NULL,payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS kg_v25_events(seq INTEGER PRIMARY KEY,event_key TEXT NOT NULL UNIQUE,previous_digest TEXT NOT NULL,event_digest TEXT NOT NULL,payload TEXT NOT NULL);");
 db.exec("BEGIN IMMEDIATE");
 try{
 db.prepare("INSERT OR IGNORE INTO kg_v25_baseline VALUES(1,?,?)").run(hash(b),JSON.stringify(b));
 const stored=db.prepare("SELECT digest,payload FROM kg_v25_baseline WHERE id=1").get();
 if(stored.digest!==hash(b)||stored.payload!==JSON.stringify(b))throw Error("Premise baseline mismatch");
 let events=readEvents(db,b),prev=events.at(-1)?.eventDigest||ZERO;
 for(const payload of incoming){
  const eventKey=hash(payload);
  if(events.some(e=>e.eventKey===eventKey))continue;
  const seq=events.length+1,eventDigest=hash({seq,previousDigest:prev,eventKey,payload});
  db.prepare("INSERT INTO kg_v25_events VALUES(?,?,?,?,?)").run(seq,eventKey,prev,eventDigest,JSON.stringify(payload));
  events.push({seq,eventKey,previousDigest:prev,eventDigest,payload});prev=eventDigest;
 }
 events=readEvents(db,b);
 const proposals=events.filter(e=>e.payload.kind==="editorial-revision-proposals").flatMap(e=>e.payload.revisions.filter(r=>r.status==="pending-independent-factual-and-currency-review").map(r=>({...r,eventKey:e.eventKey})));
 const result={version:25,mode:"append-only-premise-history",baseline:b,baselineDigest:hash(b),events,headDigest:events.at(-1)?.eventDigest||ZERO,eventCount:events.length,activePremises:b.premises,proposedRevisions:proposals,acceptedRevisions:0,independentApprovals:0,modelCalls:0,publicationAllowed:false,productionEnabled:false};
 db.exec("COMMIT");return result;
 }catch(e){db.exec("ROLLBACK");throw e;}
 }finally{db.close();}
}
module.exports={recordHistory};
if(require.main===module){
 try{const fs=require("node:fs");if(![5,6].includes(process.argv.length))throw Error("Usage: node scripts/knowledge-generator-premise-history.cjs PACKET QUEUE ABSOLUTE_LEDGER [REVIEW]");
 const load=f=>{const s=fs.statSync(f);if(!s.isFile()||s.size<1||s.size>8*1024*1024)throw Error("Invalid input size");return JSON.parse(fs.readFileSync(f,"utf8"));};
 const [packet,queue,filename,review]=process.argv.slice(2);
 console.log(JSON.stringify(recordHistory({filename,packet:load(packet),queue:load(queue),...(review?{review:load(review)}:{})}),null,2));
 }catch(e){console.error("Premise history stopped: "+e.message);process.exitCode=1;}
}
