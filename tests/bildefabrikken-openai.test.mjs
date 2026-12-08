import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createOpenAIImageAdapter } from '../scripts/bildefabrikken-openai.mjs';
// Synthetic header/end marker fixture. Not a fully decodable image.
const png=Buffer.from('89504e470d0a1a0a0000000d4948445200000400000004000806000000000000000000000049454e44ae426082','hex');
const request={method:'POST',url:'/v1/images/generations',custom_id:'fysen:test',body:{model:'gpt-image-2.5-flare',n:1,size:'1024x1024',quality:'medium',background:'transparent',output_format:'png',prompt:'Test dish'}};
const taskId='test-task';
async function fixture(fn) {
  const dir=await mkdtemp(join(tmpdir(),'aha-image-adapter-'));
  try { await fn(dir); } finally { await rm(dir,{recursive:true,force:true}); }
}
const config=(dir,overrides={})=>({enabled:true,apiKey:'test-only-key',archiveDir:dir,authorizeRequest:async()=>true,...overrides});
const good=()=>new Response(JSON.stringify({data:[{b64_json:png.toString('base64')}]}),{headers:{'x-request-id':'fixture-id'}});
test('fails closed when not explicitly enabled or missing trusted authorization',()=>{
  assert.throws(()=>createOpenAIImageAdapter({}),/authorized/);
  assert.throws(()=>createOpenAIImageAdapter(config('/tmp',{authorizeRequest:undefined})),/authorized/);
});
test('calls documented endpoint once and archives original plus metadata without overwrite',()=>fixture(async dir=>{
  let calls=0;
  const a=createOpenAIImageAdapter(config(dir,{fetchImpl:async(url,opts)=>{
    calls++;
    assert.equal(url,'https://api.openai.com/v1/images/generations');
    assert.equal(opts.redirect,'error');
    assert.equal(JSON.parse(opts.body).background,'transparent');
    assert.equal(opts.headers['X-Client-Request-Id'],taskId);
    return good();
  }}));
  const output=await a.generate(request,{taskId});
  assert.equal(await a.store(output,{taskId,assetId:request.custom_id}),taskId+'/original.png');
  assert.deepEqual(await readFile(join(dir,taskId,'original.png')),png);
  const meta=JSON.parse(await readFile(join(dir,taskId,'metadata.json'),'utf8'));
  assert.equal(meta.providerRequestId,'fixture-id');
  assert.equal(meta.sha256.length,64);
  assert.equal(meta.review,'pending');
  await assert.rejects(a.store(output,{taskId,assetId:request.custom_id}),{code:'EEXIST'});
  assert.equal(calls,1);
}));
test('denied authorization and invalid requests never reach network',()=>fixture(async dir=>{
  let calls=0;
  const a=createOpenAIImageAdapter(config(dir,{authorizeRequest:async()=>false,fetchImpl:async()=>{calls++;return good()}}));
  await assert.rejects(a.generate(request,{taskId}),/not authorized/);
  await assert.rejects(a.generate({...request,body:{...request.body,n:2}},{taskId}),/Unsupported/);
  assert.equal(calls,0);
}));
test('provider errors and malformed images are not retried',()=>fixture(async dir=>{
  let calls=0;
  const a=createOpenAIImageAdapter(config(dir,{fetchImpl:async()=>{calls++;return new Response('busy',{status:429})}}));
  await assert.rejects(a.generate(request,{taskId}),/429/);
  assert.equal(calls,1);
  const b=createOpenAIImageAdapter(config(dir,{fetchImpl:async()=>{calls++;return new Response(JSON.stringify({data:[{b64_json:'aGVsbG8='}]}))}}));
  await assert.rejects(b.generate(request,{taskId}),/PNG/);
  assert.equal(calls,2);
}));
