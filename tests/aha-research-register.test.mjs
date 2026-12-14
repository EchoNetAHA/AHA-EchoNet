import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createResearchRegister} from "../server/ahaResearchRegister.js";
const gap={id:"g",claim:"c",scope:"scope",question:"Is A true?",products:["Atlas","History Go"]};
const gap2={id:"g2",claim:"d",scope:"scope-d",question:"Is B true?",products:["Atlas"]};
const event=(id,claim,scope,dependsOn=[],extra={})=>({id,claim,scope,action:"register",expected:null,statement:"fixture",dependsOn,evidenceRef:"ref",reviewRef:"review",reason:"fixture",...extra});
const input=(claim="c",eventId="c1")=>({eventId,statement:"A is true in the scoped fixture",dependsOn:[],objective:"outcomes",
 worlds:[false,true].map(value=>({model:"M",delta:0,counterfactual:value,measurements:[{node:"A",value}]})),
 methods:[{id:"m",node:"A",sourceIds:["s"],cost:1,time:1,effort:1,reports:{false:["false"],true:["true"]}}],
 sourceRecords:[{claim,id:"s",kind:"primary",parents:[],risks:[],lineageComplete:true,risksComplete:true,evidence:"ref:s"}],
 budgets:{cost:1,time:1,effort:1},
 acquire:async()=>({report:"true",evidenceRef:"ref:s",excerpt:"fixture true"}),
 verify:async x=>({accepted:true,report:x.report,evidenceRef:x.evidenceRef,sourceId:x.sourceId}),
 review:async packet=>({accepted:true,reviewPacket:JSON.stringify(packet),reviewRef:"review",reason:"fixture"})});
async function fixture(fn){const dir=await mkdtemp(join(tmpdir(),"aha-research-"));try{await fn(join(dir,"register.json"));}finally{await rm(dir,{recursive:true,force:true});}}
test("register persists research, review and cascading reopening across instances",()=>fixture(async file=>{
 let a=createResearchRegister(file);
 assert.equal((await a.snapshot()).revision,0);
 assert.equal((await a.registerGap(gap)).status,"registered");
 assert.equal((await a.registerGap(gap)).status,"existing");
 assert.equal((await a.registerGap({...gap,id:"different"})).status,"conflict");
 assert.equal((await a.registerGap(gap2)).status,"registered");
 a=createResearchRegister(file);
 assert.equal((await a.snapshot()).gaps.length,2);
 assert.equal((await a.runGap("g","r1",input())).status,"resolved");
 const second=createResearchRegister(file);
 assert.equal((await second.runGap("g2","r2",{...input("d","d1"),dependsOn:["c1"]})).status,"resolved");
 let s=await second.snapshot();
 assert.equal(s.events.length,2);assert.equal(s.sessions.length,2);
 assert.equal(s.sessions[0].outcome.packet.observations[0].sourceId,"s");
 assert.equal((await second.setSubscriptions([{claim:"d",product:"Atlas",item:"d"}],s.revision)).status,"updated");
 assert.equal((await second.appendReviewedEvent(event("c2","c","scope",[],{action:"revise",expected:"c1"}),s.revision)).status,"conflict");
 s=await second.snapshot();
 assert.equal((await second.appendReviewedEvent(event("c2","c","scope",[],{action:"revise",expected:"c1"}),s.revision)).status,"appended");
 s=await createResearchRegister(file).snapshot();
 assert.equal(s.gaps[0].status,"open");assert.equal(s.gaps[1].status,"open");
 assert.equal(s.projection.heads.find(h=>h.claim==="d").status,"stale");
 assert.equal(s.projection.outbox.at(-1).action,"review-withdrawal");
 assert.equal(s.events.length,3);assert.equal(s.sessions.length,2);
}));
test("no duplicate acquisition, no stale append and review failure is persisted",()=>fixture(async file=>{
 const a=createResearchRegister(file),b=createResearchRegister(file);
 await a.registerGap(gap);
 let calls=0;
 const result=await a.runGap("g","r1",{...input(),acquire:async()=>{
  calls++;
  assert.equal((await b.runGap("g","other",input())).status,"conflict");
  const s=await b.snapshot();
  assert.equal((await b.appendReviewedEvent(event("x1","x","other"),s.revision)).status,"appended");
  return {report:"true",evidenceRef:"ref:s",excerpt:"fixture"};
 }});
 assert.equal(calls,1);assert.equal(result.status,"open");
 assert.equal(result.gap.reason,"ledger-changed-research-required");
 assert.equal((await b.snapshot()).events.length,1);
 assert.equal((await b.runGap("g","r2",{...input(),review:async()=>({accepted:false})})).status,"review-required");
 assert.equal((await a.snapshot()).events.length,1);
 assert.equal((await a.runGap("g","r2",input())).status,"conflict");
 assert.equal((await a.runGap("g","r3",input())).status,"resolved");
 assert.equal((await a.snapshot()).events.length,2);
}));
test("interrupted run is explicitly reopened; late result cannot overwrite it",()=>fixture(async file=>{
 const a=createResearchRegister(file),b=createResearchRegister(file);await a.registerGap(gap);
 const result=await a.runGap("g","r1",{...input(),acquire:async()=>{
  const s=await b.snapshot();
  assert.equal((await b.reopenInterrupted("g","r1",s.revision)).status,"reopened");
  return {report:"true",evidenceRef:"ref:s",excerpt:"fixture"};
 }});
 assert.equal(result.status,"conflict");
 const s=await a.snapshot();assert.equal(s.gaps[0].status,"open");assert.equal(s.sessions[0].status,"interrupted");assert.equal(s.events.length,0);
}));
test("busy or corrupt storage fails closed",()=>fixture(async file=>{
 const a=createResearchRegister(file);
 await writeFile(file+".lock","existing lock");
 assert.equal((await a.registerGap(gap)).status,"busy");
 await rm(file+".lock");
 await writeFile(file,"not json");
 await assert.rejects(a.snapshot());
 await assert.rejects(a.registerGap(gap));
}));
