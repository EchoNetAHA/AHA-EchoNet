/* Synthetic browser fixture only. Never loaded by a live HTML entrypoint. */
import * as core from '../../../js/ahaNotebookCore.mjs';
import {createNotebookCloudStore} from '../../../js/ahaNotebookCloudStore.mjs';
import {createNotebookOwnerSession} from '../../../js/ahaNotebookOwnerSession.mjs';
import {mountOwnerNotebookWorkbench} from '../../../js/ahaNotebookOwnerWorkbench.mjs';
import {consumeHistoryGoContextFragment} from '../../../js/ahaNotebookContext.mjs';
const A='synthetic-owner-A',B='synthetic-owner-B',now='2026-12-26T00:00:00Z';
let owner=A,stored=new Map(),writes=0;
const legacy=[
 {id:'old-a',profile_id:A,title:'Legacy A',text:'Original A preserved',tags:['A tag'],created_at:now,updated_at:now},
 {id:'old-b',profile_id:B,title:'Legacy B',text:'Private B text',tags:[],created_at:now,updated_at:now}
];
const clone=v=>JSON.parse(JSON.stringify(v));
const client={auth:{getUser:async()=>({data:{user:owner?{id:owner}:null}})},from(table){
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
const store=createNotebookCloudStore({getClient:()=>client,getProfileId:async()=>owner});
let session,view,firstContext=consumeHistoryGoContextFragment(window.location,window.history);
async function start(){
 session=createNotebookOwnerSession({store,authEvents:window});
 const context=firstContext;firstContext=null;
 view=await mountOwnerNotebookWorkbench({session,ownerId:owner,authEvents:window,historyGoContext:context});
 return view;
}
window.fixture={
 get state(){return clone(stored.get(owner)||null);},
 get legacy(){return clone(legacy);},
 get writes(){return writes;},
 start,
 bumpExternal(){const row=stored.get(owner),doc=row.workspace.documents.find(x=>!x.deletedAt&&x.id!=='old-a');row.workspace=core.saveDocument(row.workspace,{ownerId:owner,now,expectedRevision:doc.revision,document:{...doc,title:'Server newer',blocks:[{type:'paragraph',runs:[{text:'Server text',marks:[]}]}]}});row.revision++;},
 async switchToB(){owner=B;window.dispatchEvent(new CustomEvent('aha:auth-ready',{detail:{user:{id:B}}}));}
};
await start();
