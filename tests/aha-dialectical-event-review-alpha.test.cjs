const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function harness(){
  const src={id:"event",source_type:"note",source_app:"aha",content_type:"text",text:"Ny lokal kunnskap.",user_created:true,meta:{role:"user"}};
  const approved={id:"incoming",sourceId:"event",text:src.text,local_only:true,status:"approved",consent:{useForKnowledge:true}};
  const prior={id:"prior",sourceId:"earlier",sourceType:"insight",text:"Tidligere lokal innsikt.",local_only:true,status:"approved",consent:{useForKnowledge:true}};
  const sources=[src],corpus=[approved,prior],handlers=new Map();
  let reads=0;
  const target={addEventListener(n,f){handlers.set(n,f)},removeEventListener(n){handlers.delete(n)}};
  const ctx={window:{}};vm.createContext(ctx);
  for(const f of ["ahaDialecticalSourceBridge","ahaDialecticalComparison","ahaDialecticalEventReviewAlpha"])vm.runInContext(fs.readFileSync("js/"+f+".js","utf8"),ctx);
  const adapter=ctx.window.AHADialecticalEventReviewAlpha.create({target,getSources:()=>({loadSourceEvents:()=>{reads++;return sources;}}),getCorpus:()=>({loadCorpus:()=>{reads++;return corpus;}}),getNotes:()=>null,getRetrieval:()=>({scoreItemAgainstQuery:()=>({score:1})})});
  const selection={claim_ids:[],corpus_ids:["prior"]};
  const start=()=>adapter.start(["event"],selection);
  const emit=(name="aha:ingested",s=src)=>handlers.get(name)?.({detail:{sourceEvent:s,signal:{source_event_id:s.id}}});
  return {adapter,src,approved,prior,sources,corpus,handlers,start,emit,reads:()=>reads};
}
test("disabled by default and no source reads on event delivery",()=>{
  const h=harness();h.emit();assert.equal(h.reads(),0);assert.equal(h.adapter.readNext(),null);
  h.start();const before=h.reads();h.emit();assert.equal(h.reads(),before);
  const r=h.adapter.readNext();assert.equal(r.status,"awaiting_local_review");assert.equal(r.prior_count,1);
  assert.equal(r.questions.length,1);assert.equal(r.model_called,false);assert.equal(r.canonical_write,false);
  assert.ok(!JSON.stringify(r).includes(h.src.text));assert.ok(!JSON.stringify(r).includes(h.prior.text));
});
test("approval revoked before consuming event",()=>{
  const h=harness();h.start();h.emit();h.approved.consent.useForKnowledge=false;
  assert.equal(h.adapter.readNext(),null);
});
test("source changes invalidate current receipt",()=>{
  const h=harness();h.start();h.emit();assert.ok(h.adapter.readNext());
  h.src.text+=" Endret.";h.approved.text=h.src.text;
  assert.equal(h.adapter.current(),null);
});
test("prior changes revoke the entire session",()=>{
  const h=harness();h.start();h.emit();assert.ok(h.adapter.readNext());
  h.prior.text+=" Endret.";assert.equal(h.adapter.current(),null);
  assert.equal(h.adapter.status().enabled,false);assert.equal(h.handlers.size,0);
});
test("source-only revokes a displayed receipt",()=>{
  const h=harness();h.start();h.emit();assert.ok(h.adapter.readNext());
  h.emit("aha:source-only");assert.equal(h.adapter.current(),null);
});
test("assistant and unselected events are excluded",()=>{
  const h=harness();h.start();h.src.meta.role="assistant";h.emit();assert.equal(h.adapter.readNext(),null);
  h.src.meta.role="user";h.emit("aha:ingested",{...h.src,id:"other"});assert.equal(h.adapter.readNext(),null);
});
test("stop clears all session state",()=>{
  const h=harness();h.start();h.emit();assert.ok(h.adapter.readNext());h.adapter.stop();
  assert.equal(h.adapter.current(),null);assert.equal(h.adapter.status().enabled,false);assert.equal(h.handlers.size,0);
});
test("explicit historical selection uses original approval checks",()=>{
  const h=harness();h.start();assert.equal(h.adapter.queueApproved("event"),false);
  h.src.meta.semantic_insight_eligible=true;assert.equal(h.adapter.queueApproved("event"),true);
  assert.ok(h.adapter.readNext());assert.equal(h.adapter.readNext(),null);
  h.adapter.dismiss();assert.equal(h.adapter.current(),null);
});
