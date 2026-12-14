"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {createReviewPacket}=require("../scripts/knowledge-generator-review-entry.cjs");
const {fetchCandidate,runQueue}=require("../scripts/knowledge-generator-research-queue.cjs");
const {buildSourceReview}=require("../scripts/knowledge-generator-source-review.cjs");
const {currencyFor,revisionAgenda,previewRevision}=require("../scripts/knowledge-generator-premise-revision.cjs");
const currency=require("../data/kunnskapsgenerator/source-currency.v26.json");
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v26-"));
 try{
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 1321 RFC 3174":"JSON serialization RFC 8259 RFC 7493"));};
 const acquisition=(id,o)=>acquire(id,{...o,transport});
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquisition(s.id)});
 const packet=await createReviewPacket(report,{acquisition}),queue=await runQueue({packet,filename:join(dir,"queue.sqlite"),acquisition:c=>fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic JSON serialization and hash integrity security discussion.\nSynthetic fixture, not actual evidence.")})});
 const args={packet,queue,filename:join(dir,"history.sqlite")},a=revisionAgenda(args);
 assert.equal(a.items.length,2);assert.ok(a.items.every(i=>i.status==="awaiting-semantic-source-review"));assert.equal(a.acceptedRevisions,0);
 assert.deepEqual(revisionAgenda(args),a);
 for(const c of currency.documents){assert.equal(currencyFor(c.id,c.sha256).allowedScope,c.allowedScope);assert.equal(currencyFor(c.id,"0".repeat(64)).allowedScope,"none");}
 const q=buildSourceReview(packet,queue);
 const review={version:24,reviewDigest:q.reviewDigest,method:"editorial-attestation-not-independently-authenticated",reviewerId:"mock-editor",checks:q.items.map(i=>({itemDigest:i.itemDigest,status:"contradicts",reason:"Synthetic contradiction only",limitation:"Synthetic",excerptDigests:[i.excerpts[0].excerptDigest]}))};
 const b=revisionAgenda({...args,review});
 assert.notEqual(b.agendaDigest,a.agendaDigest);assert.ok(b.items.some(i=>i.proposals.length));
 const second=structuredClone(review);second.checks.forEach(c=>c.status="supports");
 const c=revisionAgenda({...args,review:second});assert.ok(c.items.some(i=>i.conflictingRelations));assert.equal(c.acceptedRevisions,0);
 const decision={version:26,agendaDigest:c.agendaDigest,method:"editorial-decision-not-independently-authenticated",reviewerId:"mock-decision",items:c.items.map(i=>({premiseId:i.premiseId,action:"retain",reason:"Synthetic retain",dispositions:i.proposals.map(p=>({proposalId:p.proposalId,status:"considered",reason:"Synthetic consideration"}))}))};
 const p=previewRevision(args,decision);assert.equal(p.acceptedRevisions,0);assert.deepEqual(p.activePremises,c.items.map(i=>i.baseline));assert.equal(p.publicationAllowed,false);
 assert.throws(()=>previewRevision(args,{...decision,agendaDigest:b.agendaDigest}),/Complete current/);
 const replacement=structuredClone(decision),i=c.items.findIndex(x=>x.proposals.length),proposal=c.items[i].proposals[0];
 Object.assign(replacement.items[i],{action:"propose-replacement",replacementText:"Synthetic replacement",limitation:"Synthetic",evidence:[{proposalId:proposal.proposalId,scope:"historical-description-only",scopeLimitation:"Synthetic"}]});
 assert.throws(()=>previewRevision(args,replacement),/currency or scope/);
 const suspension=structuredClone(decision);suspension.items[i].action="propose-suspension";
 assert.equal(previewRevision(args,suspension).working[i].action,"propose-suspension");
 assert.deepEqual(revisionAgenda(args),c);
 console.log("Knowledge generator V26: source-version currency guards, competing proposals, stale decisions and preview-only revisions passed (synthetic)");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
