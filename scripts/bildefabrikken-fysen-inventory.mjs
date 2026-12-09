// Read-only importer for Fysen's canonical image queue report.
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const ID=/^[a-z0-9][a-z0-9-]{0,95}$/;
const SHA=/^[a-f0-9]{40}$/;
const statuses=['master','thumbnail','missing','broken'];
function check(ok,msg){if(!ok)throw new Error(msg);}
export function importFysenInventory(report,{revision,externalHolds=[]}={}){
  check(SHA.test(revision??''),'Exact Fysen commit required');
  check(Array.isArray(report?.rows)&&Array.isArray(report.queue)&&Array.isArray(report.held)&&Array.isArray(report.productionQueue),'Complete canonical report required');
  check(Array.isArray(externalHolds)&&externalHolds.every(id=>typeof id==='string'&&ID.test(id)),'Invalid external holds');
  const external=new Set(externalHolds), seen=new Set(), counts={total:report.rows.length,master:0,thumbnail:0,missing:0,broken:0};
  const rows=report.rows.map(row=>{
    check(typeof row.id==='string'&&ID.test(row.id)&&!seen.has(row.id),'Invalid or duplicate catalog ID');
    seen.add(row.id);
    check(statuses.includes(row.status)&&typeof row.name==='string'&&row.name.trim(),'Invalid catalog row');
    check(row.status==='missing'?row.imageId===null:typeof row.imageId==='string'&&ID.test(row.imageId),'Inconsistent image ID');
    const hold=row.candidateHold;
    check(hold===null||(hold&&hold.id===row.id&&typeof hold.evidence==='string'&&hold.evidence.trim()&&typeof hold.reason==='string'&&hold.reason.trim()),'Invalid candidate hold');
    check(row.status!=='master'||hold===null,'Master cannot have active candidate hold');
    counts[row.status]++;
    const action=row.status==='master'?'preserve':hold||external.has(row.id)?'recover':row.status==='broken'?'repair':row.status==='thumbnail'?'upgrade':'review-new';
    return {project:'fysen',id:row.id,name:row.name,status:row.status,imageId:row.imageId,action,candidateHold:hold,externalHold:external.has(row.id)};
  });
  for(const id of external)check(seen.has(id),'Unknown external hold: '+id);
  for(const [key,value] of Object.entries(counts))check(report.catalog?.[key]===value,'Inconsistent catalog totals');
  function verifyList(list, expected, label){
    const byId=new Map(report.rows.map(r=>[r.id,r]));
    const ids=list.map(r=>{
      const original=byId.get(r.id);
      check(original&&r.status===original.status&&r.imageId===original.imageId&&JSON.stringify(r.candidateHold)===JSON.stringify(original.candidateHold),'Inconsistent '+label+' row');
      return r.id;
    });
    check(ids.length===new Set(ids).size&&ids.length===expected.length&&expected.every(id=>ids.includes(id)),'Incomplete '+label);
  }
  verifyList(report.queue,rows.filter(r=>r.status!=='master').map(r=>r.id),'queue');
  verifyList(report.held,rows.filter(r=>r.candidateHold).map(r=>r.id),'held');
  verifyList(report.productionQueue,rows.filter(r=>r.status==='missing'&&!r.candidateHold).map(r=>r.id),'production queue');
  // Everything except review-new is a reservation, not proof of a completed image.
  // Even review-new remains blocked from actual generation until external review.
  return {project:'fysen',revision,counts,rows,
    existing:rows.filter(r=>r.action!=='review-new').map(({project,id})=>({project,id})),
    reviewQueue:rows.filter(r=>r.action==='review-new').map(({project,id,name})=>({project,id,name})),
    candidates:[], productionEnabled:false, minimumMasterPixels:1600,
    reason:'Verify open PRs, archives and concurrent jobs; current 1024px planner cannot satisfy Fysen master requirements'};
}
export function scanFysenCheckout(root,{revision,externalHolds=[]}={}){
  const cwd=resolve(root);
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:8*1024*1024}).trim();
  check(SHA.test(revision??'')&&git('rev-parse','HEAD')===revision,'Checkout revision mismatch');
  check(git('status','--porcelain','--untracked-files=all')==='','Fysen checkout must be clean');
  // Execute only in a trusted local checkout whose code and dependencies are reviewed.
  let stdout;
  try { stdout=execFileSync(process.execPath,[join(cwd,'apps/web/scripts/dish-image-queue.mjs'),'--json'],{cwd,encoding:'utf8',maxBuffer:16*1024*1024,timeout:60000}); }
  catch(error){
    // Canonical script emits a complete report but exits 1 if broken references exist.
    if(error.status!==1||typeof error.stdout!=='string')throw error;
    stdout=error.stdout;
    check(JSON.parse(stdout).catalog?.broken>0,'Unexpected Fysen queue failure');
  }
  check(git('rev-parse','HEAD')===revision&&git('status','--porcelain','--untracked-files=all')==='','Checkout changed during scan');
  return importFysenInventory(JSON.parse(stdout),{revision,externalHolds});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [,,root,revision,holdsFile]=process.argv;
  check(root&&revision,'Usage: node scripts/bildefabrikken-fysen-inventory.mjs TRUSTED_CHECKOUT COMMIT [external-holds.json]');
  const externalHolds=holdsFile?JSON.parse(await readFile(holdsFile,'utf8')):[];
  console.log(JSON.stringify(scanFysenCheckout(root,{revision,externalHolds}),null,2));
}
