import {checkNotebookPilotAccess} from './ahaNotebookProductionPilot.mjs';
const link=document.getElementById('ahaNotebookPilotLink');
if(link){
 let generation=0;
 const refresh=()=>{const id=++generation;link.hidden=true;void checkNotebookPilotAccess().then(ok=>{if(id===generation)link.hidden=!ok});};
 window.addEventListener('aha:auth-ready',refresh);
 // Never execute asynchronous auth requests inside the Supabase callback.
 try{window.AHADb?.getClient?.()?.auth?.onAuthStateChange(()=>{link.hidden=true;++generation;setTimeout(refresh,0)})}catch{}
 refresh();
}
