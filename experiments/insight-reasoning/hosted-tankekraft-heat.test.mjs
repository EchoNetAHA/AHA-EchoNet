import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase,runHeatCase} from "./hosted-tankekraft-heat.mjs";
test("actual legacy engine discovers public heat source pair and prepares current evidence catalog",async()=>{
 const p=await prepareHeatCase();assert.ok(p.association.score>=.22);assert.equal(p.extracted.candidates.length,2);assert.equal(p.catalog.usable.length,2);
 assert.ok(p.extracted.candidates.every(c=>!c.confirmed));
});
test("bounded live adapter keeps automatic mappings separate from reference synthesis",async()=>{
 let calls=0;
 const fetcher=async(url,options)=>{
  calls++;const message=JSON.parse(options.body).message;
  let reply;
  if(calls===1){assert.match(message,/aha|excerpt_id/);reply={candidates:[]};}
  else{assert.match(message,/premise_1/);reply={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Prioritize examining cooling where older residents are exposed.",bridge:"Cooling and age-related vulnerability are distinct considerations.",limitation:"No measured local health effect.",alternative:"Indoor cooling may address a different exposure.",next_check:"Compare local exposure and access to cooling."};}
  return {ok:true,status:200,json:async()=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply:JSON.stringify(reply)})};
 };
 const r=await runHeatCase({fetcher});assert.equal(calls,2);assert.equal(r.model_mappings_auto_approved,0);assert.equal(r.mappings.status,"unreviewed_mappings");assert.equal(r.proposal.status,"proposal");assert.equal(r.proposal.result.conclusion_verified,false);
});
test("provider mismatch stops after first request",async()=>{
 let calls=0;const r=await runHeatCase({fetcher:async()=>{calls++;return {ok:true,status:200,json:async()=>({ok:true,model:"other",reply:"{}"})}}});
 assert.equal(calls,1);assert.equal(r.status,"experiment_error");
});
