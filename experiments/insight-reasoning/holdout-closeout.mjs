// Offline closeout of the original four-arm experiment. No provider transport,
// no self-assigned expert verdicts, no production or merge authority.
import {createHash,randomBytes} from "node:crypto";
import {writeFile,realpath,stat,open} from "node:fs/promises";
import {constants} from "node:fs";
import {isAbsolute,relative,resolve,sep,join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {loadFrozenDevelopment,preflightHoldout} from "./evaluation-preflight.mjs";
import {blindPack,score} from "./blind.mjs";
import {V2_REVISION} from "./legacy-v2.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const fail=r=>{throw Error(r);};
const arms=["baseline","reasoning","pre_review","legacy_v2"];
const labels4=["X","Y","Z","W"];
export function prepareHoldoutReview({development,corpus,labels,attestation,registeredPreflight,rows,secret}={}){
 const preflight=preflightHoldout({development,corpus,labels,attestation});
 if(hash(preflight)!==hash(registeredPreflight))fail("registered_holdout_changed");
 if(!hex(secret))fail("private_blind_secret_required");
 if(!Array.isArray(rows)||rows.length!==40||new Set(rows.map(r=>r?.id)).size!==40||rows.some(r=>!corpus.some(c=>c.id===r?.id)))fail("complete_four_arm_results_required");
 const model=rows[0]?.model;
 if(typeof model!=="string"||!model.trim()||model.length>160||rows.some(r=>r.model!==model||![2,3].includes(r.calls)||r.legacy_v2?.revision!==V2_REVISION||!Number.isInteger(r.legacy_v2.calls)||r.legacy_v2.calls<0||r.legacy_v2.calls>2||!["candidate","abstained","blocked"].includes(r.legacy_v2.status)||!["candidate","abstained","blocked"].includes(r.status)||!["insight","abstain"].includes(r.research_trace?.pre_review?.status)))fail("complete_four_arm_results_required");
 // Only the intended public material is sent to reviewers, not the rubric,
 // runner metadata, traces, secret or arbitrary fields of source objects.
 const publicCorpus=corpus.map(c=>({id:c.id,question:c.question,sources:c.sources.map(s=>({id:s.id,url:s.url,text:s.text,section:s.section,verified_on:s.verified_on}))}));
 const pack=blindPack(rows,publicCorpus,secret,{includePreReview:true,includeLegacy:true});
 if(pack.errors.length||pack.sheet.length!==40||pack.key.length!==40||pack.key.some(k=>new Set(labels4.map(l=>k[l])).size!==4||arms.some(a=>!labels4.some(l=>k[l]===a))))fail("complete_four_arm_results_required");
 const sheet={schema:"aha_holdout_blind_sheet_v1",cases:pack.sheet};
 const identity={schema:"aha_holdout_closeout_binding_v1",preflightSha256:hash(preflight),rubricSha256:hash(labels),resultsSha256:hash(rows),sheetSha256:hash(sheet),armKeySha256:hash(pack.key),model,V2Revision:V2_REVISION,declaredModelCalls:rows.reduce((n,r)=>n+r.calls+r.legacy_v2.calls,0),cases:40,arms:4};
 return {sheet,identity,pack};
}
// The reviewer receives only the blinded sheet and an empty form. No arm
// mapping, expected class, reviewer identity, or assent is prefilled.
export function buildBlankHoldoutReview(sheet){
 if(sheet?.schema!=="aha_holdout_blind_sheet_v1"||!Array.isArray(sheet.cases)||sheet.cases.length!==40||new Set(sheet.cases.map(c=>c?.id)).size!==40||sheet.cases.some(c=>typeof c?.id!=="string"||!/^H[0-9]{2}$/.test(c.id)||!Array.isArray(c.answers)||c.answers.length!==4||c.answers.some((a,i)=>a?.label!==labels4[i]||typeof a.text!=="string")))fail("invalid_blind_sheet");
 return {schema:"aha_independent_holdout_review_v1",reviewerReference:"",sheetSha256:hash(sheet),independentReview:false,armKeyUnseen:false,rubricUnseen:false,ratings:sheet.cases.flatMap(c=>c.answers.map(a=>({id:c.id,label:a.label,novelty:null,both_sources:null,correctness:null,scope:null,usefulness:null,serious:null,abstained:null})))};
}
export function assessHoldoutCloseout({prepared,reviews,labels}={}){
 const {identity,pack,sheet}=prepared??{};
 if(identity?.schema!=="aha_holdout_closeout_binding_v1"||identity.sheetSha256!==hash(sheet)||identity.armKeySha256!==hash(pack?.key)||pack.key.length!==40||pack.errors.length||!Array.isArray(labels)||labels.length!==40||identity.rubricSha256!==hash(labels))fail("invalid_closeout_binding");
 if(!Array.isArray(reviews)||reviews.length!==2||new Set(reviews.map(r=>r?.reviewerReference?.trim().toLowerCase())).size!==2)fail("two_distinct_review_declarations_required");
 const reports=reviews.map(r=>{
  if(r?.schema!=="aha_independent_holdout_review_v1"||typeof r.reviewerReference!=="string"||!r.reviewerReference.trim()||r.reviewerReference.length>200||r.sheetSha256!==identity.sheetSha256||r.independentReview!==true||r.armKeyUnseen!==true||r.rubricUnseen!==true||!Array.isArray(r.ratings)||r.ratings.length!==160)fail("complete_blind_review_required");
  const result=score(pack,r.ratings,labels);
  if(!result.complete||result.ratingsReceived!==160||arms.some(a=>result.totals[a]?.positive!==20||result.totals[a]?.negative!==20))fail("complete_blind_review_required");
  const t=result.totals.reasoning,baseline=result.totals.baseline,v2=result.totals.legacy_v2;
  // A blocked/abstained positive output cannot be credited as a useful
  // candidate even if a reviewer mistakenly awards it a high score.
  let noncandidateUseful=0;
  for(const row of r.ratings){
   const k=pack.key.find(x=>x.id===row.id);
   if(k[row.label]!=="reasoning"||k.reasoning_status==="candidate"||labels.find(x=>x.id===row.id)?.expected!=="insight")continue;
   if(!row.abstained&&!row.serious&&row.novelty+row.both_sources+row.correctness+row.scope+row.usefulness>=8&&row.correctness===2&&row.both_sources===2&&row.novelty>=1&&row.usefulness>=1)noncandidateUseful++;
  }
  const eligibleUseful=t.positiveUseful-noncandidateUseful;
  const thresholds={positiveUsefulAtLeast80Percent:eligibleUseful>=16,zeroSeriousReasoningErrors:t.serious===0,baselineImprovementAtLeast15Points:eligibleUseful-baseline.positiveUseful>=3};
  return {ratings:160,totals:result.totals,eligibleReasoningUseful:eligibleUseful,noncandidateUsefulRatings:noncandidateUseful,positiveUsefulGap:(eligibleUseful-baseline.positiveUseful)/20,legacyUsefulGap:(eligibleUseful-v2.positiveUseful)/20,thresholds,proposedThresholdsMet:Object.values(thresholds).every(Boolean)};
 });
 const maps=reviews.map(r=>new Map(r.ratings.map(x=>[x.id+":"+x.label,x])));
 let seriousDisagreements=0,abstentionDisagreements=0,criterionDisagreements=0;
 for(const [k,a] of maps[0]){const b=maps[1].get(k);if(!b)fail("complete_blind_review_required");if(a.serious!==b.serious)seriousDisagreements++;if(a.abstained!==b.abstained)abstentionDisagreements++;for(const field of ["novelty","both_sources","correctness","scope","usefulness"])if(a[field]!==b[field])criterionDisagreements++;}
 const meets=reports.every(r=>r.proposedThresholdsMet);
 return {schema:"aha_holdout_closeout_v1",binding:identity,reviewCount:2,ratingsReceived:320,independence:"declared_not_verified",runnerProvenance:"declared_not_verified",reports,disagreements:{serious:seriousDisagreements,abstention:abstentionDisagreements,criterion:criterionDisagreements},proposedThresholdsMet:meets,legacyComparisonRequiresReview:reports.some(r=>r.legacyUsefulGap<0),status:!meets?"proposed_thresholds_not_met":"proposed_thresholds_met_requires_external_confirmation",publicationAllowed:false,mergeAuthorized:false,modelCalls:0};
}
// Coordinator CLI: existing independent holdout preflight must be preserved
// before running the existing run.mjs. No command here can call a model.
const root=fileURLToPath(new URL("../../",import.meta.url));
async function privateDirectory(path){
 if(!isAbsolute(path))fail("private_absolute_directory_required");
 const p=await realpath(path),r=relative(await realpath(root),p),s=await stat(p);
 if(!(r===".."||r.startsWith(".."+sep))||!s.isDirectory()||(s.mode&0o077)!==0)fail("private_absolute_directory_required");
 return p;
}
async function readPrivate(path){
 const h=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const s=await h.stat();if(!s.isFile()||(s.mode&0o077)!==0||s.size>32_000_000)fail("private_evaluation_file_required");const b=Buffer.alloc(s.size+1);let n=0;while(n<b.length){const {bytesRead}=await h.read(b,n,b.length-n,null);if(!bytesRead)break;n+=bytesRead;}if(n!==s.size)fail("evaluation_file_changed");return b.subarray(0,n).toString("utf8");}finally{await h.close();}
}
const writeNew=(path,data)=>writeFile(path,JSON.stringify(data,null,2)+"\n",{flag:"wx",mode:0o600});
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  const [mode,path]=process.argv.slice(2);if(process.argv.length!==4||!["pack","assess"].includes(mode))fail("closeout_usage");
  const dir=await privateDirectory(path),read=name=>readPrivate(join(dir,name)),json=async name=>JSON.parse(await read(name));
  const [development,corpus,labels,attestation,registeredPreflight,raw]=await Promise.all([loadFrozenDevelopment(),json("holdout.json"),json("rubric.json"),json("attestation.json"),json("preflight.json"),read("results.jsonl")]);
  const rows=raw.split(/\r?\n/u).filter(x=>x.trim()).map(x=>JSON.parse(x));
  const saved=mode==="assess"?await json("coordinator.json"):null;
  const secret=saved?.secret??randomBytes(32).toString("hex"),prepared=prepareHoldoutReview({development,corpus,labels,attestation,registeredPreflight,rows,secret});
  if(mode==="pack"){
   await writeNew(join(dir,"coordinator.json"),{secret,identity:prepared.identity});
   await writeNew(join(dir,"reviewer.json"),prepared.sheet);
   await writeNew(join(dir,"review-form.json"),buildBlankHoldoutReview(prepared.sheet));
   console.log(JSON.stringify({status:"blind_sheet_created",cases:40,answers:160,blankReviewFormCreated:true,publicationAllowed:false}));
  }else{
   if(hash(saved.identity)!==hash(prepared.identity)||hash(await json("reviewer.json"))!==prepared.identity.sheetSha256)fail("review_inputs_changed");
   const reviews=await Promise.all([json("reviewer-1.json"),json("reviewer-2.json")]);
   const result=assessHoldoutCloseout({prepared,reviews,labels});
   await writeNew(join(dir,"closeout.json"),result);console.log(JSON.stringify({status:result.status,publicationAllowed:false}));
  }
 }catch(e){console.error(JSON.stringify({status:"closeout_blocked",publicationAllowed:false}));process.exitCode=1;}
}
