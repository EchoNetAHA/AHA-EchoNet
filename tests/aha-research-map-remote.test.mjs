import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createResearchMapReadHandler} from "../server/ahaResearchMapReadEndpoint.mjs";
import {fetchHostedResearchMap} from "../experiments/insight-reasoning/research-map-remote.mjs";
const token="abcdefghijk.abcdefghijkl.abcdefghijk",operatorId="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const map={schema:"aha_research_map_export_v1",mapDigest:"a".repeat(64),publicationAllowed:false,graphWrite:false,nodes:[{id:"a",nodeType:"research_hypothesis",label:"Synthetic hypothesis",revision:"b".repeat(64)}],edges:[]};
async function invoke(handler,authorization){const out={headers:{}};const res={set(k,v){out.headers[k]=v;},status(s){out.status=s;return this;},json(v){out.body=v;return this;}};await handler({headers:{authorization}},res);return out;}
test("disabled read bridge cannot return map",async()=>{assert.equal((await invoke(createResearchMapReadHandler(), "Bearer "+token)).status,503);});
test("only verified configured operator reads minimal private export",async t=>{
 const dir=await mkdtemp(join(tmpdir(),"aha-map-read-"));t.after(()=>rm(dir,{recursive:true,force:true}));const filename=join(dir,"export.json");await writeFile(filename,JSON.stringify(map));
 let user={id:operatorId,role:"authenticated",is_anonymous:false},calls=0;
 const h=createResearchMapReadHandler({filename,operatorId,publicKey:"sb_publishable_fixture",fetchImpl:async(url,opts)=>{calls++;assert.equal(opts.headers.Authorization,"Bearer "+token);return new Response(JSON.stringify(user));}});
 assert.equal((await invoke(h)).status,401);assert.equal(calls,0);
 const good=await invoke(h,"Bearer "+token);assert.equal(good.status,200);assert.deepEqual(good.body,map);assert.equal(good.headers["Cache-Control"],"private, no-store");
 user={...user,id:"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"};assert.equal((await invoke(h,"Bearer "+token)).status,401);
 user={...user,id:operatorId};await writeFile(filename,JSON.stringify({...map,nodes:[{...map.nodes[0],text:"private field"}]}));assert.equal((await invoke(h,"Bearer "+token)).status,503);
});
test("browser client sends current token only to fixed HTTPS endpoint",async()=>{
 let calls=0;const fetchImpl=async(url,opts)=>{calls++;assert.equal(url,"https://aha-agent-7a3y.onrender.com/api/aha-agent/research-map");assert.equal(opts.headers.Authorization,"Bearer "+token);assert.equal(opts.redirect,"error");assert.equal(opts.credentials,"omit");const r=new Response(JSON.stringify(map),{headers:{"content-type":"application/json"}});Object.defineProperty(r,"url",{value:url});return r;};
 assert.deepEqual(await fetchHostedResearchMap({sessionProvider:async()=>({access_token:token}),fetchImpl}),map);
 await assert.rejects(()=>fetchHostedResearchMap({sessionProvider:async()=>null,fetchImpl}));assert.equal(calls,1);
});

import {createResearchOperationReadHandler} from "../server/ahaResearchOperationReadEndpoint.mjs";
import {fetchHostedResearchOperation} from "../experiments/insight-reasoning/research-map-remote.mjs";
const operation={schema:"aha_research_operation_v1",status:"paused",observedAt:1000,intervalMinutes:30,rounds:0,nextDue:1000,lastStart:null,lastResult:null,history:[],publicationAllowed:false};
test("operation read endpoint verifies operator and strips unrelated payload",async t=>{
 const dir=await mkdtemp(join(tmpdir(),"aha-op-read-"));t.after(()=>rm(dir,{recursive:true,force:true}));const filename=join(dir,"op.json");await writeFile(filename,JSON.stringify({...operation,privatePath:"secret"}));
 const h=createResearchOperationReadHandler({filename,operatorId,publicKey:"sb_publishable_fixture",fetchImpl:async()=>new Response(JSON.stringify({id:operatorId,role:"authenticated",is_anonymous:false}))});
 assert.equal((await invoke(h)).status,401);assert.deepEqual((await invoke(h,"Bearer "+token)).body,operation);
 const got=await fetchHostedResearchOperation({sessionProvider:async()=>({access_token:token}),fetchImpl:async(url,opts)=>{assert.equal(url,"https://aha-agent-7a3y.onrender.com/api/aha-agent/research-operation");assert.equal(opts.redirect,"error");const r=new Response(JSON.stringify(operation),{headers:{"content-type":"application/json"}});Object.defineProperty(r,"url",{value:url});return r;}});
 assert.deepEqual(got,operation);
});
