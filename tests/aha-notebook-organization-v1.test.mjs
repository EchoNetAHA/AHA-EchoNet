import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../js/ahaNotebookCore.mjs';
const owner='owner-a',now='2026-12-26T00:00:00Z';
function seed(){
 let w=core.createWorkspace(owner);
 w=core.createNotebook(w,{ownerId:owner,id:'a',title:'Bok A'});
 w=core.createNotebook(w,{ownerId:owner,id:'b',title:'Bok B'});
 for(const f of [{id:'parent',notebookId:'a',title:'Forelder'},{id:'child',notebookId:'a',parentId:'parent',title:'Barn'},{id:'grandchild',notebookId:'a',parentId:'child',title:'Barnebarn'},{id:'sibling',notebookId:'a',title:'Søsken'},{id:'foreign',notebookId:'b',title:'Annen bok'}])w=core.createFolder(w,{ownerId:owner,...f});
 w=core.saveDocument(w,{ownerId:owner,expectedRevision:0,now,document:{id:'doc',notebookId:'a',folderId:'grandchild',title:'Notat',blocks:[{type:'paragraph',runs:[{text:'Først',marks:[]}]}]}});
 w=core.saveDocument(w,{ownerId:owner,expectedRevision:1,now,document:{id:'doc',title:'Notat',blocks:[{type:'paragraph',runs:[{text:'Ny tekst',marks:['bold']}]}]}});
 return w;
}
test('rename book and folder keeps every other row and note history identical',()=>{
 const w=seed(),before=structuredClone(w);
 const b=core.renameNotebook(w,{ownerId:owner,id:'a',title:'  Ny bok  '});
 const f=core.renameFolder(b,{ownerId:owner,id:'parent',title:'Ny mappe'});
 assert.deepEqual(w,before);assert.equal(f.notebooks[0].title,'Ny bok');assert.equal(f.folders[0].title,'Ny mappe');
 assert.deepEqual(f.notebooks[1],w.notebooks[1]);assert.deepEqual(f.folders.slice(1),w.folders.slice(1));
 for(const key of ['documents','history'])assert.deepEqual(f[key],w[key]);
 assert.equal(core.renameFolder(f,{ownerId:owner,id:'parent',title:'Ny mappe'}),f);
 assert.equal(core.renameNotebook(f,{ownerId:owner,id:'a',title:'Ny bok'}),f);
 for(const fn of [core.renameFolder,core.renameNotebook])assert.throws(()=>fn(w,{ownerId:'owner-b',id:'parent',title:'Ulovlig'}),/owner_mismatch/);
 assert.throws(()=>core.renameFolder(w,{ownerId:owner,id:'missing',title:'Nevn'}),/folder_missing/);
 assert.throws(()=>core.renameNotebook(w,{ownerId:owner,id:'missing',title:'Nevn'}),/notebook_missing/);
 assert.throws(()=>core.renameFolder(w,{ownerId:owner,id:'parent',title:' '}),/invalid_title/);
});
test('move destinations exclude self, descendants, and other books; moving preserves the whole subtree and notes',()=>{
 const w=seed(),before=structuredClone(w);
 assert.deepEqual(core.listFolderMoveTargets(w,{ownerId:owner,id:'parent'}),[null,'sibling']);
 assert.deepEqual(core.listFolderMoveTargets(w,{ownerId:owner,id:'child'}),[null,'parent','sibling']);
 assert.throws(()=>core.listFolderMoveTargets(w,{ownerId:'owner-b',id:'parent'}),/owner_mismatch/);
 for(const parentId of ['parent','child','grandchild'])assert.throws(()=>core.moveFolder(w,{ownerId:owner,id:'parent',parentId}),/folder_cycle/);
 assert.throws(()=>core.moveFolder(w,{ownerId:owner,id:'parent',parentId:'foreign'}),/folder_notebook_mismatch/);
 const moved=core.moveFolder(w,{ownerId:owner,id:'parent',parentId:'sibling'});
 assert.deepEqual(w,before);assert.equal(moved.folders[0].parentId,'sibling');assert.deepEqual(moved.folders.slice(1),w.folders.slice(1));
 for(const key of ['notebooks','documents','history'])assert.deepEqual(moved[key],w[key]);
 assert.equal(core.moveFolder(moved,{ownerId:owner,id:'parent',parentId:'sibling'}),moved);
});
