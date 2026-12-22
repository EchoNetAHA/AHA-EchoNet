// Metadata discovery only. Crossref is not a full-text or truth verifier.
// Explicitly approved public search terms; no implicit forwarding of documents.
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {isAbsolute} from "node:path";
import {TextDecoder} from "node:util";
import {planCognitiveResearchPortfolio} from "./ahaResearchCognitiveHandoff.js";
import {prepareGeneratorRequest} from "../experiments/insight-reasoning/generator-research-handoff.mjs";
import {discoverCatalogSources} from "../experiments/insight-reasoning/public-source-collector.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=(x,n)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=n&&!/[\u0000-\u001f\u007f]/.test(x);
const MAX_BYTES=512000,MAX_ATTEMPTS=12;
const blocked=reason=>({status:"blocked",reason,candidates:[],verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false});
const doiOf=x=>typeof x==="string"&&x.length<=250&&/^10\.\d{4,9}\/[a-z0-9._;()/:+-]+$/i.test(x)&&!x.split("/").some(s=>s==="."||s===".."||!s)?x.toLowerCase():null;
const doiUrl=d=>"https://doi.org/"+d.split("/").map(encodeURIComponent).join("/");
function originalDoi(url){
 try{const u=new URL(url);return ["doi.org","dx.doi.org"].includes(u.hostname.toLowerCase())?doiOf(decodeURIComponent(u.pathname.slice(1))):null;}catch{return null;}
}
function prepare({context,researchId,optionId,query,limit=4,queryReviewRef,publicQueryApproved=false}={}){
 if(publicQueryApproved!==true||!str(query,500)||!str(queryReviewRef,160)||!Number.isSafeInteger(limit)||limit<1||limit>12)return blocked("explicit_public_query_required");
 const p=planCognitiveResearchPortfolio(context);
 if(p.status!=="awaiting_execution_review")return blocked("current_portfolio_required");
 const b=p.bindings.find(b=>b.researchId===researchId),o=p.portfolio.plan.selected.find(o=>o.id===optionId),selection=context.selections.find(s=>s.id===researchId);
 if(!b||!o||!selection||!o.covers.includes(b.gapId)||limit>b.sourceBudget)return blocked("selected_task_or_budget_required");
 const q=prepareGeneratorRequest({agenda:context.agenda,documents:context.documents,registry:context.registry,validateRegistry:context.validateRegistry,id:researchId,targets:selection.targets,sourceBudget:b.sourceBudget,editorialApproval:true});
 if(q.status!=="ready_for_generator_review")return blocked("generator_request_unavailable");
 const originalUrls=[...new Set(q.request.source_refs.map(r=>r.url))].sort();
 const terms={provider:"crossref",researchId,gapId:b.gapId,requestDigest:b.requestDigest,option:o,query,limit,queryReviewRef,originalUrls,units:p.portfolio.plan.units,available:p.portfolio.ledger.available,maxRequests:1};
 return {status:"awaiting_discovery_approval",preview:{...terms,approvalDigest:hash(terms),catalogCandidates:discoverCatalogSources({question:query,excludedUrls:originalUrls,limit}),publicationAllowed:false,productionEnabled:false}};
}
export function previewResearchSourceDiscovery(args){
 try{return prepare(args);}catch{return blocked("invalid_discovery_context");}
}
async function metadata(p,fetcher){
 const u=new URL("https://api.crossref.org/works");
 u.searchParams.set("query.bibliographic",p.query);u.searchParams.set("rows",String(p.limit));u.searchParams.set("select","DOI,title,publisher,type");
 const signal=AbortSignal.timeout(15000),r=await fetcher(u.href,{method:"GET",redirect:"error",credentials:"omit",headers:{Accept:"application/json","User-Agent":"AHA-public-research-discovery/1.0"},signal});
 if(r?.status!==200||r.redirected||r.url!==u.href||!/^application\/json(?:\s*;|$)/i.test(r.headers.get("content-type")??"")||!r.body){await r?.body?.cancel();throw Error("metadata_response_rejected");}
 const size=r.headers.get("content-length");
 if(size!==null&&(!/^\d+$/.test(size)||Number(size)>MAX_BYTES)){await r.body.cancel();throw Error("metadata_size_limit");}
 const reader=r.body.getReader(),chunks=[];let n=0;
 try{while(true){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;if(!(value instanceof Uint8Array))throw Error("metadata_bytes");n+=value.byteLength;if(n>MAX_BYTES)throw Error("metadata_size_limit");chunks.push(Buffer.from(value));}}
 catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
 const result=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));
 if(result?.status!=="ok"||result["message-type"]!=="work-list"||!Array.isArray(result.message?.items)||result.message.items.length>p.limit)throw Error("metadata_schema");
 const seen=new Set(p.originalUrls.map(originalDoi).filter(Boolean)),candidates=[];
 for(const row of result.message.items){
  const doi=doiOf(row?.DOI),title=Array.isArray(row?.title)?row.title[0]:null;
  if(!doi||seen.has(doi)||!str(title,1000))continue;
  seen.add(doi);
  candidates.push({id:"doi:"+hash(doi),doi,url:doiUrl(doi),title,publisher:str(row.publisher,300)?row.publisher:null,type:str(row.type,100)?row.type:null,provider:"crossref",status:"metadata-candidate-awaiting-review",fullTextRetrieved:false,independence:"not-established",publicationAllowed:false});
 }
 return candidates;
}
// Shared transport for independently budget-reserved public metadata requests.
// Callers must persist a reservation before invoking this adapter.
export async function fetchPublicCrossrefMetadata({query,limit=4,originalUrls=[],fetcher,networkApproved=false}={}){
 if(networkApproved!==true||!str(query,500)||!Number.isSafeInteger(limit)||limit<1||limit>12||!Array.isArray(originalUrls)||originalUrls.length>64||originalUrls.some(u=>!str(u,1000))||typeof fetcher!=="function")throw Error("explicit_public_metadata_request_required");
 return metadata({query,limit,originalUrls},fetcher);
}
// One attempt per exact approval digest, at most twelve attempts per trusted
// local ledger. Interrupted/failed reservations are not retried implicitly.
export async function runResearchSourceDiscovery({readCurrent,approval,filename,fetcher,networkApproved=false}={}){
 if(networkApproved!==true||typeof readCurrent!=="function"||typeof fetcher!=="function"||!isAbsolute(filename??"")||!str(approval?.executionReviewRef,160))return blocked("explicit_discovery_execution_required");
 let db,requests=0,reserved=false,key;
 try{
  key=approval.approvalDigest;
  const fresh=async()=>{const p=previewResearchSourceDiscovery(await readCurrent());if(p.status!=="awaiting_discovery_approval"||p.preview.approvalDigest!==key)throw Error("discovery_context_changed");return p.preview;};
  const p=await fresh();
  db=new DatabaseSync(filename);
  db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_discovery_v1(digest TEXT PRIMARY KEY,state TEXT NOT NULL,result TEXT)");
  let saved;
  db.exec("BEGIN IMMEDIATE");
  try{
   saved=db.prepare("SELECT state,result FROM aha_discovery_v1 WHERE digest=?").get(key);
   if(!saved){
    if(db.prepare("SELECT COUNT(*) AS n FROM aha_discovery_v1").get().n>=MAX_ATTEMPTS){db.exec("COMMIT");return blocked("discovery_attempt_budget_exhausted");}
    db.prepare("INSERT INTO aha_discovery_v1 VALUES(?,'reserved',NULL)").run(key);reserved=true;
   }
   db.exec("COMMIT");
  }catch(e){db.exec("ROLLBACK");throw e;}
  if(saved&&saved.state!=="completed")return blocked("discovery_reserved_or_held");
  const outcome=candidates=>({status:"awaiting_source_review",researchId:p.researchId,requestDigest:p.requestDigest,discoveryDigest:key,candidates,catalogCandidates:p.catalogCandidates,sourceRequests:requests,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false});
  if(saved){await fresh();return outcome(JSON.parse(saved.result));}
  await fresh();
  requests++;const candidates=await metadata(p,fetcher);
  await fresh();
  if(db.prepare("UPDATE aha_discovery_v1 SET state='completed',result=? WHERE digest=? AND state='reserved'").run(JSON.stringify(candidates),key).changes!==1)throw Error("discovery_reservation_lost");
  reserved=false;return outcome(candidates);
 }catch{
  if(reserved&&db)try{db.prepare("UPDATE aha_discovery_v1 SET state='held',result=NULL WHERE digest=? AND state='reserved'").run(key);}catch{}
  return {...blocked("discovery_failed_or_context_changed"),sourceRequests:requests};
 }finally{if(db)db.close();}
}
