// A separately selected public scholarly article, not an original broad-search hit.
import {mkdir,readFile} from "node:fs/promises";
import {join,isAbsolute} from "node:path";
import {pathToFileURL} from "node:url";
import {publicPilotContext} from "./run-aha-public-research-pilot.mjs";
import {previewResearchSourceDiscovery,runResearchSourceDiscovery} from "../server/ahaResearchSourceDiscovery.js";
import {exportDiscoveryCheckpoint,restoreDiscoveryCheckpoint} from "../server/ahaResearchDiscoveryCheckpoint.js";
import {previewOpenFullText,runOpenFullText,readOpenFullTextBlocks} from "../server/ahaResearchOpenFullText.js";
const DOI="10.1186/s12889-024-17973-5",PMCID="PMC10865713";
const query="How do urban green spaces influence heat-related mortality in elderly? A realist synthesis";
const fail=reason=>{throw Error(reason);};
export async function runPublicFulltextPilot({directory,fetcher,approved=false,restoreVerifiedPilot=false,usePinnedPmcid=false,provider="europe-pmc"}={}){
 if(approved!==true||!isAbsolute(directory??"")||typeof fetcher!=="function")fail("explicit_public_fulltext_pilot_required");
 if(provider!=="europe-pmc"&&!(provider==="ncbi-pmc-oai"&&usePinnedPmcid===true))fail("invalid_pilot_provider");
 if(usePinnedPmcid===true&&restoreVerifiedPilot!==true)fail("pinned_pmcid_requires_verified_checkpoint");
 await mkdir(directory,{recursive:true,mode:0o700});
 const readDiscovery=async()=>({...await publicPilotContext(),query,queryReviewRef:"public-realist-synthesis-targeted-query-v1"});
 const context=await readDiscovery(),d=previewResearchSourceDiscovery(context);
 if(d.status!=="awaiting_discovery_approval")fail("discovery_context");
 const discoveryFilename=join(directory,"targeted-discovery.sqlite"),filename=join(directory,"fulltext.sqlite");
 let calls=0;
 if(restoreVerifiedPilot===true){
  const evidence=JSON.parse(await readFile(new URL("../docs/research-evidence/public-fulltext-pilot-49549275418.json",import.meta.url),"utf8"));
  const restored=restoreDiscoveryCheckpoint({context,filename:discoveryFilename,checkpoint:evidence.report.checkpoint,expectedDigest:"52389098a71733d303e4e55899c9a684ada2d35bdc56c8d41583864e0715b461",operatorApproved:true});
  if(!["restored","already_restored"].includes(restored.status))fail("verified_checkpoint_restore_failed");
 }
 const bounded=async(url,opts)=>{if(calls>=(usePinnedPmcid?1:restoreVerifiedPilot?2:3))fail("pilot_request_cap");calls++;return fetcher(url,opts);};
 const discovery=await runResearchSourceDiscovery({readCurrent:readDiscovery,approval:{...d.preview,executionReviewRef:"public-targeted-search-v1"},filename:discoveryFilename,fetcher:bounded,networkApproved:true});
 const checkpoint=exportDiscoveryCheckpoint({context,filename:discoveryFilename,editorialApproval:true});
 const base={sourceRequests:calls,modelCalls:0,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false};
 if(discovery.status!=="awaiting_source_review"||checkpoint.schema!=="aha_discovery_checkpoint_v1")return {...base,status:"discovery_held"};
 const candidate=discovery.candidates.find(c=>c.doi===DOI);
 if(!candidate)return {...base,status:"target_not_found",checkpoint};
 const readCurrent=async()=>({discoveryContext:await readDiscovery(),discoveryFilename,candidateId:candidate.id,reviewRef:usePinnedPmcid?"public-pmc10865713-pinned-identity-v2":"public-pmc10865713-license-screen-v1",...(usePinnedPmcid?{approvedPmcid:PMCID}:{}),provider,editorialApproval:true});
 const f=previewOpenFullText(await readCurrent());
 if(f.status!=="awaiting_fulltext_approval")fail("fulltext_context");
 const approval={...f.preview,executionReviewRef:"public-licensed-fulltext-pilot-v1"};
 const acquired=await runOpenFullText({readCurrent,approval,filename,fetcher:bounded,networkApproved:true});
 if(acquired.status!=="awaiting_factual_review")return {...base,sourceRequests:calls,status:"fulltext_held",failureStage:acquired.failureStage??null,failureCode:acquired.failureCode??null,...(acquired.licenseDiagnostic?{licenseDiagnostic:acquired.licenseDiagnostic}:{}),checkpoint};
 const blocks=readOpenFullTextBlocks({context:await readCurrent(),approval,filename,editorialApproval:true});
 if(blocks.status!=="archive_blocks_ready"||blocks.receipt.pmcid!==PMCID)fail("archive_identity_or_extraction");
 return {...base,sourceRequests:calls,status:"fulltext_ready_for_factual_review",checkpoint,receipt:blocks.receipt,blockCount:blocks.blocks.length,omittedParagraphs:blocks.omittedParagraphs,coverage:blocks.coverage,anchors:blocks.blocks.map(({id,section,sha256})=>({id,section,sha256}))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.env.AHA_PUBLIC_FULLTEXT_PILOT!=="RUN_ONE_LICENSED_ARTICLE"||process.argv.length!==3)fail("explicit_pilot_approval_required");
 try{
  const result=await runPublicFulltextPilot({directory:process.argv[2],fetcher:globalThis.fetch,approved:true,restoreVerifiedPilot:process.env.AHA_FULLTEXT_RESTORE_CHECKPOINT==="yes",usePinnedPmcid:process.env.AHA_FULLTEXT_PINNED_PMCID==="yes",provider:process.env.AHA_FULLTEXT_PROVIDER??"europe-pmc"});
  console.log(JSON.stringify(result));if(result.status!=="fulltext_ready_for_factual_review")process.exitCode=1;
 }catch{console.log(JSON.stringify({status:"pilot_failed",publicationAllowed:false}));process.exitCode=1;}
}
