"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash,randomUUID}=require("node:crypto");
const {isAbsolute}=require("node:path");
const {acquire,catalog,MAX_BYTES}=require("./knowledge-generator-source-acquisition.cjs");
const {validateDraft}=require("./knowledge-generator-model-worker.cjs");
const {evaluateReview}=require("./knowledge-generator-editorial-review.cjs");
const dossier=require("../data/kunnskapsgenerator/model-dossier.v13.json");
const original=require("../data/kunnskapsgenerator/model-reference-draft.v13.json");
const reviewed=require("../data/kunnskapsgenerator/reviewed-draft.v14.json");
const review=require("../data/kunnskapsgenerator/editorial-review.v14.json");
const target=require("../data/kunnskapsgenerator/target-review-package.v15.json");
const ids=catalog.map(x=>x.id),MAX_ATTEMPTS=3,LEASE_MS=90000;
function validateInputs(){
 validateDraft(dossier,reviewed.content);
 const computed=evaluateReview(original,reviewed.content,review);
 if(JSON.stringify(computed)!==JSON.stringify(reviewed)||target.publicationAllowed!==false||target.ownerApproval!==false||target.independentReview!=="not-reviewed"||target.claimAdditions.some(x=>x.status!=="pending-independent-review"))throw Error("Review gate");
}
function validReceipt(id,r){
 const s=catalog.find(x=>x.id===id);
 if(!s||!r||r.id!==id||r.url!==s.url||r.title!==s.title||r.revision!==s.revision||r.locator!==s.locator||r.excerpt!==s.anchor||r.status!=="anchor-observed"||r.truthStatus!=="not-reviewed"||r.retrievalMode!=="https-fixed-catalog"||r.sourceAuthenticity!=="not-established-by-hash"||r.publicationAllowed!==false||r.hashScope!=="decoded-http-response-body-bytes"||typeof r.retrievedAt!=="string"||!Number.isFinite(Date.parse(r.retrievedAt))||!Number.isSafeInteger(r.byteCount)||r.byteCount<1||r.byteCount>MAX_BYTES||typeof r.sha256!=="string"||!/^[a-f0-9]{64}$/.test(r.sha256))throw Error("Invalid acquisition receipt");
 return {id,url:s.url,title:s.title,revision:s.revision,locator:s.locator,excerpt:s.anchor,retrievedAt:r.retrievedAt,byteCount:r.byteCount,sha256:r.sha256,hashScope:r.hashScope,truthStatus:r.truthStatus,sourceAuthenticity:r.sourceAuthenticity};
}
async function runCycle({filename,acquisition=acquire,clock=Date.now}){
 if(typeof filename!=="string"||!isAbsolute(filename)||typeof acquisition!=="function"||typeof clock!=="function")throw Error("Invalid local cycle configuration");
 validateInputs();
 const mode=acquisition===acquire&&clock===Date.now?"fixed-catalog-live":"injected-test";
 const seed=createHash("sha256").update(JSON.stringify({mode,catalog,dossier,original,reviewed,review,target})).digest("hex");
 const db=new DatabaseSync(filename);
 const tx=fn=>{db.exec("BEGIN IMMEDIATE");try{const x=fn();db.exec("COMMIT");return x;}catch(e){try{db.exec("ROLLBACK");}catch{}throw e;}};
 const now=()=>{const t=clock();if(!Number.isSafeInteger(t)||t<0||t>Number.MAX_SAFE_INTEGER-LEASE_MS)throw Error("Invalid host clock");return t;};
 try{
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;");
 tx(()=>{
 db.exec("CREATE TABLE IF NOT EXISTS kg_cycle_meta(id INTEGER PRIMARY KEY CHECK(id=1),seed TEXT NOT NULL); CREATE TABLE IF NOT EXISTS kg_cycle_sources(id TEXT PRIMARY KEY,status TEXT NOT NULL,attempt INTEGER NOT NULL,token TEXT,until_ms INTEGER,receipt TEXT,last_error TEXT);");
 db.prepare("INSERT OR IGNORE INTO kg_cycle_meta(id,seed) VALUES(1,?)").run(seed);
 if(db.prepare("SELECT seed FROM kg_cycle_meta WHERE id=1").get().seed!==seed)throw Error("Cycle seed mismatch");
 for(const id of ids)db.prepare("INSERT OR IGNORE INTO kg_cycle_sources(id,status,attempt) VALUES(?,'pending',0)").run(id);
 const rows=db.prepare("SELECT id FROM kg_cycle_sources ORDER BY id").all();if(JSON.stringify(rows.map(x=>x.id))!==JSON.stringify([...ids].sort()))throw Error("Unexpected source jobs");
 });
 for(const id of ids){
 const lease=tx(()=>{
 const row=db.prepare("SELECT * FROM kg_cycle_sources WHERE id=?").get(id),t=now();
 if(row.status==="done"||row.attempt>=MAX_ATTEMPTS||(row.status==="running"&&row.until_ms>t))return null;
 if(!["pending","failed","running"].includes(row.status))throw Error("Invalid source state");
 const token=randomUUID();
 db.prepare("UPDATE kg_cycle_sources SET status='running',attempt=attempt+1,token=?,until_ms=?,last_error=NULL WHERE id=?").run(token,t+LEASE_MS,id);
 return token;
 });
 if(!lease)continue;
 let receipt;
 try{receipt=validReceipt(id,await acquisition(id));}
 catch{
 tx(()=>{db.prepare("UPDATE kg_cycle_sources SET status='failed',token=NULL,until_ms=NULL,last_error='acquisition-or-validation-failed' WHERE id=? AND status='running' AND token=?").run(id,lease);});
 continue;
 }
 tx(()=>{
 const changed=db.prepare("UPDATE kg_cycle_sources SET status='done',receipt=?,token=NULL,until_ms=NULL WHERE id=? AND status='running' AND token=? AND until_ms>?").run(JSON.stringify(receipt),id,lease,now());
 if(changed.changes!==1)throw Error("Source lease expired or replaced");
 });
 }
 const rows=db.prepare("SELECT id,status,attempt,receipt,last_error FROM kg_cycle_sources ORDER BY id").all();
 const sources=rows.map(r=>({id:r.id,status:r.status,attempts:r.attempt,receipt:r.receipt?JSON.parse(r.receipt):null,error:r.last_error}));
 const complete=sources.every(r=>r.status==="done"&&r.receipt);
 return {version:16,mode,stage:complete?"source-receipts-ready-for-review":"source-acquisition-incomplete",sourceJobs:ids.length,completedSources:sources.filter(r=>r.status==="done").length,sources,referenceDraftItems:reviewed.reviewedItems,existingTargetPackage:target.target.chapterId,reviewedDraftOrigin:original.origin,newModelCalls:0,newKnowledgeCandidates:0,independentApprovals:0,publicationAllowed:false,productionEnabled:false,blockers:["fresh-factual-review-of-acquired-text-required","independent-review-required","owner-approval-required","target-ci-required","persistent-host-and-approved-model-budget-required"]};
 }finally{db.close();}
}
module.exports={runCycle,validReceipt};
if(require.main===module){if(process.argv.length!==3)throw Error("Usage: node scripts/knowledge-generator-cycle.cjs /absolute/path/to/queue.sqlite");runCycle({filename:process.argv[2]}).then(r=>{console.log(JSON.stringify(r,null,2));if(r.completedSources!==r.sourceJobs)process.exitCode=1;}).catch(e=>{console.error(e.message);process.exitCode=1;});}
