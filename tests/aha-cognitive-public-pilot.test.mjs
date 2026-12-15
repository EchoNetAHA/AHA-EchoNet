import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {runPublicResearchPilot} from "../scripts/run-aha-public-research-pilot.mjs";
test("public pilot uses actual schedule and persistent one-request ledger",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-public-pilot-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 let calls=0;
 const fetcher=async(url,opts)=>{
  calls++;const u=new URL(url);
  assert.equal(u.origin,"https://api.crossref.org");assert.equal(u.searchParams.get("query.bibliographic"),"urban heat vegetation cooling older adults exposure");assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error");
  const r=new Response(JSON.stringify({status:"ok","message-type":"work-list",message:{items:[{DOI:"10.1234/pilot",title:["Synthetic metadata"]}]}}),{headers:{"content-type":"application/json"}});Object.defineProperty(r,"url",{value:url});return r;
 };
 await assert.rejects(()=>runPublicResearchPilot({directory,fetcher}));
 const a=await runPublicResearchPilot({directory,fetcher,approved:true,now:1000000});
 assert.equal(a.status,"metadata_candidates_ready");assert.equal(a.candidateCount,1);assert.equal(a.operation.status,"finished");assert.equal(a.operation.lastResult.budget.charged,1);
 const b=await runPublicResearchPilot({directory,fetcher,approved:true,now:3000000});
 assert.equal(b.status,a.status);assert.equal(b.sourceRequests,0);assert.equal(calls,1);assert.equal(b.verifiedObservations,0);
});
