// Hosted rehearsal: actual queue and worker, zero image/provider calls.
// Generates a small machine-readable evidence artifact; no private project data.
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { randomBytes } from 'node:crypto';
import { createBildefabrikkenSimulation } from '../server/ahaBildefabrikkenSimulation.mjs';
import assert from 'node:assert/strict';
const [,,outputDir]=process.argv;
if(!outputDir)throw Error('Explicit output directory required');
const directory=await mkdtemp(join(tmpdir(),'aha-bf-rehearsal-'));
const token=randomBytes(32).toString('hex');
const startedAt=new Date().toISOString();
let service;
try{
 service=await createBildefabrikkenSimulation({directory,operatorToken:token,stepMs:200});
 await new Promise((ok,fail)=>{service.server.once('error',fail);service.server.listen(0,'127.0.0.1',ok);});
 const base='http://127.0.0.1:'+service.server.address().port+'/bildefabrikken/simulation/jobs';
 async function call(suffix='',method='GET',body,auth=true){
  const r=await fetch(base+suffix,{method,signal:AbortSignal.timeout(5000),headers:{...(auth?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,data:await r.json()};
 }
 assert.equal((await call('','GET',undefined,false)).status,401);
 async function wait(id,predicate){
  const deadline=Date.now()+15000;
  while(Date.now()<deadline){
   const r=await call('/'+id);
   assert.equal(r.status,200);assert.equal(r.data.realImages,0);assert.equal(r.data.productionEnabled,false);
   if(predicate(r.data))return r.data;
   await delay(100);
  }
  throw Error('Simulation progress timeout');
 }
 const a=await call('','POST',{count:20,durationMinutes:2});assert.equal(a.status,202);
 const completed=await wait(a.data.id,j=>j.counts.ready===20);
 // Browser/HTTP caller is not needed between claims; all tasks are server-owned.
 const b=await call('','POST',{count:20,durationMinutes:2});assert.equal(b.status,202);
 const stopped=await call('/'+b.data.id+'/stop','POST');assert.equal(stopped.status,200);
 const cancelled=await wait(b.data.id,j=>j.counts.running===0&&j.counts.queued===0);
 assert.ok(cancelled.counts.cancelled>0);
 await service.close();service=null;
 service=await createBildefabrikkenSimulation({directory,operatorToken:token});
 await new Promise((ok,fail)=>{service.server.once('error',fail);service.server.listen(0,'127.0.0.1',ok);});
 const r=await fetch('http://127.0.0.1:'+service.server.address().port+'/bildefabrikken/simulation/jobs',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(5000)});
 assert.equal(r.status,200);
 const reopened=await r.json();assert.equal(reopened.jobs.length,2);
 assert.equal(reopened.jobs[0].counts.ready,20);assert.equal(reopened.jobs[1].counts.cancelled,cancelled.counts.cancelled);
 const report={mode:'simulation',sourceCommit:process.env.GITHUB_SHA??null,startedAt,finishedAt:new Date().toISOString(),completed:completed.counts,cancelled:cancelled.counts,persistenceAfterReopen:true,unauthenticatedDenied:true,realImages:0,providerCalls:0};
 const out=resolve(outputDir);await mkdir(out,{recursive:true});await writeFile(join(out,'bildefabrikken-rehearsal.json'),JSON.stringify(report,null,2),{flag:'wx'});
 console.log(JSON.stringify(report));
}finally{await service?.close();await rm(directory,{recursive:true,force:true});}
