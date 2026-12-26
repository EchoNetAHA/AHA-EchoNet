// Synthetic integration only. No real users, server, database, API or production proof protocol.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { Identity, Group, generateProof, verifyProof } from "@semaphore-protocol/core";

const members=Array.from({length:8},()=>new Identity());
const [a,b]=members;
let group=new Group(members.map(x=>x.commitment));
const scopes=new Map([["test-a",11001n],["test-b",11002n]]);
const rows=new Map();
const deployment="aha-synthetic-integration-v1";
// Fixed tuple of bounded test values only. Encoding and domain separation
// must be independently reviewed before any real implementation.
function message(c) {
  const digest=createHash("sha256").update(JSON.stringify([deployment,c.proposal,c.action,c.expected,c.operation])).digest("hex");
  return BigInt("0x"+digest.slice(0,62));
}
function valid(c) {
  return c && Object.keys(c).sort().join(",")==="action,expected,operation,proposal" &&
    scopes.has(c.proposal) && ["support","withdraw"].includes(c.action) &&
    Number.isSafeInteger(c.expected) && c.expected>=0 && c.expected<1000 &&
    typeof c.operation==="string" && /^op-[a-z0-9]{1,20}$/.test(c.operation);
}
const make=(proposal,action,expected,operation)=>({proposal,action,expected,operation});
const prove=(id,c)=>generateProof(id,group,message(c),scopes.get(c.proposal));
function snapshot(proposal,marker) {
  const row=rows.get(proposal)?.get(String(marker));
  return row?{active:row.active,revision:row.revision}:{active:false,revision:0};
}
function count(proposal) {return [...(rows.get(proposal)?.values()||[])].filter(r=>r.active).length;}
async function apply(c,proof) {
  if(!valid(c)||!proof)return "invalid";
  const approvedRoot=String(group.root);
  try {
    if(String(proof.merkleTreeRoot)!==approvedRoot ||
       String(proof.scope)!==String(scopes.get(c.proposal)) ||
       String(proof.message)!==String(message(c)) ||
       !(await verifyProof(proof))) return "invalid";
  }catch{return "invalid";}
  // Reject root change during asynchronous proof verification.
  if(String(group.root)!==approvedRoot)return "invalid";
  // All remaining operations synchronous in this process. Not a distributed transaction.
  const marker=String(proof.nullifier);
  let proposalRows=rows.get(c.proposal);
  if(!proposalRows){proposalRows=new Map();rows.set(c.proposal,proposalRows);}
  const row=proposalRows.get(marker)||{active:false,revision:0,operations:new Map()};
  const fingerprint=String(message(c));
  if(row.operations.has(c.operation))return row.operations.get(c.operation)===fingerprint?"retry":"conflict";
  if(row.revision!==c.expected)return "stale";
  row.active=c.action==="support";row.revision++;
  row.operations.set(c.operation,fingerprint);
  proposalRows.set(marker,row);
  return "applied";
}
let passed=0;
async function check(name,fn){await fn();passed++;console.log("PASS "+name);}
async function run(){
  const first=make("test-a","support",0,"op-first"), p1=await prove(a,first);
  const withdraw=make("test-a","withdraw",1,"op-withdraw"), pw=await prove(a,withdraw);
  await check("valid proof activates support once",async()=>{
    assert.equal(await apply(first,p1),"applied");assert.equal(count("test-a"),1);
  });
  await check("exact retry cannot double count",async()=>{
    assert.equal(await apply(first,p1),"retry");assert.equal(count("test-a"),1);
  });
  await check("action, revision, operation and proposal bound to proof",async()=>{
    for(const altered of [{...first,action:"withdraw"},{...first,expected:1},{...first,operation:"op-other"},{...first,proposal:"test-b"}])
      assert.equal(await apply(altered,p1),"invalid");
    assert.equal(count("test-a"),1);
  });
  await check("nullifier substitution rejected",async()=>{
    const pb=await prove(b,first);
    assert.equal(await apply(first,{...p1,nullifier:pb.nullifier}),"invalid");
  });
  await check("withdrawal uses same marker and changes state",async()=>{
    assert.equal(p1.nullifier,pw.nullifier);assert.equal(await apply(withdraw,pw),"applied");
    assert.deepEqual(snapshot("test-a",p1.nullifier),{active:false,revision:2});
  });
  await check("old valid support retry cannot reinstate withdrawn support",async()=>{
    assert.equal(await apply(first,p1),"retry");assert.equal(count("test-a"),0);
  });
  await check("fresh proof with stale revision rejected",async()=>{
    const c=make("test-a","support",0,"op-stale");assert.equal(await apply(c,await prove(a,c)),"stale");
  });
  await check("fresh authorized support may be given again",async()=>{
    const c=make("test-a","support",2,"op-again");assert.equal(await apply(c,await prove(a,c)),"applied");
    assert.equal(count("test-a"),1);
  });
  await check("different proposal independent and unlinkable by marker equality",async()=>{
    const c=make("test-b","support",0,"op-first"),p=await prove(a,c);
    assert.notEqual(p.nullifier,p1.nullifier);assert.equal(await apply(c,p),"applied");assert.equal(count("test-b"),1);
  });
  await check("competing same-revision proofs accept only one transition in this process",async()=>{
    const x=make("test-a","withdraw",3,"op-race1"), y=make("test-a","support",3,"op-race2");
    const px=await prove(a,x),py=await prove(a,y);
    const outcomes=await Promise.all([apply(x,px),apply(y,py)]);
    assert.deepEqual(outcomes.sort(),["applied","stale"]);assert.equal(snapshot("test-a",p1.nullifier).revision,4);
  });
  await check("approved group update retains proposal marker and rejects previous root",async()=>{
    const c=make("test-a","withdraw",4,"op-newroot"), old=await prove(a,c);
    group=new Group([...members.map(x=>x.commitment),new Identity().commitment]);
    assert.equal(await apply(c,old),"invalid");
    const current=await prove(a,c);assert.equal(current.nullifier,p1.nullifier);
    assert.equal(await apply(c,current),"applied");assert.equal(count("test-a"),0);
  });
  await check("malformed commands fail closed",async()=>{
    for(const c of [null,{...first,expected:-1},{...first,operation:""},{...first,account:"synthetic"}])
      assert.equal(await apply(c,p1),"invalid");
    assert.equal(count("test-b"),1);
  });
  assert.equal(passed,12);
  console.log("Synthetic proof-bound support integration: 12/12 checks passed");
}
try{await run();process.exit(0);}catch(e){console.error("Synthetic integration failed: "+(e?.name||"Error")+" "+(e?.message||""));process.exit(1);}
