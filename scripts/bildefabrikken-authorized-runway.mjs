// Trusted server entry point. Never expose approval or storage configuration to browser input.
import {join,isAbsolute} from 'node:path';
import {lstat,writeFile} from 'node:fs/promises';
import {openImageQueue} from './bildefabrikken-queue.mjs';
import {openCostLedger} from './bildefabrikken-cost-ledger.mjs';
import {createRunwayClient} from './bildefabrikken-runway.mjs';
import {createRunwayWorkerAdapter} from './bildefabrikken-runway-worker.mjs';
import {runImageJob} from './bildefabrikken-worker.mjs';
import {inspectPng,evaluateTechnical} from './bildefabrikken-quality.mjs';

export async function runApprovedRunwayBatch({enabled=false,storageRoot,accountLimitMicros,apiKey,manifest,approval,maxDurationMs,allowedOutputHosts,fetchImpl=globalThis.fetch, maxPollMs=600000}={}){
 if(enabled!==true||typeof storageRoot!=='string'||!isAbsolute(storageRoot)||typeof apiKey!=='string'||!apiKey.trim())throw Error('Explicit live configuration required');
 const st=await lstat(storageRoot);
 if(!st.isDirectory()||st.isSymbolicLink()||(st.mode&0o077)!==0)throw Error('Existing private durable storage directory required');
 if(!Number.isSafeInteger(maxDurationMs)||maxDurationMs<1||maxDurationMs>7200000)throw Error('Invalid work window');
 // Approval must come from a trusted operator after review of every exact prompt, format, model and asset ID.
 if(manifest?.formatProvider!=='runway'||!approval||!Array.isArray(manifest.candidates)||!manifest.candidates.length)throw Error('Reviewed Runway manifest and approval required');
 let ledger,queue;
 try{
  ledger=await openCostLedger(join(storageRoot,'cost'),{accountLimitMicros});
  queue=await openImageQueue(join(storageRoot,'queue'));
  const prior=await queue.snapshot();
  if(prior.jobs.some(j=>j.tasks.some(t=>['uncertain','running','queued'].includes(t.status))))throw Error('Unresolved prior work: reconcile before new production');
  const quote=await ledger.approveRunway(manifest,approval);
  const perImageMicros=Math.max(...quote.entries.map(e=>e.maxMicros));
  const client=createRunwayClient({enabled:true,apiKey,receiptDir:join(storageRoot,'receipts'),fetchImpl,authorizeRequest:request=>ledger.authorize(quote.id,request)});
  const adapter=createRunwayWorkerAdapter({client,model:quote.model,archiveDir:join(storageRoot,'originals'),allowedOutputHosts,fetchImpl,maxPollMs});
  const backgrounds=new Map();
  const checked={live:true,async generate(request,ctx){
   backgrounds.set(ctx.taskId,request.body.background);
   return adapter.generate(request,ctx);
  },async store(output,ctx){
   const ref=await adapter.store(output,ctx);
   const metrics=inspectPng(output.bytes,output.size);
   const quality=evaluateTechnical(metrics,backgrounds.get(ctx.taskId));
   await writeFile(join(storageRoot,'originals',ctx.taskId,'technical-review.json'),JSON.stringify({assetId:ctx.assetId,...metrics,...quality,publicationApproved:false},null,2),{flag:'wx',mode:0o600});
   if(quality.status!=='technical-pass')throw Error('Technical review required; original retained');
   return ref;
  }};
  const job=await queue.enqueue(manifest,{maxDurationMs,budget:{currency:'USD',quoteId:quote.id,approvedBy:quote.approvedBy,expiresAt:quote.expiresAt,perImageMicros,limitMicros:quote.limitMicros}});
  const result=await runImageJob(queue,job.id,{adapter:checked,paid:true});
  const saved=(await queue.snapshot()).jobs.find(j=>j.id===job.id);
  const cost=await ledger.snapshot();
  return {jobId:job.id,completed:result.completed,stopReason:saved.stopReason??result.reason,skippedReserved:job.skippedReserved,counts:Object.fromEntries(['queued','running','ready','uncertain','cancelled'].map(s=>[s,saved.tasks.filter(t=>t.status===s).length])),reservedMicros:cost.reservedMicros,publicationApproved:false};
 }finally{try{await queue?.close();}finally{await ledger?.close();}}
}
