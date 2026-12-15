"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash}=require("node:crypto");
const {TextDecoder}=require("node:util");
const {isAbsolute}=require("node:path");
const {validatePacket}=require("./knowledge-generator-review-entry.cjs");
const {discoverSources}=require("./knowledge-generator-source-discovery.cjs");
const hash=x=>createHash("sha256").update(x).digest("hex");
const LIMIT=3,MAX_BYTES=256*1024;
const byteLimit=c=>c.depth===2?512*1024:MAX_BYTES;
// Pilot-specific lexical cues, not a semantic relevance or reliability score.
const cues={rfc8493:/\b(?:hash(?:es|ing)?|checksum(?:s)?|digest(?:s)?|integrity|authentication|signature(?:s)?|sha-?\d+)\b/gi,rfc8785:/\b(?:json|canonical(?:ization)?|serializ(?:ation|e)|unicode|number(?:s)?|sorting|signature(?:s)?|hash(?:es|ing)?)\b/gi};
const boilerplate=new Set([2119,8174,7841]);
function planQueue(packet,options={}){
 const p=validatePacket(packet),d=discoverSources(p,options),sources=new Map(p.sources.map(s=>[s.id,s.text.split(/\r?\n/)]));
 const all=d.candidates.map(c=>{
  const signals=c.discoveredFrom.map(ref=>{
   const lines=sources.get(ref.sourceId),pattern=cues[ref.sourceId],words=new Set();
   for(const n of ref.lineNumbers){const context=lines.slice(Math.max(0,n-3),n+2).join(" ");for(const m of context.matchAll(pattern))words.add(m[0].toLowerCase());}
   return {sourceId:ref.sourceId,words:[...words].sort()};
  });
  return {...c,signals,topicCueCount:signals.reduce((n,x)=>n+x.words.length,0),genericReference:boilerplate.has(c.rfcNumber)};
 });
 const remaining=[...all],ordered=[],covered=new Set();
 while(remaining.length){
  const newLinks=c=>c.gapIds.filter(x=>!covered.has(x)).length;
  remaining.sort((a,b)=>Number(a.genericReference)-Number(b.genericReference)||Number(b.topicCueCount>0)-Number(a.topicCueCount>0)||newLinks(b)-newLinks(a)||b.topicCueCount-a.topicCueCount||b.discoveredFrom.length-a.discoveredFrom.length||a.rfcNumber-b.rfcNumber);
  const next=remaining.shift();const marginalGapLinks=newLinks(next);
  next.gapIds.forEach(x=>covered.add(x));
  ordered.push({...next,priority:ordered.length+1,marginalGapLinks,queueStatus:"pending-source-inspection"});
 }
 const plan={version:23,mode:"bounded-rfc-research-queue",sourceDiscoveryDigest:d.discoveryDigest,reviewPacketDigest:p.reviewPacketDigest,policy:"pilot-lexical-cues-and-gap-links-generic-reference-deprioritization",maxRequestsPerLedger:LIMIT,candidates:ordered,publicationAllowed:false,productionEnabled:false};
 return {...plan,planDigest:hash(JSON.stringify(plan))};
}
async function fetchCandidate(c,{transport=globalThis.fetch}={}){
 if(!Number.isSafeInteger(c?.rfcNumber)||c.rfcNumber<1||c.rfcNumber>99999||c.id!=="rfc"+c.rfcNumber||c.url!=="https://www.rfc-editor.org/rfc/rfc"+c.rfcNumber+".txt")throw Error("Invalid RFC candidate");
 const signal=AbortSignal.timeout(15000),r=await transport(c.url,{method:"GET",redirect:"error",credentials:"omit",signal,headers:{Accept:"text/plain"}});
 if(!r||r.status!==200||r.redirected||r.url!==c.url||!/^text\/plain(?:\s*;|$)/i.test(r.headers.get("content-type")||"")||!r.body)throw Error("Source response rejected");
 const reader=r.body.getReader(),chunks=[];let size=0;
 try{while(true){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;if(!(value instanceof Uint8Array))throw Error("Invalid bytes");size+=value.byteLength;if(size>byteLimit(c))throw Error("Source too large");chunks.push(Buffer.from(value));}}
 catch(e){try{await reader.cancel();}catch{}throw e;}finally{reader.releaseLock();}
 const raw=Buffer.concat(chunks),text=new TextDecoder("utf-8",{fatal:true}).decode(raw);
 if(!text.trim()||text.includes("\0")||!new RegExp("(?:Request for Comments:\\s*|RFC\\s+)"+c.rfcNumber+"\\b","i").test(text.slice(0,4000)))throw Error("RFC identity marker missing");
 return {id:c.id,url:c.url,byteCount:raw.length,sha256:hash(raw),bytesBase64:raw.toString("base64"),status:"retrieved-awaiting-factual-review",relevance:"not-assessed",independence:"not-established",publicationAllowed:false};
}
function validateReceipt(c,r){
 if(r?.id!==c.id||r.url!==c.url||r.status!=="retrieved-awaiting-factual-review"||r.relevance!=="not-assessed"||r.independence!=="not-established"||r.publicationAllowed!==false||typeof r.bytesBase64!=="string"||r.bytesBase64.length>Math.ceil(byteLimit(c)/3)*4)throw Error("Invalid candidate receipt");
 const raw=Buffer.from(r.bytesBase64,"base64");
 if(!raw.length||raw.length>byteLimit(c)||raw.toString("base64")!==r.bytesBase64||raw.length!==r.byteCount||hash(raw)!==r.sha256)throw Error("Invalid candidate bytes");
 const text=new TextDecoder("utf-8",{fatal:true}).decode(raw);
 if(!text.trim()||text.includes("\0")||!new RegExp("(?:Request for Comments:\\s*|RFC\\s+)"+c.rfcNumber+"\\b","i").test(text.slice(0,4000)))throw Error("Invalid candidate identity marker");
 return {id:r.id,url:r.url,byteCount:r.byteCount,sha256:r.sha256,bytesBase64:r.bytesBase64,status:r.status,relevance:r.relevance,independence:r.independence,publicationAllowed:false};
}
async function runQueue({filename,packet,options={},acquisition=fetchCandidate}){
 if(typeof filename!=="string"||!isAbsolute(filename)||typeof acquisition!=="function")throw Error("Absolute ledger path required");
 const plan=planQueue(packet,options),db=new DatabaseSync(filename),selected=plan.candidates.slice(0,LIMIT);
 const tx=fn=>{db.exec("BEGIN IMMEDIATE");try{const v=fn();db.exec("COMMIT");return v;}catch(e){db.exec("ROLLBACK");throw e;}};
 try{
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kg_v23_meta(id INTEGER PRIMARY KEY CHECK(id=1),digest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS kg_v23_jobs(id TEXT PRIMARY KEY,priority INTEGER NOT NULL,state TEXT NOT NULL,receipt TEXT);");
 tx(()=>{
 db.prepare("INSERT OR IGNORE INTO kg_v23_meta VALUES(1,?)").run(plan.planDigest);
 if(db.prepare("SELECT digest FROM kg_v23_meta WHERE id=1").get().digest!==plan.planDigest)throw Error("Research ledger plan mismatch");
 for(const c of selected)db.prepare("INSERT OR IGNORE INTO kg_v23_jobs VALUES(?,?,'pending',NULL)").run(c.id,c.priority);
 const rows=db.prepare("SELECT id,priority FROM kg_v23_jobs ORDER BY priority").all();
 if(JSON.stringify(rows.map(x=>[x.id,x.priority]))!==JSON.stringify(selected.map(x=>[x.id,x.priority])))throw Error("Research ledger jobs mismatch");
 });
 for(const c of selected){
 const claim=tx(()=>db.prepare("UPDATE kg_v23_jobs SET state='reserved' WHERE id=? AND state='pending'").run(c.id).changes===1);
 if(!claim)continue;
 let receipt;
 try{receipt=validateReceipt(c,await acquisition(c));}catch{tx(()=>db.prepare("UPDATE kg_v23_jobs SET state='failed' WHERE id=? AND state='reserved'").run(c.id));continue;}
 tx(()=>{if(db.prepare("UPDATE kg_v23_jobs SET state='retrieved',receipt=? WHERE id=? AND state='reserved'").run(JSON.stringify(receipt),c.id).changes!==1)throw Error("Lost source reservation");});
 }
 const rows=db.prepare("SELECT id,priority,state,receipt FROM kg_v23_jobs ORDER BY priority").all();
 const jobs=rows.map(x=>({id:x.id,priority:x.priority,state:x.state,receipt:x.receipt?validateReceipt(selected.find(c=>c.id===x.id),JSON.parse(x.receipt)):null}));
 return {version:23,mode:acquisition===fetchCandidate?"live-rfc-source-inspection":"injected-test",plan,selectedJobs:jobs.length,retrieved:jobs.filter(x=>x.state==="retrieved").length,failed:jobs.filter(x=>x.state==="failed").length,reserved:jobs.filter(x=>x.state==="reserved").length,deferred:plan.candidates.length-jobs.length,jobs,modelCalls:0,independentApprovals:0,publicationAllowed:false,productionEnabled:false};
 }finally{db.close();}
}
module.exports={planQueue,fetchCandidate,runQueue,validateReceipt};
if(require.main===module){
 const fs=require("node:fs");
 (async()=>{if(process.argv.length!==4)throw Error("Usage: node scripts/knowledge-generator-research-queue.cjs PACKET ABSOLUTE_LEDGER");const f=process.argv[2],s=fs.statSync(f);if(!s.isFile()||s.size>4*1024*1024)throw Error("Invalid packet size");const result=await runQueue({packet:JSON.parse(fs.readFileSync(f,"utf8")),filename:process.argv[3]});console.log(JSON.stringify(result,null,2));if(result.failed||result.reserved||result.retrieved!==result.selectedJobs)process.exitCode=1;})().catch(e=>{console.error("Research queue stopped: "+e.message);process.exitCode=1;});
}
