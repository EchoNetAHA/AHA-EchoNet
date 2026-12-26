import assert from 'node:assert/strict';
import { createWorkspace, createNotebook, importLegacyNote, saveDocument } from '../js/ahaNotebookCore.mjs';
import { createNotebookCloudStore } from '../js/ahaNotebookCloudStore.mjs';
const A='11111111-1111-4111-8111-111111111111', B='22222222-2222-4222-8222-222222222222';
const now='2026-12-25T00:00:00Z';
let auth=A, profile=A, writes=0, stored=new Map(), legacy=[
 {id:'old-a',profile_id:A,title:'Legacy title',text:'Original\ntext',created_at:now,updated_at:now},
 {id:'old-b',profile_id:B,title:'Other owner',text:'Not ours',created_at:now,updated_at:now}
];
const client={auth:{getUser:async()=>({data:{user:auth?{id:auth}:null}})},from(table){
 let method='read',payload,filters={},cursor=null,limit=1000;
 const q={select(){return q;},eq(k,v){filters[k]=v;return q;},order(k){assert.equal(k,'id');return q;},gt(k,v){assert.equal(k,'id');cursor=v;return q;},limit(n){limit=n;return q;},insert(v){method='insert';payload=v;return q;},
 update(v){method='update';payload=v;return q;},
 async maybeSingle(){
   if(table==='aha_notes')throw Error('wrong query');
   if(method==='read')return {data:auth===filters.profile_id?stored.get(auth)||null:null,error:null};
   if(method==='insert'){
     if(payload.profile_id!==auth)return {error:{code:'42501'}};
     if(stored.has(auth))return {error:{code:'23505'}};
     writes++;stored.set(auth,{...payload});return {data:stored.get(auth),error:null};
   }
   if(filters.profile_id!==auth||stored.get(auth)?.revision!==filters.revision)return {data:null,error:null};
   writes++;stored.set(auth,{...stored.get(auth),...payload});return {data:stored.get(auth),error:null};
 },
 then(resolve){ if(table!=='aha_notes')throw Error('wrong query');resolve({data:legacy.filter(r=>r.profile_id===auth&&r.profile_id===filters.profile_id&&(!cursor||r.id>cursor)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).slice(0,limit),error:null});}
 };
 return q;
}};
const store=createNotebookCloudStore({getClient:()=>client,getProfileId:async()=>profile});
let first=await store.loadWorkspace();
assert.equal(first.ok,true);assert.equal(first.revision,0);assert.equal(first.workspace.ownerId,A);
let work=createNotebook(first.workspace,{ownerId:A,id:'book',title:'Notater'});
const notes=await store.readLegacyNotes();
assert.deepEqual(notes.notes.map(n=>n.id),['old-a']);
work=importLegacyNote(work,notes.notes[0],{ownerId:A,source:'aha_notes',notebookId:'book'});
assert.equal(work.documents[0].text,'Original\ntext');
let created=await store.saveWorkspace({expectedRevision:0,workspace:work});
assert.equal(created.ok,true);assert.equal(created.revision,1);assert.equal(writes,1);
assert.equal((await store.saveWorkspace({expectedRevision:0,workspace:work})).reason,'revision_conflict');
const edited=saveDocument(work,{ownerId:A,expectedRevision:1,document:{id:'old-a',title:'Redigert',blocks:[{type:'paragraph',runs:[{text:'New',marks:[]}]}]},now});
const updated=await store.saveWorkspace({expectedRevision:1,workspace:edited});
assert.equal(updated.revision,2);
assert.equal((await store.saveWorkspace({expectedRevision:1,workspace:work})).reason,'revision_conflict');
assert.equal((await store.loadWorkspace()).workspace.documents[0].text,'New');
assert.equal(legacy[0].text,'Original\ntext');
assert.equal((await store.saveWorkspace({expectedRevision:2,workspace:{...edited,ownerId:B}})).reason,'invalid_workspace');
auth=B;profile=B;
assert.equal((await store.loadWorkspace()).workspace.ownerId,B);
assert.equal((await store.loadWorkspace()).workspace.documents.length,0);
assert.equal((await store.saveWorkspace({expectedRevision:2,workspace:edited})).reason,'invalid_workspace');
assert.equal((await store.readLegacyNotes()).notes[0].id,'old-b');
profile=A;
assert.equal((await store.loadWorkspace()).reason,'owner_mismatch');
auth=null;profile=null;
assert.equal((await store.loadWorkspace()).reason,'not_signed_in');
assert.equal(writes,2);
console.log('PASS auth owner, exact legacy import, CAS create/update, conflict, account switch, no legacy writes');
