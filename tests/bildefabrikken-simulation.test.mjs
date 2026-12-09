import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {createBildefabrikkenSimulation} from '../server/ahaBildefabrikkenSimulation.mjs';
const token='test-operator-token-with-at-least-32-characters';
const route='/bildefabrikken/simulation/jobs';
async function fixture(fn){
 const directory=await mkdtemp(join(tmpdir(),'aha-bf-sim-'));let service;
 try{
  service=await createBildefabrikkenSimulation({directory,operatorToken:token,stepMs:80});
  await new Promise((ok,fail)=>{service.server.once('error',fail);service.server.listen(0,'127.0.0.1',ok);});
  const base='http://127.0.0.1:'+service.server.address().port;
  const call=async(path=route,{method='GET',body,auth=token}={})=>{
   const res=await fetch(base+path,{method,headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
   return {status:res.status,data:await res.json()};
  };
  await fn(call,directory);
 }finally{await service?.close();await rm(directory,{recursive:true,force:true});}
}
async function until(call,id,predicate){
 for(let i=0;i<100;i++){
  const r=await call(route+'/'+id);if(predicate(r.data))return r.data;await delay(25);
 }
 throw Error('Simulation did not reach expected state');
}
test('simulation refuses weak configuration and unauthenticated or wrong-token calls',async()=>{
 await assert.rejects(createBildefabrikkenSimulation({directory:'/tmp',operatorToken:'short'}),/configuration/);
 await fixture(async call=>{
  for(const auth of [null,'wrong'])assert.equal((await call(route,{auth})).status,401);
  assert.equal((await call()).status,200);
 });
});
test('authenticated server job progresses after HTTP response without real images',()=>fixture(async call=>{
 const r=await call(route,{method:'POST',body:{count:3,durationMinutes:1}});
 assert.equal(r.status,202);assert.equal(r.data.mode,'simulation');assert.equal(r.data.productionEnabled,false);
 const done=await until(call,r.data.id,j=>j.simulatedCompleted===3);
 assert.equal(done.realImages,0);assert.equal(done.counts.ready,3);assert.equal(done.counts.queued,0);
 assert.equal((await call()).data.jobs.length,1);
}));
test('stop cancels remaining tasks and concurrent start is rejected',()=>fixture(async call=>{
 const first=await call(route,{method:'POST',body:{count:20,durationMinutes:2}});
 assert.equal(first.status,202);
 const second=await call(route,{method:'POST',body:{count:2,durationMinutes:1}});
 assert.equal(second.status,409);
 const stopped=await call(route+'/'+first.data.id+'/stop',{method:'POST'});
 assert.equal(stopped.data.stopped,true);
 const done=await until(call,first.data.id,j=>j.counts.running===0);
 assert.equal(done.counts.queued,0);assert.ok(done.counts.cancelled>0);assert.equal(done.realImages,0);
}));
test('reject paid settings and arbitrary prompts, unknown job IDs and paths',()=>fixture(async call=>{
 for(const body of [{count:21,durationMinutes:1},{count:1,durationMinutes:1,budget:5},{count:1,durationMinutes:1,prompt:'arbitrary'},{count:1,durationMinutes:0}]){
  assert.equal((await call(route,{method:'POST',body})).status,400);
 }
 assert.equal((await call(route+'/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')).status,404);
 assert.equal((await call('/bildefabrikken/live/jobs',{method:'POST',body:{count:1}})).status,404);
}));
