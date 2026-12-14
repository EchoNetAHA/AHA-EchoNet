"use strict";
const assert=require("node:assert/strict"),{createHash}=require("node:crypto"),{mkdtempSync,rmSync,writeFileSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {createReviewPacket,validatePacket,approvedConfig,executeApproved,cli}=require("../scripts/knowledge-generator-review-entry.cjs");
const draft=require("../data/kunnskapsgenerator/model-reference-draft.v13.json").content;
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v18-"));
 try{
 const transport=async url=>{const s=catalog.find(x=>x.url===url);const r=new Response(s.title+"\n"+s.anchor+"\nSynthetic fixture only.",{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const acquisition=(id,options)=>acquire(id,{...options,transport});
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog){const receipt=await acquisition(s.id);assert.equal(Object.hasOwn(receipt,"bytesBase64"),false);report.sources.push({id:s.id,status:"done",attempts:1,receipt});}
 const packet=await createReviewPacket(report,{acquisition});
 assert.equal(packet.sources.length,2);assert.equal(packet.productionEnabled,false);
 for(const s of packet.sources){assert.equal(createHash("sha256").update(Buffer.from(s.bytesBase64,"base64")).digest("hex"),s.sha256);assert.match(s.text,/Synthetic fixture/);}
 assert.deepEqual(validatePacket(packet),packet);
 const changed=structuredClone(packet);changed.sources[0].text+=" tampered";
 assert.throws(()=>validatePacket(changed),/display text mismatch/);
 const bytes=structuredClone(packet);bytes.sources[0].bytesBase64=Buffer.from("changed").toString("base64");
 assert.throws(()=>validatePacket(bytes),/do not match/);
 const prem=structuredClone(packet);prem.dossier.question="changed";
 assert.throws(()=>validatePacket(prem),/binding mismatch/);
 await assert.rejects(()=>createReviewPacket(report,{acquisition:async(id,o)=>({...await acquisition(id,o),sha256:"0".repeat(64)})}),/Source changed/);
 const approval={reviewPacketDigest:packet.reviewPacketDigest,fullTextReview:"reviewed-against-premises",evidenceDigest:packet.evidenceDigest,dossierDigest:packet.dossierDigest,model:"mock-model",budgetId:"mock-budget-001",factualReview:"approved-for-draft-only",costApproval:"approved-single-call",reviewerId:"mock-reviewer"};
 assert.throws(()=>approvedConfig(packet,{...approval,fullTextReview:"pending"}),/attestation/);
 assert.throws(()=>approvedConfig(packet,{...approval,reviewPacketDigest:"wrong"}),/attestation/);
 let factories=0,calls=0;
 const args={packet,approval,filename:join(dir,"run.sqlite"),enabled:true,clientFactory:()=>{factories++;return {responses:{create:async()=>{calls++;return {status:"completed",output_text:JSON.stringify(draft)}}}}}};
 await assert.rejects(()=>executeApproved({...args,enabled:false}),/Explicit paid/);
 await assert.rejects(()=>executeApproved({...args,filename:"relative.sqlite"}),/absolute persistent/);
 await assert.rejects(()=>executeApproved({...args,approval:{...approval,costApproval:"pending"}}),/approval/);
 assert.equal(factories,0);
 const packetFile=join(dir,"packet.json"),approvalFile=join(dir,"approval.json");
 writeFileSync(packetFile,JSON.stringify(packet));writeFileSync(approvalFile,JSON.stringify(approval));
 const check=await cli(["check",packetFile,approvalFile,"--no-call"],{});
 assert.equal(check.modelCalls,0);assert.equal(check.publicationAllowed,false);
 await assert.rejects(()=>cli(["execute",packetFile,approvalFile,args.filename,"--execute-paid-once"],{}),/not enabled/);
 await assert.rejects(()=>cli(["execute",packetFile,approvalFile,args.filename],{AHA_KG_ENABLE_PAID_MODEL:"1",OPENAI_API_KEY:"not-used"}),/Usage/);
 const result=await executeApproved(args);
 assert.equal(result.stage,"candidate-awaiting-independent-review");assert.equal(result.publicationAllowed,false);
 assert.deepEqual(await executeApproved(args),result);assert.equal(calls,1);
 console.log("Knowledge generator V18: full-byte review, tamper detection, dry check and guarded execution passed (mock only)");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
