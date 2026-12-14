// Bridge to the actual V32 continuation ledger. No retrieval or model calls.
// Archived candidate excerpts are discovery material, never approved premises.
import {readFile,stat,mkdir,open,unlink} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {isAbsolute,join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {runOfflineCognitiveDiscovery,summarizeDiscovery} from "./run-cognitive-cycle.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/u.test(x);
const idOk=x=>typeof x==="string"&&/^rfc[1-9][0-9]{0,4}$/u.test(x);
const fail=x=>{throw Error(x)};
export function snapshotFromContinuation({report,approval,allowTestReport=false}={}){
 if(!report||report.version!==32||!(report.mode==="public-read-only-continuation"||allowTestReport===true&&report.mode==="injected-test")||report.modelCalls!==0||report.reviewedItems!==0||report.acceptedNewPremises!==0||report.publicationAllowed!==false||report.productionEnabled!==false)fail("invalid_continuation_report");
 const {reportDigest,...body}=report;
 if(!hex(reportDigest)||hash(body)!==reportDigest||!hex(report.checkpointDigest)||!hex(report.planDigest)||!hex(report.binding))fail("continuation_digest_mismatch");
 if(!Array.isArray(report.documents)||report.documents.length>64||report.retrieved!==report.documents.length||new Set(report.documents.map(d=>d.id)).size!==report.documents.length||!Array.isArray(report.items)||report.items.length>512)fail("invalid_continuation_membership");
 if(report.documents.some(d=>!idOk(d.id)||d.url!=="https://www.rfc-editor.org/rfc/"+d.id+".txt"||!hex(d.sha256)||!Number.isSafeInteger(d.byteCount)||d.byteCount<1||d.byteCount>256*1024||d.currency!=="not-assessed"||d.independence!=="not-established"))fail("invalid_continuation_document");
 const excerpts=new Map();
 for(const item of report.items){
  const {itemDigest,...rest}=item,d=report.documents.find(x=>x.id===item.sourceId);
  if(!d||item.sourceSha256!==d.sha256||item.status!=="awaiting-semantic-review"||!hex(itemDigest)||hash(rest)!==itemDigest||!Array.isArray(item.excerpts)||item.excerpts.length>6)fail("invalid_continuation_item");
  for(const e of item.excerpts){
   const {excerptDigest,...content}=e;
   if(!hex(excerptDigest)||hash(content)!==excerptDigest||typeof e.quote!=="string"||e.quote.trim().length<12||e.quote.length>650||!Number.isSafeInteger(e.startLine)||!Number.isSafeInteger(e.endLine)||e.startLine<1||e.endLine<e.startLine)fail("invalid_continuation_excerpt");
   const key=d.id+":"+excerptDigest;
   excerpts.set(key,e);
  }
 }
 if(approval?.schema!=="aha_generator_v32_local_approval_v1"||approval.checkpointDigest!==report.checkpointDigest||approval.planDigest!==report.planDigest||!Array.isArray(approval.documents)||approval.documents.length>64||new Set(approval.documents.map(d=>d.id)).size!==approval.documents.length)fail("explicit_continuation_approval_required");
 const documents=[];
 for(const a of approval.documents){
  const d=report.documents.find(x=>x.id===a.id);
  if(!d||a.sha256!==d.sha256||!Array.isArray(a.excerptDigests)||a.excerptDigests.length<1||a.excerptDigests.length>12||new Set(a.excerptDigests).size!==a.excerptDigests.length||a.excerptDigests.some(x=>!hex(x)||!excerpts.has(a.id+":"+x)))fail("continuation_excerpt_not_approved");
  const selected=a.excerptDigests.map(x=>excerpts.get(a.id+":"+x)).sort((x,y)=>x.startLine-y.startLine||x.excerptDigest.localeCompare(y.excerptDigest));
  if(selected.some((x,i)=>i>0&&x.startLine<=selected[i-1].endLine))fail("overlapping_approved_excerpts");
  const text=selected.map(e=>e.quote).join("\n\n");
  if(text.length>8000)fail("continuation_excerpt_budget");
  documents.push({id:"kg-v32:"+d.id,revision:d.sha256+"@"+hash(selected.map(e=>e.excerptDigest)),url:d.url,title:d.id.toUpperCase(),text,concepts:[],project:"",approved_for_local_analysis:true,public_research_approved:true,local_discovery_only:true,provenance:{generator_version:32,evidence_scope:"explicitly_selected_lexical_excerpts",source_sha256:d.sha256,excerpt_digests:selected.map(e=>e.excerptDigest),currency:"not_assessed",truth_status:"not_reviewed",independence:"not_established"}});
 }
 documents.sort((a,b)=>a.id.localeCompare(b.id));
 return {documents,graph:{nodes:[],edges:[]},completeSnapshot:true,completeGraph:true};
}
export async function runContinuationCognitiveCycle({directory,cycleDirectory,approvalFile,generatorRoot,now=Date.now(),testAcquisition,allowTestReport=false}={}){
 if(![directory,cycleDirectory,approvalFile,generatorRoot].every(x=>typeof x==="string"&&isAbsolute(x))||!Number.isSafeInteger(now)||now<0||testAcquisition!==undefined&&(allowTestReport!==true||typeof testAcquisition!=="function"))fail("invalid_continuation_configuration");
 const require=createRequire(import.meta.url);
 const {continueResearch}=require(resolve(generatorRoot,"scripts/knowledge-generator-research-continuation.cjs"));
 await mkdir(directory,{recursive:true,mode:0o700});
 const st=await stat(directory);if(!st.isDirectory()||(st.mode&0o077)!==0)fail("private_state_directory_required");
 const lock=join(directory,"continuation-bridge.lock"),h=await open(lock,"wx",0o600);
 let identity=null,counts;
 try{
  const result=await runOfflineCognitiveDiscovery({directory:join(directory,"generator-v32"),now,readSnapshot:async()=>{
   const info=await stat(approvalFile);if(!info.isFile()||info.size>128000)fail("invalid_continuation_approval");
   const raw=await readFile(approvalFile,"utf8");if(Buffer.byteLength(raw)>128000)fail("invalid_continuation_approval");
   const approval=JSON.parse(raw);
   // The generator owns its SQLite validation and report reconstruction.
   // maxRequests=0 may initialize its ledger, but reserves no source jobs.
   const report=await continueResearch({directory:cycleDirectory,maxRequests:0,...(testAcquisition===undefined?{}:{acquisition:testAcquisition})});
   const snapshot=snapshotFromContinuation({report,approval,allowTestReport:testAcquisition!==undefined&&allowTestReport===true});
   const digest=hash({reportDigest:report.reportDigest,approval});
   if(identity!==null&&digest!==identity)fail("continuation_changed_during_round");
   identity=digest;counts={retrieved:report.retrieved,approved:snapshot.documents.length,pending:report.pending,failed:report.failed,reserved:report.reserved};
   return snapshot;
  }});
  return {...summarizeDiscovery(result),...counts,sourceMode:"archived_continuation",freshness:"not_assessed",modelCalls:0,sourceRequests:0,canonicalWrite:false,publicationAllowed:false};
 }finally{await h.close();await unlink(lock);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  if(process.argv.length!==6)fail("invalid_continuation_configuration");
  const [directory,cycleDirectory,approvalFile,generatorRoot]=process.argv.slice(2);
  console.log(JSON.stringify(await runContinuationCognitiveCycle({directory,cycleDirectory,approvalFile,generatorRoot})));
 }catch{console.error(JSON.stringify({status:"continuation_round_blocked",sourceRequests:0,modelCalls:0,canonicalWrite:false,publicationAllowed:false}));process.exitCode=1;}
}
