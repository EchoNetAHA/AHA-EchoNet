import * as core from './ahaNotebookCore.mjs';
import {exportNotebookDocx,DOCX_MIME} from './ahaNotebookDocx.mjs';
import {importNotebookDocx} from './ahaNotebookDocxImport.mjs';
import {findNotebookText,replaceNotebookText} from './ahaNotebookFindReplace.mjs';
import {normalizeHistoryGoContext} from './ahaNotebookContext.mjs';
import {renderDocument,readDocumentBlocks,formatSelection,formatTextStyle,setParagraphAlignment,linkSelection,setBlockType,insertText,insertBlock} from './ahaNotebookDom.mjs';
import {validateNotebookWorkspace} from './ahaNotebookCloudStore.mjs';
// Shared editor, no authentication or persistence mechanism implied by the UI.
export function mountNotebookWorkbench({ownerId,initialWorkspace,persistDraft,modeLabel='Privat prøve',initialStatus='Privat utviklingsprøve',historyGoContext=null}={}){
 const OWNER=ownerId,copy=value=>JSON.parse(JSON.stringify(value));
 if(typeof persistDraft!=='function'||!validateNotebookWorkspace(initialWorkspace,OWNER))throw Error('invalid_workspace');
const $=id=>document.getElementById(id);
const now=()=>new Date().toISOString();
const makeId=prefix=>prefix+'_'+(crypto.randomUUID?.()||Date.now()+'_'+Math.random().toString(36).slice(2));
const paragraph=(text='')=>({type:'paragraph',runs:[{text,marks:[]}]});
let state=copy(initialWorkspace),bookId=null,folderId=null,selected=null,trashMode=false,timer=null,savedSelection=null,disposed=false,editorDirty=false,importGeneration=0,pendingImport=null,pendingFind=null,pendingContext=null,pendingVersion=null,pendingOrganization=null;
try{if(historyGoContext)pendingContext=normalizeHistoryGoContext(historyGoContext);}catch{}
const bindings=new AbortController();
const listen=(target,name,handler)=>target.addEventListener(name,handler,{signal:bindings.signal});
const undoStack=new Map(),redoStack=new Map();
function setStatus(message){if(!disposed)$('saveStatus').textContent=message;}
function persist(){if(disposed)return;try{persistDraft(copy(state),setStatus);}catch{setStatus('Ikke lagret – lagringsfeil');}}
function current(){return state?.documents.find(x=>x.id===selected);}
function button(label,handler,current=false,sub=null){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-current',String(current));b.addEventListener('click',()=>{if(!disposed)handler();});
 if(sub){let sm=document.createElement('small');sm.textContent=sub;b.append(sm);}return b;
}
function selectFolder(b,f=null){
 if(!flush())return false;clearOrganization();if(bookId!==b||folderId!==f){clearImport();clearFind();clearVersions();}bookId=b;folderId=f;trashMode=false;renderTree();renderList();
}
function renderTree(){
 const root=$('booksTree');root.replaceChildren();let ul=document.createElement('ul');
 const children=(list,b,parent,seen)=>{
  for(const f of state.folders.filter(x=>x.notebookId===b&&x.parentId===parent)){
   if(seen.has(f.id))continue;
   const li=document.createElement('li'),next=new Set(seen);next.add(f.id);
   li.append(button('▸ '+f.title,()=>selectFolder(b,f.id),!trashMode&&bookId===b&&folderId===f.id));
   const nested=document.createElement('ul');children(nested,b,f.id,next);if(nested.childNodes.length)li.append(nested);list.append(li);
  }
 };
 for(const book of state.notebooks){
  const li=document.createElement('li');li.append(button('▣ '+book.title,()=>selectFolder(book.id),!trashMode&&bookId===book.id&&folderId===null));
  const nested=document.createElement('ul');children(nested,book.id,null,new Set());if(nested.childNodes.length)li.append(nested);ul.append(li);
 }root.append(ul);$('trashView').setAttribute('aria-current',String(trashMode));
}
function folderName(d){const book=state.notebooks.find(x=>x.id===d.notebookId)?.title||'Notatbok';const chain=[];let f=d.folderId,seen=new Set();while(f&&!seen.has(f)){seen.add(f);const item=state.folders.find(x=>x.id===f);if(!item)break;chain.unshift(item.title);f=item.parentId;}return [book,...chain].join(' / ');}
function renderList(){
 const q=$('searchNotes').value.trim(),root=$('documentsList');root.replaceChildren();
 const rows=trashMode?core.search(state,{ownerId:OWNER,query:q,includeTrash:true}).filter(x=>x.deletedAt):
 q?core.search(state,{ownerId:OWNER,query:q}):state.documents.filter(x=>!x.deletedAt&&x.notebookId===bookId&&x.folderId===folderId);
 rows.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
 $('documentsTitle').textContent=trashMode?'Papirkurv':q?'Søkeresultater':'Dokumenter';
 $('newDocument').disabled=trashMode||!bookId;$('newFolder').disabled=trashMode||!bookId;$('docxImportButton').disabled=trashMode||!bookId;
 $('organizeSelection').disabled=trashMode||!bookId;
 for(const n of rows)root.append(button(n.title,()=>openDocument(n.id),n.id===selected,folderName(n)+' · '+new Date(n.updatedAt).toLocaleDateString('nb-NO')));
 if(!rows.length){const p=document.createElement('p');p.className='small';p.textContent=trashMode?'Papirkurven er tom.':'Ingen dokumenter her ennå.';root.append(p);}
 renderHistoryGoContext();
}
function renderMove(d){
 const select=$('moveTo');select.replaceChildren();
 for(const b of state.notebooks){
  const option=document.createElement('option');option.value=b.id+'|';option.textContent=b.title;select.append(option);
  for(const f of state.folders.filter(x=>x.notebookId===b.id)){const o=document.createElement('option');o.value=b.id+'|'+f.id;o.textContent=folderName({notebookId:b.id,folderId:f.id});select.append(o);}
 }select.value=d.notebookId+'|'+(d.folderId||'');
}
function updateWords(blocks){
 try{const text=core.documentText({blocks});$('wordCount').textContent=(text.trim()?text.trim().split(/\s+/u).length:0)+' ord';}catch{}
}
function syncPrintTitle(){
 $('printTitle').textContent=!disposed&&current()?($('documentTitle').value.trim()||'Uten tittel'):'';
}
function renderEditor(d){
 clearFind();clearVersions();editorDirty=false;
 $('emptyEditor').hidden=!!d;$('documentEditor').hidden=!d;
 if(!d){$('documentTitle').value='';$('printTitle').textContent='';$('documentBody').replaceChildren();$('documentContext').textContent='';$('wordCount').textContent='';$('moveTo').replaceChildren();savedSelection=null;return;}
 $('documentTitle').value=d.title;$('printTitle').textContent=d.title;$('documentTitle').readOnly=!!d.deletedAt;$('documentBody').contentEditable=String(!d.deletedAt);
 $('documentContext').textContent=folderName(d)+contextDescription(d.provenance)+' · '+modeLabel;
 renderDocument($('documentBody'),d);renderMove(d);updateWords(d.blocks);
 $('trashDocument').hidden=!!d.deletedAt;$('restoreDocument').hidden=!d.deletedAt;$('moveButton').disabled=!!d.deletedAt;
 document.querySelectorAll('.ribbon button,.ribbon select,.ribbon input,#linkForm input,#linkForm button').forEach(el=>el.disabled=!!d.deletedAt);
 $('undo').disabled=!!d.deletedAt||!(undoStack.get(d.id)||[]).length;$('redo').disabled=!!d.deletedAt||!(redoStack.get(d.id)||[]).length;
}
function openDocument(id){
 if(!flush())return false;selected=id;savedSelection=null;renderEditor(current());renderList();
}
function snapshot(d){return {title:d.title,blocks:JSON.parse(JSON.stringify(d.blocks))};}
function push(map,id,v){const items=map.get(id)||[];items.push(v);map.set(id,items.slice(-50));}
function flush(){
 if(disposed)return false;
 if(timer){clearTimeout(timer);timer=null;}
 if(!editorDirty)return true;
 const d=current();if(!d||d.deletedAt)return true;
 try{
   const title=$('documentTitle').value.trim()||'Uten tittel';
   const blocks=readDocumentBlocks($('documentBody'));
   if(title===d.title&&JSON.stringify(blocks)===JSON.stringify(d.blocks)){editorDirty=false;return true;}
   const next=core.saveDocument(state,{ownerId:OWNER,expectedRevision:d.revision,now:now(),document:{...d,title,blocks}});
   push(undoStack,d.id,snapshot(d));redoStack.delete(d.id);state=next;editorDirty=false;persist();updateWords(blocks);renderList();
   $('undo').disabled=false;$('redo').disabled=true;return true;
 }catch(e){setStatus('Ikke lagret: '+e.message);return false;}
}
function schedule(){if(disposed)return;if(!$('findPanel').hidden)invalidateFind('Dokumentet ble endret. Finn treff på nytt.');if(!$('versionPanel').hidden)clearVersions();editorDirty=true;if(timer)clearTimeout(timer);timer=setTimeout(flush,300);setStatus('Lagrer …');}
function applyHistory(from,to){
 if(!flush())return;const d=current(),items=from.get(d?.id)||[];
 if(!d||!items.length)return;
 const previous=items.pop();push(to,d.id,snapshot(d));
 state=core.saveDocument(state,{ownerId:OWNER,expectedRevision:d.revision,now:now(),document:{...d,...previous}});
 persist();renderEditor(current());renderList();
}
function useSelection(fn){
 const root=$('documentBody');root.focus();
 const s=document.getSelection();
 if(savedSelection&&root.contains(savedSelection.startContainer)&&root.contains(savedSelection.endContainer)){s.removeAllRanges();s.addRange(savedSelection);}
 try{if(fn(root,s)!==false)schedule();else setStatus('Merk tekst eller plasser markøren i dokumentet.');}
 catch(e){setStatus('Kan ikke utføre: '+e.message);}
}
listen(document,'selectionchange',()=>{const s=document.getSelection();if(s?.rangeCount){const r=s.getRangeAt(0),root=$('documentBody');if(root.contains(r.startContainer)&&root.contains(r.endContainer))savedSelection=r.cloneRange();}});
for(const b of document.querySelectorAll('.ribbon button'))listen(b,'mousedown',e=>e.preventDefault());
for(const b of document.querySelectorAll('[data-mark]'))listen(b,'click',()=>useSelection((root,s)=>formatSelection(root,b.dataset.mark,s)));
for(const b of document.querySelectorAll('[data-block]'))listen(b,'click',()=>useSelection((root,s)=>setBlockType(root,b.dataset.block,s)));
listen($('applyFontSize'),'click',()=>useSelection((root,s)=>formatTextStyle(root,'fontSize',Number($('ribbonFontSize').value),s)));
listen($('applyTextColor'),'click',()=>useSelection((root,s)=>formatTextStyle(root,'color',$('ribbonTextColor').value,s)));
for(const b of document.querySelectorAll('[data-align]'))listen(b,'click',()=>useSelection((root,s)=>setParagraphAlignment(root,b.dataset.align,s)));

$('bullets').onclick=()=>useSelection((r,s)=>insertBlock(r,{type:'list',ordered:false,items:[{blocks:[paragraph('Punkt')]}]},s));
$('numbers').onclick=()=>useSelection((r,s)=>insertBlock(r,{type:'list',ordered:true,items:[{blocks:[paragraph('Punkt')]}]},s));
$('table').onclick=()=>useSelection((r,s)=>insertBlock(r,{type:'table',rows:[[ {blocks:[paragraph('Overskrift 1')]},{blocks:[paragraph('Overskrift 2')]}],[{blocks:[paragraph('')]},{blocks:[paragraph('')]}]]},s));
$('rule').onclick=()=>useSelection((r,s)=>insertBlock(r,{type:'rule'},s));
$('linkForm').onsubmit=e=>{e.preventDefault();const url=$('linkAddress').value;useSelection((r,s)=>linkSelection(r,url,s));};
$('undo').onclick=()=>applyHistory(undoStack,redoStack);$('redo').onclick=()=>applyHistory(redoStack,undoStack);
function invalidateFind(message=''){
 pendingFind=null;$('findResults').replaceChildren();$('findResults').disabled=true;
 $('findReplaceOne').disabled=true;$('findReplaceAll').disabled=true;$('findStatus').textContent=message;
}
function clearFind(){
 invalidateFind();$('findPanel').hidden=true;$('findToggle').setAttribute('aria-expanded','false');
 $('findForm').reset();
}
function openFind(){
 const d=current();if(disposed||!d||d.deletedAt)return;
 clearVersions();$('findPanel').hidden=false;$('findToggle').setAttribute('aria-expanded','true');$('findQuery').focus();
}
function findFailure(error){
 const messages={invalid_query:'Skriv inntil 256 tegn å søke etter.',invalid_replacement:'Erstatningsteksten kan ha høyst 1000 tegn.',too_many_matches:'For mange treff (over 1000). Begrens søket.',replacement_size_limit:'Erstatningen ville gjøre dokumentet for stort.',invalid_match_selection:'Velg et gyldig treff.'};
 return messages[error?.message]||'Kunne ikke fullføre søket eller erstatningen. Dokumentet er beholdt.';
}
function findOptions(){return {query:$('findQuery').value,replacement:$('findReplacement').value,caseSensitive:$('findCase').checked};}
function previewFind(event){
 event.preventDefault();if(disposed||!flush())return;const d=current();if(!d||d.deletedAt)return;
 invalidateFind();
 const options=findOptions();
 try{
  const hits=findNotebookText(d.blocks,options.query,{caseSensitive:options.caseSensitive});
  pendingFind={...options,id:d.id,revision:d.revision,hits};
  for(const [i,match] of hits.entries()){
   const row=document.createElement('option');row.value=String(i);
   row.textContent=(i+1)+'. '+(match.before+'«'+match.text+'»'+match.after).replace(/\s+/gu,' ');
   $('findResults').append(row);
  }
  $('findStatus').textContent=hits.length+' treff. Endring skjer bare når du velger Erstatt.';
  $('findResults').disabled=!hits.length;$('findReplaceOne').disabled=!hits.length;$('findReplaceAll').disabled=!hits.length;
 }catch(error){invalidateFind(findFailure(error));}
}
function applyFind(all){
 if(disposed||!flush())return;
 const preview=pendingFind,d=current(),options=findOptions();
 if(!preview||!d||d.deletedAt||d.id!==preview.id||d.revision!==preview.revision||Object.keys(options).some(k=>options[k]!==preview[k])){
  invalidateFind('Dokument eller søk er endret. Finn treff på nytt.');return;
 }
 try{
  const chosen=all?null:[$('findResults').selectedIndex];
  const result=replaceNotebookText(d.blocks,preview.query,preview.replacement,{caseSensitive:preview.caseSensitive,indices:chosen});
  if(result.count){
   const next=core.saveDocument(state,{ownerId:OWNER,expectedRevision:d.revision,now:now(),document:{...d,blocks:result.blocks}});
   push(undoStack,d.id,snapshot(d));redoStack.delete(d.id);state=next;savedSelection=null;persist();
   renderEditor(current());renderList();
  }
  $('findQuery').value=options.query;$('findReplacement').value=options.replacement;$('findCase').checked=options.caseSensitive;
  $('findPanel').hidden=false;$('findToggle').setAttribute('aria-expanded','true');
  invalidateFind(result.count+' treff erstattet. Finn treff på nytt for å fortsette.');
 }catch(error){invalidateFind(findFailure(error));}
}
listen($('findToggle'),'click',()=>{if($('findPanel').hidden)openFind();else clearFind();});
listen($('findClose'),'click',()=>{clearFind();$('findToggle').focus();});
listen($('findForm'),'submit',previewFind);
for(const id of ['findQuery','findReplacement','findCase'])listen($(id),'input',()=>invalidateFind('Finn treff på nytt.'));
listen($('findReplaceOne'),'click',()=>applyFind(false));listen($('findReplaceAll'),'click',()=>applyFind(true));
function clearVersionPreview(){
 pendingVersion=null;$('versionPreview').replaceChildren();$('versionTitle').textContent='';$('versionRestore').disabled=true;
}
function clearVersions(){
 clearVersionPreview();$('versionSelect').replaceChildren();$('versionSelect').disabled=true;
 $('versionStatus').textContent='';$('versionPanel').hidden=true;$('versionToggle').setAttribute('aria-expanded','false');
}
function previewVersion(){
 clearVersionPreview();if(disposed)return;const d=current(),value=$('versionSelect').value;
 if(!d||d.deletedAt||!value)return;
 try{
  const revision=Number(value),old=core.readDocumentRevision(state,{ownerId:OWNER,id:d.id,revision});
  pendingVersion={id:d.id,expectedRevision:d.revision,revision};
  $('versionTitle').textContent=old.title;
  renderDocument($('versionPreview'),old);
  $('versionRestore').disabled=false;
 }catch(e){$('versionStatus').textContent='Kunne ikke vise denne versjonen.';}
}
function openVersions(){
 if(disposed||!flush())return;const d=current();if(!d||d.deletedAt)return;
 clearFind();clearVersions();$('versionPanel').hidden=false;$('versionToggle').setAttribute('aria-expanded','true');
 try{
  const rows=core.listDocumentRevisions(state,{ownerId:OWNER,id:d.id});
  $('versionStatus').textContent=rows.length+' tidligere versjoner. Aktiv revisjon: '+d.revision+'.';
  for(const version of rows){
   const op=document.createElement('option');op.value=String(version.revision);
   op.textContent='Revisjon '+version.revision+' · '+new Date(version.updatedAt).toLocaleString('nb-NO')+' · '+version.title;
   $('versionSelect').append(op);
  }
  $('versionSelect').disabled=!rows.length;if(rows.length)previewVersion();
 }catch(e){$('versionStatus').textContent='Versjonshistorikken kunne ikke bekreftes.';}
}
listen($('versionToggle'),'click',()=>{if($('versionPanel').hidden)openVersions();else clearVersions();});
listen($('versionClose'),'click',()=>{clearVersions();$('versionToggle').focus();});
listen($('versionSelect'),'change',previewVersion);
listen($('versionPreview'),'click',event=>{if(event.target.closest?.('a'))event.preventDefault();});
listen($('versionRestore'),'click',()=>{
 if(disposed||!flush())return;const d=current(),pending=pendingVersion;
 if(!d||d.deletedAt||!pending||d.id!==pending.id||d.revision!==pending.expectedRevision||String(pending.revision)!==$('versionSelect').value){
  clearVersionPreview();$('versionStatus').textContent='Dokumentet er endret. Åpne versjonshistorikken på nytt.';return;
 }
 try{
  const next=core.restoreDocumentRevision(state,{ownerId:OWNER,id:d.id,expectedRevision:d.revision,revision:pending.revision,now:now()});
  if(next===state){$('versionStatus').textContent='Denne versjonen har allerede samme tittel og innhold.';return;}
  push(undoStack,d.id,snapshot(d));redoStack.delete(d.id);state=next;savedSelection=null;persist();renderEditor(current());renderList();
 }catch(e){clearVersionPreview();$('versionStatus').textContent='Kunne ikke gjenopprette versjonen. Originalen er beholdt.';}
});
listen($('documentBody'),'input',schedule);listen($('documentTitle'),'input',()=>{syncPrintTitle();schedule();});
listen(window,'beforeprint',syncPrintTitle);
listen($('documentBody'),'paste',e=>{e.preventDefault();const text=e.clipboardData?.getData('text/plain')||'';insertText($('documentBody'),text);schedule();});
listen($('documentBody'),'drop',e=>e.preventDefault());
listen($('searchNotes'),'input',renderList);
function clearOrganization(){
 pendingOrganization=null;
 $('organizationPanel').hidden=true;$('organizeSelection').setAttribute('aria-expanded','false');
 $('organizationRenameForm').reset();$('organizationMoveForm').reset();$('organizationMoveForm').hidden=true;
 $('organizationName').value='';$('organizationParent').replaceChildren();$('organizationCurrent').textContent='';
}
function openOrganization(){
 if(disposed||trashMode||!bookId||!flush())return;
 const book=state.notebooks.find(x=>x.id===bookId),folder=folderId==null?null:state.folders.find(x=>x.id===folderId&&x.notebookId===bookId);
 if(!book||(folderId!=null&&!folder))return;
 clearOrganization();pendingOrganization={bookId,folderId};
 $('organizationCurrent').textContent=folderName({notebookId:bookId,folderId});
 $('organizationName').value=(folder||book).title;
 if(folder){
  try{
   for(const id of core.listFolderMoveTargets(state,{ownerId:OWNER,id:folder.id})){
    const option=document.createElement('option');option.value=id??'';
    option.textContent=id==null?book.title+' (øverst)':folderName({notebookId:bookId,folderId:id});
    $('organizationParent').append(option);
   }
   $('organizationParent').value=folder.parentId??'';$('organizationMoveForm').hidden=false;
  }catch{clearOrganization();setStatus('Kan ikke kontrollere mappehierarkiet.');return;}
 }
 $('organizationPanel').hidden=false;$('organizeSelection').setAttribute('aria-expanded','true');$('organizationName').focus();
}
function validOrganization(){
 return !disposed&&!trashMode&&pendingOrganization&&pendingOrganization.bookId===bookId&&pendingOrganization.folderId===folderId;
}
function applyOrganization(action){
 if(!validOrganization()||!flush())return;
 try{
  let next;
  if(action==='rename'){
   const title=$('organizationName').value;
   next=folderId==null?core.renameNotebook(state,{ownerId:OWNER,id:bookId,title}):core.renameFolder(state,{ownerId:OWNER,id:folderId,title});
  }else{
   if(folderId==null)return;
   const parentId=$('organizationParent').value||null;
   if(!core.listFolderMoveTargets(state,{ownerId:OWNER,id:folderId}).includes(parentId))throw Error('folder_invalid_destination');
   next=core.moveFolder(state,{ownerId:OWNER,id:folderId,parentId});
  }
  clearOrganization();
  if(next===state)return;
  // Flush edits before any hierarchy change. A changed path is not a
  // document revision, and a preview of Word import cannot go stale.
  clearImport();state=next;persist();renderTree();renderList();renderEditor(current());
 }catch(e){
  setStatus(e.message==='invalid_title'?'Skriv et gyldig navn.':'Kan ikke organisere denne mappen.');
 }
}
listen($('organizeSelection'),'click',()=>{$('organizationPanel').hidden?openOrganization():clearOrganization();});
listen($('organizationCancel'),'click',()=>{clearOrganization();$('organizeSelection').focus();});
listen($('organizationRenameForm'),'submit',e=>{e.preventDefault();applyOrganization('rename');});
listen($('organizationMoveForm'),'submit',e=>{e.preventDefault();applyOrganization('move');});

$('newBook').onclick=()=>{clearOrganization();$('bookForm').hidden=false;$('bookName').focus();};
$('newFolder').onclick=()=>{clearOrganization();$('folderForm').hidden=false;$('folderName').focus();};
for(const el of document.querySelectorAll('[data-cancel]'))el.onclick=()=>$(el.dataset.cancel+'Form').hidden=true;
$('bookForm').onsubmit=e=>{e.preventDefault();if(!flush())return;try{const id=makeId('book');state=core.createNotebook(state,{ownerId:OWNER,id,title:$('bookName').value});$('bookForm').reset();$('bookForm').hidden=true;persist();selectFolder(id);}catch(e){setStatus(e.message);}};
$('folderForm').onsubmit=e=>{e.preventDefault();if(!flush())return;try{const id=makeId('folder');state=core.createFolder(state,{ownerId:OWNER,id,notebookId:bookId,parentId:folderId,title:$('folderName').value});$('folderForm').reset();$('folderForm').hidden=true;persist();selectFolder(bookId,id);}catch(e){setStatus(e.message);}};
$('newDocument').onclick=()=>{if(!flush())return;try{const id=makeId('note');state=core.saveDocument(state,{ownerId:OWNER,expectedRevision:0,now:now(),document:{id,notebookId:bookId,folderId,title:'Uten tittel',blocks:[paragraph()]}});persist();openDocument(id);$('documentTitle').focus();$('documentTitle').select();}catch(e){setStatus(e.message);}};
const contextKinds={place:'Sted',person:'Person',fagverk:'Fagverk',knowledge:'Kunnskapsobjekt'};
function contextDescription(provenance){
 if(provenance?.origin==='public_context_v1'){
  const label=contextKinds[provenance.contextKind]||'Emne';
  return ' · History Go · '+label+': '+provenance.contextId+
   (provenance.placeId&&provenance.placeId!==provenance.contextId?' · Sted: '+provenance.placeId:'');
 }
 return provenance?.placeId?' · Sted: '+provenance.placeId:'';
}
function renderHistoryGoContext(){
 const panel=$('historyGoContextPreview'),button=$('historyGoContextCreate');
 if(!pendingContext){panel.hidden=true;button.disabled=true;return;}
 panel.hidden=false;
 const c=pendingContext;
 $('historyGoContextSubject').textContent=contextKinds[c.kind]+': '+c.id+(c.placeId?' · Sted: '+c.placeId:'');
 const ready=!trashMode&&state.notebooks.some(b=>b.id===bookId)&&
  (folderId===null||state.folders.some(f=>f.id===folderId&&f.notebookId===bookId));
 $('historyGoContextDestination').textContent=ready?'Nytt privat notat i '+folderName({notebookId:bookId,folderId}):'Opprett eller velg en notatbok og eventuelt en mappe.';
 button.disabled=!ready;
}
function clearHistoryGoContext(){
 pendingContext=null;$('historyGoContextTitle').value='';
 $('historyGoContextSubject').textContent='';$('historyGoContextDestination').textContent='';
 $('historyGoContextPreview').hidden=true;$('historyGoContextCreate').disabled=true;
}
listen($('historyGoContextCancel'),'click',clearHistoryGoContext);
listen($('historyGoContextCreate'),'click',()=>{
 if(disposed||!pendingContext||trashMode||$('historyGoContextCreate').disabled||!flush())return;
 try{
  const noteId=makeId('note');
  const next=core.createHistoryGoContextDocument(state,{ownerId:OWNER,id:noteId,notebookId:bookId,folderId,
   title:$('historyGoContextTitle').value,context:pendingContext,now:now()});
  state=next;clearHistoryGoContext();persist();openDocument(noteId);$('documentBody').focus();
 }catch(error){setStatus('Kunne ikke opprette privat notat. Kontroller tittel og mappe.');}
});
const importWarningMessages={
 page_layout_not_preserved:'Sideoppsett importeres ikke fullt ut. Notatboken bruker sitt eget dokumentoppsett.',
 font_not_preserved:'Skrifttype kan avvike fra Word.',
 font_size_not_preserved:'Enkelte skriftstørrelser støttes ikke ennå.',
 color_not_preserved:'Enkelte temafarger støttes ikke ennå.',
 character_style_not_preserved:'Egendefinerte tegnstiler importeres ikke fullt ut.',
 advanced_run_format_not_preserved:'Avansert tegnformatering importeres ikke fullt ut.',
 paragraph_style_not_preserved:'Egendefinerte avsnittsstiler importeres som vanlige avsnitt.',
 advanced_paragraph_format_not_preserved:'Avansert avsnittsformatering importeres ikke fullt ut.',
 paragraph_alignment_not_preserved:'Enkelte avsnittsjusteringer støttes ikke ennå.',
 internal_bookmark_link_not_preserved:'Interne bokmerkelenker beholdes som tekst.',
 bookmark_not_preserved:'Interne bokmerker importeres ikke ennå.',
 list_start_reset:'Nummererte lister starter på nytt fra 1.'
};
function clearImport(){
 importGeneration++;pendingImport=null;$('docxImportInput').value='';$('docxImportPreview').hidden=true;
 for(const id of ['docxImportTitle','docxImportContext','docxImportWarnings'])$(id).textContent='';
}
function importError(reason){
 const messages={
  unsupported_docx_content:'Filen har innhold som ikke støttes ennå, for eksempel bilder, makroer, innebygde filer, kommentarer eller spor endringer.',
  unsupported_merged_table_cells:'Sammenslåtte tabellceller støttes ikke ennå.',
  unsupported_list_numbering:'Denne typen nummerert liste støttes ikke ennå.',
  unsupported_orphan_list_level:'Dokumentets listenivå kan ikke importeres sikkert.',
  unsupported_page_break:'Egne sideskift støttes ikke ennå.',
  unsafe_xml:'Filen har utrygg XML-struktur.',
  unsafe_external_relationship:'Filen har eksterne aktive dokumentkoblinger.',
  unsafe_hyperlink:'Filen har en utrygg lenke.',
  zip_size_limit:'Filen er for stor for sikker import.',
  deflate_unavailable:'Denne nettleseren støtter ikke komprimeringen i Word-filen.'
 };
 return 'Kunne ikke importere Word-dokumentet. '+(messages[reason]||'Filen er ugyldig eller har et format som ikke støttes ennå.')+' Originalen er ikke endret.';
}
listen($('docxImportButton'),'click',()=>{
 if(!disposed&&bookId&&!trashMode&&flush())$('docxImportInput').click();
});
listen($('docxImportInput'),'change',async()=>{
 const file=$('docxImportInput').files?.[0];clearImport();
 if(!file||disposed||!bookId||trashMode||!flush())return;
 const token=importGeneration,targetBook=bookId,targetFolder=folderId;
 try{
  if(file.size>16*1024*1024)throw Error('zip_size_limit');
  setStatus('Leser Word-dokument …');
  const result=await importNotebookDocx(new Uint8Array(await file.arrayBuffer()),{fallbackTitle:file.name.replace(/\.docx$/i,'')});
  if(disposed||token!==importGeneration)return;
  if(targetBook!==bookId||targetFolder!==folderId||trashMode){clearImport();setStatus('Mappe endret. Velg Word-filen på nytt.');return;}
  pendingImport={result,bookId:targetBook,folderId:targetFolder};
  $('docxImportTitle').textContent=result.title;
  $('docxImportContext').textContent='Importeres som et nytt notat i '+folderName({notebookId:targetBook,folderId:targetFolder})+'. Originalfilen endres ikke.';
  $('docxImportWarnings').textContent=result.warnings.map(w=>importWarningMessages[w]||'Enkelte avanserte Word-funksjoner er ikke bevart.').join(' ');
  $('docxImportPreview').hidden=false;setStatus('Word-dokument klart for import.');
 }catch(e){if(!disposed&&token===importGeneration){clearImport();setStatus(importError(e?.message));}}
});
listen($('docxImportCancel'),'click',()=>{clearImport();setStatus('Import avbrutt. Ingen notater endret.');});
listen($('docxImportConfirm'),'click',()=>{
 if(!pendingImport||disposed||!flush())return;
 const choice=pendingImport;
 if(choice.bookId!==bookId||choice.folderId!==folderId||trashMode){clearImport();setStatus('Mappe endret. Velg Word-filen på nytt.');return;}
 try{
  const id=makeId('note');state=core.saveDocument(state,{ownerId:OWNER,expectedRevision:0,now:now(),document:{id,notebookId:bookId,folderId,title:choice.result.title,blocks:choice.result.blocks}});
  clearImport();persist();openDocument(id);
 }catch(e){setStatus(importError(e?.message));}
});
$('moveButton').onclick=()=>{if(!flush())return;try{const d=current(),[book,folder]=$('moveTo').value.split('|');state=core.moveDocument(state,{ownerId:OWNER,id:d.id,expectedRevision:d.revision,notebookId:book,folderId:folder||null,now:now()});persist();selectFolder(book,folder||null);renderEditor(current());}catch(e){setStatus(e.message);}};
$('trashView').onclick=()=>{if(!flush())return;clearOrganization();clearImport();trashMode=true;selected=null;renderTree();renderList();renderEditor(null);};
$('trashDocument').onclick=()=>{if(!flush())return;const d=current();if(!d)return;clearOrganization();state=core.trashDocument(state,{ownerId:OWNER,id:d.id,expectedRevision:d.revision,now:now()});persist();selected=null;renderList();renderEditor(null);};
$('restoreDocument').onclick=()=>{const d=current();if(!d)return;state=core.restoreDocument(state,{ownerId:OWNER,id:d.id,expectedRevision:d.revision,now:now()});persist();selectFolder(d.notebookId,d.folderId);renderEditor(current());};
function download(data,name,mime){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:mime}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('exportJson').onclick=()=>{if(!flush())return;const d=current();download(core.exportDocument(state,{ownerId:OWNER,id:d.id}),d.id+'.json','application/json');};
$('exportText').onclick=()=>{if(!flush())return;const d=current();download(d.title+'\n\n'+core.documentText(d),d.id+'.txt','text/plain');};
$('exportDocx').onclick=()=>{
 if(!flush())return;const d=current();if(!d)return;
 try{const bytes=exportNotebookDocx(state,{ownerId:OWNER,id:d.id});download(bytes,d.id+'.docx',DOCX_MIME);setStatus('Word-dokument eksportert');}
 catch(e){setStatus(e.message==='unsupported_attachment'?'Word-eksport støtter ikke vedlegg ennå. Originalen er beholdt.':'Kunne ikke eksportere Word-dokumentet: '+e.message);}
};
$('printDoc').onclick=()=>{if(flush()&&current()){syncPrintTitle();window.print();}};
listen(window,'pagehide',flush);
function initializeView(preferred={}){
 const active=state.documents.filter(d=>!d.deletedAt);
 let first=active.find(d=>d.id===preferred.id);
 const hasBook=state.notebooks.some(b=>b.id===preferred.bookId);
 if(!first&&hasBook){
  const folder=state.folders.find(f=>f.id===preferred.folderId&&f.notebookId===preferred.bookId);
  const wantedFolder=folder?.id??null;
  first=active.find(d=>d.notebookId===preferred.bookId&&d.folderId===wantedFolder);
  bookId=preferred.bookId;folderId=wantedFolder;
 }else{
  first=first??active[0];bookId=first?.notebookId??state.notebooks[0]?.id??null;folderId=first?.folderId??null;
 }
 selected=null;trashMode=false;savedSelection=null;editorDirty=false;
 $('searchNotes').value='';renderTree();renderList();openDocument(first?.id??null);
}
function replaceWorkspace(next,{status,preferredId}={}){
 if(disposed||!validateNotebookWorkspace(next,OWNER))throw Error('invalid_workspace');
 clearOrganization();clearImport();clearHistoryGoContext();
 if(timer){clearTimeout(timer);timer=null;}
 const preferred={id:preferredId??selected,bookId,folderId};undoStack.clear();redoStack.clear();state=copy(next);initializeView(preferred);if(status)setStatus(status);
}
function dispose(){
 if(disposed)return;clearOrganization();clearImport();clearFind();clearVersions();clearHistoryGoContext();disposed=true;if(timer){clearTimeout(timer);timer=null;}
 bindings.abort();
 for(const id of ['bullets','numbers','table','rule','undo','redo','newBook','newFolder','newDocument','moveButton','trashView','trashDocument','restoreDocument','exportJson','exportText','exportDocx','printDoc'])$(id).onclick=null;
 for(const id of ['linkForm','bookForm','folderForm']){$(id).onsubmit=null;$(id).reset();$(id).hidden=id!=='linkForm';}
 for(const el of document.querySelectorAll('[data-cancel]'))el.onclick=null;
 for(const id of ['booksTree','documentsList','documentBody','moveTo'])$(id).replaceChildren();
 for(const id of ['documentTitle','searchNotes','bookName','folderName','linkAddress'])$(id).value='';
 for(const id of ['documentContext','wordCount','printTitle'])$(id).textContent='';
 $('organizeSelection').disabled=true;$('documentBody').contentEditable='false';$('documentEditor').hidden=true;$('emptyEditor').hidden=false;
 undoStack.clear();redoStack.clear();savedSelection=null;state=null;bookId=null;folderId=null;selected=null;
}
if(pendingContext)$('historyGoContextTitle').value='Notat om '+pendingContext.id.replace(/_/g,' ');
initializeView();setStatus(initialStatus);
return Object.freeze({flush,replaceWorkspace,dispose,selection:()=>({bookId,folderId}),setStatus});

}
