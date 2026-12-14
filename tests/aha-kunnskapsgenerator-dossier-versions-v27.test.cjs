"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path"),{DatabaseSync}=require("node:sqlite");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {createReviewPacket}=require("../scripts/knowledge-generator-review-entry.cjs");
const {fetchCandidate,runQueue}=require("../scripts/knowledge-generator-research-queue.cjs");
const {buildSourceReview}=require("../scripts/knowledge-generator-source-review.cjs");
const {revisionAgenda}=require("../scripts/knowledge-generator-premise-revision.cjs");
const {buildCandidate,archiveCandidate,ZERO}=require("../scripts/knowledge-generator-dossier-versions.cjs");
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v27-"));
 try{
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 1321 RFC 3174":"JSON serialization RFC 8259 RFC 7493"));};
 const acquisition=(id,o)=>acquire(id,{...o,transport});
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquisition(s.id)});
 const packet=await createReviewPacket(report,{acquisition}),queue=await runQueue({packet,filename:join(dir,"queue.sqlite"),acquisition:c=>fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic JSON serialization and hash integrity security discussion.\nSynthetic fixture, not actual evidence.")})});
 const args={packet,queue,filename:join(dir,"history.sqlite")},archiveFilename=join(dir,"archive.sqlite");
 const a=archiveCandidate({...args,archiveFilename,expectedParent:ZERO});
 assert.equal(a.seq,1);assert.equal(a.candidate.premises.length,2);assert.ok(a.candidate.premises.every(p=>p.action==="awaiting-decision"));assert.equal(a.candidate.modelEligible,false);
 assert.deepEqual(archiveCandidate({...args,archiveFilename,expectedParent:ZERO}),a);
 assert.deepEqual(a.candidate.activePremises,packet.dossier.premises);
 const q=buildSourceReview(packet,queue),review={version:24,reviewDigest:q.reviewDigest,method:"editorial-attestation-not-independently-authenticated",reviewerId:"mock-editor",checks:q.items.map(i=>({itemDigest:i.itemDigest,status:"contradicts",reason:"Synthetic contradiction only",limitation:"Synthetic",excerptDigests:[i.excerpts[0].excerptDigest]}))};
 const agenda=revisionAgenda({...args,review});
 const decision={version:26,agendaDigest:agenda.agendaDigest,method:"editorial-decision-not-independently-authenticated",reviewerId:"mock-decision",items:agenda.items.map(i=>({premiseId:i.premiseId,action:i.proposals.length?"propose-suspension":"retain",reason:"Synthetic decision",dispositions:i.proposals.map(p=>({proposalId:p.proposalId,status:"considered",reason:"Synthetic consideration"}))}))};
 const b=buildCandidate({...args,review},decision);
 assert.ok(b.premises.some(p=>p.action==="propose-suspension"));assert.deepEqual(b.activePremises,a.candidate.activePremises);assert.equal(b.acceptedRevisions,0);
 assert.throws(()=>archiveCandidate({...args,review,decision,archiveFilename,expectedParent:ZERO}),/Stale dossier parent/);
 const c=archiveCandidate({...args,review,decision,archiveFilename,expectedParent:a.digest});
 assert.equal(c.seq,2);assert.equal(c.parent,a.digest);assert.deepEqual(c.candidate,b);
 assert.deepEqual(archiveCandidate({...args,review,decision,archiveFilename,expectedParent:a.digest}),c);
 assert.throws(()=>buildCandidate({...args,review},{...decision,agendaDigest:"wrong"}),/Complete current/);
 assert.equal(c.candidate.publicationAllowed,false);assert.equal(c.candidate.modelEligible,false);
 const db=new DatabaseSync(archiveFilename),stored=JSON.parse(db.prepare("SELECT payload FROM kg_v27_archive WHERE seq=1").get().payload);assert.deepEqual(stored,a.candidate);
 db.prepare("UPDATE kg_v27_archive SET parent=? WHERE seq=2").run("tampered");db.close();
 assert.throws(()=>archiveCandidate({...args,review,decision,archiveFilename,expectedParent:c.digest}),/integrity mismatch/);
 console.log("Knowledge generator V27: versioned noncanonical dossier, immutable baseline, stale-parent and tamper guards passed (synthetic)");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
