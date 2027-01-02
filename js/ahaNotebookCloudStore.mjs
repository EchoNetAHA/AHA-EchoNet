/* Private authenticated AHA Notebook storage candidate.
 * Does not enable cloud sync, modify legacy notes or import them automatically. */
import { createWorkspace, documentText, WORKSPACE_SCHEMA, DOCUMENT_SCHEMA } from './ahaNotebookCore.mjs';
import {validHistoryGoContextProvenance} from './ahaNotebookContext.mjs';
const TABLE='aha_notebook_workspaces_v1';
const fail=reason=>({ok:false,reason});
const validRevision=n=>Number.isSafeInteger(n)&&n>=0;
const validId=v=>typeof v==='string'&&!!v.trim()&&v.length<=200&&!/[\u0000-\u001f]/.test(v);
const validTitle=v=>typeof v==='string'&&!!v.trim()&&v.length<=500;
const validTime=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
export function validateNotebookWorkspace(w,owner){
  if(!w||w.schema!==WORKSPACE_SCHEMA||w.version!==1||w.ownerId!==owner)return false;
  if(!['notebooks','folders','documents','history'].every(k=>Array.isArray(w[k])))return false;
  const unique=rows=>rows.every(x=>x&&!Array.isArray(x)&&validId(x.id))&&new Set(rows.map(x=>x.id)).size===rows.length;
  if(!unique(w.notebooks)||!unique(w.folders)||!unique(w.documents)||w.notebooks.some(x=>!validTitle(x.title))||w.folders.some(x=>!validTitle(x.title)))return false;
  const books=new Set(w.notebooks.map(x=>x.id)), folders=new Map(w.folders.map(x=>[x.id,x]));
  for(const f of w.folders){
    if(!books.has(f.notebookId))return false;
    const seen=new Set([f.id]);let parent=f.parentId;
    while(parent!=null){
      if(seen.has(parent)||folders.get(parent)?.notebookId!==f.notebookId)return false;
      seen.add(parent);parent=folders.get(parent).parentId;
    }
  }
  for(const d of [...w.documents,...w.history]){
    if(d?.schema!==DOCUMENT_SCHEMA||d.version!==1||d.ownerId!==owner||d.visibility!=='private'||!validId(d.id)||!validTitle(d.title)||!validTime(d.createdAt)||!validTime(d.updatedAt)||(d.deletedAt!==null&&!validTime(d.deletedAt))||!d.provenance||typeof d.provenance.source!=='string'||
      !validRevision(d.revision)||d.revision<1||!books.has(d.notebookId)||
      (d.folderId!=null&&folders.get(d.folderId)?.notebookId!==d.notebookId))return false;
    if((d.provenance.origin==='public_context_v1'||Object.hasOwn(d.provenance,'contextKind')||Object.hasOwn(d.provenance,'contextId'))&&
       !validHistoryGoContextProvenance(d.provenance))return false;
    try{if(documentText(d)!==d.text)return false;}catch{return false;}
  }
  return true;
}
export function createNotebookCloudStore({
  getClient=()=>globalThis.AHADb?.getClient?.(),
  getProfileId=()=>globalThis.AHAAuth?.getProfileId?.()
}={}){
  async function identity(){
    try{
      const db=getClient();
      if(!db?.auth?.getUser)return fail('database_unavailable');
      const result=await db.auth.getUser();
      const owner=result?.data?.user?.id;
      if(result?.error){
        const e=result.error;
        return fail(e.name==='AuthSessionMissingError'||[401,403].includes(e.status)||
          ['session_not_found','bad_jwt','refresh_token_not_found'].includes(e.code)
          ?'not_signed_in':'authentication_unavailable');
      }
      if(typeof owner!=='string'||!owner)return fail('not_signed_in');
      const profileId=await getProfileId();
      if(typeof profileId!=='string'||!profileId)return fail('authentication_unavailable');
      if(owner!==profileId)return fail('owner_mismatch');
      return {ok:true,db,owner};
    }catch{return fail('authentication_unavailable');}
  }
  async function unchanged(context){
    const current=await identity();
    if(!current.ok)return fail(['authentication_unavailable','database_unavailable'].includes(current.reason)?'identity_verification_unavailable':'stale_identity');
    return current.owner===context.owner&&current.db===context.db?{ok:true}:fail('stale_identity');
  }
  function validateRow(row,owner){
    const revision=Number(row?.revision);
    if(row?.profile_id!==owner||!validRevision(revision)||revision<1||!validateNotebookWorkspace(row.workspace,owner))
      return fail('invalid_workspace');
    return {ok:true,revision,workspace:row.workspace};
  }
  async function verifyOwner(expectedOwnerId){
    const context=await identity();if(!context.ok)return context;
    if(typeof expectedOwnerId!=='string'||!expectedOwnerId||context.owner!==expectedOwnerId)return fail('owner_mismatch');
    return {ok:true,ownerId:context.owner};
  }
  async function loadWorkspace({expectedOwnerId}={}){
    const context=await identity();if(!context.ok)return context;
    if(expectedOwnerId!==undefined&&expectedOwnerId!==context.owner)return fail('owner_mismatch');
    try{
      const {data,error}=await context.db.from(TABLE).select('profile_id,revision,workspace')
        .eq('profile_id',context.owner).maybeSingle();
      const verified=await unchanged(context);if(!verified.ok)return verified;
      if(error)return fail('database_unavailable');
      if(!data)return {ok:true,revision:0,workspace:createWorkspace(context.owner)};
      return validateRow(data,context.owner);
    }catch{return fail('database_unavailable');}
  }
  async function saveWorkspace({expectedRevision,workspace}={}){
    const context=await identity();if(!context.ok)return context;
    if(!validRevision(expectedRevision)||!validateNotebookWorkspace(workspace,context.owner))return fail('invalid_workspace');
    try{
      const snapshot=JSON.parse(JSON.stringify(workspace));
      if(!validateNotebookWorkspace(snapshot,context.owner))return fail('invalid_workspace');
      const revision=expectedRevision+1;
      if(!validRevision(revision))return fail('invalid_revision');
      const query=expectedRevision===0
        ? context.db.from(TABLE).insert({profile_id:context.owner,revision,workspace:snapshot})
        : context.db.from(TABLE).update({revision,workspace:snapshot})
          .eq('profile_id',context.owner).eq('revision',expectedRevision);
      const {data,error}=await query.select('profile_id,revision,workspace').maybeSingle();
      const verified=await unchanged(context);if(!verified.ok)return verified;
      if(error)return fail(error.code==='23505'?'revision_conflict':'database_unavailable');
      if(!data)return fail('revision_conflict');
      return validateRow(data,context.owner);
    }catch{return fail('database_unavailable');}
  }
  // Explicit user-selected shadow-import source only. No automatic migration and
  // no legacy note writes. RLS also enforces the owner at the server.
  async function readLegacyNotes({expectedOwnerId}={}){
    const context=await identity();if(!context.ok)return context;
    if(expectedOwnerId!==undefined&&expectedOwnerId!==context.owner)return fail('owner_mismatch');
    try{
      // Keyset pagination is stable even when the Data API imposes a lower
      // per-request row cap. Never treat a short page as a complete catalog.
      const notes=[],seen=new Set(),encoder=new TextEncoder();let cursor=null,bytes=0;
      while(true){
        let query=context.db.from('aha_notes')
          .select('id,profile_id,title,text,tags,created_at,updated_at,deleted_at,last_source_event_id')
          .eq('profile_id',context.owner).order('id',{ascending:true}).limit(200);
        if(cursor!==null)query=query.gt('id',cursor);
        const {data,error}=await query;
        const verified=await unchanged(context);if(!verified.ok)return verified;
        if(error||!Array.isArray(data))return fail('database_unavailable');
        if(!data.length)break;
        for(const row of data){
          if(row?.profile_id!==context.owner)return fail('owner_mismatch');
          if(!validId(row.id)||seen.has(row.id))return fail('invalid_legacy_preview');
          seen.add(row.id);notes.push(row);
          bytes+=encoder.encode(JSON.stringify(row)).length;
          if(notes.length>5000||bytes>32*1024*1024)return fail('legacy_preview_limit');
        }
        cursor=data[data.length-1].id;
      }
      return {ok:true,ownerId:context.owner,notes};
    }catch{return fail('database_unavailable');}
  }
  return Object.freeze({verifyOwner,loadWorkspace,saveWorkspace,readLegacyNotes});
}
