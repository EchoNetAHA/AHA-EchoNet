const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync("js/ahaDialecticalSourceBridge.js","utf8");
function harness(){
  const src={id:"src-1",source_type:"note",source_app:"aha",content_type:"text",text:"Ny tanke i notatet.",user_created:true,meta:{role:"user"}};
  const approved={id:"corpus-1",sourceId:src.id,text:src.text,local_only:true,status:"approved",consent:{useForKnowledge:true}};
  let reads=0;const handlers=new Map();
  const target={addEventListener(n,f){handlers.set(n,f);},removeEventListener(n){handlers.delete(n);}};
  const context={window:{}};vm.createContext(context);vm.runInContext(code,context);
  const sources=[src],corpus=[approved];
  const bridge=context.window.AHADialecticalSourceBridge.create({target,getSources:()=>({loadSourceEvents:()=>{reads++;return sources;}}),getCorpus:()=>({loadCorpus:()=>{reads++;return corpus;}})});
  function emit(n="aha:ingested",s=src){handlers.get(n)?.({detail:{sourceEvent:s,signal:{source_event_id:s.id}}});}
  return {bridge,src,approved,sources,corpus,emit,handlers,reads:()=>reads};
}
test("disabled by default; events do not read or copy source content",()=>{
  const h=harness();h.emit();assert.equal(h.bridge.status().enabled,false);assert.equal(h.handlers.size,0);assert.equal(h.reads(),0);
  h.bridge.start(["src-1"]);h.emit();assert.equal(h.bridge.status().pending_count,1);assert.equal(h.reads(),0);
  assert.equal(h.bridge.readNext().source_text,h.src.text);
  h.emit();assert.equal(h.bridge.status().pending_count,0);
});
test("requires exact approved and locally permitted source at consumption",()=>{
  for(const mutate of [h=>h.approved.status="raw",h=>h.approved.consent.useForKnowledge=false,
    h=>h.approved.text="stale",h=>h.approved.deletedAt="today",h=>h.corpus.push({...h.approved}),
    h=>h.sources.push({...h.src})]){
    const h=harness();h.bridge.start(["src-1"]);h.emit();mutate(h);
    assert.equal(h.bridge.readNext(),null);assert.equal(h.bridge.status().completed_count,0);
  }
});
test("source-only and assistant material never enter the consumer",()=>{
  const h=harness();h.bridge.start(["src-1"]);h.emit("aha:source-only");
  assert.equal(h.bridge.readNext(),null);
  h.emit();h.emit("aha:source-only");assert.equal(h.bridge.readNext(),null);
  h.src.meta.role="assistant";h.emit();assert.equal(h.bridge.readNext(),null);
  h.src.meta.role="user";h.src.meta.skip_insight=true;h.emit();assert.equal(h.bridge.readNext(),null);
});
test("only explicitly selected IDs; stopping clears queue and listeners",()=>{
  const h=harness();h.bridge.start(["different"]);h.emit();assert.equal(h.bridge.readNext(),null);
  h.bridge.start(["src-1"]);h.emit();h.bridge.stop();assert.equal(h.handlers.size,0);assert.equal(h.bridge.readNext(),null);
  assert.equal(h.bridge.status().pending_count,0);assert.equal(h.bridge.status().persistent_write,false);
});
