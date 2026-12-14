import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createResearchSnapshotHandler} from "../server/ahaResearchSnapshotEndpoint.js";
import {fetchOwnedResearchSnapshot} from "../js/ahaResearchSnapshotClient.mjs";
const owner="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222",now=1760000000000;
const snapshot={schema:"aha_research_view_export_v1",exportedAt:now,live:false,publicationAllowed:false,collections:[]};
const origin="https://aha-echo-net.vercel.app",token="abc.def.ghi";
async function fixture(t){
 const dir=await mkdtemp(join(tmpdir(),"aha-owner-research-"));t.after(()=>rm(dir,{recursive:true,force:true}));
 const file=join(dir,"snapshot.json"),envelope={schema:"aha_owner_research_snapshot_v1",ownerId:owner,snapshot};
 await writeFile(file,JSON.stringify(envelope),{mode:0o600});
 const env={AHA_RESEARCH_SNAPSHOT_ENABLED:"yes",AHA_RESEARCH_SNAPSHOT_OWNER_ID:owner,AHA_RESEARCH_SNAPSHOT_FILE:file,AHA_RESEARCH_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_synthetic_test_key"};
 let calls=0;
 const fetcher=async(url,options)=>{calls++;assert.match(url,/\.supabase\.co\/auth\/v1\/user$/);assert.equal(options.headers.Authorization,"Bearer "+token);assert.equal(options.redirect,"error");return {ok:true,status:200,json:async()=>({id:owner,is_anonymous:false})};};
 const invoke=async({headers={origin,authorization:"Bearer "+token},...opts}={})=>{
  const out={status:200,headers:{}};
  const res={set(k,v){out.headers[k]=v;return this;},status(s){out.status=s;return this;},json(body){out.body=body;return this;}};
  await createResearchSnapshotHandler({env,fetcher,clock:()=>now,...opts})({get:k=>headers[k]},res);return out;
 };
 return {dir,file,envelope,env,invoke,calls:()=>calls};
}
test("owner receives only current snapshot, disabled and unauthenticated calls never reach auth",async t=>{
 const f=await fixture(t),a=await f.invoke();
 assert.deepEqual(a.body,{ok:true,snapshot});assert.equal(a.headers["Cache-Control"],"no-store, private");
 assert.equal((await f.invoke({env:{}})).status,503);
 assert.equal((await f.invoke({headers:{origin}})).status,401);
 assert.equal((await f.invoke({headers:{origin:"https://example.invalid",authorization:"Bearer "+token}})).status,403);
 assert.equal(f.calls(),1);
});
test("wrong account, invalid token and auth outage fail closed",async t=>{
 const f=await fixture(t);
 for(const user of [{id:other},{id:owner,is_anonymous:true}]){
  const a=await f.invoke({fetcher:async()=>({ok:true,status:200,json:async()=>user})});assert.equal(a.status,403);assert.equal(a.body.snapshot,undefined);
 }
 const invalid=await f.invoke({fetcher:async()=>({ok:false,status:401})});assert.equal(invalid.status,401);
 const outage=await f.invoke({fetcher:async()=>{throw Error("secret internal error");}});assert.equal(outage.status,503);assert.equal(outage.body.error,"research_auth_unavailable");
});
test("stale, future, wrongly owned, or checkout-contained file is not served",async t=>{
 const f=await fixture(t);
 assert.equal((await f.invoke({clock:()=>now+46*60_000})).body.error,"research_snapshot_stale");
 assert.equal((await f.invoke({clock:()=>now-1})).body.error,"research_snapshot_stale");
 assert.equal((await f.invoke({checkout:f.dir})).status,503);
 await writeFile(f.file,JSON.stringify({...f.envelope,ownerId:other}));assert.equal((await f.invoke()).status,503);
});
test("client checks trusted origin, exact session continuity and snapshot age",async()=>{
 const session={access_token:token,user:{id:owner}};let calls=0;
 const fetcher=async(url,options)=>{calls++;assert.equal(url,"https://aha-agent-7a3y.onrender.com/api/aha-agent/research-snapshot");assert.equal(options.headers.Authorization,"Bearer "+token);assert.equal(options.credentials,"omit");return {ok:true,text:async()=>JSON.stringify({ok:true,snapshot})};};
 const args={origin,getSession:async()=>session,fetcher,clock:()=>now};
 assert.deepEqual(await fetchOwnedResearchSnapshot(args),snapshot);
 await assert.rejects(()=>fetchOwnedResearchSnapshot({...args,origin:"https://example.invalid"}),/research_origin_denied/);
 await assert.rejects(()=>fetchOwnedResearchSnapshot({...args,getSession:async()=>null}),/research_sign_in_required/);
 assert.equal(calls,1);
 let n=0;await assert.rejects(()=>fetchOwnedResearchSnapshot({...args,getSession:async()=>++n===1?session:null}),/research_session_changed/);
 await assert.rejects(()=>fetchOwnedResearchSnapshot({...args,clock:()=>now+46*60_000}),/research_snapshot_stale/);
});

test("authenticated delivery preserves sanitized current work inventory but rejects test or stale observations",async t=>{
 const f=await fixture(t),workStatus={schema:"aha_research_work_view_v1",observedAt:now-20*60_000,mode:"public-read-only-continuation",acquisitionMode:"ordinary",localDiscovery:"completed",approvedSources:1,firstLevel:{retrieved:3,pending:2,reserved:0,failed:0},continuation:{open_source_pair:1},work:{sourceReviewProposals:1,targetedAcquisitionProposals:0,hypothesisReassessments:0,unmatchedResearch:0,deferredResearch:0,approvedMappings:0,staleMappings:0,approvedPendingSources:0,operatorReviewSources:0,currentReviews:0,queuedResearch:1},graph:{status:"waiting_for_complete_first_level"},automaticModelCalls:0,publicationAllowed:false};
 const write=async status=>writeFile(f.file,JSON.stringify({...f.envelope,snapshot:{...snapshot,workStatus:status}}));
 await write({...workStatus,privateReason:"must not leak"});
 const valid=await f.invoke();assert.equal(valid.status,200);assert.deepEqual(valid.body.snapshot.workStatus,workStatus);
 assert.equal((await f.invoke({clock:()=>now+26*60_000})).body.error,"research_snapshot_stale");
 await write({...workStatus,mode:"injected-test"});assert.equal((await f.invoke()).status,503);
 const getSession=async()=>({access_token:token,user:{id:owner}});
 const args={origin,getSession,clock:()=>now,fetcher:async()=>({ok:true,text:async()=>JSON.stringify(valid.body)})};
 assert.deepEqual((await fetchOwnedResearchSnapshot(args)).workStatus,workStatus);
 await assert.rejects(()=>fetchOwnedResearchSnapshot({...args,clock:()=>now+26*60_000}),/research_snapshot_stale/);
 await assert.rejects(()=>fetchOwnedResearchSnapshot({...args,fetcher:async()=>({ok:true,text:async()=>JSON.stringify({ok:true,snapshot:{...snapshot,workStatus:{...workStatus,mode:"injected-test"}}})})}),/research_snapshot_unavailable/);
});
