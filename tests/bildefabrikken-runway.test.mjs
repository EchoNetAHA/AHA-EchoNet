import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRunwayClient,prepareRunwayRequest} from '../scripts/bildefabrikken-runway.mjs';
const req={method:'POST',url:'/v1/images/generations',custom_id:'fysen:test',body:{model:'gpt-image-2.5-flare',n:1,size:'1024x1024',quality:'medium',background:'transparent',output_format:'png',prompt:'Test dish'}};
const model='gpt_image_2_6_flare', taskId='test-task', providerId='17f20503-6c24-4c16-946b-35dbbce2af2f';
async function fixture(fn){const dir=await mkdtemp(join(tmpdir(),'aha-runway-'));try{await fn(dir)}finally{await rm(dir,{recursive:true,force:true})}}
const config=(dir,overrides={})=>({enabled:true,apiKey:'fixture-key',receiptDir:dir,authorizeRequest:async()=>true,...overrides});
test('explicit Runway model preserves requested format, background and quality',()=>{
 const body=prepareRunwayRequest(req,model);
 assert.deepEqual(body,{model,ratio:'1024:1024',promptText:'Test dish',quality:'medium',background:'transparent',outputFormat:'png',outputCount:1});
 assert.throws(()=>prepareRunwayRequest(req,undefined),/Unsupported/);
});
test('submit writes receipt before POST, persists provider ID and blocks duplicate submission',()=>fixture(async dir=>{
 let calls=0;
 const c=createRunwayClient(config(dir,{fetchImpl:async(url,opts)=>{
  calls++;assert.equal(url,'https://api.dev.runwayml.com/v1/text_to_image');assert.equal(opts.method,'POST');assert.equal(opts.headers['X-Runway-Version'],'2024-11-06');
  assert.equal(JSON.parse(await readFile(join(dir,taskId,'submitted-intent.json'),'utf8')).provider,'runway');
  return new Response(JSON.stringify({id:providerId}));
 }}));
 assert.equal((await c.submit(req,{taskId,model})).providerTaskId,providerId);
 await assert.rejects(c.submit(req,{taskId,model}),{code:'EEXIST'});
 assert.equal(calls,1);
}));
test('ambiguous POST retains receipt and forbids retry',()=>fixture(async dir=>{
 let calls=0;const c=createRunwayClient(config(dir,{fetchImpl:async()=>{calls++;throw Error('timeout')}}));
 await assert.rejects(c.submit(req,{taskId,model}),/timeout/);
 await assert.rejects(c.submit(req,{taskId,model}),{code:'EEXIST'});
 assert.equal(calls,1);
}));
test('status is recovered from persisted ID without another POST',()=>fixture(async dir=>{
 const a=createRunwayClient(config(dir,{fetchImpl:async()=>new Response(JSON.stringify({id:providerId}))}));
 await a.submit(req,{taskId,model});
 const b=createRunwayClient(config(dir,{fetchImpl:async(url,opts)=>{
  assert.equal(url,'https://api.dev.runwayml.com/v1/tasks/'+providerId);assert.equal(opts.method,'GET');
  return new Response(JSON.stringify({id:providerId,status:'SUCCEEDED',output:['https://example.invalid/image.png']}));
 }}));
 assert.equal((await b.status(taskId)).status,'SUCCEEDED');
}));
test('disabled and unauthorized clients cannot submit',()=>fixture(async dir=>{
 assert.throws(()=>createRunwayClient({}),/authorized/);
 let calls=0;const c=createRunwayClient(config(dir,{authorizeRequest:async()=>false,fetchImpl:async()=>{calls++;throw Error('unexpected')}}));
 await assert.rejects(c.submit(req,{taskId,model}),/not authorized/);
 assert.equal(calls,0);
}));
