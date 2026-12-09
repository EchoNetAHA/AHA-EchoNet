import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createSimulationClient,validateSimulationJob} from '../js/ahaBildefabrikkenSimulation.mjs';
import {createBildefabrikkenSimulation} from '../server/ahaBildefabrikkenSimulation.mjs';
const token='test-token-only-32-characters-minimum';
const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const job={id,mode:'simulation',productionEnabled:false,realImages:0,simulatedCompleted:0,stopped:false,counts:{queued:1,running:0,ready:0,uncertain:0,cancelled:0}};
test('rejects false production state and invalid server counts',()=>{
 assert.equal(validateSimulationJob(job),job);
 for(const change of [{realImages:1},{productionEnabled:true},{mode:'live'},{counts:{...job.counts,queued:21}},{simulatedCompleted:1}])assert.throws(()=>validateSimulationJob({...job,...change}));
});
test('client uses fixed same-origin routes, sends only simulation settings and never retries failed POST',async()=>{
 const calls=[];const client=createSimulationClient({token,fetchImpl:async(path,opts)=>{calls.push({path,opts});return new Response('{}',{status:503});}});
 await assert.rejects(client.start(1,2));
 assert.equal(calls.length,1);assert.equal(calls[0].path,'/bildefabrikken/simulation/jobs');
 assert.deepEqual(JSON.parse(calls[0].opts.body),{count:1,durationMinutes:2});
 assert.equal(calls[0].opts.redirect,'error');assert.equal(calls[0].opts.credentials,'omit');
 await assert.rejects(client.start(21,2));await assert.rejects(client.stop('../other'));assert.equal(calls.length,1);
});
test('private staging serves marked page and real authenticated start/status/stop; no secret in HTML',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'aha-bf-stage-'));let service;
 try{
  service=await createBildefabrikkenSimulation({directory,operatorToken:token,stepMs:100,servePanel:true});
  await new Promise(ok=>service.server.listen(0,'127.0.0.1',ok));
  const base='http://127.0.0.1:'+service.server.address().port;
  const page=await fetch(base+'/bildefabrikken.html');assert.equal(page.status,200);const html=await page.text();
  assert.match(html,/name="bf-private-staging" content="simulation"/);assert.ok(!html.includes(token));
  assert.equal((await fetch(base+'/js/ahaBildefabrikkenSimulation.mjs')).status,200);
  assert.equal((await fetch(base+'/server/ahaBildefabrikkenSimulation.mjs')).status,401);
  assert.equal((await fetch(base+'/bildefabrikken.html',{headers:{Origin:'https://other.example'}})).status,403);
  assert.equal((await fetch(base+'/bildefabrikken/simulation/jobs')).status,401);
  const client=createSimulationClient({token,fetchImpl:(path,opts)=>fetch(base+path,opts)});
  const started=await client.start(20,1);
  assert.equal((await client.list()).at(-1).id,started.id);
  const stopped=await client.stop(started.id);assert.equal(stopped.stopped,true);assert.equal(stopped.realImages,0);
 }finally{await service?.close();await rm(directory,{recursive:true,force:true});}
});
test('ordinary static page cannot activate simulation panel and exposes only ChatGPT handoff',async()=>{
 const page=await readFile(new URL('../bildefabrikken.html',import.meta.url),'utf8');
 assert.doesNotMatch(page,/name="bf-private-staging"/);
 assert.match(page,/id="bf-sim-panel" hidden/);
 assert.match(page,/id="bf-prepare" disabled/);
 assert.doesNotMatch(page,/id="bf-(price|budget|provider)"/);
 assert.match(page,/Ingen betalte API-bestillinger/);
 assert.match(page,/href="https:\/\/chatgpt\.com\/"/);
});
