// Candidate inbox for automated retrieval, deliberately separate from V4's
// manual-web-retrieval pilot. Exact text, not generated factual claims.
import {createHash} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {publicSourceEntry} from "./public-source-collector.mjs";
const hash=x=>createHash("sha256").update(x).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const fail=s=>{throw Error(s)};
const words=s=>new Set((s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>w.length>=4));
export function buildArchivedCandidates(packet,{registry,validateRegistry,limit=8,question="How can cities reduce heat exposure and protect older residents?"}={}){
 if(typeof validateRegistry!=="function"||validateRegistry(registry)!==true||registry.mode!=="inventory-only"||registry.policy?.writeEnabled!==false)fail("invalid_registry");
 const target=registry.surfaces.find(s=>s.id==="innsiktsmotor"&&s.products.includes("premisser")&&s.writeEnabled===false);
 if(!target||!Number.isInteger(limit)||limit<1||limit>12||typeof question!=="string"||!question.trim()||question.length>1000)fail("invalid_candidate_options");
 if(packet?.schema!=="aha_archived_source_blocks_v1"||packet.semantic_status!=="not_reviewed"||packet.publication_allowed!==false||!publicSourceEntry(packet.source?.id)||packet.source?.url!==publicSourceEntry(packet.source.id).url||!sha(packet.source.sha256)||!Array.isArray(packet.blocks)||packet.blocks.length<1||packet.blocks.length>128)fail("invalid_archived_packet");
 const terms=words(question),seen=new Set(),all=[];
 for(const [i,b] of packet.blocks.entries()){
  if(b.id!==packet.source.id+":"+(i+1)||b.locator?.block_index!==i+1||typeof b.locator.heading!=="string"||b.locator.heading.length>200||typeof b.text!=="string"||b.text.length<30||b.text.length>2000||!sha(b.text_sha256)||hash(b.text)!==b.text_sha256)fail("invalid_source_block");
  for(const s of new Intl.Segmenter("en",{granularity:"sentence"}).segment(b.text)){
   const quote=s.segment.trim(),offset=s.index+s.segment.indexOf(quote);
   if(quote.length<30||quote.length>800||seen.has(quote))continue;
   const overlap=[...words(quote)].filter(w=>terms.has(w)).length;
   if(!overlap)continue;
   seen.add(quote);
   all.push({id:hash(JSON.stringify([packet.source.sha256,b.id,offset,quote])),target_surface:target.id,product:"premisser",quote,locator:{...b.locator,offset,length:quote.length},block_id:b.id,block_sha256:b.text_sha256,source_revision:packet.source.sha256,ranking:overlap,status:"unreviewed_excerpt",claim:null,scope:null,independent_review:"not_performed",publication_allowed:false});
  }
 }
 const candidates=all.sort((a,b)=>b.ranking-a.ranking||a.locator.block_index-b.locator.block_index||a.locator.offset-b.locator.offset).slice(0,limit);
 return {schema:"aha_archived_candidate_inbox_v1",question,source:packet.source,extraction:packet.extraction,target:{surface_id:target.id,product:"premisser",owner_repository:target.ownerRepository,publication_gate:target.publicationGate},candidates,counts:{blocks:packet.blocks.length,ranked:all.length,candidates:candidates.length,approved:0},policy:{write_enabled:false,publication_allowed:false,model_calls:0},blockers:["editorial-premise-mapping-required","independent-review-required","target-corpus-duplicate-check-required","generator-automated-retrieval-contract-required"]};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {createRequire}=await import("node:module"),{resolve}=await import("node:path");
 const [input,output,root]=process.argv.slice(2);
 if(!input||!output||!root)fail("usage: archived-source-candidates.mjs blocks.json candidates.json registry-root");
 const require=createRequire(import.meta.url);
 const registry=JSON.parse(await readFile(resolve(root,"data/kunnskapsgenerator/registry.v1.json"),"utf8"));
 const {validateRegistry}=require(resolve(root,"scripts/knowledge-generator-registry.cjs"));
 const result=buildArchivedCandidates(JSON.parse(await readFile(input,"utf8")),{registry,validateRegistry});
 await writeFile(output,JSON.stringify(result,null,2)+"\n");
 console.log("AHA_ARCHIVED_CANDIDATES "+JSON.stringify({counts:result.counts,source:result.source,target:result.target,blockers:result.blockers,candidates:result.candidates.map(c=>({id:c.id,locator:c.locator,ranking:c.ranking,status:c.status}))}));
 if(!result.candidates.length)process.exitCode=1;
}
