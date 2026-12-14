"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash}=require("node:crypto");
const {TextDecoder}=require("node:util");
const {join}=require("node:path");
const {readCompletedResearch}=require("./knowledge-generator-research-continuation.cjs");
const {scanReferences}=require("./knowledge-generator-source-discovery.cjs");
const {fetchCandidate,validateReceipt}=require("./knowledge-generator-research-queue.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const MAX_CANDIDATES=12,MAX_REQUESTS=3;
const failureReason=e=>['Source too large','Source response rejected','RFC identity marker missing','Invalid candidate bytes','Invalid candidate identity marker','Invalid candidate receipt'].includes(e?.message)?e.message:e?.name==='TimeoutError'?'request-timeout':'acquisition-or-validation-failed';
function discoverNext(directory,acquisition=fetchCandidate){
 const p=readCompletedResearch(directory,acquisition),known=new Set([...p.packet.sources.map(s=>s.id),...p.plan.candidates.map(c=>c.id)]),next=new Map();
 let knownLinks=0;
 for(const row of p.rows){
  const c=p.plan.candidates.find(x=>x.id===row.id),r=row.receipt;
  const text=new TextDecoder("utf-8",{fatal:true}).decode(Buffer.from(r.bytesBase64,"base64"));
  for(const ref of scanReferences({id:r.id,text})){
   const id="rfc"+ref.number;
   if(known.has(id)){knownLinks++;continue;}
   let n=next.get(id);
   if(!n){n={id,rfcNumber:ref.number,url:"https://www.rfc-editor.org/rfc/rfc"+ref.number+".txt",depth:2,gapIds:[],parents:[],relevance:"not-assessed",independence:"not-established",publicationAllowed:false};next.set(id,n);}
   for(const g of c.gapIds)if(!n.gapIds.includes(g))n.gapIds.push(g);
   n.parents.push({sourceId:r.id,sourceSha256:r.sha256,gapIds:c.gapIds,lineNumbers:ref.lines,mentionCount:ref.count});
  }
 }
 const ranked=[...next.values()].sort((a,b)=>b.gapIds.length-a.gapIds.length||b.parents.length-a.parents.length||a.rfcNumber-b.rfcNumber);
 const plan={version:33,mode:p.mode,depth:2,maxDepth:2,firstLevelReportDigest:p.summary.reportDigest,knownSources:[...known].sort(),knownLinks,discoveredCandidates:ranked.length,deferredBeyondCap:Math.max(0,ranked.length-MAX_CANDIDATES),candidates:ranked.slice(0,MAX_CANDIDATES).map((c,i)=>({...c,priority:i+1})),ranking:"inherited-gap-and-parent-count-not-semantic-relevance",publicationAllowed:false};
 return {...plan,planDigest:hash(plan)};
}
function rowsFor(db,plan){
 const rows=db.prepare("SELECT id,priority,state,receipt,digest,error FROM kg_v33_jobs ORDER BY priority").all();
 if(rows.length!==plan.candidates.length)throw Error("Recursive queue membership mismatch");
 return rows.map((r,i)=>{
  const c=plan.candidates[i];if(r.id!==c.id||r.priority!==c.priority||!["pending","reserved","failed","retrieved"].includes(r.state))throw Error("Recursive queue job mismatch");
  let receipt=null;
  if(r.state==="retrieved"){
   receipt=validateReceipt(c,JSON.parse(r.receipt));if(hash(receipt)!==r.digest)throw Error("Recursive receipt digest mismatch");
  }else if(r.receipt!==null||r.digest!==null)throw Error("Unexpected recursive receipt");
  if(r.error!==null&&r.state!=="failed")throw Error("Unexpected recursive failure reason");
  return {id:r.id,priority:r.priority,state:r.state,receipt,error:r.error};
 });
}
async function runRecursive({directory,maxRequests=MAX_REQUESTS,acquisition=fetchCandidate}){
 if(!Number.isInteger(maxRequests)||maxRequests<0||maxRequests>MAX_REQUESTS||typeof acquisition!=="function")throw Error("Recursive wave limit must be 0–3");
 const plan=discoverNext(directory,acquisition),db=new DatabaseSync(join(directory,"recursive.sqlite"));
 const tx=fn=>{db.exec("BEGIN IMMEDIATE");try{const v=fn();db.exec("COMMIT");return v;}catch(e){db.exec("ROLLBACK");throw e;}};
 try{
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kg_v33_meta(id INTEGER PRIMARY KEY CHECK(id=1),digest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS kg_v33_jobs(id TEXT PRIMARY KEY,priority INTEGER UNIQUE NOT NULL,state TEXT NOT NULL,receipt TEXT,digest TEXT,error TEXT);");
 if(!db.prepare("PRAGMA table_info(kg_v33_jobs)").all().some(c=>c.name==="error"))db.exec("ALTER TABLE kg_v33_jobs ADD COLUMN error TEXT");
 tx(()=>{
  db.prepare("INSERT OR IGNORE INTO kg_v33_meta VALUES(1,?)").run(plan.planDigest);
  if(db.prepare("SELECT digest FROM kg_v33_meta WHERE id=1").get().digest!==plan.planDigest)throw Error("Recursive plan mismatch");
  for(const c of plan.candidates)db.prepare("INSERT OR IGNORE INTO kg_v33_jobs(id,priority,state,receipt,digest,error) VALUES(?,?,'pending',NULL,NULL,NULL)").run(c.id,c.priority);
  rowsFor(db,plan);
 });
 for(let i=0;i<maxRequests;i++){
  const c=tx(()=>{
   const row=rowsFor(db,plan).find(r=>r.state==="pending");
   if(!row)return null;
   if(db.prepare("UPDATE kg_v33_jobs SET state='reserved' WHERE id=? AND state='pending'").run(row.id).changes!==1)throw Error("Recursive reservation failed");
   return plan.candidates.find(c=>c.id===row.id);
  });
  if(!c)break;
  let receipt;
  try{receipt=validateReceipt(c,await acquisition(c));}
  catch(e){tx(()=>{if(db.prepare("UPDATE kg_v33_jobs SET state='failed',error=? WHERE id=? AND state='reserved'").run(failureReason(e),c.id).changes!==1)throw Error("Recursive failure state lost");});continue;}
  tx(()=>{if(db.prepare("UPDATE kg_v33_jobs SET state='retrieved',receipt=?,digest=? WHERE id=? AND state='reserved'").run(JSON.stringify(receipt),hash(receipt),c.id).changes!==1)throw Error("Recursive reservation lost");});
 }
 const rows=tx(()=>rowsFor(db,plan));
 const result={version:33,mode:plan.mode,plan,retrieved:rows.filter(r=>r.state==="retrieved").length,pending:rows.filter(r=>r.state==="pending").length,failed:rows.filter(r=>r.state==="failed").length,reserved:rows.filter(r=>r.state==="reserved").length,jobs:rows.map(({receipt,...r})=>({...r,sha256:receipt?.sha256||null,byteCount:receipt?.byteCount||0})),acceptedNewPremises:0,modelCalls:0,publicationAllowed:false,productionEnabled:false};
 return {...result,reportDigest:hash(result)};
 }finally{db.close();}
}
function readRecursive(directory,acquisition=fetchCandidate){
 const plan=discoverNext(directory,acquisition),db=new DatabaseSync(join(directory,"recursive.sqlite"),{readOnly:true});
 try{
  db.exec("BEGIN");
  if(db.prepare("SELECT digest FROM kg_v33_meta WHERE id=1").get()?.digest!==plan.planDigest)throw Error("Recursive plan mismatch");
  const rows=rowsFor(db,plan);db.exec("COMMIT");return {plan,rows};
 }finally{db.close();}
}
module.exports={discoverNext,runRecursive,readRecursive};
if(require.main===module){
 const [directory,limit]=process.argv.slice(2);
 if(!directory||process.argv.length>4){console.error("Usage: node scripts/knowledge-generator-recursive-discovery.cjs ABSOLUTE_CYCLE_DIRECTORY [0–3]");process.exitCode=1;}
 else runRecursive({directory,maxRequests:limit===undefined?3:Number(limit)}).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error("Recursive discovery stopped: "+e.message);process.exitCode=1;});
}
