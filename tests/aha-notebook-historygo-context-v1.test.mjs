import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../js/ahaNotebookCore.mjs';
import {validateNotebookWorkspace} from '../js/ahaNotebookCloudStore.mjs';
import {formatHistoryGoContextFragment,parseHistoryGoContextFragment,consumeHistoryGoContextFragment,historyGoContextProvenance} from '../js/ahaNotebookContext.mjs';
const now='2026-12-26T01:00:00Z',owner='owner-A';
const setup=()=>core.createNotebook(core.createWorkspace(owner),{ownerId:owner,id:'book-a',title:'Privat bok'});
const place={kind:'place',id:'criciuma_casa_da_cultura'};
const person={kind:'person',id:'mats_galleri',placeId:'ullevål_hageby'};
test('public context protocol round trips canonical IDs only, including Unicode',()=>{
 assert.equal(formatHistoryGoContextFragment(place),'#hgNote=1&kind=place&id=criciuma_casa_da_cultura');
 for(const c of [place,person,{kind:'knowledge',id:'ku_1',placeId:'oslo_s'},{kind:'fagverk',id:'sagene_kirke'}]){
  assert.deepEqual(parseHistoryGoContextFragment(formatHistoryGoContextFragment(c)),c);
 }
 assert.match(formatHistoryGoContextFragment(person),/ullev%C3%A5l_hageby/);
 assert.equal(parseHistoryGoContextFragment('#hgNote=2&kind=place&id=x'),null);
});
test('reject private payload, owner, token, redirect, malformed, duplicated and noncanonical context',()=>{
 for(const extra of ['text=private','title=private','ownerId=owner-A','noteId=one','body=%3Cscript%3E','access_token=secret','redirect=https%3A%2F%2Fexample.test','lat=1','id=other','kind=person','hgNote=1','place=x']){
  assert.equal(parseHistoryGoContextFragment(formatHistoryGoContextFragment(place)+'&'+extra),null,extra);
 }
 for(const bad of ['#hgNote=1&kind=place&id=','?hgNote=1&kind=place&id=x','#hgNote=1&kind=place&id=x+z','#hgNote=1&kind=place&id=%3Cscript%3E','#hgNote=1&kind=place&id=%2Fetc','#hgNote=1&kind=unknown&id=x','#hgNote=1&kind=place&id=%ZZ','#hgNote=1&kind=person&id=ø%CC%81']){
  assert.equal(parseHistoryGoContextFragment(bad),null,bad);
 }
 for(const input of [{...place,text:'private'},{...place,placeId:'other'},{...place,title:'private'},{kind:'person',id:'x',placeId:null},{kind:'place',id:'x'.repeat(121)}])assert.throws(()=>formatHistoryGoContextFragment(input),/invalid_historygo_context/);
});
test('consume only valid context, erase fragment once without exposing it, preserve path and query',()=>{
 const loc={hash:formatHistoryGoContextFragment(place),pathname:'/notes-workbench.html',search:'?stage=1'},calls=[];
 const history={state:{scroll:4},replaceState(state,title,url){calls.push([state,title,url]);loc.hash=''}};
 assert.deepEqual(consumeHistoryGoContextFragment(loc,history),place);assert.deepEqual(calls,[[{scroll:4},'','/notes-workbench.html?stage=1']]);
 assert.equal(consumeHistoryGoContextFragment(loc,history),null);
 loc.hash='#access_token=secret';assert.equal(consumeHistoryGoContextFragment(loc,history),null);assert.equal(calls.length,1);
 loc.hash=formatHistoryGoContextFragment(place);assert.equal(consumeHistoryGoContextFragment(loc,{replaceState(){throw Error('blocked')}}),null);
 assert.equal(consumeHistoryGoContextFragment(loc,{replaceState(){}}),null);
 assert.equal(consumeHistoryGoContextFragment({...loc,pathname:'//example.test'},{replaceState(){throw Error('must not call')}}),null);
});
test('explicit create produces exactly one blank private document with durable provenance; original workspace unchanged',()=>{
 const base=setup(),snapshot=structuredClone(base);
 const next=core.createHistoryGoContextDocument(base,{ownerId:owner,id:'new-link',notebookId:'book-a',title:'Stedsnotat',context:place,now});
 assert.deepEqual(base,snapshot);assert.equal(next.documents.length,1);const d=next.documents[0];
 assert.equal(d.id,'new-link');assert.equal(d.revision,1);assert.equal(d.visibility,'private');assert.equal(d.text,'');
 assert.deepEqual(d.provenance,{source:'historygo',origin:'public_context_v1',contextKind:'place',contextId:place.id,placeId:place.id});
 assert.equal(next.history.length,0);assert.equal(validateNotebookWorkspace(next,owner),true);
 const changed=core.saveDocument(next,{ownerId:owner,expectedRevision:1,now,document:{...d,provenance:{source:'forged'},blocks:[{type:'paragraph',runs:[{text:'Min tekst',marks:[]}]}]}});
 assert.deepEqual(changed.documents[0].provenance,d.provenance);assert.equal(changed.history.length,1);assert.deepEqual(changed.history[0].provenance,d.provenance);
 assert.equal(changed.documents[0].text,'Min tekst');
 const folder=core.createFolder(changed,{ownerId:owner,id:'folder-a',notebookId:'book-a',title:'Kontekst'});
 const moved=core.moveDocument(folder,{ownerId:owner,id:d.id,expectedRevision:2,notebookId:'book-a',folderId:'folder-a',now});
 assert.equal(moved.documents[0].folderId,'folder-a');assert.deepEqual(moved.documents[0].provenance,d.provenance);
 const trashed=core.trashDocument(moved,{ownerId:owner,id:d.id,expectedRevision:3,now});
 const restored=core.restoreDocument(trashed,{ownerId:owner,id:d.id,expectedRevision:4,now});
 assert.deepEqual(restored.documents[0].provenance,d.provenance);assert.equal(validateNotebookWorkspace(restored,owner),true);

 const exported=JSON.parse(core.exportDocument(changed,{ownerId:owner,id:d.id}));assert.deepEqual(exported.document.provenance,d.provenance);
});
test('reject unauthorized owner, missing folder, existing ID, malformed context and forged public provenance',()=>{
 const base=setup(),params={ownerId:owner,id:'new-link',notebookId:'book-a',title:'Notat',context:person,now};
 assert.throws(()=>core.createHistoryGoContextDocument(base,{...params,ownerId:'owner-B'}),/owner_mismatch/);
 assert.throws(()=>core.createHistoryGoContextDocument(base,{...params,folderId:'missing'}),/folder_missing/);
 assert.throws(()=>core.createHistoryGoContextDocument(base,{...params,context:{...person,noteText:'private'}}),/invalid_historygo_context/);
 const next=core.createHistoryGoContextDocument(base,params);
 assert.deepEqual(next.documents[0].provenance,historyGoContextProvenance(person));
 assert.throws(()=>core.createHistoryGoContextDocument(next,params),/revision_conflict/);
 const forged=structuredClone(next);forged.documents[0].provenance.placeId='other';
 // Changing an optional related place still has a valid structure, but the core
 // must never accept edits to an existing note's provenance via saveDocument.
 assert.deepEqual(core.saveDocument(next,{ownerId:owner,expectedRevision:1,now,document:forged.documents[0]}).documents[0].provenance,next.documents[0].provenance);
 forged.documents[0].provenance.personId='other';assert.equal(validateNotebookWorkspace(forged,owner),false);
 const extra=structuredClone(next);extra.documents[0].provenance.text='private';assert.equal(validateNotebookWorkspace(extra,owner),false);
});
