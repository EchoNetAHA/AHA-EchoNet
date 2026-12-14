"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const {acquire,catalog}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {runCycle,validReceipt}=require("../scripts/knowledge-generator-cycle.cjs");
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v16-"));let n=0,calls=0,failSecond=true;
 const ok=x=>{assert.ok(x);n++;};
 const acquisition=async id=>{calls++;if(id==="rfc8785"&&failSecond)throw Error("synthetic failure");const s=catalog.find(x=>x.id===id);return acquire(id,{transport:async()=>{const r=new Response(s.title+"\n"+s.anchor,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:s.url});return r;}});};
 try{
 const filename=join(dir,"cycle.sqlite");
 const r=await runCycle({filename,acquisition});ok(r.mode==="injected-test");ok(r.completedSources===1&&calls===2);ok(r.stage==="source-acquisition-incomplete");ok(!r.publicationAllowed&&!r.productionEnabled&&r.newModelCalls===0);
 failSecond=false;const s=await runCycle({filename,acquisition});ok(s.completedSources===2&&calls===3);ok(s.stage==="source-receipts-ready-for-review");ok(s.sources.find(x=>x.id==="rfc8493").attempts===1);ok(s.sources.find(x=>x.id==="rfc8785").attempts===2);ok(s.sources.every(x=>/^[a-f0-9]{64}$/.test(x.receipt.sha256)));ok(s.newKnowledgeCandidates===0&&s.independentApprovals===0);
 const t=await runCycle({filename,acquisition});ok(calls===3&&JSON.stringify(s)===JSON.stringify(t));
 await assert.rejects(()=>runCycle({filename}),/seed mismatch/);n++;
 assert.throws(()=>validReceipt("rfc8493",{...s.sources[0].receipt,sha256:"bad"}),/Invalid acquisition receipt/);n++;
 let retries=0;const bad=async()=>{retries++;throw Error("synthetic")};const exhausted=join(dir,"exhausted.sqlite");
 for(let i=0;i<4;i++)await runCycle({filename:exhausted,acquisition:bad});
 ok(retries===6);
 console.log("Knowledge generator V16: "+n+" cycle checks passed");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
