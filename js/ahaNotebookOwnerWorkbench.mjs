/* Owner-bound editor adapter. Only explicitly invoked by a private integration
 * harness until real staging is approved. Production entrypoint remains
 * ahaNotebookSyntheticWorkbench and never invokes this module. */
import {mountNotebookWorkbench} from './ahaNotebookWorkbench.mjs';
const failure=reason=>({ok:false,reason});
export async function mountOwnerNotebookWorkbench({session,ownerId,authEvents=window,historyGoContext=null,allowLegacyImport=true}={}){
 const $=id=>document.getElementById(id),layout=document.querySelector('.notebook-layout');
 if(!session||typeof ownerId!=='string'||!ownerId||!layout)throw Error('invalid_owner_workbench');
 const bindings=new AbortController(),listen=(node,type,handler)=>node.addEventListener(type,handler,{signal:bindings.signal});
 let mounted=null,disposed=false,draining=null;
 const status=text=>{if(!disposed){$('saveStatus').textContent=text;$('ownerSyncStatus').textContent=/^(Lagringskonflikt|Ikke lagret)/.test(text)?text:'';}};
 const showLegacy=text=>{if(!disposed)$('ownerLegacyStatus').textContent=text;};
 function clearLegacy(){
  $('ownerLegacyList').replaceChildren();$('ownerLegacyApply').hidden=true;$('ownerLegacyStatus').textContent='';
 }
 function stop(message='Notatboken er lukket.'){
  if(disposed)return;disposed=true;bindings.abort();session.dispose();mounted?.dispose();
  // Clear the actual DOM, including a pending legacy picker, rather than just
  // hiding the former owner's notes. No cached owner data gets reused.
  clearLegacy();$('ownerSyncStatus').textContent='';$('ownerControls').hidden=true;layout.hidden=true;$('saveStatus').textContent=message;
 }
 function ownerChanged(event){
  if((event?.detail?.user?.id??null)!==ownerId)stop('Kontoen ble endret. Åpne notatboken på nytt.');
 }
 listen(authEvents,'aha:auth-ready',ownerChanged);
 $('ownerControls').hidden=true;layout.hidden=true;status('Kontrollerer eier …');
 const opened=await session.open(ownerId);
 if(disposed)return failure('stale_session');
 if(!opened.ok){stop('Kunne ikke åpne privat notatbok: '+opened.reason);return opened;}
 if(session.view().ownerId!==ownerId){stop('Kunne ikke bekrefte eier.');return failure('owner_mismatch');}
 function resultMessage(reason){
  return ['revision_conflict','conflict_resolution_required','identity_verification_unavailable','save_receipt_mismatch'].includes(reason)
   ? 'Lagringskonflikt – lokal kladd er beholdt. Velg serverversjon bare hvis du vil forkaste kladden.'
   : 'Ikke lagret – lokal kladd er beholdt. Prøv igjen.';
 }
 async function drain(){
  if(disposed)return failure('session_closed');
  if(draining)return draining;
  draining=(async()=>{
   while(!disposed&&session.view().dirty){
    if(session.view().status==='conflict'){status(resultMessage('conflict_resolution_required'));return failure('conflict_resolution_required');}
    status('Lagrer i privat eierøkt …');
    const result=await session.save();
    if(disposed)return failure('stale_session');
    if(!result.ok){
     if(session.view().workspace===null){stop('Kunne ikke bekrefte eier. Åpne notatboken på nytt.');return result;}
     status(resultMessage(result.reason));return result;
    }
   }
   if(!disposed)status('Lagret i privat eierøkt');
   return {ok:true};
  })();
  try{return await draining;}finally{draining=null;}
 }
 mounted=mountNotebookWorkbench({ownerId,initialWorkspace:session.view().workspace,historyGoContext,modeLabel:'Privat eierøkt',initialStatus:'Privat eierøkt',
  persistDraft(next){
   if(disposed)return;
   const result=session.edit(()=>next);
   if(!result.ok){status(resultMessage(result.reason));return;}
   if(!result.unchanged)void drain();
  }
 });
 layout.hidden=false;$('ownerControls').hidden=false;$('ownerLegacyPreview').hidden=!allowLegacyImport;clearLegacy();$('ownerSyncStatus').textContent='';
 listen($('ownerRetrySave'),'click',()=>{if(mounted.flush())void drain();});
 listen($('ownerReload'),'click',async()=>{
  if(!mounted.flush()||disposed)return;
  if(session.view().status==='saving'){status('Vent til den pågående lagringen er avsluttet.');return;}
  const dirty=session.view().dirty;
  if(dirty&&!window.confirm('Forkaste den ulagrede lokale kladden og åpne serverversjonen?'))return;
  const result=await session.reload({discardConfirmed:dirty});
  if(disposed)return;
  if(result.ok){clearLegacy();mounted.replaceWorkspace(session.view().workspace,{status:'Serverversjon lastet inn.'});status('Serverversjon lastet inn.');}
  else if(session.view().workspace===null)stop('Kunne ikke bekrefte eier. Åpne notatboken på nytt.');
  else status(resultMessage(result.reason));
 });
 if(allowLegacyImport)listen($('ownerLegacyPreview'),'click',async()=>{
  if(!mounted.flush()||disposed)return;clearLegacy();showLegacy('Henter dine tidligere notater …');
  const result=await session.previewLegacyImport();
  if(disposed)return;
  if(!result.ok){showLegacy('Kunne ikke hente tidligere notater: '+result.reason);return;}
  const rows=session.view().legacyPreview||[];
  showLegacy(rows.length+' tidligere notater. Velg de du vil kopiere; originalene endres ikke.');
  for(const row of rows){
   const label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.value=row.id;
   label.append(box,document.createTextNode(row.title||'Uten tittel'));$('ownerLegacyList').append(label);
  }
  $('ownerLegacyApply').hidden=!rows.length;
 });
 if(allowLegacyImport)listen($('ownerLegacyApply'),'click',()=>{
  if(!mounted.flush()||disposed)return;const {bookId,folderId}=mounted.selection();
  if(!bookId){showLegacy('Opprett eller velg en notatbok først.');return;}
  const selectedIds=Array.from($('ownerLegacyList').querySelectorAll('input[type="checkbox"]:checked'),el=>el.value);
  const result=session.applyLegacyImport({selectedIds,notebookId:bookId,folderId});
  if(!result.ok){showLegacy('Kunne ikke kopiere valget: '+result.reason);return;}
  clearLegacy();mounted.replaceWorkspace(session.view().workspace,{preferredId:selectedIds[0]});void drain();
 });
 listen(window,'beforeunload',event=>{if(!disposed&&session.view().dirty){event.preventDefault();event.returnValue='';}});
 return Object.freeze({ok:true,dispose:stop});
}
