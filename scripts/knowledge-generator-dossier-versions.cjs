"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash}=require("node:crypto");
const {isAbsolute}=require("node:path");
const {validatePacket}=require("./knowledge-generator-review-entry.cjs");
const {revisionAgenda,previewRevision}=require("./knowledge-generator-premise-revision.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const ZERO="0".repeat(64);
function buildCandidate(args,decision){
 const p=validatePacket(args.packet),agenda=revisionAgenda(args);
 const preview=decision===undefined?null:previewRevision(args,decision);
 if(preview&&preview.agendaDigest!==agenda.agendaDigest)throw Error("History changed during candidate generation");
 const premises=agenda.items.map(i=>{
  const w=preview?.working.find(x=>x.premiseId===i.premiseId);
  const action=w?.action||"awaiting-decision";
  return {premiseId:i.premiseId,original:i.baseline,action,proposedText:action==="propose-replacement"?w.replacement.text:null,proposedLimitation:action==="propose-replacement"?w.replacement.limitation:null,proposedEvidence:w?.replacement?.evidence||[],reason:w?.reason||null,dispositions:w?.dispositions||[],observations:i.observations,competingProposals:i.proposals,conflictingRelations:i.conflictingRelations,independentReview:"not-reviewed",activeChanged:false};
 });
 const content={version:27,mode:"noncanonical-dossier-candidate",dossierId:p.dossier.id,question:p.dossier.question,baselineDossier:p.dossier,baselineDigest:agenda.baselineDigest,reviewPacketDigest:p.reviewPacketDigest,historyHead:agenda.historyHead,agendaDigest:agenda.agendaDigest,currencyDigest:agenda.currencyDigest,decisionDigest:preview?.decisionDigest||null,decisionReviewer:preview?decision.reviewerId:null,premises,activePremises:p.dossier.premises,sourceVersions:p.sources.map(s=>({id:s.id,sha256:s.sha256,byteCount:s.byteCount})),acceptedRevisions:0,independentApprovals:0,modelEligible:false,publicationAllowed:false,productionEnabled:false,blockers:["independent-factual-review-required","fresh-source-currency-and-errata-review-required","active-premise-activation-not-enabled","separate-model-contract-and-budget-approval-required"]};
 return {...content,candidateDigest:hash(content)};
}
function archiveCandidate({archiveFilename,expectedParent,decision,...args}){
 if(typeof archiveFilename!=="string"||!isAbsolute(archiveFilename)||archiveFilename===args.filename||typeof expectedParent!=="string"||! /^[a-f0-9]{64}$/.test(expectedParent))throw Error("Separate absolute archive and expected parent required");
 const candidate=buildCandidate(args,decision),db=new DatabaseSync(archiveFilename);
 try{
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kg_v27_archive(seq INTEGER PRIMARY KEY, digest TEXT NOT NULL UNIQUE, parent TEXT NOT NULL, candidate_digest TEXT NOT NULL, payload TEXT NOT NULL);");
 db.exec("BEGIN IMMEDIATE");
 try{
 const rows=db.prepare("SELECT seq,digest,parent,candidate_digest,payload FROM kg_v27_archive ORDER BY seq").all(),versions=[];
 let parent=ZERO;
 for(const [i,r] of rows.entries()){
  const c=JSON.parse(r.payload),{candidateDigest,...content}=c;
  if(r.seq!==i+1||r.parent!==parent||candidateDigest!==hash(content)||r.candidate_digest!==candidateDigest||r.digest!==hash({seq:r.seq,parent,candidateDigest})||c.baselineDigest!==candidate.baselineDigest||c.modelEligible!==false||c.publicationAllowed!==false||c.productionEnabled!==false)throw Error("Dossier archive integrity mismatch");
  versions.push({seq:r.seq,digest:r.digest,parent,candidate:c});parent=r.digest;
 }
 const last=versions.at(-1);
 if(last?.candidate.candidateDigest===candidate.candidateDigest&&(expectedParent===last.parent||expectedParent===last.digest)){
  db.exec("COMMIT");return last;
 }
 if(expectedParent!==parent)throw Error("Stale dossier parent");
 if(last?.candidate.historyHead!==candidate.historyHead&&last){
  // Candidate construction reads the append-only history. An older dossier is retained, not replaced.
  if(last.candidate.baselineDigest!==candidate.baselineDigest)throw Error("Dossier baseline mismatch");
 }
 const seq=versions.length+1,digest=hash({seq,parent,candidateDigest:candidate.candidateDigest});
 db.prepare("INSERT INTO kg_v27_archive VALUES(?,?,?,?,?)").run(seq,digest,parent,candidate.candidateDigest,JSON.stringify(candidate));
 db.exec("COMMIT");return {seq,digest,parent,candidate};
 }catch(e){db.exec("ROLLBACK");throw e;}
 }finally{db.close();}
}
module.exports={buildCandidate,archiveCandidate,ZERO};
if(require.main===module){
 try{const fs=require("node:fs");if(![7,9].includes(process.argv.length))throw Error("Usage: node scripts/knowledge-generator-dossier-versions.cjs PACKET QUEUE HISTORY_LEDGER ARCHIVE_LEDGER EXPECTED_PARENT [REVIEW DECISION]");
 const load=f=>{const s=fs.statSync(f);if(!s.isFile()||s.size<1||s.size>8*1024*1024)throw Error("Invalid input size");return JSON.parse(fs.readFileSync(f,"utf8"));};
 const [packet,queue,filename,archiveFilename,expectedParent,review,decision]=process.argv.slice(2);
 console.log(JSON.stringify(archiveCandidate({packet:load(packet),queue:load(queue),filename,archiveFilename,expectedParent,...(review?{review:load(review),decision:load(decision)}:{})}),null,2));
 }catch(e){console.error("Dossier archive stopped: "+e.message);process.exitCode=1;}
}
