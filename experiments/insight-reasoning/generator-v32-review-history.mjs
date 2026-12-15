// Durable editorial review history for V29; not a new source queue or truth store.
import {createHash,randomUUID} from "node:crypto";
import {mkdir,stat,open,readFile,rename,unlink} from "node:fs/promises";
import {isAbsolute,join} from "node:path";
import {planV32AdaptiveResearch} from "./generator-v32-adaptive.mjs";
const schema="aha_v32_review_history_v1",MAX=512,BYTES=4_000_000;
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/u.test(x);
const str=(x,n)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const time=x=>Number.isSafeInteger(x)&&x>=0;
const fail=r=>{throw Error(r)};
const key=r=>hash([r.researchId,r.sourceId]);
const head=h=>h.entries.at(-1)?.id??null;
export function emptyV32ReviewHistory(checkpointDigest,planDigest){
 if(!hex(checkpointDigest)||!hex(planDigest))fail("review_history_binding_required");
 return {schema,checkpointDigest,planDigest,entries:[]};
}
function reviewShape(r){
 return r?.schema==="aha_v32_link_review_v1"&&r.editorialAssessment===true&&str(r.reviewerReference,96)&&str(r.researchId,30000)&&str(r.sourceId,20)&&str(r.reason,1500)&&str(r.limitation,1000)&&["supports","qualifies","contradicts","unrelated","insufficient"].includes(r.disposition)&&time(r.reviewedAt)&&[r.requestDigest,r.checkpointDigest,r.planDigest,r.sourceSha256,r.itemDigest].every(hex)&&Array.isArray(r.excerptDigests)&&r.excerptDigests.length<=6&&new Set(r.excerptDigests).size===r.excerptDigests.length&&r.excerptDigests.every(hex);
}
function cleanReview(r){
 const {schema,editorialAssessment,reviewerReference,researchId,requestDigest,checkpointDigest,planDigest,sourceId,sourceSha256,itemDigest,excerptDigests,disposition,reason,limitation,reviewedAt}=r;
 return {schema,editorialAssessment,reviewerReference,researchId,requestDigest,checkpointDigest,planDigest,sourceId,sourceSha256,itemDigest,excerptDigests:[...excerptDigests],disposition,reason,limitation,reviewedAt};
}
export function validateV32ReviewHistory(h){
 if(h?.schema!==schema||!hex(h.checkpointDigest)||!hex(h.planDigest)||!Array.isArray(h.entries)||h.entries.length>MAX||JSON.stringify(h).length>BYTES)fail("invalid_review_history");
 const active=new Map();let parent=null,previousTime=0;
 for(const [i,e] of h.entries.entries()){
  if(!e||typeof e!=="object")fail("review_history_chain_mismatch");
  const {id,...body}=e;
  if(id!==hash(body)||e.index!==i+1||e.parent!==parent||e.checkpointDigest!==h.checkpointDigest||e.planDigest!==h.planDigest||!hex(e.linkKey)||!time(e.at)||e.at<previousTime||!str(e.reason,1500)||!str(e.editorReference,96)||!["assess","withdraw"].includes(e.action)||e.previousLinkHead!==(active.get(e.linkKey)?.id??null))fail("review_history_chain_mismatch");
  if(e.action==="assess"){
   if(!reviewShape(e.review)||JSON.stringify(cleanReview(e.review))!==JSON.stringify(e.review)||e.review.checkpointDigest!==h.checkpointDigest||e.review.planDigest!==h.planDigest||e.review.reviewedAt>e.at||key(e.review)!==e.linkKey)fail("review_history_invalid_assessment");
  }else if(e.review!==null||active.get(e.linkKey)?.action!=="assess")fail("review_history_invalid_withdrawal");
  active.set(e.linkKey,e);parent=id;previousTime=e.at;
 }
 return structuredClone(h);
}
function bound(history,context){
 const h=validateV32ReviewHistory(history);
 if(h.checkpointDigest!==context.report?.checkpointDigest||h.planDigest!==context.report?.planDigest)fail("review_history_binding_changed");
 return h;
}
const latest=h=>[...new Map(h.entries.map(e=>[e.linkKey,e])).values()];
function checked(context,reviews){
 return planV32AdaptiveResearch({...context,reviews,reviewBudget:0,acquisitionBudget:0});
}
export function appendV32ReviewHistory({history,context,expectedHead,action,review,linkKey,editorialApproval=false,editorReference,reason,now}={}){
 const h=bound(history,context??{});
 if(expectedHead!==head(h))fail("review_history_head_changed");
 if(editorialApproval!==true||!str(editorReference,96)||!str(reason,1500)||!time(now)||now<(h.entries.at(-1)?.at??0)||h.entries.length>=MAX||!["assess","withdraw"].includes(action))fail("review_history_decision_required");
 let r=null,k=linkKey;
 if(action==="assess"){
  if(!reviewShape(review)||review.reviewedAt>now||review.reviewerReference!==editorReference)fail("review_history_invalid_assessment");
  r=cleanReview(review);k=key(r);
  if(linkKey!==undefined&&linkKey!==k)fail("review_history_link_mismatch");
  if(checked(context,[r]).currentReviewedLinks!==1)fail("review_history_assessment_not_current");
 }else if(review!==undefined||!hex(k))fail("review_history_invalid_withdrawal");
 const prev=h.entries.findLast(e=>e.linkKey===k);
 if(action==="withdraw"&&prev?.action!=="assess")fail("review_history_invalid_withdrawal");
 if(action==="assess"&&prev?.action==="assess"&&hash(prev.review)===hash(r))fail("review_history_duplicate_assessment");
 const body={index:h.entries.length+1,parent:head(h),checkpointDigest:h.checkpointDigest,planDigest:h.planDigest,linkKey:k,previousLinkHead:prev?.id??null,at:now,action,editorReference,reason,review:r};
 const entry={id:hash(body),...body};h.entries.push(entry);
 return {history:validateV32ReviewHistory(h),entryId:entry.id,linkKey:k,publicationAllowed:false};
}
// Only current latest assessments affect V29. Historical text stays private.
// Historical revisions are counted only when the entire link lineage still
// validates against the current source/request; never expose revoked reasons.
export function deriveV32ReviewHistory({history,context}={}){
 const h=bound(history,context??{}),current=[],lineages=[];let withheld=0;
 for(const e of latest(h)){
  const chain=h.entries.filter(x=>x.linkKey===e.linkKey);
  const lastAssessment=chain.findLast(x=>x.action==="assess");
  if(checked(context,[lastAssessment.review]).currentReviewedLinks!==1){withheld++;continue;}
  if(e.action==="assess")current.push(e.review);
  if(chain.some(x=>x.action==="assess"&&checked(context,[x.review]).currentReviewedLinks!==1)){withheld++;continue;}
  lineages.push({linkKey:e.linkKey,sourceId:lastAssessment.review.sourceId,researchId:lastAssessment.review.researchId,head:e.id,status:e.action==="withdraw"?"withdrawn":"current",revisions:chain.map(x=>({action:x.action,at:x.at,disposition:x.review?.disposition??null,reason:x.reason,assessmentReason:x.review?.reason??null,limitation:x.review?.limitation??null}))});
 }
 return {status:"review_history_derived",head:head(h),recordedRevisions:h.entries.length,currentReviews:current.length,withheldLineages:withheld,lineages,plan:planV32AdaptiveResearch({...context,reviews:current}),modelCalls:0,publicationAllowed:false};
}
async function load(directory,context){
 try{
  const p=join(directory,"review-history.json"),s=await stat(p);
  if(!s.isFile()||s.size>BYTES)fail("invalid_review_history");
  const raw=await readFile(p,"utf8");if(Buffer.byteLength(raw)>BYTES)fail("invalid_review_history");
  return bound(JSON.parse(raw),context);
 }catch(e){if(e.code!=="ENOENT")throw e;return emptyV32ReviewHistory(context.report.checkpointDigest,context.report.planDigest);}
}
async function persist(directory,h){
 const data=JSON.stringify(validateV32ReviewHistory(h));if(Buffer.byteLength(data)>BYTES)fail("review_history_size");
 const p=join(directory,randomUUID()+".tmp"),f=await open(p,"wx",0o600);
 try{try{await f.writeFile(data);await f.sync();}finally{await f.close();}await rename(p,join(directory,"review-history.json"));}
 catch(e){await unlink(p).catch(()=>{});throw e;}
 const d=await open(directory,"r");try{await d.sync();}finally{await d.close();}
}
// Dedicated private lane per V31 checkpoint. Exclusive lock and expected head
// guard concurrent edits; no retry on stale input, no automatic recovery.
export async function runV32ReviewHistory({directory,readCurrent,decision}={}){
 if(typeof directory!=="string"||!isAbsolute(directory)||typeof readCurrent!=="function")fail("review_history_configuration");
 const context=await readCurrent(),checkpoint=context.report?.checkpointDigest;
 if(!hex(checkpoint))fail("review_history_binding_required");
 await mkdir(directory,{recursive:true,mode:0o700});const root=await stat(directory);
 if(!root.isDirectory()||(root.mode&0o077)!==0)fail("review_history_private_directory_required");
 const lane=join(directory,"generator-v32-reviews",checkpoint);
 await mkdir(lane,{recursive:true,mode:0o700});const info=await stat(lane);
 if(!info.isDirectory()||(info.mode&0o077)!==0)fail("review_history_private_directory_required");
 const lockPath=join(lane,"review-history.lock"),lock=await open(lockPath,"wx",0o600);
 try{
  const h=await load(lane,context);
  if(decision===undefined)return deriveV32ReviewHistory({history:h,context:await readCurrent()});
  const a=appendV32ReviewHistory({...decision,history:h,context});
  const fresh=await readCurrent();
  const b=appendV32ReviewHistory({...decision,history:h,context:fresh});
  if(a.entryId!==b.entryId||hash([context.report,context.approvals,context.agenda])!==hash([fresh.report,fresh.approvals,fresh.agenda]))fail("review_history_context_changed");
  const view=deriveV32ReviewHistory({history:b.history,context:fresh});
  await persist(lane,b.history);
  return {status:"review_history_committed",entryId:b.entryId,linkKey:b.linkKey,view,publicationAllowed:false};
 }finally{try{await lock.close();}finally{await unlink(lockPath);}}
}
