import * as core from './ahaNotebookCore.mjs';
import {validateNotebookWorkspace} from './ahaNotebookCloudStore.mjs';
import {mountNotebookWorkbench} from './ahaNotebookWorkbench.mjs';
// Only synthetic sample data and storage are available through this entrypoint.
const OWNER='synthetic-aha-notebook-demo',KEY='aha_notebook_synthetic_preview_v1';
function seed(){
 let s=core.createWorkspace(OWNER);
 s=core.createNotebook(s,{ownerId:OWNER,id:'example_book',title:'History Go'});
 s=core.createFolder(s,{ownerId:OWNER,id:'example_oslo',notebookId:'example_book',title:'Oslo'});
 s=core.createFolder(s,{ownerId:OWNER,id:'example_culture',notebookId:'example_book',parentId:'example_oslo',title:'Kultur'});
 s=core.createNotebook(s,{ownerId:OWNER,id:'example_personal',title:'Egne notater'});
 return core.importLegacyNote(s,{id:'example_note',title:'Saga kino – eksempel',text:'Et syntetisk eksempel på hvordan et stedsnotat kan bli et fullverdig dokument.\n\nHer kan jeg samle fakta, egne tanker og kilder.',placeId:'saga_kino',type:'place',createdAt:'2026-12-25T18:00:00Z',visibility:'private'},{ownerId:OWNER,source:'historygo',notebookId:'example_book',folderId:'example_culture'});
}
function load(){
 try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(validateNotebookWorkspace(s,OWNER)){ // synthetic namespace only
   for(const d of s.documents){if(d.ownerId!==OWNER)throw Error('owner_mismatch');core.documentText(d);}
   return s;
 }}catch{}
 return seed();
}

mountNotebookWorkbench({ownerId:OWNER,initialWorkspace:load(),persistDraft:(state,setStatus)=>{
 try{localStorage.setItem(KEY,JSON.stringify(state));setStatus('Lagret i utviklingsprøven');}
 catch{setStatus('Ikke lagret – lagringsfeil');}
}});
