"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {createReviewPacket}=require("../scripts/knowledge-generator-review-entry.cjs");
const {fetchCandidate,runQueue}=require("../scripts/knowledge-generator-research-queue.cjs");
const {buildSourceReview,assessSourceReview}=require("../scripts/knowledge-generator-source-review.cjs");
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v24-"));
 try{
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 6234 RFC 3174":"JSON serialization RFC 8259 RFC 7493"));};
 const acquisition=(id,o)=>acquire(id,{...o,transport});
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquisition(s.id)});
 const packet=await createReviewPacket(report,{acquisition});
 const queue=await runQueue({packet,filename:join(dir,"queue.sqlite"),acquisition:c=>fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic JSON serialization and hash integrity security discussion.\nSynthetic fixture, not actual evidence.")})});
 const q=buildSourceReview(packet,queue);
 assert.equal(q.documents.length,3);assert.ok(q.items.length>=3);
 assert.equal(q.acceptedNewPremises,0);assert.equal(q.sourceQueueMode,"injected-test");
 assert.ok(q.items.every(i=>i.excerpts.length>0&&i.status==="awaiting-semantic-review"));
 for(const i of q.items){const raw=Buffer.from(queue.jobs.find(j=>j.id===i.sourceId).receipt.bytesBase64,"base64").toString("utf8").split(/\r?\n/);for(const e of i.excerpts)assert.equal(e.quote,raw.slice(e.startLine-1,e.endLine).join("\n"));}
 assert.deepEqual(buildSourceReview(packet,queue),q);
 const bad=structuredClone(queue);bad.jobs[0].receipt.sha256="0".repeat(64);
 assert.throws(()=>buildSourceReview(packet,bad),/Invalid candidate bytes/);
 assert.throws(()=>buildSourceReview(packet,{...queue,retrieved:2}),/Complete bound/);
 const review={version:24,reviewDigest:q.reviewDigest,method:"editorial-attestation-not-independently-authenticated",reviewerId:"mock-reviewer",checks:q.items.map((i,n)=>({itemDigest:i.itemDigest,status:n%2?"qualifies":"contradicts",reason:"Synthetic assessment only",limitation:"No real factual assessment",excerptDigests:[i.excerpts[0].excerptDigest]}))};
 const a=assessSourceReview(packet,queue,review);
 assert.equal(a.proposedPremises.length,q.items.length);assert.equal(a.acceptedNewPremises,0);assert.equal(a.publicationAllowed,false);
 assert.throws(()=>assessSourceReview(packet,queue,{...review,checks:review.checks.slice(1)}),/Complete bound/);
 const altered=structuredClone(review);altered.checks[0].excerptDigests=["fabricated"];
 assert.throws(()=>assessSourceReview(packet,queue,altered),/Invalid source review/);
 const missing=structuredClone(review);missing.checks[0].excerptDigests=[];
 assert.throws(()=>assessSourceReview(packet,queue,missing),/Invalid source review/);
 console.log("Knowledge generator V24: verified source review, line-level excerpts, contradictory evidence and no-promotion guards passed (synthetic fixtures)");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
