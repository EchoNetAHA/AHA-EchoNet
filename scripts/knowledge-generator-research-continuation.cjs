"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash}=require("node:crypto");
const {TextDecoder}=require("node:util");
const {isAbsolute,join}=require("node:path");
const {readResearchCheckpoint}=require("./knowledge-generator-coordinated-cycle.cjs");
const {planQueue,fetchCandidate,validateReceipt}=require("./knowledge-generator-research-queue.cjs");
const {buildSourceReview,passages}=require("./knowledge-generator-source-review.cjs");
const {discoverSources}=require("./knowledge-generator-source-discovery.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const MAX_PER_WAVE=3;
function prepare(directory,acquisition){
 const c=readResearchCheckpoint(directory),plan=planQueue(c.packet);
 const initial=buildSourceReview(c.packet,c.queue);
 const mode=acquisition===fetchCandidate?"public-read-only-continuation":"injected-test";
 if((c.mode==="injected-test")!==(mode==="injected-test")||(c.queue.mode==="injected-test")!==(mode==="injected-test"))throw Error("Continuation mode mismatch");
 const binding=hash({mode,checkpointDigest:c.checkpointDigest,planDigest:plan.planDigest,initialReviewDigest:initial.reviewDigest});
 return {...c,plan,initial,mode,binding};
}
function readRows(db,p){
 const rows=db.prepare("SELECT id,priority,state,origin,receipt,receipt_digest FROM kg_v32_jobs ORDER BY priority").all();
 if(rows.length!==p.plan.candidates.length)throw Error("Continuation job membership mismatch");
 return rows.map((r,i)=>{
  const c=p.plan.candidates[i],seed=p.queue.jobs.find(j=>j.id===c.id),origin=seed?"v31-checkpoint":"continuation";
  if(r.id!==c.id||r.priority!==c.priority||r.origin!==origin||!["pending","reserved","retrieved","failed"].includes(r.state))throw Error("Invalid continuation job");
  let receipt=null;
  if(r.state==="retrieved"){
   receipt=validateReceipt(c,JSON.parse(r.receipt));
   if(r.receipt_digest!==hash(receipt))throw Error("Continuation receipt digest mismatch");
  }else if(r.receipt!==null||r.receipt_digest!==null)throw Error("Unexpected continuation receipt");
  if(seed&&(r.state!=="retrieved"||hash(receipt)!==hash(seed.receipt)))throw Error("Initial receipt changed");
  return {id:r.id,priority:r.priority,state:r.state,origin,receipt};
 });
}
function report(p,rows){
 const gaps=discoverSources(p.packet).gaps,items=[],documents=[];
 for(const row of rows.filter(r=>r.state==="retrieved")){
  const c=p.plan.candidates.find(x=>x.id===row.id),r=row.receipt;
  const text=new TextDecoder("utf-8",{fatal:true}).decode(Buffer.from(r.bytesBase64,"base64"));
  documents.push({id:r.id,url:r.url,sha256:r.sha256,byteCount:r.byteCount,origin:row.origin,currency:"not-assessed",independence:"not-established"});
  for(const gapId of c.gapIds){
   const g=gaps.find(x=>x.id===gapId);if(!g)throw Error("Unknown gap");
   const item={sourceId:r.id,sourceSha256:r.sha256,gapId,question:g.question,originalSourceIds:g.sourceIds,excerpts:passages(text,g.sourceIds),status:"awaiting-semantic-review"};
   items.push({...item,itemDigest:hash(item)});
  }
 }
 const result={version:32,mode:p.mode,checkpointDigest:p.checkpointDigest,planDigest:p.plan.planDigest,binding:p.binding,totalCandidates:rows.length,initialRetrieved:p.queue.retrieved,retrieved:documents.length,continuationRetrieved:documents.filter(d=>d.origin==="continuation").length,pending:rows.filter(r=>r.state==="pending").length,reserved:rows.filter(r=>r.state==="reserved").length,failed:rows.filter(r=>r.state==="failed").length,documents,items,jobs:rows.map(({receipt,...r})=>({...r,sha256:receipt?.sha256||null,byteCount:receipt?.byteCount||0})),reviewedItems:0,acceptedNewPremises:0,modelCalls:0,publicationAllowed:false,productionEnabled:false};
 return {...result,reportDigest:hash(result)};
}
async function continueResearch({directory,maxRequests=MAX_PER_WAVE,acquisition=fetchCandidate,candidateIds,expectedPlanDigest,expectedCheckpointDigest}){
 if(!Number.isInteger(maxRequests)||maxRequests<0||maxRequests>MAX_PER_WAVE||typeof acquisition!=="function")throw Error("Wave limit must be 0–3");
 const p=prepare(directory,acquisition);
 if(expectedPlanDigest!==undefined&&expectedPlanDigest!==p.plan.planDigest)throw Error("Continuation plan changed");
 if(expectedCheckpointDigest!==undefined&&expectedCheckpointDigest!==p.checkpointDigest)throw Error("Continuation checkpoint changed");
 if(candidateIds!==undefined&&(!Array.isArray(candidateIds)||candidateIds.length>p.plan.candidates.length||new Set(candidateIds).size!==candidateIds.length||candidateIds.some(id=>!p.plan.candidates.some(c=>c.id===id))||expectedPlanDigest!==p.plan.planDigest||expectedCheckpointDigest!==p.checkpointDigest))throw Error("Invalid targeted continuation selection");
 const selected=candidateIds===undefined?null:new Set(candidateIds);
 const db=new DatabaseSync(join(directory,"continuation.sqlite"));
 const tx=fn=>{db.exec("BEGIN IMMEDIATE");try{const v=fn();db.exec("COMMIT");return v;}catch(e){db.exec("ROLLBACK");throw e;}};
 try{
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kg_v32_meta(id INTEGER PRIMARY KEY CHECK(id=1),binding TEXT NOT NULL); CREATE TABLE IF NOT EXISTS kg_v32_jobs(id TEXT PRIMARY KEY,priority INTEGER NOT NULL UNIQUE,state TEXT NOT NULL,origin TEXT NOT NULL,receipt TEXT,receipt_digest TEXT);");
 tx(()=>{
  db.prepare("INSERT OR IGNORE INTO kg_v32_meta VALUES(1,?)").run(p.binding);
  if(db.prepare("SELECT binding FROM kg_v32_meta WHERE id=1").get().binding!==p.binding)throw Error("Continuation binding mismatch");
  const insert=db.prepare("INSERT OR IGNORE INTO kg_v32_jobs VALUES(?,?,?,?,?,?)");
  for(const c of p.plan.candidates){
   const seed=p.queue.jobs.find(j=>j.id===c.id),receipt=seed?validateReceipt(c,seed.receipt):null;
   insert.run(c.id,c.priority,seed?"retrieved":"pending",seed?"v31-checkpoint":"continuation",receipt?JSON.stringify(receipt):null,receipt?hash(receipt):null);
  }
  readRows(db,p);
 });
 for(let i=0;i<maxRequests;i++){
  const candidate=tx(()=>{
   const rows=readRows(db,p),next=rows.find(r=>r.state==="pending"&&(!selected||selected.has(r.id)));
   if(!next)return null;
   if(db.prepare("UPDATE kg_v32_jobs SET state='reserved' WHERE id=? AND state='pending'").run(next.id).changes!==1)throw Error("Continuation reservation failed");
   return p.plan.candidates.find(c=>c.id===next.id);
  });
  if(!candidate)break;
  let receipt;
  try{receipt=validateReceipt(candidate,await acquisition(candidate));}
  catch{
   tx(()=>{if(db.prepare("UPDATE kg_v32_jobs SET state='failed' WHERE id=? AND state='reserved'").run(candidate.id).changes!==1)throw Error("Continuation failure state lost");});
   continue;
  }
  tx(()=>{if(db.prepare("UPDATE kg_v32_jobs SET state='retrieved',receipt=?,receipt_digest=? WHERE id=? AND state='reserved'").run(JSON.stringify(receipt),hash(receipt),candidate.id).changes!==1)throw Error("Continuation reservation lost");});
 }
 return tx(()=>report(p,readRows(db,p)));
 }finally{db.close();}
}
function readResearchInventory(directory,acquisition=fetchCandidate){
 const p=prepare(directory,acquisition),db=new DatabaseSync(join(directory,"continuation.sqlite"),{readOnly:true});
 try{
  db.exec("BEGIN");
  if(db.prepare("SELECT binding FROM kg_v32_meta WHERE id=1").get()?.binding!==p.binding)throw Error("Continuation binding mismatch");
  const rows=readRows(db,p),summary=report(p,rows);
  db.exec("COMMIT");
  return {mode:p.mode,packet:p.packet,plan:p.plan,summary,rows};
 }finally{db.close();}
}
function readCompletedResearch(directory,acquisition=fetchCandidate){
 const result=readResearchInventory(directory,acquisition),summary=result.summary;
 if(summary.pending||summary.reserved||summary.failed||summary.retrieved!==summary.totalCandidates)throw Error("Complete first-level research required");
 return result;
}
module.exports={continueResearch,readCompletedResearch,readResearchInventory};
if(require.main===module){
 const [directory,limit]=process.argv.slice(2);
 if(!directory||process.argv.length>4){console.error("Usage: node scripts/knowledge-generator-research-continuation.cjs ABSOLUTE_CYCLE_DIRECTORY [0–3]");process.exitCode=1;}
 else continueResearch({directory,maxRequests:limit===undefined?3:Number(limit)}).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error("Research continuation stopped: "+e.message);process.exitCode=1;});
}
