// Server-only exact-request quotes and persistent cumulative authorization ledger.
// No live provider calls, no automatic approval, no reset/refund.
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { buildBatchPlan } from './bildefabrikken-plan.mjs';
import { prepareRunwayRequest } from './bildefabrikken-runway.mjs';
const ID=/^[a-z0-9][a-z0-9_-]{0,95}$/;
const ASSET=/^(fysen|historygo|paradisavisa|paradispartiet|aha):[a-z0-9][a-z0-9_-]{0,95}$/;
const SHA=/^[a-f0-9]{64}$/;
const PRICE_SOURCE='https://docs.dev.runwayml.com/guides/pricing/';
const PRICE_DATE='2026-12-09';
const rates={
 '1920:1920':[5,9,11], '1920:1280':[3,5,6], '1280:1920':[3,5,6],
 '2560:2560':[8,13,16], '2560:1712':[4,7,8], '1712:2560':[4,7,8],
 '2560:1440':[3,5,6], '1440:2560':[3,5,6]
};
function check(ok,msg){if(!ok)throw Error(msg);}
const positive=n=>Number.isSafeInteger(n)&&n>0;
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex');
export function estimateRunwayBaseMicros(body){
 check(['gpt_image_2_6_flare','gpt_image_2_6_sunburst'].includes(body?.model)&&Object.keys(body).sort().join(',')==='background,model,outputCount,outputFormat,promptText,quality,ratio'&&body.outputCount===1&&body.outputFormat==='png'&&['transparent','opaque'].includes(body.background)&&typeof body.promptText==='string'&&body.promptText.trim(),'Unsupported priced payload');
 const index=['low','medium','high'].indexOf(body.quality);
 check(index>=0&&Object.hasOwn(rates,body.ratio),'Unsupported priced format');
 return rates[body.ratio][index]*10000;
}
export function prepareRunwayQuote(manifest,{model,limitMicros,expiresAt,approvedBy,priceVerifiedAt,extraMicrosPerImage}={}){
 const now=Date.now();
 check(manifest?.formatProvider==='runway','Explicit Runway format required');
 check(positive(limitMicros)&&Number.isSafeInteger(expiresAt)&&expiresAt>now&&expiresAt-now<=86400000,'Invalid quote limit or expiry');
 check(typeof approvedBy==='string'&&approvedBy.trim()&&approvedBy.length<=120,'Trusted approval required');
 check(Number.isSafeInteger(priceVerifiedAt)&&priceVerifiedAt<=now&&now-priceVerifiedAt<=86400000,'Fresh price verification required');
 check(Number.isSafeInteger(extraMicrosPerImage)&&extraMicrosPerImage>=0,'Explicit verified additional costs required');
 const plan=buildBatchPlan(manifest);
 check(plan.requests.length>0,'No orders to quote');
 const entries=plan.requests.map(request=>{
  const body=prepareRunwayRequest(request,model);
  const baseMicros=estimateRunwayBaseMicros(body);
  const maxMicros=baseMicros+extraMicrosPerImage;
  check(positive(maxMicros)&&maxMicros<=limitMicros,'Invalid per-order upper bound');
  return {assetId:request.custom_id,bodyHash:hash(body),baseMicros,maxMicros};
 });
 return {id:randomUUID(),provider:'runway',currency:'USD',model,approvedBy,limitMicros,expiresAt,priceVerifiedAt,priceSource:PRICE_SOURCE,priceDate:PRICE_DATE,entries};
}
export async function openCostLedger(directory,{accountLimitMicros}={}){
 check(typeof directory==='string'&&directory.trim()&&positive(accountLimitMicros),'Explicit account limit required');
 await mkdir(directory,{recursive:true,mode:0o700});
 const lockPath=join(directory,'cost.lock'),statePath=join(directory,'cost.json'),lock=await open(lockPath,'wx',0o600);
 let state,closed=false,tail=Promise.resolve();
 async function persist(next){
  const tmp=join(directory,randomUUID()+'.tmp');
  try{const f=await open(tmp,'wx',0o600);try{await f.writeFile(JSON.stringify(next));await f.sync();}finally{await f.close();}await rename(tmp,statePath);}
  catch(e){await unlink(tmp).catch(()=>{});throw e;}
 }
 try{
  try{state=JSON.parse(await readFile(statePath,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;state={version:1,accountLimitMicros,quotes:[],reservations:[]};}
  check(state.version===1&&state.accountLimitMicros===accountLimitMicros&&Array.isArray(state.quotes)&&Array.isArray(state.reservations),'Ledger configuration mismatch');
  const used=state.reservations.reduce((sum,r)=>{check(positive(r.maxMicros)&&ID.test(r.taskId)&&ASSET.test(r.assetId),'Invalid reservation');return sum+r.maxMicros;},0);
  check(Number.isSafeInteger(used)&&used<=accountLimitMicros,'Invalid ledger balance');
  await persist(state);
 }catch(e){await lock.close();await unlink(lockPath);throw e;}
 function tx(fn){
  if(closed)return Promise.reject(Error('Ledger closed'));
  const op=tail.then(async()=>{const next=structuredClone(state),out=fn(next);await persist(next);state=next;return structuredClone(out);});
  tail=op.catch(()=>{});return op;
 }
 return {
  // Trusted internal operation only. Do not expose manifest or approval fields as an HTTP endpoint.
  approveRunway(manifest,options){
   const q=prepareRunwayQuote(manifest,options);
   return tx(s=>{check(q.expiresAt>Date.now(),'Expired quote');check(q.limitMicros<=s.accountLimitMicros,'Quote exceeds account limit');s.quotes.push(q);return q;});
  },
  authorize(quoteId,{provider,taskId,assetId,body}={}){
   return tx(s=>{
    const q=s.quotes.find(x=>x.id===quoteId);
    if(!q||provider!=='runway'||q.provider!==provider||!ID.test(taskId??'')||!ASSET.test(assetId??'')||q.expiresAt<=Date.now())return false;
    const e=q.entries.find(x=>x.assetId===assetId);
    if(!e||!body||typeof body!=='object'||!SHA.test(e.bodyHash)||e.bodyHash!==hash(body)||body.model!==q.model)return false;
    if(s.reservations.some(r=>r.taskId===taskId||r.assetId===assetId))return false;
    const total=s.reservations.reduce((n,r)=>n+r.maxMicros,0),quoteTotal=s.reservations.filter(r=>r.quoteId===quoteId).reduce((n,r)=>n+r.maxMicros,0);
    if(e.maxMicros>s.accountLimitMicros-total||e.maxMicros>q.limitMicros-quoteTotal)return false;
    s.reservations.push({quoteId,provider,taskId,assetId,maxMicros:e.maxMicros,bodyHash:e.bodyHash,at:Date.now()});
    return true;
   });
  },
  snapshot(){return tx(s=>({accountLimitMicros:s.accountLimitMicros,reservedMicros:s.reservations.reduce((n,r)=>n+r.maxMicros,0),quotes:s.quotes.length,reservations:s.reservations}));},
  async close(){if(closed)return;closed=true;await tail;await lock.close();await unlink(lockPath);}
 };
}
