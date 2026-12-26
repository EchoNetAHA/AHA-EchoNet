import test from 'node:test';
import assert from 'node:assert/strict';
import {startNotebookStagingEntry,STAGING_ORIGIN} from '../js/ahaNotebookStagingEntry.mjs';
const STAGING_PROJECT_URL='https://notebookfixturestage.supabase.co';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const user=id=>({id,is_anonymous:false});
function rig(){
 const win=new EventTarget(),layout={hidden:false},status={textContent:''},controls={hidden:false};let calls=[],current=user(A),callback,unsub=0,inside=false,mounts=0,closed=0,client;
 const nodes={saveStatus:status,ownerControls:controls};
 const document={querySelector:()=>layout,getElementById:id=>nodes[id]??null};
 const location={origin:STAGING_ORIGIN,pathname:'/notes-workbench.html',search:'',hash:'#hgNote=1&kind=place&id=example_place'};
 const history={state:null,replaceState(_s,_t,_p){location.hash='';calls.push('consume')}};
 client={supabaseUrl:STAGING_PROJECT_URL,auth:{async getUser(){assert.equal(inside,false);calls.push('getUser');return{data:{user:current},error:null}},
 onAuthStateChange(cb){calls.push('subscribe');callback=cb;return{data:{subscription:{unsubscribe(){unsub++;callback=null}}}}}},
 from(){calls.push('workspace');throw Error('no workspace reads in gate fixture')}};
 Object.assign(win,{document,location,history,AHA_NOTEBOOK_STAGING_ENABLED:true,AHA_NOTEBOOK_STAGING_PROJECT_URL:STAGING_PROJECT_URL,AHA_AUTH_ORIGIN_BLOCKED:false,AHA_SUPABASE_URL:STAGING_PROJECT_URL,
 AHADb:{getConfig:()=>({url:win.AHA_SUPABASE_URL}),getClient:()=>{calls.push('getClient');return client}},
 AHAAuth:{async getProfileId(){assert.equal(inside,false);calls.push('profile');return current?.id??null}}});
 const mount=async options=>{mounts++;calls.push('mount');win.mountOptions=options;options.authEvents.addEventListener('aha:auth-ready',()=>{closed++});return{ok:true,dispose(){closed++}}};
 const change=(event,id)=>{current=id?user(id):null;inside=true;try{callback?.(event,current?{user:current}:null)}finally{inside=false}};
 return{win,layout,status,controls,location,history,calls,mount,change,get client(){return client},set client(v){client=v},get current(){return current},set current(v){current=v},get unsub(){return unsub},get mounts(){return mounts},get closed(){return closed}};
}
test('disabled, wrong origin/path, wrong project and blocked AHA origin stop before obtaining client or reading data',async()=>{
 for(const alter of [r=>r.win.AHA_NOTEBOOK_STAGING_ENABLED=false,r=>delete r.win.AHA_NOTEBOOK_STAGING_PROJECT_URL,r=>r.win.AHA_NOTEBOOK_STAGING_PROJECT_URL='https://wshmybqyksrwkawqleiz.supabase.co',r=>r.location.origin='https://echonetaha.github.io',r=>r.location.pathname='/notes.html',r=>r.win.AHA_SUPABASE_URL='https://wshmybqyksrwkawqleiz.supabase.co',r=>r.win.AHA_AUTH_ORIGIN_BLOCKED=true,r=>r.win.AHADb.getConfig=()=>({url:'https://wshmybqyksrwkawqleiz.supabase.co'})]){
  const r=rig();alter(r);const result=await startNotebookStagingEntry(r.win,{mount:r.mount});
  assert.equal(result.ok,false);assert.equal(r.calls.includes('getClient'),false);assert.equal(r.mounts,0);assert.notEqual(r.location.hash,'');
 }
});
test('cached production client, missing verified user, profile mismatch and anonymous user never hydrate',async()=>{
 for(const alter of [r=>r.client.supabaseUrl='https://wshmybqyksrwkawqleiz.supabase.co',r=>r.current=null,r=>r.win.AHAAuth.getProfileId=async()=>B,r=>r.current={...user(A),is_anonymous:true}]){
  const r=rig();alter(r);const result=await startNotebookStagingEntry(r.win,{mount:r.mount});
  assert.equal(result.ok,false);assert.equal(r.mounts,0);assert.ok(!r.calls.includes('workspace'));assert.notEqual(r.location.hash,'');
 }
});
test('verified same owner mounts context once; synchronous auth refresh stays, different owner disposes',async()=>{
 const r=rig();const result=await startNotebookStagingEntry(r.win,{mount:r.mount});
 assert.equal(result.ok,true);assert.equal(r.mounts,1);assert.equal(r.win.mountOptions.ownerId,A);
 assert.deepEqual(r.win.mountOptions.historyGoContext,{kind:'place',id:'example_place'});assert.equal(r.location.hash,'');
 assert.equal((await startNotebookStagingEntry(r.win,{mount:r.mount})).reason,'already_started');
 const before=r.calls.length;r.change('TOKEN_REFRESHED',A);assert.equal(r.calls.length,before);assert.equal(result.isClosed(),false);
 r.change('SIGNED_IN',B);assert.equal(result.isClosed(),true);assert.equal(r.unsub,1);assert.ok(r.closed>0);assert.equal(r.layout.hidden,true);assert.equal(r.mounts,1);
});
test('identity change while getUser pending prevents hydration or fragment consumption',async()=>{
 const r=rig();let resolve;
 r.client.auth.getUser=()=>new Promise(done=>{resolve=done;r.calls.push('getUser')});
 const started=startNotebookStagingEntry(r.win,{mount:r.mount});
 r.change('SIGNED_IN',A);r.change('SIGNED_IN',B);resolve({data:{user:user(A)},error:null});
 const x=await started;assert.equal(x.ok,false);assert.equal(r.mounts,0);assert.notEqual(r.location.hash,'');assert.equal(r.unsub,1);
});
test('AHA auth-ready mismatch or stage configuration drift closes prior session',async()=>{
 const r=rig(),x=await startNotebookStagingEntry(r.win,{mount:r.mount});
 assert.equal(x.ok,true);r.win.dispatchEvent(new CustomEvent('aha:auth-ready',{detail:{user:user(B)}}));assert.equal(x.isClosed(),true);
 const q=rig(),y=await startNotebookStagingEntry(q.win,{mount:q.mount});
 assert.equal(y.ok,true);q.win.AHA_SUPABASE_URL='https://wshmybqyksrwkawqleiz.supabase.co';
 const before=q.calls.length;assert.equal((await q.win.mountOptions.session.open(A)).ok,false);
 // A direct later verification must not get a production client.
 assert.equal(q.calls.length,before);assert.equal(y.isClosed(),true);assert.equal(q.win.mountOptions.session.view().workspace,null);
});
test('profile mismatch discovered on a later verified load closes any previously visible state',async()=>{
 const r=rig(),x=await startNotebookStagingEntry(r.win,{mount:r.mount});assert.equal(x.ok,true);
 r.win.AHAAuth.getProfileId=async()=>B;
 const result=await r.win.mountOptions.session.open(A);
 assert.equal(result.ok,false);assert.equal(x.isClosed(),true);assert.equal(r.unsub,1);assert.ok(!r.calls.includes('workspace'));
});
test('ordinary synthetic workbench does not load or activate the staging bootstrap',async()=>{
 const {readFileSync}=await import('node:fs');
 const html=readFileSync(new URL('../notes-workbench.html',import.meta.url),'utf8');
 assert.match(html,/src="js\/ahaNotebookSyntheticWorkbench\.mjs"/);
 assert.doesNotMatch(html,/ahaNotebookStagingEntry|AHA_NOTEBOOK_STAGING_ENABLED|AHA_NOTEBOOK_STAGING_PROJECT_URL/);
});
