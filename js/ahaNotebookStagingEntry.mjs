// Explicit STAGING ONLY entry. This module is not loaded by notes.html or
// the default synthetic workbench. No deployment flag is enabled here.
import {createNotebookCloudStore} from './ahaNotebookCloudStore.mjs';
import {createNotebookOwnerSession} from './ahaNotebookOwnerSession.mjs';
import {mountOwnerNotebookWorkbench} from './ahaNotebookOwnerWorkbench.mjs';
import {consumeHistoryGoContextFragment} from './ahaNotebookContext.mjs';

export const STAGING_ORIGIN='https://aha-preview.aha-echonet-preview.pages.dev';
const PRODUCTION_PROJECT_URL='https://wshmybqyksrwkawqleiz.supabase.co';
const EXPECTED_PATH='/notes-workbench.html';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const started=new WeakMap();
const fail=reason=>({ok:false,reason});
const projectUrl=value=>typeof value==='string'&&/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/u.test(value)?value.replace(/\/$/,''):null;
function configuredStage(runtime){const url=projectUrl(runtime.AHA_NOTEBOOK_STAGING_PROJECT_URL);return url&&url!==PRODUCTION_PROJECT_URL?url:null;}
const urlMatch=(value,expected)=>expected!==null&&projectUrl(value)===expected;
// Require the configured stage and actual cached client's URL separately.
function deploymentValid(runtime,expected){
 try{return runtime.AHA_NOTEBOOK_STAGING_ENABLED===true&&
  runtime.location?.origin===STAGING_ORIGIN&&runtime.location?.pathname===EXPECTED_PATH&&
  runtime.AHA_AUTH_ORIGIN_BLOCKED===false&&configuredStage(runtime)===expected&&urlMatch(runtime.AHA_SUPABASE_URL,expected)&&
  urlMatch(runtime.AHADb?.getConfig?.()?.url,expected);}catch{return false;}
}
const verifiedId=user=>user?.is_anonymous!==true&&typeof user?.id==='string'&&UUID.test(user.id)?user.id:null;
function conceal(runtime,message){
 const d=runtime.document,layout=d?.querySelector?.('.notebook-layout'),controls=d?.getElementById?.('ownerControls'),status=d?.getElementById?.('saveStatus');
 if(layout)layout.hidden=true;if(controls)controls.hidden=true;if(status)status.textContent=message;
}
export async function startNotebookStagingEntry(runtime=window,{mount=mountOwnerNotebookWorkbench}={}){
 if(!runtime||typeof runtime!=='object')return fail('invalid_runtime');
 if(started.has(runtime))return fail('already_started');
 conceal(runtime,'Kontrollerer avgrenset staging …');
 const stageProject=configuredStage(runtime);
 if(!stageProject||!deploymentValid(runtime,stageProject)){conceal(runtime,'Notatbok i staging er ikke aktivert på denne adressen.');return fail('staging_disabled');}
 let client;try{client=runtime.AHADb?.getClient?.();}catch{}
 if(!client||!urlMatch(client.supabaseUrl,stageProject)||typeof client.auth?.getUser!=='function'||
    typeof client.auth?.onAuthStateChange!=='function'||typeof runtime.AHAAuth?.getProfileId!=='function'){
  conceal(runtime,'Kunne ikke bekrefte staging-prosjektet.');return fail('staging_client_mismatch');
 }
 const authEvents=new EventTarget();let stopped=false,expected=null,seen=false,observed=null,changedDuringBoot=false,mounted=null,session=null,subscription=null;
 const closeMessage='Eierøkten er lukket. Åpne notatboken på nytt.';
 const controller={isClosed:()=>stopped,dispose:()=>stop(closeMessage)};
 started.set(runtime,controller);
 function stop(message=closeMessage){
  if(stopped)return;stopped=true;
  runtime.removeEventListener('aha:auth-ready',onAha);
  try{subscription?.unsubscribe?.();}catch{}
  // No Supabase/network calls in the synchronous authentication event handler.
  // This event destroys owner-session state and the actual editor DOM.
  authEvents.dispatchEvent(new CustomEvent('aha:auth-ready',{detail:{user:null}}));
  try{mounted?.dispose?.();}catch{}
  session?.dispose();
  conceal(runtime,message);
  if(started.get(runtime)===controller)started.delete(runtime);
 }
 function observe(user){
  if(stopped)return;
  const id=verifiedId(user);
  if(expected!==null){if(id!==expected)stop('Kontoen ble endret. Åpne notatboken på nytt.');return;}
  if(seen&&observed!==id)changedDuringBoot=true;
  seen=true;observed=id;
 }
 function onAha(event){observe(event?.detail?.user??null);}
 function onSupabase(event,value){observe(event==='SIGNED_OUT'?null:value?.user??null);}
 runtime.addEventListener('aha:auth-ready',onAha);
 try{
  const sub=client.auth.onAuthStateChange(onSupabase);
  subscription=sub?.data?.subscription;
  if(typeof subscription?.unsubscribe!=='function')throw Error('subscription_missing');
 }catch{stop('Kunne ikke følge kontoendringer.');return fail('auth_subscription_unavailable');}
 function guardedClient(){
  if(stopped)return null;
  if(!deploymentValid(runtime,stageProject)){stop('Staging-konfigurasjonen ble endret.');return null;}
  let actual;try{actual=runtime.AHADb.getClient();}catch{}
  if(actual!==client||!urlMatch(actual?.supabaseUrl,stageProject)){stop('Staging-klienten ble endret.');return null;}
  return client;
 }
 async function guardedProfile(){
  if(!guardedClient())return null;
  try{
   const id=await runtime.AHAAuth.getProfileId();
   if(stopped)return null;
   if(typeof id==='string'&&id&&id!==expected){stop('AHA-eieren ble endret.');return null;}
   return id===expected&&guardedClient()?id:null;
  }catch{return null;}
 }
 try{
  // Server-backed getUser authorizes hydration. Auth events only invalidate,
  // never substitute for this check, and never fetch data themselves.
  const verified=await client.auth.getUser();
  const id=verifiedId(verified?.data?.user);
  if(verified?.error||!id||stopped||changedDuringBoot||(seen&&observed!==id)){
   stop('Ingen bekreftet staging-eier.');return fail('staging_owner_unverified');
  }
  expected=id;
  const profile=await guardedProfile();
  if(stopped||changedDuringBoot||profile!==expected||!guardedClient()){
   stop('AHA-eier kunne ikke bekreftes.');return fail('staging_owner_mismatch');
  }
  const store=createNotebookCloudStore({getClient:guardedClient,getProfileId:guardedProfile});
  session=createNotebookOwnerSession({store,authEvents});
  const historyGoContext=consumeHistoryGoContextFragment(runtime.location,runtime.history);
  mounted=await mount({session,ownerId:expected,authEvents,historyGoContext});
  if(stopped||!mounted?.ok){stop('Kunne ikke åpne privat notatbok i staging.');return fail('staging_open_failed');}
  return Object.freeze({ok:true,...controller});
 }catch{stop('Kunne ikke åpne privat notatbok i staging.');return fail('staging_open_failed');}
}
