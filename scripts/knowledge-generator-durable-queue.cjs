"use strict";
// Local durable rehearsal. No network, public API, live workers or publication.
const {DatabaseSync}=require("node:sqlite");
const {createHash,timingSafeEqual}=require("node:crypto");
const {isAbsolute}=require("node:path");
const {createWorkerState,transition}=require("./knowledge-generator-workers.cjs");
const digest=s=>createHash("sha256").update(s).digest("hex");
const validId=s=>typeof s==="string"&&/^[a-zA-Z0-9_.:-]{1,128}$/.test(s);
const roles=new Set(["fagverk","sted","leksikon","akademi","research","quality","atlas"]);
const types=new Set(["claim","renew","finish","release"]);
function openDurableQueue({filename,queue,work,workers,clock=()=>Math.floor(Date.now()/1000)}){
 if(typeof filename!=="string"||!isAbsolute(filename)||!Array.isArray(workers)||!workers.length||typeof clock!=="function")throw Error("Invalid local queue configuration");
 const principals=new Map();
 for(const w of workers){
 if(!w||!validId(w.id)||principals.has(w.id)||!roles.has(w.role)||typeof w.tokenHash!=="string"||!/^[a-f0-9]{64}$/.test(w.tokenHash))throw Error("Invalid worker configuration");
 principals.set(w.id,{role:w.role,hash:Buffer.from(w.tokenHash,"hex")});
 }
 const initial=createWorkerState(queue,work),seed=digest(JSON.stringify(initial));
 const db=new DatabaseSync(filename);let closed=false;
 const tx=fn=>{db.exec("BEGIN IMMEDIATE");try{const result=fn();db.exec("COMMIT");return result;}catch(e){try{db.exec("ROLLBACK");}catch{}throw e;}};
 const read=()=>{const r=db.prepare("SELECT seed,revision,state FROM kg_state WHERE id=1").get();if(!r||r.seed!==seed)throw Error("Queue seed mismatch");const s=JSON.parse(r.state);if(s.revision!==r.revision||s.mode!=="simulation-only"||s.writeEnabled!==false||s.productionJobs!==0)throw Error("Unsafe persisted state");return s;};
 try{
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;");
 tx(()=>{
 db.exec("CREATE TABLE IF NOT EXISTS kg_state(id INTEGER PRIMARY KEY CHECK(id=1),seed TEXT NOT NULL,revision INTEGER NOT NULL,state TEXT NOT NULL); CREATE TABLE IF NOT EXISTS kg_receipt(worker TEXT NOT NULL,request_id TEXT NOT NULL,fingerprint TEXT NOT NULL,receipt TEXT NOT NULL,PRIMARY KEY(worker,request_id));");
 db.prepare("INSERT OR IGNORE INTO kg_state(id,seed,revision,state) VALUES(1,?,?,?)").run(seed,0,JSON.stringify(initial));read();
 });
 }catch(e){db.close();throw e;}
 function execute(auth,input){
 if(closed)throw Error("Queue closed");
 const principal=principals.get(auth?.worker);
 if(!principal||typeof auth?.token!=="string"||auth.token.length<32||auth.token.length>1024||!timingSafeEqual(Buffer.from(digest(auth.token),"hex"),principal.hash))throw Error("Worker authentication failed");
 if(!input||!validId(input.requestId)||!types.has(input.type)||!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0)throw Error("Invalid command");
 const allowed=new Set(["requestId","type","expectedRevision",...(input.type==="claim"?["ttl"]:input.type==="renew"?["jobId","token","ttl"]:input.type==="finish"?["jobId","token","outcome"]:["jobId","token"])]);
 if(Object.keys(input).some(k=>!allowed.has(k)))throw Error("Unexpected command field");
 const command={type:input.type,expectedRevision:input.expectedRevision,worker:auth.worker};
 if(input.type==="claim"||input.type==="renew"){if(!Number.isSafeInteger(input.ttl)||input.ttl<1||input.ttl>300)throw Error("Invalid ttl");command.ttl=input.ttl;}
 if(input.type==="claim")command.role=principal.role;
 else {if(typeof input.jobId!=="string"||typeof input.token!=="string"||input.jobId.length>512||input.token.length>1024)throw Error("Invalid lease reference");command.jobId=input.jobId;command.token=input.token;}
 if(input.type==="finish"){if(input.outcome!=="simulation-complete")throw Error("Production completion prohibited");command.outcome=input.outcome;}
 const fingerprint=digest(JSON.stringify(command));
 return tx(()=>{
 const previous=db.prepare("SELECT fingerprint,receipt FROM kg_receipt WHERE worker=? AND request_id=?").get(auth.worker,input.requestId);
 if(previous){if(previous.fingerprint!==fingerprint)throw Error("Request ID reused with different command");return {...JSON.parse(previous.receipt),replayed:true};}
 const state=read(),rawTime=clock();
 if(!Number.isSafeInteger(rawTime)||rawTime<0||rawTime<state.lastTime)throw Error("Invalid or regressed server clock");
 if(command.type!=="claim"&&state.jobs.find(j=>j.id===command.jobId)?.role!==principal.role)throw Error("Worker role mismatch");
 const next=transition(state,{...command,now:rawTime});
 const changed=db.prepare("UPDATE kg_state SET revision=?,state=? WHERE id=1 AND revision=?").run(next.state.revision,JSON.stringify(next.state),state.revision);
 if(changed.changes!==1)throw Error("Revision conflict");
 const receipt={requestId:input.requestId,revision:next.state.revision,result:next.result,mode:"simulation-only",productionAllowed:false};
 db.prepare("INSERT INTO kg_receipt(worker,request_id,fingerprint,receipt) VALUES(?,?,?,?)").run(auth.worker,input.requestId,fingerprint,JSON.stringify(receipt));
 return {...receipt,replayed:false};
 });
 }
 return {execute,snapshot(){if(closed)throw Error("Queue closed");return read();},close(){if(!closed){closed=true;db.close();}}};
}
module.exports={openDurableQueue};
