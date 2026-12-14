import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {detectResearchGaps,stageResearchGaps} from "../server/ahaResearchGapDetector.js";
import {createResearchRegister} from "../server/ahaResearchRegister.js";
async function exercise(make,check){
 const {detect,stage}=make((c,s)=>"gap:"+c+":"+s);
 const rule=(kind,observed,extra={})=>({id:kind,kind,policyRef:"policy:"+kind,observed:observed===null?null:{snapshotRef:"snapshot",...observed},...extra});
 const item=(claim,rules,extra={})=>({claim,scope:"scope",question:"Review "+claim,products:["History Go","Atlas"],rules,...extra});
 const asOf="2026-12-14";
 const items=[
 item("a",[rule("source-evidence",{verifiedRefs:["s1"],complete:true},{minimum:2}),rule("coverage",{present:["intro"],complete:true},{required:["intro","definition"]}),rule("question",{state:"unanswered"})]),
 item("b",[rule("cross-domain-link",{present:[],complete:false},{required:["target"]}),rule("source-evidence",null,{minimum:1})]),
 item("c",[rule("consistency",{state:"conflicting",evidenceRefs:["a","b"]}),rule("freshness",{state:"not-reviewed"},{reviewDue:"2026-12-01"}),rule("insight-review",{state:"pending"})]),
 item("d",[rule("coverage",{present:["a","b"],complete:true},{required:["a"]}),rule("freshness",{state:"reviewed",reviewedOn:"2026-12-02"},{reviewDue:"2026-12-01"})])];
 const scan=detect(items,asOf);
 check(scan.counts.gaps,2,"two claim gaps");
 check(scan.counts.unknownItems,1,"unknown remains separate");
 check(scan.counts.satisfiedItems,1,"complete item");
 check(scan.gaps[0].reasons.length,3,"aggregate by claim");
 check(scan.gaps[1].reasons.length,3,"aggregate review gaps");
 check(scan.findings[1].status,"unknown","incomplete inventory not gap");
 check(scan.gaps[0].reasons[1].missing.join(","),"definition","exact missing coverage");
 const before=JSON.stringify(items);detect(items,asOf);check(JSON.stringify(items),before,"no mutation");
 check(detect(items,"2026-02-30"),null,"invalid date");
 check(detect([...items,items[0]],asOf),null,"duplicate identity");
 check(detect([item("x",[rule("consistency",{state:"conflicting",evidenceRefs:["a"]})])],asOf),null,"conflict needs two references");
 check(detect([item("x",[rule("freshness",{state:"reviewed",reviewedOn:"2027-01-01"},{reviewDue:"2026-12-01"})])],asOf),null,"future review");
 check(detect([item("x",[rule("source-evidence",{verifiedRefs:["a","a"],complete:true},{minimum:2})])],asOf),null,"duplicate refs");
 const calls=[],register={registerGap:async g=>{calls.push(g);return {status:"registered"};}};
 let out=await stage(register,items,asOf);
 check(calls.length,0,"no automatic registration");
 check(out.pending.length,2,"pending approval");
 check(await stage(register,items,asOf,["bogus"]),null,"approval cannot invent gap");
 out=await stage(register,items,asOf,[scan.gaps[0].id]);
 check(calls.length,1,"approved only");
 check(calls[0].products.join(","),"Atlas,History Go","stable products");
 check(out.pending.length,1,"unapproved retained");
 check(calls[0].id,detect([item("a",[rule("question",{state:"partial"})])],asOf).gaps[0].id,"stable claim identity");
 for(const complete of [true,false])for(let mask=0;mask<16;mask++)for(let min=1;min<=4;min++){
  const ids=["a","b","c","d"],present=ids.filter((_,i)=>mask&(1<<i));
  const x=detect([item("x",[rule("source-evidence",{verifiedRefs:present,complete},{minimum:min}),rule("coverage",{present,complete},{required:ids.slice(0,min)})])],asOf);
  const want=present.length>=min?"satisfied":complete?"gap":"unknown";
  const wantCoverage=ids.slice(0,min).every(v=>present.includes(v))?"satisfied":complete?"gap":"unknown";
  check(x.findings[0].checks[0].status,want,"source oracle");
  check(x.findings[0].checks[1].status,wantCoverage,"coverage oracle");
  check(x.gaps.length,Number(want==="gap"||wantCoverage==="gap"),"registration oracle");
 }
}
test("explicit quality rules distinguish confirmed gaps from unknown inventory",async()=>exercise(()=>({detect:detectResearchGaps,stage:stageResearchGaps}),(a,b,l)=>assert.equal(a,b,l)));
test("approved detection registers one durable research gap per claim and scope",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"aha-gap-"));try{
 const file=join(dir,"register.json"),register=createResearchRegister(file);
 const items=[{claim:"c",scope:"s",question:"Review c",products:["Atlas"],rules:[{id:"q",kind:"question",policyRef:"policy",observed:{snapshotRef:"snapshot",state:"unanswered"}}]}];
 const scan=detectResearchGaps(items,"2026-12-14");
 assert.equal((await stageResearchGaps(register,items,"2026-12-14")).pending.length,1);
 assert.equal((await register.snapshot()).gaps.length,0);
 assert.equal((await stageResearchGaps(register,items,"2026-12-14",[scan.gaps[0].id])).results[0].status,"registered");
 assert.equal((await stageResearchGaps(register,items,"2026-12-14",[scan.gaps[0].id])).results[0].status,"existing");
 assert.equal((await createResearchRegister(file).snapshot()).gaps.length,1);
 }finally{await rm(dir,{recursive:true,force:true});}
});
