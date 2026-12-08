// Runway adapter for the provider-neutral worker. No new paid submission on error.
import { createOriginalArchive, checkPng, MAX_IMAGE_BYTES } from './bildefabrikken-archive.mjs';
import { setTimeout as sleep } from 'node:timers/promises';
import { supportsSize } from './bildefabrikken-formats.mjs';
const MODELS=new Set(['gpt_image_2_6_flare','gpt_image_2_6_sunburst']);
export function createRunwayWorkerAdapter({client,model,archiveDir,allowedOutputHosts,fetchImpl=globalThis.fetch,pollMs=5000,maxPollMs=600000,downloadTimeoutMs=60000}={}){
  if(client?.provider!=='runway'||typeof client.submit!=='function'||typeof client.status!=='function'||
     !MODELS.has(model)||!Array.isArray(allowedOutputHosts)||!allowedOutputHosts.length||
     !allowedOutputHosts.every(h=>typeof h==='string'&&/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(h)&&!h.includes('..'))||
     !Number.isSafeInteger(pollMs)||pollMs<5000||!Number.isSafeInteger(maxPollMs)||maxPollMs<pollMs||maxPollMs>3600000||
     !Number.isSafeInteger(downloadTimeoutMs)||downloadTimeoutMs<1||downloadTimeoutMs>120000||typeof fetchImpl!=='function')
    throw new Error('Invalid Runway worker configuration');
  const hosts=new Set(allowedOutputHosts.map(h=>h.toLowerCase()));
  const archive=createOriginalArchive(archiveDir);
  async function download(raw,size){
    const url=new URL(raw);
    if(url.protocol!=='https:'||url.username||url.password||url.port||!hosts.has(url.hostname))
      throw new Error('Unapproved Runway output host');
    // No API key or cookies sent to the asset host, and no redirects.
    const response=await fetchImpl(url.href,{method:'GET',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(downloadTimeoutMs)});
    if(!response.ok||response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='image/png'){
      await response.body?.cancel();throw new Error('Invalid Runway asset response');
    }
    const reader=response.body?.getReader();
    if(!reader)throw new Error('Missing asset body');
    let total=0;const chunks=[];
    try{
      while(true){
        const {done,value}=await reader.read();if(done)break;
        total+=value.byteLength;
        if(total>MAX_IMAGE_BYTES){await reader.cancel();throw new Error('Asset too large');}
        chunks.push(Buffer.from(value));
      }
      return checkPng(Buffer.concat(chunks),size);
    }finally{reader.releaseLock();}
  }
  async function recover(taskId,expectedSize){
    const deadline=Date.now()+maxPollMs;
    // First status read after at least five seconds; no repeated POST.
    while(Date.now()+pollMs<=deadline){
      await sleep(pollMs);
      const status=await client.status(taskId);
      if(status.status==='SUCCEEDED'){
        if(status.model!==model||!supportsSize('runway',status.requestedSize)||(expectedSize!==undefined&&expectedSize!==status.requestedSize))throw new Error('Runway receipt format mismatch');
        return {provider:'runway',model,providerRequestId:status.providerTaskId,size:status.requestedSize,bytes:await download(status.outputUrl,status.requestedSize)};
      }
      if(!['PENDING','THROTTLED','RUNNING'].includes(status.status))throw new Error('Runway terminal failure; reconcile');
    }
    throw new Error('Runway polling window elapsed; reconcile');
  }
  return {
    live:true,provider:'runway',
    async generate(request,{taskId}){
      await client.submit(request,{taskId,model});
      return recover(taskId,request.body.size);
    },
    store:archive.store,
    // Read-only provider recovery, not a new order. Operator must reconcile queue.
    recover
  };
}
