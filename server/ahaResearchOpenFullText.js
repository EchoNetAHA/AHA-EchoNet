// Bounded OA scholarly full text, separate from metadata discovery.
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {isAbsolute} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {TextDecoder} from "node:util";
import {previewResearchSourceDiscovery} from "./ahaResearchSourceDiscovery.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const byteHash=x=>createHash("sha256").update(x).digest("hex");
const root="https://www.ebi.ac.uk/europepmc/webservices/rest/";
const articleUrl=(provider,pmcid)=>provider==="ncbi-pmc-oai"? "https://pmc.ncbi.nlm.nih.gov/api/oai/v1/mh/?verb=GetRecord&identifier=oai:pubmedcentral.nih.gov:"+pmcid.slice(3)+"&metadataPrefix=pmc":root+pmcid+"/fullTextXML";
const id=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=160;
const doiOk=x=>typeof x==="string"&&x.length<=250&&/^10\.\d{4,9}\/[a-z0-9._;()/:+-]+$/.test(x)&&!x.split("/").some(s=>!s||s==="."||s==="..");
const pmcOk=x=>typeof x==="string"&&/^PMC[1-9]\d{0,11}$/.test(x);
const blocked=reason=>({status:"blocked",reason,receipt:null,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false});
function prepare({discoveryContext,discoveryFilename,candidateId,reviewRef,approvedPmcid=null,provider="europe-pmc",editorialApproval=false}={}){
 if(editorialApproval!==true||!id(reviewRef)||!isAbsolute(discoveryFilename??""))return blocked("explicit_source_review_required");
 const p=previewResearchSourceDiscovery(discoveryContext);
 if(p.status!=="awaiting_discovery_approval")return blocked("current_discovery_required");
 const d=p.preview;
 let db;
 try{
  db=new DatabaseSync(discoveryFilename,{readOnly:true});
  const row=db.prepare("SELECT state,result FROM aha_discovery_v1 WHERE digest=?").get(d.approvalDigest);
  if(row?.state!=="completed"||typeof row.result!=="string"||row.result.length>200000)return blocked("completed_discovery_required");
  const candidates=JSON.parse(row.result);
  if(!Array.isArray(candidates)||candidates.length>d.limit)return blocked("invalid_discovery_record");
  const matches=candidates.filter(c=>c?.id===candidateId),c=matches[0];
  if(matches.length!==1||!doiOk(c?.doi)||c.id!=="doi:"+hash(c.doi)||c.provider!=="crossref"||c.status!=="metadata-candidate-awaiting-review"||c.fullTextRetrieved!==false||c.publicationAllowed!==false)return blocked("unknown_metadata_candidate");
  if(approvedPmcid!==null&&!pmcOk(approvedPmcid))return blocked("invalid_approved_pmcid");
  if(!["europe-pmc","ncbi-pmc-oai"].includes(provider)||(provider==="ncbi-pmc-oai"&&!approvedPmcid))return blocked("invalid_fulltext_provider");
  const terms={researchId:d.researchId,requestDigest:d.requestDigest,discoveryDigest:d.approvalDigest,candidateId,doi:c.doi,metadataDigest:hash(c),reviewRef,provider,maxRequests:approvedPmcid?1:2,...(approvedPmcid?{approvedPmcid}:{}),sourceBudget:d.limit};
  return {status:"awaiting_fulltext_approval",preview:{...terms,approvalDigest:hash(terms),publicationAllowed:false,productionEnabled:false}};
 }finally{if(db)db.close();}
}
export function previewOpenFullText(args){
 try{return prepare(args);}catch{return blocked("invalid_fulltext_context");}
}
// Never emit raw transport errors (URLs or request details).
function transportFailureCode(e){
 const code=e?.cause?.code??e?.code;
 if(e?.name==="TimeoutError"||["ETIMEDOUT","UND_ERR_CONNECT_TIMEOUT","UND_ERR_HEADERS_TIMEOUT","UND_ERR_BODY_TIMEOUT"].includes(code))return "network_timeout";
 if(e?.name==="AbortError"||code==="ABORT_ERR")return "network_aborted";
 if(["ENOTFOUND","EAI_AGAIN"].includes(code))return "network_dns";
 if(["ECONNRESET","ECONNREFUSED","EHOSTUNREACH","ENETUNREACH","UND_ERR_SOCKET"].includes(code))return "network_connection";
 if(["CERT_HAS_EXPIRED","DEPTH_ZERO_SELF_SIGNED_CERT","SELF_SIGNED_CERT_IN_CHAIN","UNABLE_TO_VERIFY_LEAF_SIGNATURE","UNABLE_TO_GET_ISSUER_CERT_LOCALLY","ERR_TLS_CERT_ALTNAME_INVALID"].includes(code))return "network_tls";
 if(e instanceof SyntaxError)return "invalid_oa_json";
 return "unclassified";
}
async function download(url,fetcher,{maxBytes,mime}){
 const signal=AbortSignal.timeout(60000),r=await fetcher(url,{method:"GET",redirect:"error",credentials:"omit",headers:{Accept:mime,"User-Agent":"AHA-public-research-fulltext/1.0"},signal});
 if(r?.status!==200||r.redirected||r.url!==url||!r.body||!mime.split(",").some(m=>(r.headers.get("content-type")??"").split(";")[0].trim().toLowerCase()===m)){await r?.body?.cancel();throw Error("response_rejected");}
 const len=r.headers.get("content-length");
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>maxBytes)){await r.body.cancel();throw Error("response_size");}
 const reader=r.body.getReader(),chunks=[];let n=0;
 try{while(true){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;if(!(value instanceof Uint8Array))throw Error("invalid_bytes");n+=value.byteLength;if(n>maxBytes)throw Error("response_size");chunks.push(Buffer.from(value));}}
 catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
 if(!n)throw Error("empty_response");return Buffer.concat(chunks);
}
function inspectXml(raw,doi,pmcid,extract=false,provider="europe-pmc"){
 const script=fileURLToPath(new URL("./ahaResearchInspectJats.py",import.meta.url));
 const p=spawnSync("python3",["-I",script,doi,pmcid,...(extract?["blocks"]:["inspect"]),provider],{input:raw,encoding:"utf8",timeout:8000,maxBuffer:extract?4000000:65536});
 if(p.error||p.status!==0){
  const match=/ValueError: (size|unsafe_xml|oai_envelope|article_root|missing_body|doi_identity|pmc_identity|unsupported_license|missing_or_conflicting_license)\s*$/.exec(p.stderr??"");
  const error=Error(match?"jats_"+match[1]:"xml_identity_or_license_rejected");
  if(["jats_unsupported_license","jats_missing_or_conflicting_license"].includes(error.message)){
   const line=(p.stderr??"").split("\n").find(x=>x.startsWith("AHA_LICENSE_DIAGNOSTIC "));
   try{
    const diagnostic=JSON.parse(line?.slice("AHA_LICENSE_DIAGNOSTIC ".length)??"null");
    const cleanRef=x=>x?.kind==="empty"?{kind:"empty"}:x?.kind==="cc_uri"&&typeof x.uri==="string"&&/^https?:\/\/creativecommons\.org\/[A-Za-z0-9._/-]{1,120}$/.test(x.uri)?{kind:"cc_uri",uri:x.uri}:x?.kind==="other"&&typeof x.sha256==="string"&&/^[0-9a-f]{64}$/.test(x.sha256)?{kind:"other",sha256:x.sha256}:null;
    if(Number.isInteger(diagnostic?.count)&&diagnostic.count>=0&&diagnostic.count<=9&&Array.isArray(diagnostic.entries)&&diagnostic.entries.length<=8){
     const names=new Set(["id","content-type","specific-use","start_date","applies_to","end_date","xml:base","other"]);
     const values=new Set(["vor","am","tdm","open-access","open","cc-by","CC-BY","CC-BY-4.0"]);
     const reasons=new Set(["license_conflict_or_absence","uri_not_allowed","ali_child_elements","ali_duplicate_attribute","ali_start_date","ali_attribute_not_allowed"]);
     const observed={"content-type":"4c4204b972a322b2f3d3566f15f26da4be11b51b40630224371fd08cd7b935b1","specific-use":"4bf0649ac5343ebf44d461747ba9549a14203b1910eebf0902a825f931758a58"};
     const exactPublic=a=>provider==="ncbi-pmc-oai"&&doi==="10.1186/s12889-024-17973-5"&&pmcid==="PMC10865713"&&typeof a?.value==="string"&&/^[\x20-\x7e]{1,160}$/.test(a.value)&&observed[a.name]===a.sha256&&byteHash(a.value)===a.sha256;
     const cleanAttr=a=>exactPublic(a)?{name:a.name,value:a.value,sha256:a.sha256}:names.has(a?.name)?typeof a.value==="string"&&(values.has(a.value)||/^\d{4}-\d{2}-\d{2}$/.test(a.value))?{name:a.name,value:a.value}:typeof a.sha256==="string"&&/^[0-9a-f]{64}$/.test(a.sha256)?{name:a.name,sha256:a.sha256}:null:null;
     const cleanDetail=x=>Number.isInteger(x?.childCount)&&x.childCount>=0&&x.childCount<=9&&Array.isArray(x.attributes)&&x.attributes.length<=12?{childCount:x.childCount,attributes:x.attributes.map(cleanAttr).filter(Boolean)}:null;
     const entries=diagnostic.entries.map(x=>({href:cleanRef(x.href),dataWaiverScoped:x.dataWaiverScoped===true,ali:Array.isArray(x.ali)?x.ali.slice(0,4).map(cleanRef):[],links:Array.isArray(x.links)?x.links.slice(0,8).map(cleanRef):[],aliDetails:Array.isArray(x.aliDetails)?x.aliDetails.slice(0,4).map(cleanDetail).filter(Boolean):[]}));
     if(entries.every(x=>x.href&&x.ali.every(Boolean)&&x.links.every(Boolean)))error.licenseDiagnostic={count:diagnostic.count,entries,reason:reasons.has(diagnostic.reason)?diagnostic.reason:"unknown"};
    }
   }catch{}
  }
  throw error;
 }
 const m=JSON.parse(p.stdout);
 if(m.doi!==doi||m.pmcid!==pmcid||!["CC-BY-4.0","CC0-1.0"].includes(m.license))throw Error("invalid_inspection");
 return m;
}
// Shared OA transport for separately approved, durably reserved research work.
// Fixed endpoints, exact DOI, unique OA PMCID, original JATS license validation.
export async function acquirePublicOpenFullText({doi,fetcher,networkApproved=false,beforeRequest}={}){
 if(networkApproved!==true||!doiOk(doi)||typeof fetcher!=="function"||typeof beforeRequest!=="function")throw Error("explicit_oa_acquisition_required");
 const u=new URL(root+"search");u.searchParams.set("query",'DOI:"'+doi+'"');u.searchParams.set("format","json");u.searchParams.set("resultType","lite");u.searchParams.set("pageSize","10");
 await beforeRequest();
 const meta=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await download(u.href,fetcher,{maxBytes:512000,mime:"application/json"})));
 if(!Array.isArray(meta?.resultList?.result)||meta.resultList.result.length>10)throw Error("invalid_oa_metadata");
 const ids=[...new Set(meta.resultList.result.filter(x=>typeof x?.doi==="string"&&x.doi.toLowerCase()===doi&&x.isOpenAccess==="Y"&&pmcOk(x.pmcid)).map(x=>x.pmcid))];
 if(ids.length!==1)throw Error("unique_open_access_match_required");
 const pmcid=ids[0],provider="europe-pmc",url=articleUrl(provider,pmcid);
 await beforeRequest();
 const raw=await download(url,fetcher,{maxBytes:4000000,mime:"application/xml,text/xml"}),m=inspectXml(raw,doi,pmcid,true,provider);
 if(!Array.isArray(m.blocks)||!m.blocks.length||m.blocks.length>256||m.blocks.some((b,i)=>b.id!==pmcid+":"+(i+1)||typeof b.text!=="string"||b.text.length<12||b.text.length>4000||byteHash(b.text)!==b.sha256))throw Error("invalid_archive_blocks");
 return {raw,receipt:{doi,pmcid,url,provider,license:m.license,sha256:byteHash(raw),byteCount:raw.length,status:"archived-awaiting-factual-review",independence:"not-established",publicationAllowed:false},anchors:m.blocks.map(({id,section,sha256})=>({id,section,sha256})),coverage:m.coverage,omittedParagraphs:m.omittedParagraphs};
}
// Read-only reopen of an exact approved archive; no implicit download.
export function readOpenFullTextBlocks({context,approval,filename,editorialApproval=false}={}){
 if(editorialApproval!==true||!id(approval?.executionReviewRef)||!isAbsolute(filename??""))return blocked("explicit_archive_review_required");
 let db;
 try{
  const p=previewOpenFullText(context);
  if(p.status!=="awaiting_fulltext_approval"||p.preview.approvalDigest!==approval.approvalDigest)return blocked("current_fulltext_approval_required");
  const v=p.preview;
  db=new DatabaseSync(filename,{readOnly:true});
  const row=db.prepare("SELECT * FROM aha_fulltext_v1 WHERE digest=? AND request_digest=? AND doi=?").get(v.approvalDigest,v.requestDigest,v.doi);
  if(row?.state!=="completed"||typeof row.receipt!=="string"||row.receipt.length>8192||!(row.raw instanceof Uint8Array)||row.raw.length>4000000)return blocked("completed_archive_required");
  const receipt=JSON.parse(row.receipt),raw=Buffer.from(row.raw);
  if(!pmcOk(receipt.pmcid)||(v.approvedPmcid&&receipt.pmcid!==v.approvedPmcid)||receipt.sha256!==byteHash(raw)||receipt.byteCount!==raw.length||receipt.doi!==v.doi||receipt.url!==articleUrl(v.provider,receipt.pmcid)||receipt.provider!==v.provider||receipt.status!=="archived-awaiting-factual-review"||receipt.publicationAllowed!==false)return blocked("archive_integrity");
  const m=inspectXml(raw,v.doi,receipt.pmcid,true,v.provider);
  if(receipt.license!==m.license||!Array.isArray(m.blocks)||!m.blocks.length||m.blocks.length>256||m.blocks.some((b,i)=>b.id!==receipt.pmcid+":"+(i+1)||typeof b.text!=="string"||b.text.length<12||b.text.length>4000||byteHash(b.text)!==b.sha256))return blocked("invalid_archive_blocks");
  return {status:"archive_blocks_ready",researchId:v.researchId,requestDigest:v.requestDigest,archiveDigest:v.approvalDigest,receipt,blocks:m.blocks,omittedParagraphs:m.omittedParagraphs,coverage:m.coverage,publicationAllowed:false,productionEnabled:false};
 }catch{return blocked("archive_read_failed");}
 finally{if(db)db.close();}
}
export async function runOpenFullText({readCurrent,approval,filename,fetcher,networkApproved=false}={}){
 if(networkApproved!==true||typeof readCurrent!=="function"||typeof fetcher!=="function"||!isAbsolute(filename??"")||!id(approval?.executionReviewRef))return blocked("explicit_fulltext_execution_required");
 let db,key,reserved=false,requests=0,stage="approval";
 try{
  key=approval.approvalDigest;
  const fresh=async()=>{const p=previewOpenFullText(await readCurrent());if(p.status!=="awaiting_fulltext_approval"||p.preview.approvalDigest!==key)throw Error("fulltext_context_changed");return p.preview;};
  const p=await fresh();
  db=new DatabaseSync(filename);
  db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_fulltext_v1(digest TEXT PRIMARY KEY,request_digest TEXT NOT NULL,doi TEXT NOT NULL,state TEXT NOT NULL,receipt TEXT,raw BLOB,UNIQUE(request_digest,doi))");
  let row;
  db.exec("BEGIN IMMEDIATE");
  try{
   row=db.prepare("SELECT * FROM aha_fulltext_v1 WHERE request_digest=? AND doi=?").get(p.requestDigest,p.doi);
   if(!row){
    if(db.prepare("SELECT COUNT(*) AS n FROM aha_fulltext_v1").get().n>=12||db.prepare("SELECT COUNT(*) AS n FROM aha_fulltext_v1 WHERE request_digest=?").get(p.requestDigest).n>=p.sourceBudget){db.exec("COMMIT");return blocked("fulltext_attempt_budget_exhausted");}
    db.prepare("INSERT INTO aha_fulltext_v1 VALUES(?,?,?,'reserved',NULL,NULL)").run(key,p.requestDigest,p.doi);reserved=true;
   }
   db.exec("COMMIT");
  }catch(e){db.exec("ROLLBACK");throw e;}
  const outcome=receipt=>({status:"awaiting_factual_review",researchId:p.researchId,requestDigest:p.requestDigest,receipt,sourceRequests:requests,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false});
  if(row){
   if(row.digest!==key||row.state!=="completed")return blocked("fulltext_reserved_held_or_approval_changed");
   const receipt=JSON.parse(row.receipt),raw=Buffer.from(row.raw);
   if(!pmcOk(receipt.pmcid)||(p.approvedPmcid&&receipt.pmcid!==p.approvedPmcid)||receipt.sha256!==byteHash(raw)||receipt.byteCount!==raw.length||receipt.doi!==p.doi||receipt.provider!==p.provider||receipt.url!==articleUrl(p.provider,receipt.pmcid)||receipt.license!==inspectXml(raw,p.doi,receipt.pmcid,false,p.provider).license)throw Error("archive_integrity");
   await fresh();return outcome(receipt);
  }
  let pmcid=p.approvedPmcid;
  if(!pmcid){
  const u=new URL(root+"search");u.searchParams.set("query",'DOI:"'+p.doi+'"');u.searchParams.set("format","json");u.searchParams.set("resultType","lite");u.searchParams.set("pageSize","10");
  stage="oa_metadata";await fresh();requests++;
  const meta=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await download(u.href,fetcher,{maxBytes:512000,mime:"application/json"})));
  if(!Array.isArray(meta?.resultList?.result)||meta.resultList.result.length>10)throw Error("invalid_oa_metadata");
  const ids=[...new Set(meta.resultList.result.filter(x=>typeof x?.doi==="string"&&x.doi.toLowerCase()===p.doi&&x.isOpenAccess==="Y"&&pmcOk(x.pmcid)).map(x=>x.pmcid))];
  if(ids.length!==1)throw Error("unique_open_access_match_required");
  pmcid=ids[0];
  }
  const url=articleUrl(p.provider,pmcid);
  stage="xml_transport";await fresh();requests++;
  const raw=await download(url,fetcher,{maxBytes:4000000,mime:"application/xml,text/xml"});
  stage="xml_identity_license";const m=inspectXml(raw,p.doi,pmcid,false,p.provider);
  stage="final_context";await fresh();
  const receipt={doi:p.doi,pmcid,url,provider:p.provider,license:m.license,sha256:byteHash(raw),byteCount:raw.length,status:"archived-awaiting-factual-review",independence:"not-established",publicationAllowed:false};
  if(db.prepare("UPDATE aha_fulltext_v1 SET state='completed',receipt=?,raw=? WHERE digest=? AND state='reserved'").run(JSON.stringify(receipt),raw,key).changes!==1)throw Error("reservation_lost");
  reserved=false;return outcome(receipt);
 }catch(e){
  if(db&&reserved)try{db.prepare("UPDATE aha_fulltext_v1 SET state='held',receipt=NULL,raw=NULL WHERE digest=? AND state='reserved'").run(key);}catch{}
  const safe=new Set(["response_rejected","response_size","invalid_bytes","empty_response","invalid_oa_metadata","unique_open_access_match_required","xml_identity_or_license_rejected","invalid_inspection","fulltext_context_changed","reservation_lost","jats_size","jats_unsafe_xml","jats_oai_envelope","jats_article_root","jats_missing_body","jats_doi_identity","jats_pmc_identity","jats_unsupported_license","jats_missing_or_conflicting_license"]);
  return {...blocked("fulltext_unavailable_or_context_changed"),sourceRequests:requests,failureStage:stage,failureCode:safe.has(e?.message)?e.message:stage==="oa_metadata"||stage==="xml_transport"?transportFailureCode(e):"unclassified",...(e?.licenseDiagnostic?{licenseDiagnostic:e.licenseDiagnostic}:{})};
 }finally{if(db)db.close();}
}

// Re-inspect stored bytes before exposing original passages to an independent reviewer.
export function verifyOpenFullTextArchive({raw,receipt,anchors,coverage,omittedParagraphs}={}){
 if(!Buffer.isBuffer(raw)||!raw.length||raw.length>4000000||!doiOk(receipt?.doi)||!pmcOk(receipt?.pmcid)||receipt.provider!=="europe-pmc"||receipt.url!==articleUrl(receipt.provider,receipt.pmcid)||receipt.byteCount!==raw.length||receipt.sha256!==byteHash(raw)||receipt.status!=="archived-awaiting-factual-review"||receipt.publicationAllowed!==false||receipt.independence!=="not-established")throw Error("archive_integrity");
 const m=inspectXml(raw,receipt.doi,receipt.pmcid,true,receipt.provider);
 if(m.license!==receipt.license||!Array.isArray(m.blocks)||!m.blocks.length||m.blocks.length>256||m.blocks.some((b,i)=>b.id!==receipt.pmcid+":"+(i+1)||typeof b.text!=="string"||b.text.length<12||b.text.length>4000||byteHash(b.text)!==b.sha256))throw Error("invalid_archive_blocks");
 if(hash(m.blocks.map(({id,section,sha256})=>({id,section,sha256})))!==hash(anchors)||hash(m.coverage)!==hash(coverage)||m.omittedParagraphs!==omittedParagraphs)throw Error("archive_anchor_integrity");
 return {blocks:m.blocks,coverage:m.coverage,omittedParagraphs:m.omittedParagraphs};
}
