"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path"),{DatabaseSync}=require("node:sqlite");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {createReviewPacket}=require("../scripts/knowledge-generator-review-entry.cjs");
const {fetchCandidate,runQueue}=require("../scripts/knowledge-generator-research-queue.cjs");
const {buildSourceReview}=require("../scripts/knowledge-generator-source-review.cjs");
const {recordHistory}=require("../scripts/knowledge-generator-premise-history.cjs");
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v25-"));
 try{
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 6234 RFC 3174":"JSON serialization RFC 8259 RFC 7493"));};
 const acquisition=(id,o)=>acquire(id,{...o,transport});
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquisition(s.id)});
 const packet=await createReviewPacket(report,{acquisition});
 const queue=await runQueue({packet,filename:join(dir,"queue.sqlite"),acquisition:c=>fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic JSON serialization and hash integrity security discussion.\nSynthetic fixture, not actual evidence.")})});
 const args={filename:join(dir,"history.sqlite"),packet,queue},a=recordHistory(args);
 assert.equal(a.eventCount,1);assert.equal(a.activePremises.length,2);assert.equal(a.proposedRevisions.length,0);
 assert.deepEqual(recordHistory(args),a);assert.equal(a.publicationAllowed,false);
 const q=buildSourceReview(packet,queue),review={version:24,reviewDigest:q.reviewDigest,method:"editorial-attestation-not-independently-authenticated",reviewerId:"mock-reviewer",checks:q.items.map((i,n)=>({itemDigest:i.itemDigest,status:n%2?"qualifies":"contradicts",reason:"Synthetic assessment only",limitation:"No actual factual review",excerptDigests:[i.excerpts[0].excerptDigest]}))};
 const b=recordHistory({...args,review});
 assert.equal(b.eventCount,2);assert.equal(b.proposedRevisions.length,q.items.length);assert.equal(b.events[1].previousDigest,a.headDigest);
 assert.deepEqual(b.activePremises,a.activePremises);assert.deepEqual(b.events[0],a.events[0]);assert.equal(b.acceptedRevisions,0);
 assert.deepEqual(recordHistory({...args,review}),b);
 const revised=structuredClone(review);revised.checks[0].reason="Different editorial interpretation";
 const c=recordHistory({...args,review:revised});assert.equal(c.eventCount,3);assert.deepEqual(c.events.slice(0,2),b.events);assert.deepEqual(c.activePremises,a.activePremises);
 const bad=structuredClone(review);bad.reviewDigest="wrong";
 assert.throws(()=>recordHistory({...args,review:bad}),/Complete bound/);
 assert.deepEqual(recordHistory(args),c);
 const db=new DatabaseSync(args.filename);db.prepare("UPDATE kg_v25_events SET previous_digest=? WHERE seq=2").run("tampered");db.close();
 assert.throws(()=>recordHistory(args),/integrity mismatch/);
 console.log("Knowledge generator V25: append-only history, conflicting proposals, replay and tamper detection passed (synthetic only)");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
