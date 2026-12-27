// Dedicated synthetic-account test entry; never loaded by default or production builds.
const ORIGIN='https://aha-preview.aha-echonet-preview.pages.dev',PATH='/notes-workbench.html',PROJECT='https://sstuzwppsheivczyqrim.supabase.co';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX=/^[0-9a-f]{64}$/;
function validPair(a,re){return Array.isArray(a)&&a.length===2&&a.every(v=>typeof v==='string'&&re.test(v))&&new Set(a.map(v=>v.toLowerCase())).size===2;}
export function validateStageTestSettings(runtime){
 const s=runtime?.AHA_NOTEBOOK_STAGE_TEST_SETTINGS;
 if(runtime?.location?.origin!==ORIGIN||runtime.location.pathname!==PATH||s?.enabled!==true||s.url!==PROJECT||!/^sb_publishable_[A-Za-z0-9_-]{24,200}$/.test(s.publishableKey)||!validPair(s.ownerIds,UUID)||!validPair(s.emailHashes,HEX))return null;
 return Object.freeze({enabled:true,url:PROJECT,publishableKey:s.publishableKey,ownerIds:Object.freeze(s.ownerIds.map(v=>v.toLowerCase())),emailHashes:Object.freeze([...s.emailHashes])});
}
export async function approvedEmail(s,email,subtle=globalThis.crypto?.subtle){
 const v=String(email||'').trim().toLowerCase();if(!v||!subtle)return false;
 const digest=new Uint8Array(await subtle.digest('SHA-256',new TextEncoder().encode(v)));
 return s.emailHashes.includes(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join(''));
}
export function createStageProfileBridge(client,s){
 return Object.freeze({async getProfileId(){
  try{
   const r=await client.auth.getUser(),u=r?.data?.user,id=u?.id;
   if(r?.error||u?.is_anonymous===true||!s.ownerIds.includes(id))return null;
   const p=await client.from('aha_profiles').select('id').eq('id',id).maybeSingle();
   return !p?.error&&p?.data?.id===id?id:null;
  }catch{return null;}
 }});
}
export async function mountStageTestLogin(runtime=window){
 const d=runtime.document,layout=d.querySelector('.notebook-layout'),controls=d.getElementById('ownerControls'),status=d.getElementById('saveStatus');
 const hide=()=>{if(layout)layout.hidden=true;if(controls)controls.hidden=true};
 hide();
 const s=validateStageTestSettings(runtime);
 if(!s||typeof runtime.supabase?.createClient!=='function'){if(status)status.textContent='Avgrenset staging-test er ikke aktivert her.';return {ok:false};}
 // Reject runtime config tampering and avoid sharing default AHA auth storage.
 const client=runtime.supabase.createClient(s.url,s.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'aha-notebook-stage-test-v1'}});
 const bridge=createStageProfileBridge(client,s);
 runtime.AHA_NOTEBOOK_STAGING_ENABLED=true;
 runtime.AHA_NOTEBOOK_STAGING_PROJECT_URL=s.url;
 runtime.AHA_SUPABASE_URL=s.url;
 runtime.AHA_AUTH_ORIGIN_BLOCKED=false;
 runtime.AHADb=Object.freeze({getConfig:()=>({url:s.url}),getClient:()=>client});
 runtime.AHAAuth=bridge;
 const {startNotebookStagingEntry}=await import('./ahaNotebookStagingEntry.mjs');
 const panel=d.createElement('section');panel.id='notebookStageTestPanel';panel.setAttribute('aria-label','Avgrenset staging-innlogging');
 panel.innerHTML='<h2>Testnotatbok</h2><p>Bare de to godkjente syntetiske testkontoene. Ikke bruk din vanlige AHA-konto.</p><form id="notebookStageLoginForm"><label for="notebookStageEmail">Test-e-post</label><input id="notebookStageEmail" type="email" autocomplete="off" required><label for="notebookStagePassword">Testpassord</label><input id="notebookStagePassword" type="password" autocomplete="off" required><button type="submit">Logg inn i test</button></form><button id="notebookStageLogout" type="button" hidden>Logg ut av test</button><p id="notebookStageLoginStatus" role="status"></p>';
 const parent=layout?.parentElement||d.querySelector('main')||d.body;parent.insertBefore(panel,layout||null);
 const form=panel.querySelector('form'),email=panel.querySelector('#notebookStageEmail'),password=panel.querySelector('#notebookStagePassword'),logout=panel.querySelector('#notebookStageLogout'),message=panel.querySelector('#notebookStageLoginStatus'),submit=form.querySelector('button');
 let current=null;
 async function close(){current?.dispose?.();current=null;hide();password.value='';form.hidden=false;logout.hidden=true;}
 form.addEventListener('submit',async e=>{
  e.preventDefault();submit.disabled=true;
  try{
   const address=email.value.trim().toLowerCase();
   if(!await approvedEmail(s,address,runtime.crypto?.subtle)){message.textContent='Denne adressen er ikke en godkjent testkonto.';return;}
   const r=await client.auth.signInWithPassword({email:address,password:password.value});
   password.value='';
   const owner=await bridge.getProfileId();
   if(r?.error||!owner||owner!==r?.data?.user?.id){await client.auth.signOut({scope:'local'}).catch(()=>{});message.textContent='Testkontoen kunne ikke bekreftes.';return;}
   current=await startNotebookStagingEntry(runtime);
   if(!current.ok){await client.auth.signOut({scope:'local'}).catch(()=>{});hide();message.textContent='Kunne ikke åpne testnotatboken.';return;}
   form.hidden=true;logout.hidden=false;message.textContent='Privat testøkt. Ingen produksjonsdata.';
  }catch{await close();message.textContent='Testinnlogging mislyktes.';}finally{password.value='';submit.disabled=false;}
 });
 logout.addEventListener('click',async()=>{await close();const r=await client.auth.signOut({scope:'local'}).catch(()=>({error:true}));message.textContent=r?.error?'Lokal testøkt lukket; serverutlogging kunne ikke bekreftes.':'Logget ut av test.';});
 return {ok:true};
}
if(typeof window!=='undefined')mountStageTestLogin(window).catch(()=>{const s=window.document?.getElementById('saveStatus');if(s)s.textContent='Staging-test kunne ikke startes.';});
