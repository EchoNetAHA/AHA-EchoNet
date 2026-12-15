// V32 continuation -> explicitly approved, bounded discovery snapshot.
// The generator owns retrieval and receipt validation. No model calls or knowledge approval.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, stat, readFile } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const hex = x => typeof x === 'string' && /^[a-f0-9]{64}$/u.test(x);
const count = x => Number.isSafeInteger(x) && x >= 0;
const idOk = x => typeof x === 'string' && /^rfc[1-9][0-9]{0,4}$/u.test(x);
const fail = reason => { throw Error(reason); };
const validUrl = (id, url) => idOk(id) && url === 'https://www.rfc-editor.org/rfc/'+id+'.txt';

export function snapshotFromV32({ report, approvals, allowTestReport = false } = {}) {
  if (!report || report.version !== 32 || !(report.mode === 'public-read-only-continuation' || allowTestReport === true && report.mode === 'injected-test') || report.modelCalls !== 0 || report.reviewedItems !== 0 || report.acceptedNewPremises !== 0 || report.publicationAllowed !== false || report.productionEnabled !== false) fail('v32_read_only_report_required');
  const { reportDigest, ...body } = report;
  if (!hex(reportDigest) || hash(body) !== reportDigest || ![report.checkpointDigest, report.planDigest, report.binding].every(hex)) fail('v32_report_integrity');
  const { documents, items, jobs } = report;
  if (![report.totalCandidates, report.retrieved, report.initialRetrieved, report.continuationRetrieved, report.pending, report.reserved, report.failed].every(count) || report.totalCandidates > 64 || !Array.isArray(documents) || !Array.isArray(items) || items.length > 512 || !Array.isArray(jobs) || jobs.length !== report.totalCandidates || documents.length !== report.retrieved || report.initialRetrieved + report.continuationRetrieved !== report.retrieved || report.retrieved + report.pending + report.reserved + report.failed !== jobs.length) fail('v32_report_membership');
  if (new Set(jobs.map(j => j.id)).size !== jobs.length || jobs.some((j,i) => !idOk(j.id) || j.priority !== i+1 || !['v31-checkpoint','continuation'].includes(j.origin) || !['pending','reserved','retrieved','failed'].includes(j.state) || (j.state === 'retrieved' ? !hex(j.sha256) || !count(j.byteCount) || j.byteCount < 1 || j.byteCount > 262144 : j.sha256 !== null || j.byteCount !== 0))) fail('v32_job_invalid');
  for (const state of ['retrieved','pending','reserved','failed']) if (jobs.filter(j => j.state === state).length !== report[state]) fail('v32_report_membership');
  if (new Set(documents.map(d => d.id)).size !== documents.length) fail('v32_document_duplicate');
  for (const d of documents) {
    const j = jobs.find(x => x.id === d.id && x.state === 'retrieved');
    if (!j || !validUrl(d.id,d.url) || d.sha256 !== j.sha256 || d.byteCount !== j.byteCount || d.origin !== j.origin || d.currency !== 'not-assessed' || d.independence !== 'not-established') fail('v32_document_invalid');
  }
  if (documents.filter(d => d.origin === 'v31-checkpoint').length !== report.initialRetrieved || documents.filter(d => d.origin === 'continuation').length !== report.continuationRetrieved) fail('v32_report_membership');
  const itemIndex = new Map();
  for (const item of items) {
    const { itemDigest, ...content } = item;
    const source = documents.find(d => d.id === item.sourceId);
    if (!source || source.sha256 !== item.sourceSha256 || item.status !== 'awaiting-semantic-review' || !hex(itemDigest) || hash(content) !== itemDigest || itemIndex.has(itemDigest) || !Array.isArray(item.excerpts) || item.excerpts.length > 6) fail('v32_item_invalid');
    const seen = new Set();
    for (const excerpt of item.excerpts) {
      const { excerptDigest, ...data } = excerpt;
      if (!hex(excerptDigest) || hash(data) !== excerptDigest || seen.has(excerptDigest) || !Number.isSafeInteger(excerpt.startLine) || excerpt.startLine < 1 || !Number.isSafeInteger(excerpt.endLine) || excerpt.endLine < excerpt.startLine || typeof excerpt.quote !== 'string' || excerpt.quote.trim().length < 35 || excerpt.quote.length > 650 || !Array.isArray(excerpt.signals)) fail('v32_excerpt_invalid');
      seen.add(excerptDigest);
    }
    itemIndex.set(itemDigest,item);
  }
  // One contiguous excerpt per source avoids manufacturing adjacency between passages.
  // Bind to a stable V31 checkpoint/plan; later waves do not invalidate unchanged entries.
  if (approvals?.schema !== 'aha_v32_discovery_approval_v1' || approvals.checkpointDigest !== report.checkpointDigest || approvals.planDigest !== report.planDigest || approvals.allowPublicResearchDiscovery !== true || !Array.isArray(approvals.entries) || approvals.entries.length > 64 || new Set(approvals.entries.map(a => a.sourceId)).size !== approvals.entries.length) fail('v32_explicit_approval_required');
  const approvedDocs = [];
  for (const entry of approvals.entries) {
    const item = itemIndex.get(entry.itemDigest), doc = documents.find(d => d.id === entry.sourceId);
    if (!item || !doc || item.sourceId !== doc.id || entry.sourceSha256 !== doc.sha256 || !Array.isArray(entry.excerptDigests) || entry.excerptDigests.length !== 1 || new Set(entry.excerptDigests).size !== entry.excerptDigests.length) fail('v32_approved_item_not_current');
    const selected = entry.excerptDigests.map(h => item.excerpts.find(e => e.excerptDigest === h));
    if (selected.some(e => !e)) fail('v32_approved_excerpt_not_current');
    const selection = hash({ itemDigest:entry.itemDigest, excerpts:selected.map(e=>e.excerptDigest) });
    approvedDocs.push({ id:'kg-v32:'+doc.id, revision:doc.sha256+'@'+selection, url:doc.url, title:doc.id.toUpperCase(), text:selected[0].quote, concepts:[], project:'', approved_for_local_analysis:true, public_research_approved:true, provenance:{ generator_version:32, source_sha256:doc.sha256, item_digest:entry.itemDigest, excerpt_digests:selected.map(e=>e.excerptDigest), truth_status:'not_reviewed', currency:'not_assessed', independence:'not_established', evidence_scope:'approved_lexical_excerpts_only' } });
  }
  approvedDocs.sort((a,b)=>a.id.localeCompare(b.id));
  // Complete only for the explicitly approved V32 lane, never the global AHA store.
  return { documents:approvedDocs, graph:{nodes:[],edges:[]}, completeSnapshot:true, completeGraph:true };
}

async function readApproval(path) {
  const s=await stat(path); if(!s.isFile() || s.size>256_000) fail('v32_approval_file_invalid');
  const raw=await readFile(path,'utf8'); if(Buffer.byteLength(raw)>256_000) fail('v32_approval_file_invalid');
  return JSON.parse(raw);
}

// The injected interfaces are for tests and trusted local callers. The CLI below
// uses the real V32 ledger and the existing cognitive worker, with no provider.
export async function runV32Discovery({directory, readReport, readApprovals, runDiscovery, now=Date.now(), allowTestReport=false}={}) {
  if(typeof directory!=='string' || !isAbsolute(directory) || ![readReport,readApprovals,runDiscovery].every(x=>typeof x==='function') || !count(now)) fail('v32_bridge_configuration');
  let identity=null, checkpoint=null, firstReport=null, approvedCount=0;
  const readSnapshot=async()=>{
    const report=await readReport(), approvals=await readApprovals();
    const snapshot=snapshotFromV32({report,approvals,allowTestReport});
    const current=hash({report,approvals});
    if(identity!==null && current!==identity) fail('v32_input_changed_during_round');
    identity=current; checkpoint=report.checkpointDigest; firstReport=report; approvedCount=snapshot.documents.length;
    return snapshot;
  };
  await readSnapshot();
  // Different V31 checkpoint identities cannot overwrite one another's work.
  const state=join(directory,'generator-v32',checkpoint);
  const result=await runDiscovery({directory:state,readSnapshot,now});
  const continuation={};for(const row of result.continuation??[])continuation[row.kind]=(continuation[row.kind]??0)+1;
  return {continuation,status:'v32_discovery_completed', revision:result.revision, acquiredSources:firstReport.retrieved, approvedSources:approvedCount, pendingSources:firstReport.pending, failedSources:firstReport.failed, reservedSources:firstReport.reserved, added:result.added, pendingTasks:result.tasks?.length??0, freshness:'not_assessed', semanticConclusion:'not_verified', mode:firstReport.mode, modelCalls:0, canonicalWrite:false, publicationAllowed:false};
}

export async function runGeneratorV32Bridge({directory,approvalFile,generatorRoot,cycleDirectory,publicAcquisitionOptIn=false,maxRequests=0}={}) {
  if(![directory,approvalFile,generatorRoot,cycleDirectory].every(x=>typeof x==='string'&&isAbsolute(x)) || !Number.isInteger(maxRequests)||maxRequests<0||maxRequests>3 || maxRequests>0&&publicAcquisitionOptIn!==true) fail('v32_bridge_configuration');
  await mkdir(directory,{recursive:true,mode:0o700});const info=await stat(directory);
  if(!info.isDirectory() || (info.mode&0o077)!==0) fail('v32_private_directory_required');
  const require=createRequire(import.meta.url);
  const {continueResearch}=require(resolve(generatorRoot,'scripts/knowledge-generator-research-continuation.cjs'));
  const {runOfflineCognitiveDiscovery}=await import('./run-cognitive-cycle.mjs');
  const readReport=()=>continueResearch({directory:cycleDirectory,maxRequests:0});
  const readApprovals=()=>readApproval(approvalFile);
  // Check existing approvals before optional network acquisition. A new V32
  // receipt never grants itself permission to enter the discovery snapshot.
  const before=await readReport(), approval=await readApprovals();
  snapshotFromV32({report:before,approvals:approval});
  if(maxRequests>0) await continueResearch({directory:cycleDirectory,maxRequests});
  return runV32Discovery({directory,readReport,readApprovals:async()=>{
    const fresh=await readApprovals();if(hash(fresh)!==hash(approval))fail('v32_input_changed_during_round');return fresh;
  },runDiscovery:runOfflineCognitiveDiscovery});
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{
    if(process.argv.length!==6&&process.argv.length!==7)fail('v32_bridge_configuration');
    const [directory,approvalFile,generatorRoot,cycleDirectory,wave]=process.argv.slice(2);
    const result=await runGeneratorV32Bridge({directory,approvalFile,generatorRoot,cycleDirectory,maxRequests:wave===undefined?0:Number(wave),publicAcquisitionOptIn:process.env.AHA_PUBLIC_ACQUISITION_OPT_IN==='yes'});
    console.log(JSON.stringify(result));
  }catch(e){
    const reason=/^v32_[a-z_]+$/u.test(e?.message??'')?e.message:e?.code==='EEXIST'?'worker_locked':'v32_bridge_failed';
    console.error(JSON.stringify({status:'v32_discovery_blocked',reason,modelCalls:0,canonicalWrite:false,publicationAllowed:false}));process.exitCode=1;
  }
}
