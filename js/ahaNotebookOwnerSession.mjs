/* Private owner-bound edit-session candidate for the AHA Notes editor.
 * No live wiring, persistence outside the authenticated store, background
 * migration or unverified account cache. Caller must forward auth changes. */
import {importLegacyNote} from './ahaNotebookCore.mjs';
import {validateNotebookWorkspace} from './ahaNotebookCloudStore.mjs';
const clone=value=>JSON.parse(JSON.stringify(value));
const fail=reason=>({ok:false,reason});
// JSONB may reorder object keys. Compare semantic JSON, never raw key order.
const canonical=value=>JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v);
const ownerFailures=new Set(['stale_identity','not_signed_in','owner_mismatch']);
export function createNotebookOwnerSession({store,authEvents=null}={}){
 if(!store||typeof store.verifyOwner!=='function'||typeof store.loadWorkspace!=='function'||typeof store.saveWorkspace!=='function'||typeof store.readLegacyNotes!=='function')throw Error('invalid_cloud_store');
 let epoch=0,owner=null,workspace=null,serverRevision=0,editVersion=0,savedVersion=0,status='closed',lastError=null,legacy=null,previewBusy=false;
 const dirty=()=>editVersion!==savedVersion;
 const active=()=>owner!==null&&workspace!==null;
 function close(){
  epoch++;owner=null;workspace=null;serverRevision=0;editVersion=0;savedVersion=0;status='closed';lastError=null;legacy=null;previewBusy=false;
 }
 function authChanged(event){
  const id=event?.detail?.user?.id??null;
  if(owner!==null&&id!==owner)close();
 }
 authEvents?.addEventListener?.('aha:auth-ready',authChanged);
 function dispose(){close();authEvents?.removeEventListener?.('aha:auth-ready',authChanged);}
 function view(){
  return {ownerId:owner,status,workspace:workspace?clone(workspace):null,serverRevision,dirty:dirty(),error:lastError,
    legacyPreview:legacy?legacy.map(n=>({id:n.id,title:n.title??'',textLength:typeof n.text==='string'?n.text.length:0,updatedAt:n.updated_at??null,deletedAt:n.deleted_at??null})):null};
 }
 function current(token,expected){return epoch===token&&owner===expected;}
 async function resolveOwner(expected,token){
  let r;try{r=await store.verifyOwner(expected);}catch{r=fail('authentication_unavailable');}
  if(!current(token,expected))return fail('stale_session');
  if(!r?.ok||r.ownerId!==expected){const reason=r?.reason||'owner_mismatch';if(ownerFailures.has(reason))close();return fail(reason);}
  return {ok:true};
 }
 async function open(expectedOwnerId){
  if(typeof expectedOwnerId!=='string'||!expectedOwnerId)return fail('owner_mismatch');
  if(owner===expectedOwnerId&&dirty())return fail('unsaved_changes');
  close();owner=expectedOwnerId;status='loading';const token=epoch;
  const verified=await resolveOwner(expectedOwnerId,token);
  if(!verified.ok){if(current(token,expectedOwnerId))close();return verified;}
  let r;try{r=await store.loadWorkspace({expectedOwnerId});}catch{r=fail('database_unavailable');}
  if(!current(token,expectedOwnerId))return fail('stale_session');
  if(!r?.ok||!Number.isSafeInteger(r.revision)||r.revision<0||!validateNotebookWorkspace(r.workspace,expectedOwnerId)){
   const reason=r?.reason??'invalid_workspace';close();return fail(reason);
  }
  workspace=clone(r.workspace);serverRevision=r.revision;status='ready';return {ok:true};
 }
 async function reload({discardConfirmed=false}={}){
  if(!active())return fail('session_closed');
  if(status==='saving')return fail('save_in_progress');
  if(previewBusy)return fail('legacy_preview_in_progress');
  if(dirty()&&!discardConfirmed)return fail('unsaved_changes');
  const expected=owner;
  // Validate from the server before clearing the user's dirty draft. If the
  // reload fails, the same-owner draft remains available for export/retry.
  const token=epoch,previousStatus=status;status='loading';
  const verified=await resolveOwner(expected,token);
  if(!verified.ok){if(current(token,expected))status=previousStatus;return verified;}
  let r;try{r=await store.loadWorkspace({expectedOwnerId:expected});}catch{r=fail('database_unavailable');}
  if(!current(token,expected))return fail('stale_session');
  if(!r?.ok||!Number.isSafeInteger(r.revision)||r.revision<0||!validateNotebookWorkspace(r.workspace,expected)){
   const reason=r?.reason??'invalid_workspace';if(ownerFailures.has(reason))close();else {status=previousStatus;lastError=reason;}return fail(reason);
  }
  workspace=clone(r.workspace);serverRevision=r.revision;editVersion=0;savedVersion=0;status='ready';lastError=null;legacy=null;return {ok:true};
 }
 function edit(transform){
  if(!active())return fail('session_closed');
  if(status==='loading')return fail('session_loading');
  if(typeof transform!=='function')return fail('invalid_edit');
  try{
   const updated=transform(clone(workspace));
   if(!validateNotebookWorkspace(updated,owner))return fail('invalid_workspace');
   if(canonical(updated)===canonical(workspace))return {ok:true,unchanged:true};
   workspace=clone(updated);editVersion++;return {ok:true};
  }catch(e){return fail(typeof e?.message==='string'?e.message:'invalid_edit');}
 }
 async function save(){
  if(!active())return fail('session_closed');
  if(status==='loading')return fail('session_loading');
  if(status==='saving')return fail('save_in_progress');
  if(status==='conflict')return fail('conflict_resolution_required');
  if(!dirty())return {ok:true,unchanged:true};
  const token=epoch,expected=owner,version=editVersion,expectedRevision=serverRevision,snapshot=clone(workspace);
  status='saving';lastError=null;
  const verified=await resolveOwner(expected,token);
  if(!verified.ok){if(current(token,expected)){status='error';lastError=verified.reason;}return verified;}
  let r;try{r=await store.saveWorkspace({expectedRevision,workspace:snapshot});}catch{r=fail('database_unavailable');}
  if(!current(token,expected))return fail('stale_session');
  if(!r?.ok){
   const reason=r?.reason??'database_unavailable';
   if(ownerFailures.has(reason)){close();return fail(reason);}
   if(reason==='invalid_workspace'){
    const check=await resolveOwner(expected,token);if(!check.ok)return check;
   }
   status=['revision_conflict','identity_verification_unavailable'].includes(reason)?'conflict':'error';lastError=reason;return fail(reason);
  }
  if(r.revision!==expectedRevision+1||!validateNotebookWorkspace(r.workspace,expected)||canonical(r.workspace)!==canonical(snapshot)){
   // The server may have committed but an untrusted/ambiguous reply cannot
   // advance local CAS. Force explicit reload/reconcile instead of retrying blindly.
   status='conflict';lastError='save_receipt_mismatch';return fail('save_receipt_mismatch');
  }
  serverRevision=r.revision;savedVersion=version;
  if(editVersion===version)workspace=clone(r.workspace);
  status='ready';lastError=null;return {ok:true,revision:serverRevision,dirty:dirty()};
 }
 async function previewLegacyImport(){
  if(!active())return fail('session_closed');
  if(status==='loading')return fail('session_loading');
  if(previewBusy)return fail('legacy_preview_in_progress');
  const expected=owner,token=epoch;legacy=null;previewBusy=true;
  try{
   const verified=await resolveOwner(expected,token);if(!verified.ok)return verified;
   let r;try{r=await store.readLegacyNotes({expectedOwnerId:expected});}catch{r=fail('database_unavailable');}
   if(!current(token,expected))return fail('stale_session');
   if(!r?.ok){if(ownerFailures.has(r?.reason))close();return fail(r?.reason??'database_unavailable');}
   if(r.ownerId!==expected||!Array.isArray(r.notes)||r.notes.some(n=>n?.profile_id!==expected||typeof n.id!=='string')||new Set(r.notes.map(n=>n.id)).size!==r.notes.length){
    return fail('invalid_legacy_preview');
   }
   legacy=clone(r.notes);return {ok:true,count:legacy.length};
  }finally{if(current(token,expected))previewBusy=false;}
 }
 function applyLegacyImport({selectedIds,notebookId,folderId=null}={}){
  if(!active())return fail('session_closed');
  if(status==='loading')return fail('session_loading');
  if(!legacy)return fail('legacy_preview_required');
  if(!Array.isArray(selectedIds)||!selectedIds.length||selectedIds.some(x=>typeof x!=='string')||new Set(selectedIds).size!==selectedIds.length)return fail('invalid_legacy_selection');
  const rows=new Map(legacy.map(n=>[n.id,n]));
  if(selectedIds.some(id=>!rows.has(id)))return fail('invalid_legacy_selection');
  const result=edit(w=>{
   for(const id of selectedIds)w=importLegacyNote(w,rows.get(id),{ownerId:owner,source:'aha_notes',notebookId,folderId});
   return w;
  });
  if(result.ok)legacy=null;
  return result;
 }
 return Object.freeze({open,close,dispose,view,edit,save,reload,previewLegacyImport,applyLegacyImport});
}
