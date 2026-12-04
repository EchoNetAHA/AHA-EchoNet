import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { CAP,MAX_OUTPUT,capture } from "../scripts/aha-paired-blind-capture.mjs";
import { prepare } from "../scripts/aha-paired-blind-evaluation.mjs";

const empty = {status:"completed",output_parsed:{schema:"aha_insight_synthesis_output_v2", candidates:[]}};
test("same requests before and after except for the new two-source instruction",async()=>{
  const calls=[];
  const result=await capture({model:"fake",send:async request=>{calls.push(structuredClone(request));return empty;}});
  assert.equal(calls.length,CAP);
  assert.equal(result.run.attempts,CAP);
  assert.ok(calls.every(x=>x.store===false && x.max_output_tokens===MAX_OUTPUT));
  const count=calls.filter(x=>x.input[0].content.includes("Før du skriver innsikten")).length;
  assert.equal(count,10);
  for(let i=0;i<calls.length;i+=2){
    const [a,b]=calls.slice(i,i+2);
    assert.equal(a.model,b.model);
    assert.equal(a.temperature,b.temperature);
    assert.equal(a.input[1].content,b.input[1].content);
    assert.deepEqual(a.text,b.text);
    if(!JSON.parse(a.input[1].content).source_pair) assert.equal(a.input[0].content,b.input[0].content);
    else assert.notEqual(a.input[0].content,b.input[0].content);
  }
  assert.equal(prepare(result).review.items.length,20);
});
test("stop immediately on provider error; remaining cells are errors, not correct abstentions",async()=>{
  const r=await capture({model:"fake",send:async()=>{throw Object.assign(new Error("quota"),{status:429});}});
  assert.equal(r.run.attempts,1);
  assert.equal(r.run.stopReason,"provider_http_429");
  assert.ok(prepare(r).key.rows.every(row=>Object.values(row.statuses).every(s=>s==="error")));
});
test("incomplete response or candidate rejected by server is not an honest abstention",async()=>{
  let calls=0;
  const r=await capture({model:"fake",send:async()=>{
    calls++;
    if(calls===1) return {...empty,status:"incomplete"};
    if(calls===2) return {...empty,output_parsed:{...empty.output_parsed,candidates:[{insight:"x"}]}};
    return empty;
  }});
  assert.equal(r.cases[0].before.both.status,"error");
  assert.equal(r.cases[0].after.both.status,"error");
  assert.equal(r.cases[0].before.noteOnly.status,"abstain");
});
test("CLI dry run cannot call the provider, and a run without an approval token fails",()=>{
  const script="scripts/aha-paired-blind-capture.mjs";
  const plan=JSON.parse(execFileSync(process.execPath,[script,"plan"],{encoding:"utf8"}));
  assert.equal(plan.liveRequestsSent,0);
  assert.equal(plan.maxRequests,CAP);
  assert.throws(()=>execFileSync(process.execPath,[script,"run","unapproved"],{stdio:"pipe"}),/explicit approval token/);
});

test("429 diagnosis separates quota and throughput without leaking provider text", async()=>{
  const original = "do-not-log sk-placeholder";
  const signs = [
    [{status:429,code:"insufficient_quota"},"api_quota_exhausted"],
    [{status:429,error:{code:"credit_balance_exhausted"}},"api_credit_balance_exhausted"],
    [{status:429,error:{type:"organization_usage_limit_exceeded"}},"api_organization_usage_limit"],
    [{status:429,code:"project_spend_limit_exceeded"},"api_spend_limit"],
    [{status:429,code:"rate_limit_exceeded"},"api_throughput_limit"],
    [{status:429,code:original},"api_429_unclassified"]
  ];
  for (const [shape,expected] of signs) {
    const run = await capture({model:"fake",send:async()=>{throw Object.assign(new Error(original),shape);}});
    assert.equal(run.run.stopDetail,expected);
    assert.equal(run.run.attempts,1);
    assert.equal(run.run.stopReason,"provider_http_429");
    assert.equal(JSON.stringify(run).includes(original),false);
  }
});
