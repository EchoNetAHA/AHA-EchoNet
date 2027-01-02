/* Synthetic browser fixture only. Never loaded by a live HTML entrypoint. */
import {startNotebookStagingEntry} from '../../../js/ahaNotebookStagingEntry.mjs';
const STAGING_PROJECT_URL='https://notebookfixturestage.supabase.co';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',now='2026-12-26T00:00:00Z';
let owner=A,stored=new Map(),writes=0,calls=0,inside=false,subscriptions=new Set();
const legacy=[
 {id:'old-a',profile_id:A,title:'Legacy A',text:'Original A preserved',tags:['A tag'],created_at:now,updated_at:now},
 {id:'old-b',profile_id:B,title:'Legacy B',text:'Private B text',tags:[],created_at:now,updated_at:now}
];
const clone=v=>JSON.parse(JSON.stringify(v));
const authUser=()=>owner?{id:owner,is_anonymous:false}:null;
const client={supabaseUrl:STAGING_PROJECT_URL,auth:{
 async getUser(){if(inside)throw Error('network in auth callback');calls++;return {data:{user:authUser()}};},
 onAuthStateChange(cb){subscriptions.add(cb);cb('INITIAL_SESSION',owner?{user:authUser()}:null);return{data:{subscription:{unsubscribe(){subscriptions.delete(cb)}}}};}
},from(table){if(inside)throw Error('DB call in auth callback');calls++;

 let method='read',payload,filter={},cursor=null,limit=200;
 const q={select(){return q;},eq(k,v){filter[k]=v;return q;},order(){return q;},gt(k,v){cursor=v;return q;},limit(n){limit=n;return q;},insert(v){method='insert';payload=v;return q;},update(v){method='update';payload=v;return q;},
 async maybeSingle(){
  if(table!=='aha_notebook_workspaces_v1')throw Error('unexpected query');
  if(method==='read')return {data:filter.profile_id===owner?clone(stored.get(owner)||null):null,error:null};
  if(method==='insert'){if(payload.profile_id!==owner)return {data:null,error:{code:'42501'}};if(stored.has(owner))return {data:null,error:{code:'23505'}};writes++;stored.set(owner,clone(payload));return {data:clone(stored.get(owner)),error:null};}
  if(filter.profile_id!==owner||stored.get(owner)?.revision!==filter.revision)return {data:null,error:null};
  writes++;stored.set(owner,clone({...stored.get(owner),...payload}));return {data:clone(stored.get(owner)),error:null};
 },
 then(resolve){if(table!=='aha_notes'||method!=='read')throw Error('legacy write forbidden');resolve({data:clone(legacy.filter(x=>x.profile_id===owner&&x.profile_id===filter.profile_id&&(!cursor||x.id>cursor)).slice(0,limit)),error:null});}
 };return q;
}};

window.AHA_NOTEBOOK_STAGING_ENABLED=true;
window.AHA_NOTEBOOK_STAGING_PROJECT_URL=STAGING_PROJECT_URL;
window.AHA_AUTH_ORIGIN_BLOCKED=false;
window.AHA_SUPABASE_URL=STAGING_PROJECT_URL;
window.AHADb={getConfig:()=>({url:window.AHA_SUPABASE_URL}),getClient:()=>client};
window.AHAAuth={async getProfileId(){if(inside)throw Error('profile read in auth callback');calls++;return owner;}};
let view;
async function start(){view=await startNotebookStagingEntry(window);return {ok:view.ok,reason:view.reason??null};}
function emit(event,newOwner){
 owner=newOwner;inside=true;try{for(const cb of [...subscriptions])cb(event,owner?{user:authUser()}:null);}finally{inside=false;}
}
window.fixture={A,B,start,get writes(){return writes},get calls(){return calls},get subscriptions(){return subscriptions.size},
 get state(){return clone(stored.get(owner)||null)},get legacy(){return clone(legacy)},get stateA(){return clone(stored.get(A)||null)},
 refresh(){emit('TOKEN_REFRESHED',owner);},switchDirectToB(){emit('SIGNED_IN',B);},
 drift(){window.AHA_SUPABASE_URL='https://wshmybqyksrwkawqleiz.supabase.co';},
 get closed(){return view?.isClosed?.()??false}
};
await start();
