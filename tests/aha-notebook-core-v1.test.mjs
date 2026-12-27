import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../js/ahaNotebookCore.mjs';

const owner='test-owner';
const now='2026-12-25T18:40:00.000Z';
const para=(text,marks=[])=>({type:'paragraph',runs:[{text,marks}]});
const stateAndFolder=()=>{
 let s=core.createWorkspace(owner);
 s=core.createNotebook(s,{ownerId:owner,id:'book',title:'Oslo'});
 s=core.createFolder(s,{ownerId:owner,id:'folder',notebookId:'book',parentId:null,title:'Kultur'});
 return s;
};
test('legacy History Go note preserves exact ID, whitespace, provenance, privacy and plain projection',()=>{
 let s=stateAndFolder();
 const legacy={id:'note_123',title:'Saga kino',text:'  sak\n\nTanke  ',placeId:'saga_kino',personId:null,categoryId:'film',createdAt:now,visibility:'private',type:'place'};
 s=core.importLegacyNote(s,legacy,{ownerId:owner,source:'historygo',notebookId:'book',folderId:'folder'});
 const d=s.documents[0];
 assert.equal(d.id,'note_123');assert.equal(d.title,'Saga kino');assert.equal(core.documentText(d),legacy.text);
 assert.equal(d.provenance.placeId,'saga_kino');assert.equal(d.provenance.categoryId,'film');
 assert.equal(d.ownerId,owner);assert.equal(d.visibility,'private');assert.equal(d.createdAt,now);
 const again=core.importLegacyNote(s,legacy,{ownerId:owner,source:'historygo',notebookId:'book',folderId:'folder'});
 assert.deepEqual(again,s);
});
test('new document preserves headings, inline marks, links, nested list and tables as structured JSON',()=>{
 let s=stateAndFolder();
 const blocks=[{type:'heading',level:1,runs:[{text:'Historie',marks:['bold']}]},
 {type:'paragraph',runs:[{text:'Kilde',marks:['italic'],href:'https://example.org/source'},{text:' og notat',marks:['underline']}]},
 {type:'list',ordered:true,items:[{blocks:[para('Punkt 1'),{type:'list',ordered:false,items:[{blocks:[para('underpunkt')]}]}]}]},
 {type:'table',rows:[[{blocks:[para('A')]},{blocks:[para('B')]}],[{blocks:[para('C')]},{blocks:[para('D')]}]]}];
 s=core.saveDocument(s,{ownerId:owner,expectedRevision:0,document:{id:'d1',notebookId:'book',folderId:'folder',title:'Kapittel',blocks,createdAt:now},now});
 const d=s.documents[0];assert.equal(d.revision,1);assert.deepEqual(d.blocks,blocks);
 assert.deepEqual(JSON.parse(core.exportDocument(s,{ownerId:owner,id:'d1'})).document.blocks,blocks);
 assert.match(core.documentText(d),/underpunkt/);assert.match(core.documentText(d),/C\tD/);
});
test('folders cannot be cyclic or moved across notebook roots without explicit document migration',()=>{
 let s=stateAndFolder();
 s=core.createFolder(s,{ownerId:owner,id:'child',notebookId:'book',parentId:'folder',title:'Under'});
 s=core.createNotebook(s,{ownerId:owner,id:'other',title:'Annet'});
 s=core.createFolder(s,{ownerId:owner,id:'otherf',notebookId:'other',title:'Mappe'});
 const before=JSON.stringify(s);
 assert.throws(()=>core.moveFolder(s,{ownerId:owner,id:'folder',parentId:'child'}),/folder_cycle/);
 assert.throws(()=>core.moveFolder(s,{ownerId:owner,id:'folder',parentId:'otherf'}),/folder_notebook_mismatch/);
 assert.equal(JSON.stringify(s),before);
});
test('owner isolation and stale revisions reject writes; snapshots and plain text remain unchanged',()=>{
 let s=stateAndFolder();
 s=core.saveDocument(s,{ownerId:owner,expectedRevision:0,now,document:{id:'doc',title:'Start',notebookId:'book',folderId:'folder',blocks:[para('før')],createdAt:now}});
 const before=JSON.stringify(s);
 assert.throws(()=>core.saveDocument(s,{ownerId:'foreign',expectedRevision:1,document:{...s.documents[0],title:'oops'},now}),/owner_mismatch/);
 assert.throws(()=>core.saveDocument(s,{ownerId:owner,expectedRevision:0,document:{...s.documents[0],title:'oops'},now}),/revision_conflict/);
 assert.equal(JSON.stringify(s),before);
 const updated=core.saveDocument(s,{ownerId:owner,expectedRevision:1,document:{...s.documents[0],blocks:[para('etter')]},now:'2026-12-25T18:41:00.000Z'});
 assert.equal(core.documentText(updated.documents[0]),'etter');
 assert.equal(core.documentText(updated.history[0]),'før');assert.equal(JSON.stringify(s),before);
});
test('unsafe URLs, unknown rich document nodes, duplicate mismatched legacy ID and foreign owner fail closed',()=>{
 let s=stateAndFolder();
 for(const blocks of [[{type:'paragraph',runs:[{text:'click',marks:[],href:'javascript:alert(1)'}]}],[{type:'script',text:'alert(1)'}],[{type:'paragraph',runs:[{text:'bad',marks:['script']}]}]]) {
  assert.throws(()=>core.saveDocument(s,{ownerId:owner,expectedRevision:0,document:{id:'bad',notebookId:'book',title:'Bad',blocks},now}),/invalid_/);
 }
 const legacy={id:'same',text:'original',title:'A',created_at:now};
 s=core.importLegacyNote(s,legacy,{ownerId:owner,source:'aha_notes',notebookId:'book'});
 assert.throws(()=>core.importLegacyNote(s,{...legacy,text:'other'},{ownerId:owner,source:'historygo',notebookId:'book'}),/legacy_id_collision/);
 assert.throws(()=>core.search(s,{ownerId:'foreign',query:'original'}),/owner_mismatch/);
});
test('move document to nested folder, trash, search and restore use revisions and preserve provenance',()=>{
 let s=stateAndFolder();s=core.createFolder(s,{ownerId:owner,id:'child',notebookId:'book',parentId:'folder',title:'Under'});
 s=core.importLegacyNote(s,{id:'d',title:'Saga',text:'Kino',placeId:'saga',createdAt:now},{ownerId:owner,source:'historygo',notebookId:'book',folderId:'folder'});
 s=core.moveDocument(s,{ownerId:owner,id:'d',notebookId:'book',folderId:'child',expectedRevision:1,now});
 assert.equal(s.documents[0].folderId,'child');
 s=core.trashDocument(s,{ownerId:owner,id:'d',expectedRevision:2,now});
 assert.equal(core.search(s,{ownerId:owner,query:'Kino'}).length,0);
 assert.equal(core.search(s,{ownerId:owner,query:'Kino',includeTrash:true}).length,1);
 s=core.restoreDocument(s,{ownerId:owner,id:'d',expectedRevision:3,now});
 assert.equal(core.search(s,{ownerId:owner,query:'kino'}).length,1);
 assert.equal(s.documents[0].provenance.placeId,'saga');assert.equal(s.documents[0].revision,4);
});
