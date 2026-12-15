"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {createReviewPacket}=require("../scripts/knowledge-generator-review-entry.cjs");
const {fetchCandidate,runQueue}=require("../scripts/knowledge-generator-research-queue.cjs");
const {buildSourceReview}=require("../scripts/knowledge-generator-source-review.cjs");
const {revisionAgenda}=require("../scripts/knowledge-generator-premise-revision.cjs");
const {prepareContract,prepareOfflineRequest,validateOfflineDraft,rehearseOffline}=require("../scripts/knowledge-generator-dossier-model-contract.cjs");
const draft=require("../data/kunnskapsgenerator/model-reference-draft.v13.json").content;
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v28-"));
 try{
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 1321 RFC 3174":"JSON serialization RFC 8259 RFC 7493"));};
 const acquisition=(id,o)=>acquire(id,{...o,transport});
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquisition(s.id)});
 const packet=await createReviewPacket(report,{acquisition}),queue=await runQueue({packet,filename:join(dir,"queue.sqlite"),acquisition:c=>fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic JSON serialization and hash integrity security discussion.\nSynthetic fixture, not actual evidence.")})});
 const args={packet,queue,filename:join(dir,"history.sqlite")},c=prepareContract(args);
 assert.equal(c.premises.length,2);assert.equal(c.sources.length,2);assert.equal(c.modelEligible,false);assert.equal(c.providerCallsAllowed,false);
 assert.ok(c.sources.every(s=>s.sha256===packet.sources.find(x=>x.id===s.id).sha256));
 const p=prepareOfflineRequest(args);assert.equal(p.request.mode,"offline-only");assert.equal(p.request.model,undefined);assert.equal(p.request.tools,undefined);assert.equal(p.request.text.format.strict,true);
 let calls=0;const a=await rehearseOffline({...args,adapter:async req=>{calls++;assert.deepEqual(req,p.request);return draft;}});
 assert.equal(calls,1);assert.equal(a.adapterInvocations,1);assert.equal(a.providerCallsVerified,null);assert.equal(a.publicationAllowed,false);assert.deepEqual(a.content,draft);
 const bad=structuredClone(draft);bad.article[0].premiseIds=["invented"];assert.throws(()=>validateOfflineDraft(args,undefined,bad),/Invalid article/);
 const q=buildSourceReview(packet,queue),review={version:24,reviewDigest:q.reviewDigest,method:"editorial-attestation-not-independently-authenticated",reviewerId:"mock-editor",checks:q.items.map(i=>({itemDigest:i.itemDigest,status:"contradicts",reason:"Synthetic contradiction only",limitation:"Synthetic",excerptDigests:[i.excerpts[0].excerptDigest]}))};
 const agenda=revisionAgenda({...args,review}),decision={version:26,agendaDigest:agenda.agendaDigest,method:"editorial-decision-not-independently-authenticated",reviewerId:"mock-decision",items:agenda.items.map((i,n)=>({premiseId:i.premiseId,action:n===0?"defer":"retain",reason:"Synthetic decision",dispositions:i.proposals.map(p=>({proposalId:p.proposalId,status:"considered",reason:"Synthetic consideration"}))}))};
 const restricted=prepareContract({...args,review},decision);assert.equal(restricted.premises.length,1);assert.equal(restricted.excludedPremiseIds.length,1);assert.equal(restricted.sources.length,1);
 assert.throws(()=>validateOfflineDraft({...args,review},decision,draft),/Excluded or unapproved/);
 assert.throws(()=>prepareContract(args,{...decision,agendaDigest:"stale"}),/Complete current/);
 const noPremises=structuredClone(decision);noPremises.items.forEach(i=>i.action="defer");assert.throws(()=>prepareOfflineRequest(args,noPremises),/No baseline premise/);
 const staleArgs={...args,filename:join(dir,"stale.sqlite")};
 await assert.rejects(()=>rehearseOffline({...staleArgs,adapter:async()=>{revisionAgenda({...staleArgs,review});return draft;}}),/Dossier changed/);
 console.log("Knowledge generator V28: baseline-only offline request, premise isolation, structured output and stale-history guard passed");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
