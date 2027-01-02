// Separate production pilot. Server membership is mandatory; no stage or legacy import.
import {createNotebookCloudStore} from './ahaNotebookCloudStore.mjs';
import {createNotebookOwnerSession} from './ahaNotebookOwnerSession.mjs';
import {mountOwnerNotebookWorkbench} from './ahaNotebookOwnerWorkbench.mjs';
import {consumeHistoryGoContextFragment} from './ahaNotebookContext.mjs';

const PRODUCTION_PROJECT_URL='https://wshmybqyksrwkawqleiz.supabase.co';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const started=new WeakMap();
const fail=reason=>({ok:false,reason});
const projectUrl=value=>typeof value==='string'&&/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/u.test(value)?value.replace(/\/$/,''):null;
const urlMatch=(value,expected)=>projectUrl(value)===expected;
function deploymentValid(runtime,page='notes-pilot.html'){
 try{const origin=runtime.location?.origin,path=runtime.location?.pathname;
  const github=['https://echonetaha.github.io','https://paradispartiet.github.io'].includes(origin);
  return (github&&path==='/AHA-EchoNet/'+page||origin==='https://aha-echo-net.vercel.app'&&path==='/'+page)&&
   runtime.AHA_AUTH_ORIGIN_BLOCKED===false&&urlMatch(runtime.AHA_SUPABASE_URL,PRODUCTION_PROJECT_URL)&&
   urlMatch(runtime.AHADb?.getConfig?.()?.url,PRODUCTION_PROJECT_URL);
 }catch{return false;}
}
async function pilotMember(client){try{const {data,error}=await client.rpc('aha_notebook_pilot_access_v1');return !error&&data===true;}catch{return false;}}
export async function checkNotebookPilotAccess(runtime=window){
 try{if(!deploymentValid(runtime,'notes.html'))return false;
  const client=runtime.AHADb?.getClient?.();if(!client||!urlMatch(client.supabaseUrl,PRODUCTION_PROJECT_URL))return false;
  const initial=await client.auth.getUser(),id=verifiedId(initial?.data?.user);
  if(initial?.error||!id||await runtime.AHAAuth.getProfileId()!==id||!await pilotMember(client))return false;
  const final=await client.auth.getUser();
  return !final?.error&&verifiedId(final?.data?.user)===id&&await runtime.AHAAuth.getProfileId()===id&&
    runtime.AHADb.getClient()===client&&deploymentValid(runtime,'notes.html');
 }catch{return false;}
}
const verifiedId=user=>user?.is_anonymous!==true&&typeof user?.id==='string'&&UUID.test(user.id)?user.id:null;
function conceal(runtime,message){
 const d=runtime.document,layout=d?.querySelector?.('.notebook-layout'),controls=d?.getElementById?.('ownerControls'),status=d?.getElementById?.('saveStatus');
 if(layout)layout.hidden=true;if(controls)controls.hidden=true;if(status)status.textContent=message;
}
export async function startNotebookProductionPilot(runtime=window,{mount=mountOwnerNotebookWorkbench}={}){
 if(!runtime||typeof runtime!=='object')return fail('invalid_runtime');
 if(started.has(runtime))return fail('already_started');
 conceal(runtime,'Kontrollerer avgrenset produksjonspilot …');
 if(!deploymentValid(runtime)){conceal(runtime,'Notatbokpiloten er ikke aktiv på denne adressen.');return fail('pilot_disabled');}
 let client;try{client=runtime.AHADb?.getClient?.();}catch{}
 if(!client||!urlMatch(client.supabaseUrl,PRODUCTION_PROJECT_URL)||typeof client.auth?.getUser!=='function'||
    typeof client.auth?.onAuthStateChange!=='function'||typeof runtime.AHAAuth?.getProfileId!=='function'){
  conceal(runtime,'Kunne ikke bekrefte pilot-prosjektet.');return fail('pilot_client_mismatch');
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
  if(!deploymentValid(runtime)){stop('Pilot-konfigurasjonen ble endret.');return null;}
  let actual;try{actual=runtime.AHADb.getClient();}catch{}
  if(actual!==client||!urlMatch(actual?.supabaseUrl,PRODUCTION_PROJECT_URL)){stop('Pilot-klienten ble endret.');return null;}
  return client;
 }
 async function guardedProfile(){
  if(!guardedClient())return null;
  try{
   const id=await runtime.AHAAuth.getProfileId();
   if(stopped)return null;
   if(typeof id==='string'&&id&&id!==expected){stop('AHA-eieren ble endret.');return null;}
   if(id!==expected||!guardedClient())return null;
   if(!await pilotMember(client)){stop('Notatbokpiloten er ikke lenger tilgjengelig for denne kontoen.');return null;}
   return guardedClient()&&!stopped?id:null;
  }catch{return null;}
 }
 try{
  // Server-backed getUser authorizes hydration. Auth events only invalidate,
  // never substitute for this check, and never fetch data themselves.
  const verified=await client.auth.getUser();
  const id=verifiedId(verified?.data?.user);
  if(verified?.error||!id||stopped||changedDuringBoot||(seen&&observed!==id)){
   stop('Ingen bekreftet pilot-eier.');return fail('pilot_owner_unverified');
  }
  expected=id;
  const profile=await guardedProfile();
  if(stopped||changedDuringBoot||profile!==expected||!guardedClient()){
   stop('Notatbokpiloten er ikke tilgjengelig for denne kontoen.');return fail('pilot_owner_mismatch');
  }
  const cloud=createNotebookCloudStore({getClient:guardedClient,getProfileId:guardedProfile});
  const store=Object.freeze({...cloud,readLegacyNotes:async()=>fail('legacy_import_disabled')});
  session=createNotebookOwnerSession({store,authEvents});
  const historyGoContext=consumeHistoryGoContextFragment(runtime.location,runtime.history);
  mounted=await mount({session,ownerId:expected,authEvents,historyGoContext,allowLegacyImport:false});
  if(stopped||!mounted?.ok){stop('Kunne ikke åpne privat notatbok i pilot.');return fail('pilot_open_failed');}
  return Object.freeze({ok:true,...controller});
 }catch{stop('Kunne ikke åpne privat notatbok i pilot.');return fail('pilot_open_failed');}
}
