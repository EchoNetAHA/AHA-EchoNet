// Local, explicitly enabled read adapter for the actual AHA Data Intake key.
// No default retrieval consent, no private note/chat/psychology records,
// no remote requests, no legacy writes. Public URL metadata must exist.
export const INTAKE_KEY="aha_data_intake_queue_v1";
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const denied=r=>[r,r.meta].some(x=>x&&(x.private===true||x.private_psychology===true||x.sensitive===true||x.deleted===true||x.deleted_at||x.deletedAt||x.archived===true));
function publicUrl(raw){
 try{const u=new URL(raw);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export async function readApprovedArticles({storage,subtle=globalThis.crypto?.subtle}={}){
 if(!storage?.getItem||!subtle?.digest)throw Error("local_snapshot_unavailable");
 const raw=storage.getItem(INTAKE_KEY);
 if(raw!==null&&raw.length>10000000)throw Error("intake_snapshot_budget");
 const records=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(records)||records.length>20000)throw Error("invalid_intake_snapshot");
 const documents=[],seen=new Set();
 let excluded=0;
 for(const r of records){
  if(!r||r.source!=="aha_articles"||r.status!=="approved"||r.consent?.useForRetrieval!==true||denied(r)){excluded++;continue;}
  const url=publicUrl(r.meta?.url??r.meta?.sourceUrl??r.meta?.source_url??r.url);
  if(!url||!nonempty(r.id)||r.id.length>110||!nonempty(r.text)||r.text.length>8000){excluded++;continue;}
  const id="intake:"+r.id;
  if(seen.has(id))throw Error("duplicate_intake_id");
  seen.add(id);
  const title=typeof r.title==="string"?r.title.slice(0,200):"";
  const concepts=Array.isArray(r.concepts)?r.concepts.filter(nonempty).slice(0,30):[];
  const project=typeof r.project==="string"?r.project.slice(0,100):"";
  const bytes=new TextEncoder().encode(JSON.stringify([url,r.text,title,concepts,project]));
  const revision=Array.from(new Uint8Array(await subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
  documents.push({id,revision,url,text:r.text,title,concepts,project,approved_for_local_analysis:true});
  // No silent truncation: a full snapshot is required for deletion detection.
  if(documents.length>64)throw Error("approved_article_snapshot_exceeds_64");
 }
 documents.sort((a,b)=>a.id.localeCompare(b.id));
 return {documents,insights:[],graph:{nodes:[],edges:[]},excluded,completeSnapshot:true};
}
// Browser storage events only fire in another same-origin context. Focus and
// visibility events catch up after suspension. No polling or hidden-tab loop.
export function createLocalChangeRunner({target,document,read,onSnapshot,onError=()=>{},delay=250,schedule=setTimeout,cancel=clearTimeout}){
 if(!target?.addEventListener||!document?.addEventListener||typeof read!=="function"||typeof onSnapshot!=="function")throw Error("invalid_change_runner");
 let timer=null,active=false,epoch=0,running=false,dirty=false;
 function enqueue(){
  if(!active)return;
  dirty=true;
  if(running||document.visibilityState==="hidden")return;
  if(timer!==null)cancel(timer);
  timer=schedule(()=>{timer=null;void flush()},delay);
 }
 async function flush(){
  if(!active||running||!dirty||document.visibilityState==="hidden")return;
  const current=epoch;running=true;dirty=false;
  try{const snapshot=await read();if(active&&epoch===current&&!dirty&&document.visibilityState!=="hidden")await onSnapshot(snapshot);}
  catch(e){if(active&&epoch===current)onError(e);}
  finally{running=false;if(active&&dirty)enqueue();}
 }
 const storageEvent=e=>{if(e.key===INTAKE_KEY||e.key===null)enqueue();};
 return {
  start(){if(active)return;active=true;epoch++;target.addEventListener("storage",storageEvent);target.addEventListener("focus",enqueue);document.addEventListener("visibilitychange",enqueue);enqueue();},
  stop(){active=false;epoch++;dirty=false;if(timer!==null){cancel(timer);timer=null;}target.removeEventListener("storage",storageEvent);target.removeEventListener("focus",enqueue);document.removeEventListener("visibilitychange",enqueue);},
  request:enqueue
 };
}
