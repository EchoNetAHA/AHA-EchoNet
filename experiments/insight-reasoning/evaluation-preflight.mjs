// Offline preflight; no model calls, ratings or production approval.
import {readFile,realpath,stat} from "node:fs/promises";
import {createHash} from "node:crypto";
import {fileURLToPath,pathToFileURL} from "node:url";
import {isAbsolute,relative,resolve,sep} from "node:path";
import {validateCase} from "./core.mjs";
const root=new URL("./",import.meta.url);
const bases=["calibration","development-transfer",...Array.from({length:6},(_,i)=>"development-v"+(13+i))];
const names=bases.flatMap(b=>[b+"-public.json",b+"-rubric.json"]);
const fail=r=>{throw Error(r);};
const sha=(data,algorithm="sha256")=>createHash(algorithm).update(data).digest("hex");
const blob=data=>sha(Buffer.concat([Buffer.from("blob "+data.length+"\0"),data]),"sha1");
const textKey=x=>sha(x.normalize("NFKC").toLowerCase().replace(/\s+/gu," ").trim());
const exactPair=c=>c.sources.map(s=>s.url).sort().join("|");
function canonicalUrl(x){
 const u=new URL(x);if(u.protocol!=="https:"||u.username||u.password)fail("invalid_public_source_url");
 return u.hostname.toLowerCase().replace(/^www\./u,"")+u.pathname.replace(/\/+$/u,"").replace(/\/{2,}/gu,"/");
}
function validateLabels(cases,labels){
 if(!Array.isArray(labels)||labels.length!==cases.length||new Set(labels.map(x=>x.id)).size!==labels.length||labels.some(x=>!cases.some(c=>c.id===x.id)||!["insight","abstain"].includes(x.expected)||typeof x.basis!=="string"||!x.basis.trim()))fail("invalid_evaluation_rubric");
}
async function boundedRead(path,max=8_000_000){
 const info=await stat(path);if(!info.isFile()||info.size>max)fail("invalid_evaluation_file");
 const raw=await readFile(path);if(raw.length>max)fail("invalid_evaluation_file");return raw;
}
export async function loadFrozenDevelopment({read=async name=>boundedRead(new URL(name,root))}={}){
 const manifestRaw=await read("development-freeze-v18.json");
 if(blob(manifestRaw)!=="7ea1feb95de04c221cf9da7949f762ee07e8f2b6")fail("development_manifest_changed");
 const m=JSON.parse(manifestRaw.toString());
 if(m.schema!=="aha_development_freeze_v1"||m.revision!=="1f04ad31fe3b9f87c666e3f10e3c563c6054a90f"||m.questions!==86||m.pairs!==60||JSON.stringify(m.files.map(f=>f.name))!==JSON.stringify(names))fail("invalid_development_manifest");
 const cases=[],labels=[];
 for(const entry of m.files){
  const raw=await read(entry.name);if(blob(raw)!==entry.git_blob_sha1)fail("development_blob_changed");
  const rows=JSON.parse(raw.toString());if(!Array.isArray(rows)||rows.length!==entry.rows)fail("development_row_count_changed");
  (entry.name.endsWith("-public.json")?cases:labels).push(...rows);
 }
 if(cases.length!==86||new Set(cases.map(c=>c.id)).size!==86||new Set(cases.map(exactPair)).size!==60)fail("development_count_changed");
 for(const c of cases)validateCase(c);validateLabels(cases,labels);
 return {cases,labels,manifestSha256:sha(manifestRaw),revision:m.revision};
}
// External declaration, not proof of independence.
export function preflightHoldout({development,corpus,labels,attestation}={}){
 if(!development||!Array.isArray(development.cases)||development.cases.length!==86||!/^[a-f0-9]{64}$/u.test(development.manifestSha256))fail("frozen_development_required");
 if(attestation?.schema!=="aha_external_holdout_attestation_v1"||attestation.independentSelection!==true||attestation.noPromptTuning!==true||attestation.originalSourcesReviewed!==true||attestation.publicSourcesOnly!==true||typeof attestation.evaluatorReference!=="string"||!attestation.evaluatorReference.trim()||attestation.evaluatorReference.length>200)fail("external_evaluator_attestation_required");
 if(!Array.isArray(corpus)||corpus.length!==40)fail("forty_holdout_cases_required");
 validateLabels(corpus,labels);
 if(labels.filter(x=>x.expected==="insight").length!==20)fail("balanced_holdout_required");
 const ids=new Set(development.cases.map(c=>c.id)),questions=new Set(development.cases.map(c=>textKey(c.question)));
 const urls=new Set(development.cases.flatMap(c=>c.sources.map(s=>canonicalUrl(s.url))));
 const texts=new Set(development.cases.flatMap(c=>c.sources.map(s=>textKey(s.text))));
 for(const c of corpus){
  validateCase(c);
  if(typeof c.id!=="string"||!/^H[0-9]{2}$/u.test(c.id)||ids.has(c.id)||c.public_sources!==true)fail("invalid_or_reused_holdout_id");
  ids.add(c.id);const q=textKey(c.question);if(questions.has(q))fail("question_overlap");questions.add(q);
  for(const s of c.sources){
   if(typeof s.section!=="string"||!s.section.trim()||typeof s.verified_on!=="string"||!/^\d{4}-\d{2}-\d{2}$/u.test(s.verified_on))fail("holdout_provenance_required");
   const url=canonicalUrl(s.url),content=textKey(s.text);
   if(urls.has(url))fail("source_url_overlap");if(texts.has(content))fail("source_text_overlap");
   urls.add(url);texts.add(content);
  }
 }
 return {status:"holdout_preflight_passed",developmentRevision:development.revision,developmentManifestSha256:development.manifestSha256,holdoutCorpusSha256:sha(JSON.stringify(corpus)),holdoutRubricSha256:sha(JSON.stringify(labels)),attestationSha256:sha(JSON.stringify(attestation)),developmentPairs:60,holdoutPairs:40,positive:20,negative:20,uniqueHoldoutSourceUrls:80,independence:"declared_not_verified",semanticQuality:"not_evaluated",modelCalls:0,publicationAllowed:false};
}
async function externalJson(path){
 if(typeof path!=="string"||!isAbsolute(path))fail("absolute_external_path_required");
 const repo=await realpath(fileURLToPath(new URL("../../",root))),actual=await realpath(path),rel=relative(repo,actual);
 if(rel===""||(!rel.startsWith(".."+sep)&&rel!==".."&&!isAbsolute(rel)))fail("holdout_must_be_outside_checkout");
 return JSON.parse((await boundedRead(actual)).toString());
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  const args=process.argv.slice(2);if(args.length!==3)fail("three_external_input_files_required");
  const development=await loadFrozenDevelopment();
  const [corpus,labels,attestation]=await Promise.all(args.map(externalJson));
  console.log(JSON.stringify(preflightHoldout({development,corpus,labels,attestation})));
 }catch{
  console.error(JSON.stringify({status:"holdout_preflight_blocked",publicationAllowed:false}));process.exitCode=1;
 }
}
