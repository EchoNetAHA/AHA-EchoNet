/* Runs against actual isolated PGlite PostgreSQL; never a live Supabase project.
 * Minimal synthetic PostgREST transport maps only the existing store queries to
 * parameterized RLS-protected SQL. Legacy tags use canonical JSONB,
 * not the earlier simplified text-array fixture. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as core from '../../js/ahaNotebookCore.mjs';
import {createNotebookCloudStore} from '../../js/ahaNotebookCloudStore.mjs';
import {createNotebookOwnerSession} from '../../js/ahaNotebookOwnerSession.mjs';
import {exportNotebookDocx} from '../../js/ahaNotebookDocx.mjs';
const {PGlite}=await import(process.env.AHA_PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite(),A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const now='2026-12-25T00:00:00Z',events=new EventTarget();
let owner=null;
const switchOwner=async(id)=>{
 await db.exec('reset role; set role authenticated');
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);owner=id;
 events.dispatchEvent(new CustomEvent('aha:auth-ready',{detail:{user:{id}}}));
};
const client={auth:{getUser:async()=>({data:{user:owner?{id:owner}:null}})},from(table){
 let method='read',payload,filters={},cursor=null,limit=200;
 const q={select(){return q;},eq(k,v){filters[k]=v;return q;},order(k){assert.equal(k,'id');return q;},limit(n){limit=n;return q;},gt(k,v){assert.equal(k,'id');cursor=v;return q;},insert(v){method='insert';payload=v;return q;},update(v){method='update';payload=v;return q;},
 async maybeSingle(){
  assert.equal(table,'aha_notebook_workspaces_v1');
  try{
   let r;
   if(method==='insert')r=await db.query('insert into public.aha_notebook_workspaces_v1(profile_id,revision,workspace) values($1,$2,$3::jsonb) returning profile_id,revision,workspace',[payload.profile_id,payload.revision,JSON.stringify(payload.workspace)]);
   else if(method==='update')r=await db.query('update public.aha_notebook_workspaces_v1 set revision=$2,workspace=$3::jsonb where profile_id=$1 and revision=$4 returning profile_id,revision,workspace',[filters.profile_id,payload.revision,JSON.stringify(payload.workspace),filters.revision]);
   else r=await db.query('select profile_id,revision,workspace from public.aha_notebook_workspaces_v1 where profile_id=$1',[filters.profile_id]);
   return {data:r.rows[0]||null,error:null};
  }catch(e){return {data:null,error:{code:e.code}};}
 },
 async legacy(){
  assert.equal(table,'aha_notes');assert.equal(method,'read');
  try{const r=await db.query('select id,profile_id,title,text,tags,created_at::text,updated_at::text,deleted_at::text,last_source_event_id from public.aha_notes where profile_id=$1 and ($2::text is null or id>$2) order by id limit $3',[filters.profile_id,cursor,limit]);return {data:r.rows,error:null};}
  catch(e){return {data:null,error:{code:e.code}};}
 },
 then(resolve,reject){return q.legacy().then(resolve,reject);}
 };return q;
}};
const store=createNotebookCloudStore({getClient:()=>client,getProfileId:async()=>owner});
let passed=0;const check=async(label,fn)=>{await fn();passed++;console.log('PASS',label);};
try{
 await db.exec("create role authenticated;create role anon;create schema auth;create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon;create table public.aha_profiles(id uuid primary key);create table public.aha_notes(id text primary key,profile_id uuid references public.aha_profiles(id),title text,text text,tags jsonb,created_at timestamptz,updated_at timestamptz,deleted_at timestamptz,last_source_event_id text);alter table public.aha_notes enable row level security;grant select on public.aha_notes to authenticated;create policy legacy_own on public.aha_notes for select to authenticated using (profile_id=(select auth.uid()));");
 await db.query('insert into public.aha_profiles values($1),($2)',[A,B]);
 await db.query('insert into public.aha_notes values($1,$2,$3,$4,$5::jsonb,$6,$6,null,$7)',['old-a',A,'Legacy A','Original A\n\n  text  ',JSON.stringify(['tag A','Å']),now,'source-a']);
 await db.query('insert into public.aha_notes values($1,$2,$3,$4,$5::jsonb,$6,$6,null,$7)',['old-b',B,'Legacy B','Other B',JSON.stringify(['tag B']),now,'source-b']);
 await db.exec(fs.readFileSync(new URL('../aha-notebook-workspace-staging-v1.sql',import.meta.url),'utf8'));
 const s=createNotebookOwnerSession({store,authEvents:events});
 await switchOwner(A);
 await check('real JSONB owner session saves explicit legacy shadow copy and keeps tags',async()=>{
  assert.equal((await s.open(B)).reason,'owner_mismatch');assert.equal((await s.open(A)).ok,true);
  s.edit(w=>core.createNotebook(w,{ownerId:A,id:'book',title:'Notatbok'}));
  s.edit(w=>core.createFolder(w,{ownerId:A,notebookId:'book',id:'folder',title:'Mappe'}));
  assert.equal((await s.previewLegacyImport()).count,1);assert.equal(s.view().legacyPreview[0].id,'old-a');
  assert.equal(s.applyLegacyImport({selectedIds:['old-a'],notebookId:'book',folderId:'folder'}).ok,true);
  assert.equal((await s.save()).ok,true);assert.equal(s.view().serverRevision,1);
  const real=(await db.query('select workspace from public.aha_notebook_workspaces_v1 where profile_id=$1',[A])).rows[0].workspace;
  assert.equal(real.documents[0].text,'Original A\n\n  text  ');assert.deepEqual(real.documents[0].provenance.legacyTags,['tag A','Å']);
  assert.equal(real.documents[0].folderId,'folder');assert.equal(real.documents[0].provenance.sourceEventId,'source-a');
 });
 await check('actual server revision archives original; edit and DOCX use same selected document',async()=>{
  s.edit(w=>core.saveDocument(w,{ownerId:A,now,expectedRevision:1,document:{id:'old-a',title:'Redigert',blocks:[{type:'heading',level:1,runs:[{text:'Ny tekst',marks:['bold']}]}]}}));
  assert.equal((await s.save()).ok,true);assert.equal(s.view().serverRevision,2);
  const history=(await db.query('select workspace from public.aha_notebook_workspace_revisions_v1 where profile_id=$1 and revision=1',[A])).rows[0].workspace;
  assert.equal(history.documents[0].text,'Original A\n\n  text  ');
  const doc=exportNotebookDocx(s.view().workspace,{ownerId:A,id:'old-a'});assert.equal(new DataView(doc.buffer).getUint32(0,true),0x04034b50);
  assert.equal(s.view().workspace.documents[0].text,'Ny tekst');
 });
 await check('real concurrent CAS refuses overwrite and reload requires explicit discard',async()=>{
  const second=createNotebookOwnerSession({store,authEvents:events});await second.open(A);
  second.edit(w=>core.saveDocument(w,{ownerId:A,now,expectedRevision:2,document:{id:'old-a',title:'Andre nettleser',blocks:[{type:'paragraph',runs:[{text:'Nyere server',marks:[]}]}]}}));
  assert.equal((await second.save()).revision,3);
  s.edit(w=>core.saveDocument(w,{ownerId:A,now,expectedRevision:2,document:{id:'old-a',title:'Lokal',blocks:[{type:'paragraph',runs:[{text:'Lokal kladd',marks:[]}]}]}}));
  assert.equal((await s.save()).reason,'revision_conflict');assert.equal(s.view().workspace.documents[0].text,'Lokal kladd');
  assert.equal((await s.reload()).reason,'unsaved_changes');assert.equal((await s.reload({discardConfirmed:true})).ok,true);assert.equal(s.view().workspace.documents[0].text,'Nyere server');
  second.dispose();
 });
 await check('context-only private note, real JSONB CAS and immutable provenance',async()=>{
  const ctx={kind:'person',id:'example_person',placeId:'criciuma_casa_da_cultura'};
  assert.equal(s.edit(w=>core.createHistoryGoContextDocument(w,{ownerId:A,now,id:'public-context-note',notebookId:'book',folderId:'folder',title:'Kontekst',context:ctx})).ok,true);
  assert.equal((await s.save()).revision,4);
  const current=(await db.query('select workspace from public.aha_notebook_workspaces_v1 where profile_id=$1',[A])).rows[0].workspace;
  const doc=current.documents.find(d=>d.id==='public-context-note');
  assert.equal(doc.text,'');assert.equal(doc.visibility,'private');assert.equal(doc.ownerId,A);
  assert.deepEqual(doc.provenance,{source:'historygo',origin:'public_context_v1',contextKind:'person',contextId:'example_person',personId:'example_person',placeId:'criciuma_casa_da_cultura'});
  assert.equal(current.documents.find(d=>d.id==='old-a').text,'Nyere server');
  assert.equal(s.edit(w=>core.saveDocument(w,{ownerId:A,expectedRevision:1,now,document:{...doc,provenance:{source:'bad'},blocks:[{type:'paragraph',runs:[{text:'Privat syntetisk tanke',marks:[]}]}]}})).ok,true);
  assert.equal((await s.save()).revision,5);
  const archived=(await db.query('select workspace from public.aha_notebook_workspace_revisions_v1 where profile_id=$1 and revision=4',[A])).rows[0].workspace;
  assert.equal(archived.documents.find(d=>d.id===doc.id).text,'');assert.deepEqual(s.view().workspace.documents.find(d=>d.id===doc.id).provenance,doc.provenance);
 });
 await check('real historical content restore creates one new workspace CAS revision and retains archived history',async()=>{
  const before=s.view().workspace,doc=before.documents.find(d=>d.id==='public-context-note');assert.equal(doc.revision,2);
  assert.deepEqual(core.listDocumentRevisions(before,{ownerId:A,id:doc.id}).map(x=>x.revision),[1]);
  assert.equal(core.readDocumentRevision(before,{ownerId:A,id:doc.id,revision:1}).text,'');
  assert.equal(s.edit(w=>core.restoreDocumentRevision(w,{ownerId:A,id:doc.id,expectedRevision:2,revision:1,now})).ok,true);
  assert.equal((await s.save()).revision,6);
  const current=(await db.query('select workspace from public.aha_notebook_workspaces_v1 where profile_id=$1',[A])).rows[0].workspace;
  const restored=current.documents.find(d=>d.id===doc.id);
  assert.equal(restored.revision,3);assert.equal(restored.text,'');assert.deepEqual(restored.provenance,doc.provenance);assert.equal(restored.folderId,doc.folderId);
  const history=(await db.query('select workspace from public.aha_notebook_workspace_revisions_v1 where profile_id=$1 and revision=5',[A])).rows[0].workspace;
  assert.equal(history.documents.find(d=>d.id===doc.id).text,'Privat syntetisk tanke');
 });
 await check('real hierarchy rename and move use owner CAS without changing document snapshots',async()=>{
  const original=s.view().workspace;
  assert.equal(s.edit(w=>core.createFolder(w,{ownerId:A,id:'archive',notebookId:'book',title:'Arkiv'})).ok,true);
  assert.equal((await s.save()).revision,7);
  assert.equal(s.edit(w=>core.renameNotebook(core.renameFolder(w,{ownerId:A,id:'folder',title:'Ny mappe'}),{ownerId:A,id:'book',title:'Ny bok'})).ok,true);
  assert.equal((await s.save()).revision,8);
  assert.deepEqual(core.listFolderMoveTargets(s.view().workspace,{ownerId:A,id:'folder'}),[null,'archive']);
  assert.equal(s.edit(w=>core.moveFolder(w,{ownerId:A,id:'folder',parentId:'archive'})).ok,true);
  assert.equal((await s.save()).revision,9);
  const current=(await db.query('select workspace from public.aha_notebook_workspaces_v1 where profile_id=$1',[A])).rows[0].workspace;
  assert.equal(current.notebooks[0].title,'Ny bok');assert.equal(current.folders.find(f=>f.id==='folder').title,'Ny mappe');
  assert.equal(current.folders.find(f=>f.id==='folder').parentId,'archive');
  assert.deepEqual(current.documents,original.documents);assert.deepEqual(current.history,original.history);
  const archived=(await db.query('select workspace from public.aha_notebook_workspace_revisions_v1 where profile_id=$1 and revision=8',[A])).rows[0].workspace;
  assert.equal(archived.folders.find(f=>f.id==='folder').parentId,null);
  assert.deepEqual(archived.documents,original.documents);assert.deepEqual(archived.history,original.history);
 });
 await check('actual separate owner RLS and auth invalidation restrict notebook and legacy views',async()=>{
  await switchOwner(B);assert.equal(s.view().workspace,null);
  assert.equal((await db.query('select * from public.aha_notebook_workspaces_v1 where profile_id=$1',[A])).rows.length,0);
  assert.equal((await db.query('select * from public.aha_notebook_workspace_revisions_v1 where profile_id=$1',[A])).rows.length,0);
  assert.equal((await s.open(B)).ok,true);assert.equal(s.view().workspace.documents.length,0);assert.equal((await s.previewLegacyImport()).count,1);assert.equal(s.view().legacyPreview[0].id,'old-b');
  assert.equal((await s.save()).unchanged,true);
 });
 await check('legacy rows remain unchanged and are not writable by client',async()=>{
  await assert.rejects(()=>db.query("update public.aha_notes set text='changed' where id='old-b'"));
  await db.exec('reset role');
  const rows=(await db.query('select id,text,tags from public.aha_notes order by id')).rows;
  assert.deepEqual(rows,[{id:'old-a',text:'Original A\n\n  text  ',tags:['tag A','Å']},{id:'old-b',text:'Other B',tags:['tag B']}]);
 });
 s.dispose();console.log('Total',passed);
}finally{await db.close();}
