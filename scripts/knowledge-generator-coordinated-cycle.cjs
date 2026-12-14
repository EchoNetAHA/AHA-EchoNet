"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash}=require("node:crypto");
const {isAbsolute,join}=require("node:path");
const {mkdirSync,realpathSync}=require("node:fs");
const {runCycle}=require("./knowledge-generator-cycle.cjs");
const {createReviewPacket,validatePacket}=require("./knowledge-generator-review-entry.cjs");
const {runQueue}=require("./knowledge-generator-research-queue.cjs");
const {archiveCandidate,ZERO}=require("./knowledge-generator-dossier-versions.cjs");
const {inspectJob}=require("./knowledge-generator-provider-queue.cjs");
const {captureTarget}=require("./knowledge-generator-target-snapshot.cjs");
const {readSnapshot}=require("./knowledge-generator-target-preview.cjs");
const {evaluateReference}=require("./knowledge-generator-quality-pipeline.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const STAGES=["original-sources","review-packet","research-queue","dossier","provider-preflight","target-snapshot","quality-report"];
function readStages(db,mode){
 const rows=db.prepare("SELECT seq,name,parent,digest,payload FROM kg_v31_stages ORDER BY seq").all(),values={};
 let parent=ZERO;
 for(const [i,r] of rows.entries()){
  const value=JSON.parse(r.payload),digest=hash({mode,seq:i+1,name:STAGES[i],parent,value});
  if(r.seq!==i+1||r.name!==STAGES[i]||r.parent!==parent||r.digest!==digest)throw Error("Coordinated cycle checkpoint integrity mismatch");
  values[r.name]=value;parent=digest;
 }
 return {values,completed:rows.length,head:parent,checkpoints:rows.map(r=>({stage:r.name,digest:r.digest}))};
}
async function runCoordinatedCycle({directory,maxStages=7,token="",testDependencies}){
 if(typeof directory!=="string"||!isAbsolute(directory)||!Number.isInteger(maxStages)||maxStages<1||maxStages>7)throw Error("Absolute cycle directory and 1–7 stage limit required");
 if(testDependencies!==undefined&&(!testDependencies||!["sourceReport","sourceAcquisition","candidateAcquisition","targetCapture"].every(k=>typeof testDependencies[k]==="function")))throw Error("Incomplete injected test dependencies");
 mkdirSync(directory,{recursive:true,mode:0o700});const dir=realpathSync(directory);
 const mode=testDependencies?"injected-test":"public-read-only-rehearsal";
 const db=new DatabaseSync(join(dir,"orchestration.sqlite"));
 const tx=async fn=>{db.exec("BEGIN IMMEDIATE");try{const v=await fn();db.exec("COMMIT");return v;}catch(e){db.exec("ROLLBACK");throw e;}};
 try{
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kg_v31_meta(id INTEGER PRIMARY KEY CHECK(id=1),mode TEXT NOT NULL); CREATE TABLE IF NOT EXISTS kg_v31_stages(seq INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE,parent TEXT NOT NULL,digest TEXT NOT NULL,payload TEXT NOT NULL);");
 await tx(()=>{db.prepare("INSERT OR IGNORE INTO kg_v31_meta VALUES(1,?)").run(mode);if(db.prepare("SELECT mode FROM kg_v31_meta WHERE id=1").get().mode!==mode)throw Error("Cycle mode mismatch");});
 let executed=0;
 while(executed<maxStages){
  const added=await tx(async()=>{
   const s=readStages(db,mode),v=s.values,name=STAGES[s.completed];
   if(!name)return false;
   const args={packet:v["review-packet"],queue:v["research-queue"],filename:join(dir,"history.sqlite")};
   let value;
   if(name==="original-sources"){
    value=await (testDependencies?.sourceReport||runCycle)({filename:join(dir,"sources.sqlite")});
    if(value?.stage!=="source-receipts-ready-for-review"||value.completedSources!==value.sourceJobs||value.newModelCalls!==0||value.publicationAllowed!==false)throw Error("Original sources incomplete");
   }else if(name==="review-packet"){
    value=await createReviewPacket(v["original-sources"],testDependencies?{acquisition:testDependencies.sourceAcquisition}:{});
    validatePacket(value);
   }else if(name==="research-queue"){
    value=await runQueue({filename:join(dir,"research.sqlite"),packet:args.packet,...(testDependencies?{acquisition:testDependencies.candidateAcquisition}:{})});
    if(value.retrieved!==value.selectedJobs||value.failed||value.reserved||value.modelCalls!==0||value.publicationAllowed!==false)throw Error("Research queue incomplete; reconcile reserved or failed jobs");
   }else if(name==="dossier"){
    value=archiveCandidate({...args,archiveFilename:join(dir,"dossier.sqlite"),expectedParent:ZERO});
    if(value.candidate.acceptedRevisions!==0||value.candidate.modelEligible!==false)throw Error("Unexpected dossier activation");
   }else if(name==="provider-preflight"){
    value=inspectJob(args);
    if(!value.blockers.includes("explicit-premise-decision-required")||value.providerCalls!==0||value.publicationAllowed!==false)throw Error("Expected explicit approval gate");
   }else if(name==="target-snapshot"){
    value=await (testDependencies?.targetCapture||captureTarget)({token});
    readSnapshot(value.snapshot);
    if(value.summary.snapshotDigest!==hash(value.snapshot)||value.summary.commit!==value.snapshot.commit||value.summary.publicationAllowed!==false||value.summary.writeEnabled!==false)throw Error("Target capture binding mismatch");
   }else if(name==="quality-report"){
    value=await evaluateReference({...args,snapshot:v["target-snapshot"].snapshot});
    if(value.origin!=="v13-reference-fixture-not-model-generated"||value.reviewedItems!==0||value.publicationAllowed!==false||value.targetPreview.target.commit!==v["target-snapshot"].snapshot.commit)throw Error("Unexpected quality result");
   }
   if(value===undefined)throw Error("Missing stage result");
   const seq=s.completed+1,digest=hash({mode,seq,name,parent:s.head,value});
   db.prepare("INSERT INTO kg_v31_stages VALUES(?,?,?,?,?)").run(seq,name,s.head,digest,JSON.stringify(value));
   return true;
  });
  if(!added)break;executed++;
 }
 const s=readStages(db,mode),v=s.values,complete=s.completed===STAGES.length;
 return {version:31,mode,status:complete?"awaiting-factual-and-cost-approval":"checkpointed",completedStages:s.completed,totalStages:STAGES.length,nextStage:STAGES[s.completed]||null,checkpoints:s.checkpoints,headDigest:s.head,originalSources:v["original-sources"]?.completedSources||0,discoveredCandidates:v["research-queue"]?.plan.candidates.length||0,newSources:v["research-queue"]?.retrieved||0,deferredSources:v["research-queue"]?.deferred||0,dossierVersion:v.dossier?.seq||null,providerPreflight:v["provider-preflight"]||null,targetCommit:v["target-snapshot"]?.snapshot.commit||null,quality:v["quality-report"]?{origin:v["quality-report"].origin,evaluationItems:v["quality-report"].evaluation.items.length,reviewedItems:v["quality-report"].reviewedItems,lexicalMatches:v["quality-report"].targetPreview.items.reduce((n,i)=>n+i.matchCount,0),qualityDigest:v["quality-report"].qualityDigest}:null,nextActions:complete?["review-source-observations-and-premises","obtain-explicit-model-budget-approval","run-separate-approved-v29-job","fresh-target-capture-before-integration"]:[],providerCalls:0,newModelGeneratedProducts:0,acceptedRevisions:0,publicationAllowed:false,productionEnabled:false};
 }finally{db.close();}
}
function readResearchCheckpoint(directory){
 if(typeof directory!=="string"||!isAbsolute(directory))throw Error("Absolute cycle directory required");
 const db=new DatabaseSync(join(realpathSync(directory),"orchestration.sqlite"),{readOnly:true});
 try{
  db.exec("BEGIN");
  const mode=db.prepare("SELECT mode FROM kg_v31_meta WHERE id=1").get()?.mode;
  if(!["injected-test","public-read-only-rehearsal"].includes(mode))throw Error("Unknown cycle mode");
  const s=readStages(db,mode);
  if(s.completed<3)throw Error("Research checkpoint incomplete");
  const packet=validatePacket(s.values["review-packet"]),queue=s.values["research-queue"];
  db.exec("COMMIT");
  return {mode,packet,queue,checkpointDigest:s.checkpoints[2].digest};
 }finally{db.close();}
}
module.exports={runCoordinatedCycle,readResearchCheckpoint,STAGES};
if(require.main===module){
 const [directory,limit]=process.argv.slice(2);
 if(!directory||process.argv.length>4){console.error("Usage: node scripts/knowledge-generator-coordinated-cycle.cjs ABSOLUTE_DIRECTORY [MAX_STAGES]");process.exitCode=1;}
 else runCoordinatedCycle({directory,maxStages:limit===undefined?7:Number(limit),token:process.env.GH_TOKEN||""}).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error("Coordinated cycle stopped: "+e.message);process.exitCode=1;});
}
