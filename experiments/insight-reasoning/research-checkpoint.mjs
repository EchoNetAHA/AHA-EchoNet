// Explicit, public-editorial-only local checkpoint. Not a server work queue.
// The checkpoint stores authored research questions and statuses, no source
// excerpts. Reopening requires current permission and matching text hashes.
import {validateResearchAgenda,emptyResearchAgenda,currentResearch} from "./research-agenda.mjs";
export const RESEARCH_CHECKPOINT_KEY="aha_tankekraft_research_checkpoint_v1";
const SCHEMA="aha_research_checkpoint_v1",MAX_BYTES=2000000;
const fail=reason=>{throw Error(reason);};
const allowed=d=>d?.approved_for_local_analysis===true&&d.public_research_approved===true&&typeof d.text==="string"&&d.text.length>0&&d.text.length<=8000&&[d,d.meta].every(x=>!x||!(x.private===true||x.private_psychology===true||x.sensitive===true||x.deleted===true||x.deleted_at||x.deletedAt||x.archived===true||["deleted","archived","rejected"].includes(x.status)));
async function fingerprints(agenda,documents,subtle){
 if(!subtle?.digest||!Array.isArray(documents)||documents.length>64)fail("checkpoint_snapshot_unavailable");
 const index=new Map();
 for(const d of documents){if(!d||typeof d.id!=="string"||index.has(d.id))fail("invalid_checkpoint_snapshot");index.set(d.id,d);}
 const refs=new Map();
 for(const row of agenda.rows)for(const ref of row.source_refs){
  const d=index.get(ref.record_id);
  if(!allowed(d)||d.revision!==ref.revision||d.url!==ref.url)fail("checkpoint_source_not_current_or_public");
  refs.set(d.id,d);
 }
 const result=[];
 for(const d of [...refs.values()].sort((a,b)=>a.id.localeCompare(b.id))){
  const bytes=new TextEncoder().encode(JSON.stringify([d.id,d.revision,d.url,d.text]));
  const hash=Array.from(new Uint8Array(await subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
  result.push({record_id:d.id,hash});
 }
 return result;
}
function readRaw(storage){
 if(!storage?.getItem)fail("checkpoint_storage_unavailable");
 const raw=storage.getItem(RESEARCH_CHECKPOINT_KEY);
 if(raw!==null&&raw.length>MAX_BYTES)fail("checkpoint_size_limit");
 return raw;
}
function parse(raw){
 const c=JSON.parse(raw);
 if(c?.schema!==SCHEMA||!Number.isSafeInteger(c.saved_at)||c.saved_at<0||!Array.isArray(c.fingerprints)||c.fingerprints.length>64||c.fingerprints.some(f=>typeof f?.record_id!=="string"||!/^[a-f0-9]{64}$/.test(f.hash))||new Set(c.fingerprints.map(f=>f.record_id)).size!==c.fingerprints.length)fail("invalid_research_checkpoint");
 return {...c,agenda:validateResearchAgenda(c.agenda)};
}
export async function restoreResearchCheckpoint({storage,documents,subtle=globalThis.crypto?.subtle}={}){
 const raw=readRaw(storage);
 if(raw===null)return {status:"empty",agenda:emptyResearchAgenda(),token:null};
 const c=parse(raw),actual=await fingerprints(c.agenda,documents,subtle);
 if(JSON.stringify(actual)!==JSON.stringify(c.fingerprints))fail("checkpoint_content_changed");
 if(readRaw(storage)!==raw)fail("checkpoint_changed_in_other_session");
 // Interrupted manual collection returns to queue; it is not running.
 const agenda=validateResearchAgenda({...c.agenda,rows:c.agenda.rows.map(r=>r.state==="collecting"?{...r,state:"queued"}:r)});
 return {status:"restored",agenda,token:raw,resumed:c.agenda.rows.filter(r=>r.state==="collecting").length};
}
export async function saveResearchCheckpoint({storage,agenda,documents,expectedToken=null,editorialApproval=false,now,subtle=globalThis.crypto?.subtle}={}){
 if(editorialApproval!==true)fail("checkpoint_explicit_approval_required");
 if(!storage?.setItem||!Number.isSafeInteger(now)||now<0)fail("checkpoint_storage_unavailable");
 const q=validateResearchAgenda(agenda);
 if(currentResearch({agenda:q,documents}).length!==q.rows.length)fail("checkpoint_incomplete_snapshot");
 if(readRaw(storage)!==expectedToken)fail("checkpoint_changed_in_other_session");
 const hashes=await fingerprints(q,documents,subtle);
 const raw=JSON.stringify({schema:SCHEMA,saved_at:now,fingerprints:hashes,agenda:q});
 if(raw.length>MAX_BYTES)fail("checkpoint_size_limit");
 // Optimistic check, not an atomic multi-tab transaction. UI uses Web Locks
 // when available; no claim of distributed or cross-device locking.
 if(readRaw(storage)!==expectedToken)fail("checkpoint_changed_in_other_session");
 storage.setItem(RESEARCH_CHECKPOINT_KEY,raw);
 return {status:"saved",token:raw,count:q.rows.length};
}
export function clearResearchCheckpoint({storage,explicit=false}={}){
 if(explicit!==true||!storage?.removeItem)fail("checkpoint_clear_requires_approval");
 storage.removeItem(RESEARCH_CHECKPOINT_KEY);
}
