import test from "node:test";
import assert from "node:assert/strict";
import {runResearchWorkflow} from "../server/ahaResearchWorkflow.js";
async function exercise(make,check){
 const record=(id,extra={})=>({claim:"c",id,kind:"primary",parents:[],risks:[],lineageComplete:true,risksComplete:true,evidence:"ref:"+id,...extra});
 const sourceRecords=[record("s1"),record("s2")];
 const methods=[{id:"A",node:"A",sourceIds:["s1"],cost:1,time:1,effort:1,reports:{false:["false"],true:["true"]}},
 {id:"B",node:"B",sourceIds:["s2"],cost:1,time:1,effort:1,reports:{false:["false"],true:["true"]}}];
 const worlds=[false,true].map(v=>({model:"M",delta:0,counterfactual:v,measurements:[{node:"A",value:v},{node:"B",value:v}]}));
 const calls=[];
 const base={claim:"c",scope:"test-scope",question:"Is A true?",statement:"A is true in the scoped test.",eventId:"c1",expected:null,dependsOn:[],events:[],subscriptions:[{claim:"c",product:"History Go",item:"demo"}],
  objective:"outcomes",methods,worlds,sourceRecords,budgets:{cost:2,time:2,effort:2},
  acquire:async x=>{calls.push("acquire");return {report:"true",evidenceRef:"ref:s1",excerpt:"fixture true"};},
  verify:async x=>{calls.push("verify");return {accepted:true,report:x.report,evidenceRef:x.evidenceRef,sourceId:x.sourceId};},
  review:async p=>{calls.push("review");return {accepted:true,reviewPacket:JSON.stringify(p),reviewRef:"review-1",reason:"fixture review"};}};
 const run=make();
 let out=await run(base);
 check(out.status,"proposed-revision","reviewed");
 check(calls.join(","),"acquire,verify,review","gate order");
 check(out.sourceAudit.sourceCount,1,"unused source not counted");
 check(out.projection.heads[0].version,"c1","event projection");
 check(out.projection.outbox[0].delivery,"pending","no notification sent");
 check(base.events.length,0,"input ledger unchanged");
 check(out.publication,"review-required","no publication");
 const prior=out.nextEvents;
 calls.length=0;
 out=await run({...base,expected:"old"});
 check(out,null,"stale expected head");
 check(calls.length,0,"preflight before adapter");
 out=await run({...base,dependsOn:["missing"]});
 check(out,null,"missing premise");
 check(calls.length,0,"dependency before adapter");
 out=await run({...base,acquire:async()=>({report:"true",evidenceRef:"ref:s2",excerpt:"wrong method"})});
 check(out.reason,"evidence-not-verified","wrong source");
 check(calls.length,0,"unbound source not verified or reviewed");
 out=await run({...base,verify:async x=>({accepted:true,report:x.report,evidenceRef:x.evidenceRef,sourceId:"s2"})});
 check(out.reason,"evidence-not-verified","verifier source mismatch");
 out=await run({...base,review:async()=>({accepted:true,reviewPacket:"different",reviewRef:"r",reason:"wrong"})});
 check(out.status,"review-required","approval bound to packet");
 check(out.event,undefined,"no event on rejection");
 out=await run({...base,review:async p=>{p.candidate.statement="changed";return {accepted:true,reviewPacket:JSON.stringify(p),reviewRef:"r",reason:"changed"};}});
 check(out.status,"review-required","review cannot mutate candidate");
 out=await run({...base,review:async()=>{throw Error("review unavailable");}});
 check(out.reason,"review-error","review failure");
 out=await run({...base,sourceRecords:[record("s1",{kind:"unknown",lineageComplete:false}),record("s2")]});
 check(out.reason,"source-lineage-incomplete","unknown origin");
 out=await run({...base,worlds:[worlds[1]]});
 check(out.reason,"no-verified-observation","model alone insufficient");
 out=await run({...base,worlds,methods:methods.map(m=>({...m,reports:{false:["false","true"],true:["false","true"]}}))});
 check(out.status,"unresolved","ambiguous observation");
 out=await run({...base,events:prior,expected:"c1",eventId:"c2",statement:"Revised scoped statement"});
 check(out.status,"proposed-revision","explicit revision");
 check(out.expectedLedgerEventIds.join(","),"c1","expected ledger sequence");
 check(out.projection.versions.find(x=>x.id==="c1").status,"superseded","prior preserved");
 const dependent={id:"d1",claim:"d",scope:"other",action:"register",expected:null,statement:"derived",dependsOn:["c1"],evidenceRef:"ref:d",reviewRef:"r:d",reason:"fixture"};
 out=await run({...base,events:[...prior,dependent],expected:"c1",eventId:"c2",subscriptions:[{claim:"d",product:"Atlas",item:"d"}]});
 check(out.projection.heads.find(x=>x.claim==="d").status,"stale","transitive update");
 check(out.projection.outbox.at(-1).action,"review-withdrawal","downstream review");
 const mutated={...base,events:[]};
 out=await run({...mutated,acquire:async()=>{mutated.events.push(dependent);return {report:"true",evidenceRef:"ref:s1",excerpt:"fixture"};}});
 check(out.expectedLedgerEventIds.length,0,"snapshot isolation");
 check(out.nextEvents.length,1,"no external mutation imported");
}
test("integrated research gates preserve provenance and revision history",async()=>exercise(()=>runResearchWorkflow,(a,b,l)=>assert.equal(a,b,l)));
