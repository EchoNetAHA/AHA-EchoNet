import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createOriginalArchive,checkPng} from '../scripts/bildefabrikken-archive.mjs';
import {createRunwayWorkerAdapter} from '../scripts/bildefabrikken-runway-worker.mjs';
// Header-only fixture; visual/decoder tests remain separate.
const png=Buffer.from('89504e470d0a1a0a0000000d4948445200000400000004000806000000000000000000000049454e44ae426082','hex');
const model='gpt_image_2_6_flare';
const runwayPng=Buffer.from(png);runwayPng.writeUInt32BE(1920,16);runwayPng.writeUInt32BE(1920,20);
async function fixture(fn){const dir=await mkdtemp(join(tmpdir(),'aha-image-archive-'));try{await fn(dir)}finally{await rm(dir,{recursive:true,force:true})}}
test('preserves separate originals for the same asset and records provider provenance',()=>fixture(async dir=>{
 const a=createOriginalArchive(dir);
 for(const [taskId,provider] of [['task-a','openai'],['task-b','runway']]){
  const output={bytes:png,provider,model,providerRequestId:'provider-id'};
  assert.equal(await a.store(output,{taskId,assetId:'fysen:test'}),taskId+'/original.png');
  const meta=JSON.parse(await readFile(join(dir,taskId,'metadata.json'),'utf8'));
  assert.equal(meta.provider,provider);assert.equal(meta.review,'pending');assert.equal(meta.sha256.length,64);
  await assert.rejects(a.store(output,{taskId,assetId:'fysen:test'}),{code:'EEXIST'});
  assert.deepEqual(await readFile(join(dir,taskId,'original.png')),png);
 }
}));
test('rejects bad image, traversal and unrecognized provider',()=>fixture(async dir=>{
 const a=createOriginalArchive(dir);
 assert.throws(()=>checkPng(Buffer.from('not a png')),/PNG/);
 for(const [provider,taskId] of [['unknown','safe'],['runway','../outside']]){
  await assert.rejects(a.store({provider,model,bytes:png},{taskId,assetId:'fysen:test'}),/Invalid archive/);
 }
}));
test('Runway worker submits once, follows stored status, downloads without credentials, and archives',()=>fixture(async dir=>{
 let submits=0,reads=0,downloads=0;
 const client={provider:'runway',submit:async()=>{submits++},status:async()=>{reads++;return {status:'SUCCEEDED',model,requestedSize:'1920x1920',providerTaskId:'provider-id',outputUrl:'https://assets.example.com/signed.png?sig=secret'}}};
 const a=createRunwayWorkerAdapter({client,model,archiveDir:dir,allowedOutputHosts:['assets.example.com'],pollMs:5000,maxPollMs:15000,fetchImpl:async(url,opts)=>{
  downloads++;assert.equal(new URL(url).hostname,'assets.example.com');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.headers,undefined);
  return new Response(runwayPng,{headers:{'content-type':'image/png'}});
 }});
 const result=await a.generate({body:{size:'1920x1920'}},{taskId:'task-a'});
 await a.store(result,{taskId:'task-a',assetId:'fysen:test'});
 const meta=JSON.parse(await readFile(join(dir,'task-a','metadata.json'),'utf8'));
 assert.equal(meta.provider,'runway');assert.equal(JSON.stringify(meta).includes('secret'),false);
 await a.recover('task-a');
 assert.deepEqual([submits,reads,downloads],[1,2,2]);
}));
test('unknown asset host is blocked before download; no second submission',()=>fixture(async dir=>{
 let submits=0,downloads=0;
 const client={provider:'runway',submit:async()=>{submits++},status:async()=>({status:'SUCCEEDED',model,requestedSize:'1920x1920',outputUrl:'https://assets.example.com.evil.test/a.png'})};
 const a=createRunwayWorkerAdapter({client,model,archiveDir:dir,allowedOutputHosts:['assets.example.com'],pollMs:5000,maxPollMs:15000,fetchImpl:async()=>{downloads++;throw Error('unexpected')}});
 await assert.rejects(a.generate({body:{size:'1920x1920'}},{taskId:'task-a'}),/Unapproved/);
 assert.deepEqual([submits,downloads],[1,0]);
}));
test('refuses unconfigured output hosts or polling faster than provider guidance',()=>fixture(async dir=>{
 const client={provider:'runway',submit:async()=>{},status:async()=>{}};
 for(const extra of [{allowedOutputHosts:[]},{pollMs:4999},{allowedOutputHosts:['127.0.0.1']}]){
  assert.throws(()=>createRunwayWorkerAdapter({client,model,archiveDir:dir,allowedOutputHosts:['assets.example.com'],...extra}),/configuration/);
 }
}));
