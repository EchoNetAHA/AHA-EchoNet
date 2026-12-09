// Selected Fysen review package rehearsal. No paid claims, provider adapters or images.
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readInventory,selectReviewPackage} from '../js/ahaBildefabrikken.mjs';
import {openImageQueue} from './bildefabrikken-queue.mjs';
import {runImageJob} from './bildefabrikken-worker.mjs';
export async function rehearseReviewPackage(source,{count,packageNumber,durationMinutes,expectedRevision}){
 const inv=readInventory(source,'fysen');
 if(inv.revision!==expectedRevision)throw Error('Snapshot revision changed: choose the package again');
 if(!Number.isSafeInteger(durationMinutes)||durationMinutes<1||durationMinutes>120)throw Error('Invalid duration');
 const selection=selectReviewPackage(inv,count,packageNumber);
 if(!selection.rows.length)throw Error('Empty package');
 const directory=await mkdtemp(join(tmpdir(),'bf-review-package-'));
 let q;
 try{
  q=await openImageQueue(directory);
  const job=await q.enqueue({model:'gpt-image-2.5-flare',formatProvider:'openai',quality:'low',existing:[],maxImages:selection.rows.length,candidates:selection.rows.map(r=>({project:'fysen',id:r.id,prompt:'Synthetic queue rehearsal only; not a visual brief'}))},{maxDurationMs:durationMinutes*60000});
  const result=await runImageJob(q,job.id,{paid:false,adapter:{live:false,async generate(){return {simulated:true}},async store(_,{taskId}){return 'simulation/'+taskId}}});
  const state=(await q.snapshot()).jobs.find(j=>j.id===job.id);
  return {mode:'review-package-simulation',productionEnabled:false,revision:inv.revision,project:'fysen',packageNumber,count,durationMinutes,selectedIds:selection.rows.map(r=>r.id),completed:result.completed,tasks:state.tasks.map(t=>({id:t.request.custom_id,status:t.status})),realImages:0,providerCalls:0};
 }finally{await q?.close();await rm(directory,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [,,outputDir,count,packageNumber,durationMinutes,expectedRevision]=process.argv;
 if(!outputDir)throw Error('Output directory required');
 const source=JSON.parse(await readFile(new URL('../data/bildefabrikken/fysen.json',import.meta.url),'utf8'));
 const report=await rehearseReviewPackage(source,{count:Number(count),packageNumber:Number(packageNumber),durationMinutes:Number(durationMinutes),expectedRevision});
 const out=resolve(outputDir);await mkdir(out,{recursive:true});
 await writeFile(join(out,'bildefabrikken-package-report.json'),JSON.stringify(report,null,2),{flag:'wx'});
 console.log(JSON.stringify({selected:report.selectedIds.length,completed:report.completed,revision:report.revision,realImages:0,providerCalls:0}));
 if(report.completed!==report.selectedIds.length)process.exitCode=1;
}
