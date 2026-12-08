// Runway server-side submission and status adapter. No automatic resubmission.
// A receipt is written before the network call and retained on ambiguity.
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { supportsSize, validateProjectFormat } from './bildefabrikken-formats.mjs';
const BASE='https://api.dev.runwayml.com/v1';
const ID=/^[a-z0-9][a-z0-9_-]{0,95}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MODELS=new Set(['gpt_image_2_6_flare','gpt_image_2_6_sunburst']);
export function prepareRunwayRequest(request, model) {
  const b=request?.body;
  if (!MODELS.has(model) || request?.method!=='POST' || request?.url!=='/v1/images/generations' ||
      !b || b.n!==1 || !supportsSize('runway',b.size) || b.output_format!=='png' ||
      !['transparent','opaque'].includes(b.background) || !['low','medium','high'].includes(b.quality) ||
      typeof b.prompt!=='string' || !b.prompt.trim() || b.prompt.length>9000)
    throw new Error('Unsupported Runway image request');
  const [project,id,...extra]=String(request.custom_id).split(':');
  if(!ID.test(project)||!ID.test(id)||extra.length) throw new Error('Invalid asset ID');
  validateProjectFormat(project,'runway',b.size,b.background);
  // Model choice is explicit, never a silent fallback from the OpenAI model.
  return {model,ratio:b.size.replace('x',':'),promptText:b.prompt,quality:b.quality,background:b.background,outputFormat:'png',outputCount:1};
}
async function readJson(response) {
  if(!response.ok) { await response.body?.cancel(); throw new Error('Runway HTTP '+response.status); }
  const reader=response.body?.getReader();
  if(!reader) throw new Error('Missing Runway response');
  const chunks=[]; let size=0;
  try {
    while(true){
      const {done,value}=await reader.read(); if(done)break;
      size+=value.byteLength;
      if(size>262144){await reader.cancel();throw new Error('Runway response too large');}
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }finally{reader.releaseLock();}
}
export function createRunwayClient({enabled=false,apiKey,receiptDir,authorizeRequest,fetchImpl=globalThis.fetch,timeoutMs=30000}={}) {
  if(enabled!==true || typeof apiKey!=='string'||!apiKey.trim() || typeof receiptDir!=='string'||!receiptDir.trim() ||
      typeof authorizeRequest!=='function'||typeof fetchImpl!=='function'||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>120000)
    throw new Error('Runway not authorized or configured');
  const root=resolve(receiptDir);
  const headers={Authorization:'Bearer '+apiKey,'X-Runway-Version':'2024-11-06','Content-Type':'application/json'};
  async function call(path,method,body) {
    return readJson(await fetchImpl(BASE+path,{method,headers,redirect:'error',signal:AbortSignal.timeout(timeoutMs),...(body?{body:JSON.stringify(body)}:{})}));
  }
  function receiptPath(taskId){
    if(!ID.test(taskId))throw new Error('Invalid task ID');
    return join(root,taskId);
  }
  return {
    provider:'runway',
    async submit(request,{taskId,model}){
      const body=prepareRunwayRequest(request,model);
      const dir=receiptPath(taskId);
      if(await authorizeRequest({provider:'runway',taskId,assetId:request.custom_id,body:structuredClone(body)})!==true)
        throw new Error('Runway request not authorized');
      await mkdir(root,{recursive:true,mode:0o700});
      await mkdir(dir,{mode:0o700});
      const receipt={taskId,assetId:request.custom_id,provider:'runway',model,requestedSize:request.body.size,requestHash:createHash('sha256').update(JSON.stringify(body)).digest('hex'),createdAt:new Date().toISOString()};
      await writeFile(join(dir,'submitted-intent.json'),JSON.stringify(receipt),{flag:'wx',mode:0o600});
      // No retry. If submission or receipt write fails, stop for reconciliation.
      const data=await call('/text_to_image','POST',body);
      if(typeof data.id!=='string'||!UUID.test(data.id))throw new Error('Missing Runway task ID');
      await writeFile(join(dir,'provider-task.json'),JSON.stringify({...receipt,providerTaskId:data.id}),{flag:'wx',mode:0o600});
      return {provider:'runway',providerTaskId:data.id};
    },
    async status(taskId){
      const receipt=JSON.parse(await readFile(join(receiptPath(taskId),'provider-task.json'),'utf8'));
      if(receipt.taskId!==taskId||!UUID.test(receipt.providerTaskId)||receipt.provider!=='runway'||!MODELS.has(receipt.model)||!supportsSize('runway',receipt.requestedSize))throw new Error('Invalid Runway receipt');
      const data=await call('/tasks/'+receipt.providerTaskId,'GET');
      if(data.id!==receipt.providerTaskId||!['PENDING','THROTTLED','RUNNING','SUCCEEDED','FAILED','CANCELED'].includes(data.status))throw new Error('Unexpected Runway status');
      if(data.status==='SUCCEEDED' && (!Array.isArray(data.output)||data.output.length!==1||typeof data.output[0]!=='string'||!data.output[0].startsWith('https://')))throw new Error('Unexpected Runway result');
      // Signed output URL is internal and must never be logged or exposed to UI.
      return {provider:'runway',providerTaskId:receipt.providerTaskId,model:receipt.model,requestedSize:receipt.requestedSize,status:data.status,...(data.status==='SUCCEEDED'?{outputUrl:data.output[0]}:{})};
    }
  };
}
