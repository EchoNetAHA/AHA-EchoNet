import {open,readFile,rename,unlink} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {randomUUID,createHash} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {runResearchWorkflow} from "./ahaResearchWorkflow.js";
import {replayResearchKnowledge} from "./ahaResearchKnowledgeRevision.js";

const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
const text=x=>typeof x==="string"&&x.trim().length>0&&x.length<=4000;
const clone=x=>JSON.parse(JSON.stringify(x));
const MAX_BYTES=16*1024*1024;
const initial=()=>({schema:1,revision:0,events:[],subscriptions:[],gaps:[],sessions:[]});
const statuses=["open","running","blocked","review-required","resolved"];
function validate(s){
 if(!s||s.schema!==1||!Number.isSafeInteger(s.revision)||s.revision<0||
  !Array.isArray(s.events)||!Array.isArray(s.subscriptions)||!Array.isArray(s.gaps)||s.gaps.length>1000||
  !Array.isArray(s.sessions)||s.sessions.length>2000||
  s.gaps.some(g=>!g||!id(g.id)||!id(g.claim)||!id(g.scope)||!text(g.question)||!statuses.includes(g.status)||
   !Array.isArray(g.products)||g.products.some(p=>!id(p))||new Set(g.products).size!==g.products.length||
   (g.status==="running"? !id(g.runId):g.runId!==null)||
   (g.status==="resolved"? !id(g.resolvedVersion):g.resolvedVersion!==null))||
  new Set(s.gaps.map(g=>g.id)).size!==s.gaps.length||
  new Set(s.gaps.map(g=>JSON.stringify([g.claim,g.scope]))).size!==s.gaps.length||
  s.sessions.some(x=>!x||!id(x.id)||!id(x.gapId)||!s.gaps.some(g=>g.id===x.gapId)||!text(x.status))||
  new Set(s.sessions.map(x=>x.id)).size!==s.sessions.length||
  s.gaps.some(g=>g.status==="running"&&!s.sessions.some(x=>x.id===g.runId&&x.gapId===g.id&&x.status==="running"))||
  s.sessions.some(x=>x.status==="running"&&!s.gaps.some(g=>g.runId===x.id)))throw Error("invalid research register");
 const p=replayResearchKnowledge(s.events,s.subscriptions);
 if(!p||s.gaps.some(g=>g.status==="resolved"&&!p.heads.some(h=>h.claim===g.claim&&h.scope===g.scope&&h.version===g.resolvedVersion&&h.status==="active")))throw Error("invalid research ledger");
 return p;
}
function reopen(s,p){
 for(const g of s.gaps){
  if(g.status==="resolved"&&!p.heads.some(h=>h.claim===g.claim&&h.scope===g.scope&&h.version===g.resolvedVersion&&h.status==="active")){
   g.status="open";g.resolvedVersion=null;g.reason="knowledge-version-invalidated";
  }
 }
}
// Single-host filesystem adapter. Caller owns path, directory, access and review trust.
export function createResearchRegister(file){
 const path=resolve(file),lock=path+".lock";
 async function read(){
  let raw;
  try{raw=await readFile(path);}catch(e){if(e.code==="ENOENT")return initial();throw e;}
  if(raw.length>MAX_BYTES)throw Error("research register too large");
  const s=JSON.parse(raw.toString("utf8"));validate(s);return s;
 }
 async function write(s){
  validate(s);
  const body=JSON.stringify(s);
  if(Buffer.byteLength(body)>MAX_BYTES)throw Error("research register too large");
  const tmp=path+"."+randomUUID()+".tmp";
  let h;
  try{
   h=await open(tmp,"wx",0o600);await h.writeFile(body,"utf8");await h.sync();await h.close();h=null;
   await rename(tmp,path);
   const d=await open(dirname(path),"r");try{await d.sync();}finally{await d.close();}
  }finally{if(h)await h.close();await unlink(tmp).catch(e=>{if(e.code!=="ENOENT")throw e;});}
 }
 async function transact(change){
  let h;
  try{h=await open(lock,"wx",0o600);}catch(e){if(e.code==="EEXIST")return {status:"busy"};throw e;}
  try{
   const s=await read(),result=change(s);
   if(result.changed){s.revision++;await write(s);}
   return clone(result.output);
  }finally{try{await h.close();}finally{await unlink(lock);}}
 }
 const unchanged=output=>({changed:false,output});
 const changed=output=>({changed:true,output});
 async function snapshot(){
  const s=await read();return {...s,projection:validate(s)};
 }
 async function registerGap(g){
  if(!g||!id(g.id)||!id(g.claim)||!id(g.scope)||!text(g.question)||!Array.isArray(g.products)||g.products.length>32||
   g.products.some(p=>!id(p))||new Set(g.products).size!==g.products.length)return {status:"invalid"};
  const candidate={id:g.id,claim:g.claim,scope:g.scope,question:g.question,products:[...g.products]};
  return transact(s=>{
   const existing=s.gaps.find(x=>x.id===candidate.id||x.claim===candidate.claim&&x.scope===candidate.scope);
   if(existing)return unchanged({status:isDeepStrictEqual(candidate,{id:existing.id,claim:existing.claim,scope:existing.scope,question:existing.question,products:existing.products})?"existing":"conflict",gap:existing});
   if(s.gaps.length>=1000)return unchanged({status:"capacity"});
   const gap={...candidate,status:"open",runId:null,resolvedVersion:null,reason:"registered"};
   s.gaps.push(gap);return changed({status:"registered",gap});
  });
 }
 async function setSubscriptions(subscriptions,expectedRevision){
  let next;try{next=clone(subscriptions);}catch{return {status:"invalid"};}
  return transact(s=>{
   if(s.revision!==expectedRevision)return unchanged({status:"conflict"});
   if(!replayResearchKnowledge(s.events,next))return unchanged({status:"invalid"});
   s.subscriptions=next;return changed({status:"updated"});
  });
 }
 // Explicit reviewed external revision (trusted caller); compare full ledger revision.
 async function appendReviewedEvent(event,expectedRevision){
  let e;try{e=clone(event);}catch{return {status:"invalid"};}
  return transact(s=>{
   if(s.revision!==expectedRevision)return unchanged({status:"conflict"});
   const p=replayResearchKnowledge([...s.events,e],s.subscriptions);
   if(!p)return unchanged({status:"invalid"});
   s.events.push(e);reopen(s,p);return changed({status:"appended",event:e});
  });
 }
 // Trusted operator: append a reviewed contest and register all missing
 // affected follow-ups in the SAME revision-checked transaction.
 async function appendReviewedContestWithFollowups(event,followups,expectedRevision){
  let e,rows;try{e=clone(event);rows=clone(followups);}catch{return {status:"invalid"};}
  if(e?.action!=="contest"||!Array.isArray(rows)||rows.length>1000||rows.some(g=>!id(g?.claim)||!id(g.scope)||!text(g.question)||!Array.isArray(g.products)||!g.products.length||g.products.length>32||g.products.some(p=>!id(p))||new Set(g.products).size!==g.products.length)||new Set(rows.map(g=>JSON.stringify([g.claim,g.scope]))).size!==rows.length)return {status:"invalid"};
  return transact(s=>{
   if(s.revision!==expectedRevision)return unchanged({status:"conflict"});
   const p=replayResearchKnowledge([...s.events,e],s.subscriptions);
   if(!p)return unchanged({status:"invalid"});
   const affected=p.journal.at(-1).changes.filter(x=>["contested","stale","withdrawn"].includes(x.to.status)).map(x=>p.heads.find(h=>h.claim===x.claim));
   const existing=affected.filter(h=>s.gaps.some(g=>g.claim===h.claim&&g.scope===h.scope));
   const missing=affected.filter(h=>!existing.includes(h));
   if(rows.length!==missing.length||rows.some(g=>!missing.some(h=>h.claim===g.claim&&h.scope===g.scope)))return unchanged({status:"followup_coverage_mismatch"});
   if(s.gaps.length+rows.length>1000)return unchanged({status:"capacity"});
   const additions=rows.map(g=>({id:"gap-"+createHash("sha256").update(JSON.stringify([g.claim,g.scope])).digest("hex"),claim:g.claim,scope:g.scope,question:g.question,products:[...g.products].sort(),status:"open",runId:null,resolvedVersion:null,reason:"knowledge-version-invalidated"}));
   if(additions.some(g=>s.gaps.some(x=>x.id===g.id)))return unchanged({status:"conflict"});
   s.events.push(e);reopen(s,p);
   s.gaps.push(...additions);
   const affectedGaps=s.gaps.filter(g=>affected.some(h=>h.claim===g.claim&&h.scope===g.scope));
   return changed({status:"appended",event:e,registered:additions.map(g=>g.id),affectedGaps,notices:p.outbox.filter(n=>n.event===e.id)});
  });
 }
 async function beginGap(gapId,runId){
  if(!id(gapId)||!id(runId))return {status:"invalid"};
  return transact(s=>{
   const g=s.gaps.find(x=>x.id===gapId);
   if(!g)return unchanged({status:"missing"});
   if(s.sessions.some(x=>x.id===runId)||!["open","blocked","review-required"].includes(g.status))return unchanged({status:"conflict"});
   if(s.sessions.length>=2000)return unchanged({status:"capacity"});
   g.status="running";g.runId=runId;g.reason="running";
   s.sessions.push({id:runId,gapId,status:"running"});
   return changed({status:"started",gap:g,events:s.events,subscriptions:s.subscriptions});
  });
 }
 async function finishGap(start,runId,outcome){
  return transact(s=>{
   const g=s.gaps.find(x=>x.id===start.gap.id),session=s.sessions.find(x=>x.id===runId);
   if(!g||g.runId!==runId||session?.status!=="running")return unchanged({status:"conflict"});
   const sameLedger=isDeepStrictEqual(s.events,start.events)&&isDeepStrictEqual(s.subscriptions,start.subscriptions);
   const proposed=outcome?.status==="proposed-revision";
   let status="blocked",reason=outcome?.reason??"workflow-invalid";
   if(proposed&&sameLedger){
    const e=outcome.event,p=e&&e.claim===g.claim&&e.scope===g.scope?replayResearchKnowledge([...s.events,e],s.subscriptions):null;
    if(p){s.events.push(e);reopen(s,p);status="resolved";g.resolvedVersion=e.id;reason="reviewed-revision";}
    else reason="revision-rejected";
   }else if(!sameLedger){status="open";reason="ledger-changed-research-required";}
   else if(outcome?.status==="review-required")status="review-required";
   else if(outcome?.status==="unresolved"||outcome?.status==="replan-required")status="open";
   g.status=status;g.reason=reason;g.runId=null;
   session.status=status;session.reason=reason;session.outcome=outcome??null;
   return changed({status,gap:g,session});
  });
 }
 async function runGap(gapId,runId,input){
  const start=await beginGap(gapId,runId);
  if(start.status!=="started")return start;
  const h=replayResearchKnowledge(start.events,start.subscriptions).heads.find(x=>x.claim===start.gap.claim);
  let outcome;
  try{outcome=await runResearchWorkflow({...input,claim:start.gap.claim,scope:start.gap.scope,question:start.gap.question,
   events:start.events,subscriptions:start.subscriptions,expected:h?.version??null});}
  catch{outcome={status:"blocked",reason:"workflow-error"};}
  // A concurrent writer can hold the short lock. Retry finish without repeating acquisition.
  for(let i=0;i<10;i++){
   const result=await finishGap(start,runId,outcome);
   if(result.status!=="busy")return result;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  return {status:"busy",runId,reason:"finalization-not-persisted"};
 }
 // Administrative recovery, never an automatic retry or a claim of cancellation.
 async function reopenInterrupted(gapId,runId,expectedRevision){
  return transact(s=>{
   if(s.revision!==expectedRevision)return unchanged({status:"conflict"});
   const g=s.gaps.find(x=>x.id===gapId),session=s.sessions.find(x=>x.id===runId);
   if(!g||g.runId!==runId||session?.status!=="running")return unchanged({status:"conflict"});
   g.status="open";g.runId=null;g.reason="interrupted-run-reopened";session.status="interrupted";
   return changed({status:"reopened",gap:g});
  });
 }
 return {snapshot,registerGap,setSubscriptions,appendReviewedEvent,appendReviewedContestWithFollowups,runGap,reopenInterrupted};
}
