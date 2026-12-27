import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as core from '../js/ahaNotebookCore.mjs';
import {createNotebookCloudStore} from '../js/ahaNotebookCloudStore.mjs';
import {createNotebookOwnerSession} from '../js/ahaNotebookOwnerSession.mjs';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const time='2026-12-25T00:00:00Z';
function fixture({reorderReceipt=false,pageLimit=1000,extraLegacy=0}={}){
 let auth=A,profile=A,readCount=0,legacyReads=0,writes=0,legacyWrites=0,pause=null,authUnavailable=false,failAfterWrite=false;
 const rows=new Map(),legacy=[
 {id:'old-a',profile_id:A,title:'  Original A  ',text:'Original\n\n  text  ',tags:['Tag A','Å'],created_at:time,updated_at:time,last_source_event_id:'event1'},
 {id:'old-a2',profile_id:A,title:'Second',text:'Other A',tags:[],created_at:time,updated_at:time},
 {id:'old-b',profile_id:B,title:'Private B',text:'Not ours',tags:['B'],created_at:time,updated_at:time}
 ];
 for(let i=0;i<extraLegacy;i++)legacy.push({id:"legacy-"+String(i).padStart(5,"0"),profile_id:A,title:"Page "+i,text:"note "+i,created_at:time,updated_at:time});
 const events=new EventTarget();
 const event=id=>events.dispatchEvent(new CustomEvent('aha:auth-ready',{detail:{user:id?{id}:null}}));
 function switchOwner(id){auth=id;profile=id;event(id);}
 const clone=v=>JSON.parse(JSON.stringify(v));
 const reordered=v=>Array.isArray(v)?v.map(reordered):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,reordered(v[k])])):v;
 const receipt=v=>reorderReceipt?reordered(v):clone(v);
 const client={auth:{getUser:async()=>authUnavailable?{data:{user:null},error:{name:'AuthRetryableFetchError',status:503}}:({data:{user:auth?{id:auth}:null}})},from(table){
  let method='read',payload,filter={},cursor=null,limit=pageLimit;
  const q={select(){return q;},eq(k,v){filter[k]=v;return q;},order(k){assert.equal(k,'id');return q;},gt(k,v){assert.equal(k,'id');cursor=v;return q;},limit(n){limit=Math.min(n,pageLimit);return q;},insert(v){method='insert';payload=v;return q;},update(v){method='update';payload=v;return q;},
   async maybeSingle(){
    const requestAuth=auth;
    if(method==='read'){readCount++;const out=filter.profile_id===requestAuth?(rows.get(requestAuth)||null):null;if(pause?.type==='load')await pause.wait;return {data:out?clone(out):null,error:null};}
    if(table==='aha_notes'){legacyWrites++;throw Error('legacy writes forbidden');}
    if(pause?.type==='save')await pause.wait;
    if(requestAuth!==auth)return {data:null,error:{code:'42501'}};
    if(method==='insert'){
     if(payload.profile_id!==auth)return {data:null,error:{code:'42501'}};
     if(rows.has(auth))return {data:null,error:{code:'23505'}};
     writes++;rows.set(auth,clone(payload));if(failAfterWrite)authUnavailable=true;return {data:receipt(rows.get(auth)),error:null};
    }
    if(filter.profile_id!==auth||rows.get(auth)?.revision!==filter.revision)return {data:null,error:null};
    writes++;rows.set(auth,clone({...rows.get(auth),...payload}));if(failAfterWrite)authUnavailable=true;return {data:receipt(rows.get(auth)),error:null};
   },
   then(resolve){if(table!=='aha_notes'||method!=='read')throw Error('invalid table read');legacyReads++;const out=legacy.filter(x=>x.profile_id===auth&&x.profile_id===filter.profile_id&&(!cursor||x.id>cursor)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).slice(0,limit);resolve({data:clone(out),error:null});}
  };return q;
 }};
 const delay=type=>{let release;pause={type,wait:new Promise(r=>{release=r;})};return ()=>{const p=pause;pause=null;release();return p;};};
 const store=createNotebookCloudStore({getClient:()=>client,getProfileId:async()=>profile});
 const session=createNotebookOwnerSession({store,authEvents:events});
 return {store,session,rows,legacy,switchOwner,event,delay,setAuthUnavailable:v=>{authUnavailable=v;},setFailAfterWrite:v=>{failAfterWrite=v;},counts:()=>({readCount,legacyReads,writes,legacyWrites})};
}
const addBook=(s,id='book')=>core.createNotebook(s,{ownerId:s.ownerId,id,title:'Notater'});
const addNote=(s,id,text)=>core.saveDocument(s,{ownerId:s.ownerId,expectedRevision:0,now:time,document:{id,notebookId:'book',title:id,blocks:[{type:'paragraph',runs:[{text,marks:[]}]}]}});
const settle=()=>new Promise(r=>setTimeout(r,0));
test('wrong owner is blocked before any workspace or legacy query; explicit correct owner opens private workspace',async()=>{
 const f=fixture();assert.equal((await f.store.loadWorkspace({expectedOwnerId:B})).reason,'owner_mismatch');
 assert.equal((await f.store.readLegacyNotes({expectedOwnerId:B})).reason,'owner_mismatch');
 assert.equal(f.counts().readCount,0);assert.equal(f.counts().legacyReads,0);
 assert.equal((await f.session.open(B)).reason,'owner_mismatch');assert.equal(f.session.view().workspace,null);
 assert.equal((await f.session.open(A)).ok,true);assert.equal(f.session.view().workspace.ownerId,A);
 assert.equal(f.counts().legacyReads,0);assert.equal(f.counts().writes,0);
});
test('explicit selected shadow import preserves exact text, timestamps, tags and source, never writes legacy',async()=>{
 const f=fixture(),s=f.session;await s.open(A);assert.equal(s.edit(addBook).ok,true);
 assert.equal((await s.previewLegacyImport()).ok,true);
 const preview=s.view().legacyPreview;assert.deepEqual(preview.map(x=>x.id),['old-a','old-a2']);assert.ok(!Object.hasOwn(preview[0],'text'));
 assert.equal(f.counts().writes,0);
 const bad=s.applyLegacyImport({selectedIds:['old-a','missing'],notebookId:'book'});
 assert.equal(bad.ok,false);assert.equal(s.view().workspace.documents.length,0);
 assert.equal(s.applyLegacyImport({selectedIds:['old-a'],notebookId:'book'}).ok,true);
 const doc=s.view().workspace.documents[0];assert.equal(doc.id,'old-a');assert.equal(doc.text,f.legacy[0].text);assert.equal(doc.createdAt,time);assert.equal(doc.updatedAt,time);assert.deepEqual(doc.provenance.legacyTags,['Tag A','Å']);assert.equal(doc.provenance.legacyTitle,'  Original A  ');assert.equal(doc.provenance.sourceEventId,'event1');
 assert.equal(f.counts().writes,0);assert.equal((await s.save()).ok,true);assert.equal(f.counts().writes,1);assert.equal(f.counts().legacyWrites,0);
 assert.equal(f.legacy[0].title,'  Original A  ');assert.equal(f.legacy[0].text,'Original\n\n  text  ');
});
test('edit remains dirty during an in-flight save and subsequent save uses incremented CAS revision',async()=>{
 const f=fixture(),s=f.session;await s.open(A);s.edit(addBook);s.edit(w=>addNote(w,'one','before'));
 const release=f.delay('save'),pending=s.save();await settle();
 assert.equal(s.view().status,'saving');assert.equal((await s.save()).reason,'save_in_progress');
 s.edit(w=>addNote(w,'two','during'));release();assert.equal((await pending).ok,true);
 assert.equal(s.view().dirty,true);assert.equal(s.view().serverRevision,1);assert.equal(f.rows.get(A).workspace.documents.length,1);
 assert.equal((await s.save()).ok,true);assert.equal(s.view().dirty,false);assert.equal(s.view().serverRevision,2);assert.equal(f.rows.get(A).workspace.documents.length,2);
});
test('CAS conflict retains local draft, cannot silently overwrite or reload, explicit discard is required',async()=>{
 const f=fixture(),s=f.session;await s.open(A);s.edit(addBook);await s.save();
 const other=await f.store.loadWorkspace({expectedOwnerId:A});
 await f.store.saveWorkspace({expectedRevision:1,workspace:addNote(other.workspace,'external','newer server text')});
 s.edit(w=>addNote(w,'local','unsaved local text'));
 assert.equal((await s.save()).reason,'revision_conflict');assert.equal(s.view().status,'conflict');assert.equal(s.view().dirty,true);
 assert.deepEqual(s.view().workspace.documents.map(d=>d.id),['local']);assert.equal((await s.save()).reason,'conflict_resolution_required');
 assert.equal((await s.open(A)).reason,'unsaved_changes');assert.equal((await s.reload()).reason,'unsaved_changes');
 assert.equal((await s.reload({discardConfirmed:true})).ok,true);assert.deepEqual(s.view().workspace.documents.map(d=>d.id),['external']);
});
test('account change destroys previous snapshot, in-flight read result and legacy preview; no wrong-owner draft write',async()=>{
 const f=fixture(),s=f.session;
 const release=f.delay('load'),opening=s.open(A);await settle();f.switchOwner(B);release();
 assert.equal((await opening).reason,'stale_session');assert.equal(s.view().workspace,null);
 await s.open(B);s.edit(addBook);await s.previewLegacyImport();assert.equal(s.view().legacyPreview[0].id,'old-b');
 f.switchOwner(A);assert.equal(s.view().workspace,null);assert.equal(s.view().legacyPreview,null);
 assert.equal(s.applyLegacyImport({selectedIds:['old-b'],notebookId:'book'}).reason,'session_closed');
 assert.equal((await s.save()).reason,'session_closed');assert.equal(f.counts().writes,0);
 await s.open(A);assert.equal(s.view().workspace.ownerId,A);assert.equal(s.view().workspace.documents.length,0);
});
test('same-owner auth refresh keeps live draft; logout during save cannot rehydrate old data or send new account data',async()=>{
 const f=fixture(),s=f.session;await s.open(A);s.edit(addBook);f.event(A);assert.equal(s.view().dirty,true);
 const release=f.delay('save'),pending=s.save();await settle();f.switchOwner(null);release();assert.equal((await pending).reason,'stale_session');
 assert.equal(s.view().workspace,null);assert.equal(f.counts().writes,0);
 f.switchOwner(B);await s.open(B);assert.equal(s.view().workspace.ownerId,B);assert.equal(s.view().dirty,false);
});
test('edit callback cannot corrupt or swap owner; returned snapshots are independent and duplicate imports never overwrite edits',async()=>{
 const f=fixture(),s=f.session;await s.open(A);s.edit(addBook);const snap=s.view();snap.workspace.notebooks[0].title='bad';
 assert.equal(s.view().workspace.notebooks[0].title,'Notater');
 assert.equal(s.edit(w=>({...w,ownerId:B})).reason,'invalid_workspace');
 await s.previewLegacyImport();s.applyLegacyImport({selectedIds:['old-a'],notebookId:'book'});
 s.edit(w=>core.saveDocument(w,{ownerId:A,expectedRevision:1,now:time,document:{id:'old-a',title:'Edited',blocks:[{type:'paragraph',runs:[{text:'My edits',marks:[]}]}]}}));
 await s.previewLegacyImport();s.applyLegacyImport({selectedIds:['old-a'],notebookId:'book'});
 assert.equal(s.view().workspace.documents[0].text,'My edits');
});
test('PostgreSQL jsonb object key reorder is not a conflict but malformed owner workspace edits are rejected',async()=>{
 const f=fixture({reorderReceipt:true}),s=f.session;await s.open(A);s.edit(addBook);s.edit(w=>addNote(w,'n','unchanged receipt'));
 assert.equal((await s.save()).ok,true,'JSONB reorder changes key order, not the saved document');
 assert.equal(s.view().dirty,false);assert.equal(s.view().serverRevision,1);
 assert.equal(s.edit(w=>({...w,notebooks:[{id:'book',title:null}]})).reason,'invalid_workspace');
 assert.equal(s.edit(w=>({...w,documents:w.documents.map(d=>({...d,updatedAt:'not-a-date'}))})).reason,'invalid_workspace');
 assert.equal(s.view().workspace.notebooks[0].title,'Notater');
});
test('legacy preview reads all owner rows across server-limited pages, never silently truncating at default cap',async()=>{
 const f=fixture({pageLimit:80,extraLegacy:1003}),s=f.session;await s.open(A);
 let result=await s.previewLegacyImport();assert.equal(result.ok,true);assert.equal(result.count,1005);
 const ids=s.view().legacyPreview.map(x=>x.id);assert.equal(new Set(ids).size,1005);assert.ok(!ids.includes('old-b'));assert.ok(f.counts().legacyReads>=13);
});
test('bounded preview rejects an oversized source collection without exposing misleading partial results',async()=>{
 const f=fixture({extraLegacy:5000,pageLimit:200}),s=f.session;await s.open(A);
 assert.equal((await s.previewLegacyImport()).reason,'legacy_preview_limit');
 assert.equal(s.view().legacyPreview,null);assert.equal(s.view().workspace.documents.length,0);
 assert.equal(f.counts().writes,0);assert.equal(f.counts().legacyWrites,0);
});
test('temporary authentication network failure preserves unsaved same-owner draft, without attempting a write',async()=>{
 const f=fixture(),s=f.session;await s.open(A);s.edit(addBook);f.setAuthUnavailable(true);
 assert.equal((await s.save()).reason,'authentication_unavailable');assert.equal(s.view().dirty,true);assert.equal(s.view().workspace.ownerId,A);assert.equal(f.counts().writes,0);
 f.setAuthUnavailable(false);assert.equal((await s.save()).ok,true);
});
test('authentication verification loss after write preserves local draft and requires explicit reconciliation',async()=>{
 const f=fixture(),s=f.session;await s.open(A);s.edit(addBook);f.setFailAfterWrite(true);
 assert.equal((await s.save()).reason,'identity_verification_unavailable');assert.equal(s.view().status,'conflict');assert.equal(s.view().dirty,true);assert.equal(f.counts().writes,1);
 assert.equal((await s.save()).reason,'conflict_resolution_required');
 f.setAuthUnavailable(false);f.setFailAfterWrite(false);
 assert.equal((await s.reload({discardConfirmed:true})).ok,true);assert.equal(s.view().serverRevision,1);assert.equal(s.view().workspace.notebooks[0].title,'Notater');
});
