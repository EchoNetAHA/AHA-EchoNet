// Explainable candidate suggestions over existing V32 data. No new retrieval,
 // semantic verification, automatic approval or changes to the generator queue.
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {resolve,isAbsolute} from "node:path";
import {snapshotFromV32} from "./generator-v32-bridge.mjs";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=r=>{throw Error(r)};
const stop=new Set("the and for from with this that which what when where how can could should would does have has not are was were into only about source sources document documents research question hypothesis synthetic fixture evidence relevant existing new current original reference references rfc public test review qualify investigation det den de som kan skal hvordan hvilke hvilken hvorfor hva hvor når eller og med fra til for om ikke dette disse kilde kilder dokument dokumenter forskning spørsmål hypotese kunnskap premiss premisser undersøkelse".split(" "));
// Deliberately bounded bilingual vocabulary for this RFC pilot, not a
// general language model or a claim that these concepts are equivalent.
const aliases=new Map(Object.entries({
 hashes:"hash",hashing:"hash",hashverdier:"hash",hashverdi:"hash",hashingens:"hash",
 checksums:"checksum",kontrollsum:"checksum",kontrollsummer:"checksum",
 integritet:"integrity",signatur:"signature",signaturer:"signature",signatures:"signature",
 autentisering:"authentication",authentication:"authentication",authenticity:"authenticity",
 autentisitet:"authenticity",kanonisering:"canonicalization",canonicalisation:"canonicalization",
 serialisering:"serialization",serialisation:"serialization",sortering:"sorting",
 sikkerhet:"security",kollisjon:"collision",kollisjoner:"collision",collisions:"collision",
 interoperabilitet:"interoperability"
}));
function terms(text){
 return new Set((String(text??"").normalize("NFKC").toLowerCase().match(/[\p{L}][\p{L}\p{N}-]{2,}/gu)??[]).filter(x=>!stop.has(x)).map(x=>aliases.get(x)??x));
}
const overlap=(a,b)=>[...a].filter(x=>b.has(x)).sort();
export function validateMatchingPlan(report,plan,discovery){
 if(plan?.version!==23||plan.mode!=="bounded-rfc-research-queue"||plan.publicationAllowed!==false||plan.productionEnabled!==false||!Array.isArray(plan.candidates)||discovery?.version!==22||discovery.mode!=="bounded-reference-discovery"||discovery.publicationAllowed!==false||discovery.productionEnabled!==false||discovery.writeEnabled!==false||discovery.modelCalls!==0||!Array.isArray(discovery.gaps)||!Array.isArray(discovery.candidates))fail("matching_plan_required");
 const {planDigest,...p}=plan,{discoveryDigest,...d}=discovery;
 if(hash(p)!==planDigest||hash(d)!==discoveryDigest||planDigest!==report.planDigest||plan.sourceDiscoveryDigest!==discoveryDigest||plan.reviewPacketDigest!==discovery.reviewPacketDigest||plan.candidates.length!==report.jobs.length||plan.candidates.length!==discovery.candidates.length||new Set(discovery.gaps.map(g=>g.id)).size!==discovery.gaps.length)fail("matching_plan_mismatch");
 for(const [i,c] of plan.candidates.entries()){
  const original=discovery.candidates.find(x=>x.id===c.id);
  if(!original||c.id!==report.jobs[i].id||c.priority!==report.jobs[i].priority||c.url!==original.url||JSON.stringify(c.gapIds)!==JSON.stringify(original.gapIds)||!Array.isArray(c.gapIds)||c.gapIds.some(id=>!discovery.gaps.some(g=>g.id===id))||!Array.isArray(c.signals))fail("matching_candidate_mismatch");
 }
}
export function suggestV32Matches({report,approvals,plan,discovery,agenda,routing,researchId,limit=6,allowTestReport=false,excludeSourceIds=[]}={}){
 if(typeof researchId!=="string"||!researchId||!Number.isInteger(limit)||limit<1||limit>24)fail("matching_configuration");
 if(!Array.isArray(excludeSourceIds)||excludeSourceIds.length>40||new Set(excludeSourceIds).size!==excludeSourceIds.length||excludeSourceIds.some(id=>typeof id!=="string"))fail("matching_exclusion_invalid");
 const excluded=new Set(excludeSourceIds);
 const snapshot=snapshotFromV32({report,approvals,allowTestReport});
 validateMatchingPlan(report,plan,discovery);
 const routed=prepareGeneratorRequest({...routing,agenda,documents:snapshot.documents,id:researchId,editorialApproval:true});
 if(routed.status!=="ready_for_generator_review")fail("matching_current_queued_research_required");
 const request=routed.request,requestDigest=hash(request);
 const query=[request.question,request.known_limitation,request.alternative_to_test,request.hypothesis_to_test].join(" ");
 const keywords=terms(query),direct=new Set([...query.matchAll(/\bRFC\s*(\d{1,5})\b/giu)].map(m=>"rfc"+Number(m[1])));
 const parentUrls=new Set(request.source_refs.map(r=>r.url));
 const suggestions=[];
 for(const c of plan.candidates){
  if(parentUrls.has(c.url)||excluded.has(c.id))continue;
  const job=report.jobs.find(j=>j.id===c.id);
  if(!["retrieved","pending"].includes(job.state))continue;
  const candidateTerms=terms(c.signals.flatMap(s=>Array.isArray(s.words)?s.words:[]).join(" "));
  for(const gapId of c.gapIds){
   const gap=discovery.gaps.find(g=>g.id===gapId);
   const gapTerms=overlap(keywords,terms(gap.question));
   const referenceTerms=overlap(keywords,candidateTerms);
   const excerpts=report.items.filter(i=>i.sourceId===c.id&&i.gapId===gapId).flatMap(i=>i.excerpts.map(e=>({terms:overlap(keywords,terms(e.quote)),itemDigest:i.itemDigest,excerptDigest:e.excerptDigest}))).filter(e=>e.terms.length);
   const observedTerms=[...new Set(excerpts.flatMap(e=>e.terms))].sort();
   const explicit=direct.has(c.id);
   // An overlap in the generic gap alone cannot identify a specific source.
   if(!explicit&&!referenceTerms.length&&!observedTerms.length)continue;
   const score=Number(explicit)*100+Math.min(referenceTerms.length,8)*3+Math.min(observedTerms.length,8)*3+Math.min(gapTerms.length,8);
   suggestions.push({sourceId:c.id,url:c.url,gapId,jobState:job.state,action:job.state==="retrieved"?"review_existing_receipt":"consider_targeted_retrieval",signals:{explicitRfcReference:explicit,gapTerms,referenceTerms,observedTerms,excerptMatches:excerpts.map(({itemDigest,excerptDigest})=>({itemDigest,excerptDigest}))},score,priority:c.priority,semanticRelevance:"not_assessed",
    mappingDraft:{schema:"aha_v32_feedback_mapping_v1",editorialApproval:false,researchId,requestDigest,checkpointDigest:report.checkpointDigest,planDigest:plan.planDigest,gapId,candidateIds:[c.id],reason:"Lexical or explicit reference match; editor must assess relevance and approve."}});
  }
 }
 // Prefer existing material on equal signals. One best gap per source.
 suggestions.sort((a,b)=>b.score-a.score||Number(b.jobState==="retrieved")-Number(a.jobState==="retrieved")||a.priority-b.priority||a.gapId.localeCompare(b.gapId));
 const seen=new Set(),unique=suggestions.filter(s=>!seen.has(s.sourceId)&&seen.add(s.sourceId));
 const selected=unique.slice(0,Math.min(limit,request.source_budget));
 return {status:selected.length?"matching_suggestions_ready":"matching_no_supported_candidate",requestDigest,checkpointDigest:report.checkpointDigest,planDigest:plan.planDigest,matchingMethod:"bounded_lexical_and_explicit_reference_v1",eligibleMatches:unique.length,suggestions:selected,requiresEditorialReview:true,semanticRelevance:"not_assessed",networkRequests:0,modelCalls:0,canonicalWrite:false,publicationAllowed:false};
}

export async function suggestGeneratorV32Matches({generatorRoot,cycleDirectory,readCurrent,researchId,limit=6}={}){
 if(![generatorRoot,cycleDirectory].every(x=>typeof x==="string"&&isAbsolute(x))||typeof readCurrent!=="function")fail("matching_configuration");
 const require=createRequire(import.meta.url);
 const {readResearchCheckpoint}=require(resolve(generatorRoot,"scripts/knowledge-generator-coordinated-cycle.cjs"));
 const {discoverSources}=require(resolve(generatorRoot,"scripts/knowledge-generator-source-discovery.cjs"));
 const {planQueue}=require(resolve(generatorRoot,"scripts/knowledge-generator-research-queue.cjs"));
 const {continueResearch}=require(resolve(generatorRoot,"scripts/knowledge-generator-research-continuation.cjs"));
 const c=readResearchCheckpoint(cycleDirectory),plan=planQueue(c.packet),discovery=discoverSources(c.packet),report=await continueResearch({directory:cycleDirectory,maxRequests:0});
 if(report.checkpointDigest!==c.checkpointDigest)fail("matching_plan_mismatch");
 return suggestV32Matches({...await readCurrent(),plan,discovery,report,researchId,limit});
}
