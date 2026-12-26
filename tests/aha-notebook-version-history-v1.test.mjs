import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../js/ahaNotebookCore.mjs';
const owner='owner-a',now='2026-12-26T00:00:00Z';
const block=text=>[{type:'paragraph',runs:[{text,marks:[]}]}];
function seed(){
 let s=core.createWorkspace(owner);
 s=core.createNotebook(s,{ownerId:owner,id:'book-a',title:'A'});
 s=core.createFolder(s,{ownerId:owner,id:'folder',notebookId:'book-a',title:'Mappe'});
 s=core.createHistoryGoContextDocument(s,{ownerId:owner,id:'note-a',notebookId:'book-a',title:'Først',context:{kind:'place',id:'example_place'},now});
 s=core.saveDocument(s,{ownerId:owner,expectedRevision:1,now,document:{id:'note-a',title:'Andre',blocks:block('Andre tekst')}});
 s=core.moveDocument(s,{ownerId:owner,id:'note-a',notebookId:'book-a',folderId:'folder',expectedRevision:2,now});
 s=core.saveDocument(s,{ownerId:owner,expectedRevision:3,now,document:{id:'note-a',title:'Nå',blocks:block('Nåværende tekst')}});
 return s;
}
test('list and preview are owner-scoped, ordered immutable snapshots, with no write',()=>{
 const s=seed(),before=structuredClone(s);
 assert.deepEqual(core.listDocumentRevisions(s,{ownerId:owner,id:'note-a'}).map(x=>x.revision),[3,2,1]);
 const d=core.readDocumentRevision(s,{ownerId:owner,id:'note-a',revision:2});assert.equal(d.title,'Andre');assert.equal(d.text,'Andre tekst');d.title='mutated';assert.deepEqual(s,before);
 assert.throws(()=>core.listDocumentRevisions(s,{ownerId:'owner-b',id:'note-a'}),/owner_mismatch/);
 assert.throws(()=>core.readDocumentRevision(s,{ownerId:owner,id:'note-a',revision:4}),/revision_missing/);
});
test('restore title and content into new revision, preserves current folder, provenance, identity and every earlier revision',()=>{
 const s=seed(),before=structuredClone(s),d=s.documents[0],next=core.restoreDocumentRevision(s,{ownerId:owner,id:d.id,expectedRevision:4,revision:1,now});
 const n=next.documents[0];assert.equal(n.revision,5);assert.equal(n.title,'Først');assert.equal(n.text,'');
 for(const key of ['id','ownerId','notebookId','folderId','createdAt','visibility','provenance','deletedAt'])assert.deepEqual(n[key],d[key],key);
 assert.deepEqual(next.history.slice(0,-1),s.history);assert.deepEqual(next.history.at(-1),d);assert.deepEqual(s,before);
 assert.deepEqual(core.listDocumentRevisions(next,{ownerId:owner,id:'note-a'}).map(x=>x.revision),[4,3,2,1]);
});
test('stale, deleted, unknown, foreign and malformed history fail closed',()=>{
 const s=seed(),p={ownerId:owner,id:'note-a',expectedRevision:4,revision:2,now};
 assert.throws(()=>core.restoreDocumentRevision(s,{...p,expectedRevision:3}),/revision_conflict/);
 assert.throws(()=>core.restoreDocumentRevision(s,{...p,revision:99}),/revision_missing/);
 const trash=core.trashDocument(s,{ownerId:owner,id:'note-a',expectedRevision:4,now});
 assert.throws(()=>core.restoreDocumentRevision(trash,{...p,expectedRevision:5}),/document_trashed/);
 const invalidCurrent=structuredClone(s);invalidCurrent.documents[0].revision='bad';assert.throws(()=>core.listDocumentRevisions(invalidCurrent,{ownerId:owner,id:'note-a'}),/invalid_document_history/);
 const dup=structuredClone(s);dup.history.push(dup.history[0]);assert.throws(()=>core.listDocumentRevisions(dup,{ownerId:owner,id:'note-a'}),/invalid_document_history/);
 const foreign=structuredClone(s);foreign.history[0].ownerId='owner-b';assert.throws(()=>core.listDocumentRevisions(foreign,{ownerId:owner,id:'note-a'}),/owner_mismatch/);
 const equal=core.restoreDocumentRevision(s,p);assert.equal(equal.documents[0].title,'Andre');
 assert.equal(core.restoreDocumentRevision(equal,{...p,expectedRevision:5}),equal);
});
