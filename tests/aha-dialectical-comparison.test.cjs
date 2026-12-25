const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function harness(){
  const store=new Map(),writes=[];
  const context={console,localStorage:{getItem:k=>store.get(k)||null,setItem(k,v){writes.push(k);store.set(k,v);},removeItem(k){writes.push(k);store.delete(k);}}};
  context.window=context;vm.createContext(context);
  for(const path of ["js/metaInsightsMemory.js","js/ahaPersonalRetrieval.js","js/ahaDialecticalSourceBridge.js","js/ahaDialecticalComparison.js"])vm.runInContext(fs.readFileSync(path,"utf8"),context);
  const incoming={id:"incoming",source_type:"note",source_app:"aha",content_type:"text",text:"Kreative begrensninger kan åpne nye virkemidler.",user_created:true,meta:{role:"user"}};
  const corpus=[{id:"current",sourceId:incoming.id,text:incoming.text,local_only:true,status:"approved",consent:{useForKnowledge:true}},
    {id:"prior",sourceId:"insight-1",sourceType:"insight",text:"Kreative begrensninger kan hemme utforskning.",local_only:true,status:"approved",consent:{useForKnowledge:true}},
    {id:"unapproved",sourceId:"insight-2",sourceType:"insight",text:"Kreative begrensninger kan påvirke uttrykk.",local_only:true,status:"raw",consent:{useForKnowledge:true}},
    {id:"repeat",sourceId:"insight-3",sourceType:"insight",text:incoming.text,local_only:true,status:"approved",consent:{useForKnowledge:true}}];
  const memory=context.AHAMetaInsightsMemory;
  memory.addFeedback({claimId:"confirmed",claimText:"Jeg utforsker kreative virkemidler.",response:"stemmer"});
  memory.addFeedback({claimId:"important",claimText:"Kreative virkemidler er viktige.",response:"viktig"});
  writes.length=0;
  const handlers=new Map(),target={addEventListener(n,f){handlers.set(n,f);},removeEventListener(n){handlers.delete(n);}};
  const getCorpus=()=>({loadCorpus:()=>corpus});
  const sourceBridge=context.AHADialecticalSourceBridge.create({target,getCorpus,getSources:()=>({loadSourceEvents:()=>[incoming]})});
  const comparison=context.AHADialecticalComparison.create({sourceBridge,getCorpus});
  sourceBridge.start([incoming.id]);
  handlers.get("aha:ingested")({detail:{sourceEvent:incoming,signal:{source_event_id:incoming.id}}});
  return {comparison,sourceBridge,incoming,corpus,memory,writes,handlers};
}
const selected={claim_ids:["confirmed","important"],corpus_ids:["prior","unapproved","repeat"]};
const json=x=>JSON.parse(JSON.stringify(x));
test("real local retrieval scorer ranks selected and approved prior insights",()=>{
  const h=harness(),r=h.comparison.prepareNext(selected);
  assert.equal(r.status,"material_for_review");
  assert.deepEqual(json(r.comparisons.map(x=>x.prior.record_id).sort()),["confirmed","prior"]);
  assert.equal(r.incoming.text,h.incoming.text);assert.equal(r.semantic_value_verified,false);
  assert.ok(r.comparisons.every(c=>c.retrieval_score>0&&!c.evidence_relation_verified));
  assert.equal(r.model_called,false);assert.deepEqual(h.writes,[]);
});
test("no implicit access to memory or unselected corpus",()=>{
  const h=harness();
  const r=h.comparison.prepareNext({claim_ids:[],corpus_ids:[]});
  assert.equal(r.status,"no_relevant_prior");assert.equal(r.incoming,null);assert.equal(r.comparisons.length,0);
});
test("reopening revalidates current source and prior approval",()=>{
  const h=harness();h.comparison.prepareNext(selected);
  h.corpus[1].consent.useForKnowledge=false;
  h.memory.addFeedback({claimId:"confirmed",claimText:"Jeg utforsker kreative virkemidler.",response:"utdatert"});
  // Force a strictly newer feedback date in the test, avoiding millisecond ties.
  const m=h.memory.loadMemory();m.feedback[0].createdAt=new Date(Date.now()+10000).toISOString();h.memory.saveMemory(m);
  h.writes.length=0;
  assert.equal(h.comparison.prepareCurrent("incoming",selected).status,"no_relevant_prior");
  h.corpus[0].consent.useForKnowledge=false;
  assert.equal(h.comparison.prepareCurrent("incoming",selected).status,"no_eligible_source");
  assert.deepEqual(h.writes,[]);
});
test("source-only invalidates already consumed source",()=>{
  const h=harness();h.comparison.prepareNext(selected);
  h.handlers.get("aha:source-only")({detail:{sourceEvent:h.incoming}});
  assert.equal(h.comparison.prepareCurrent("incoming",selected).status,"no_eligible_source");
});
test("selection validation occurs before consuming event",()=>{
  const h=harness();
  assert.throws(()=>h.comparison.prepareNext({claim_ids:["confirmed","confirmed"],corpus_ids:[]}),/Invalid prior selection/);
  assert.equal(h.sourceBridge.status().pending_count,1);
  h.sourceBridge.stop();assert.equal(h.comparison.prepareCurrent("incoming",selected).status,"no_eligible_source");
});

test("legacy corpus records with unstable synthesized dates preserve packet identity without writing",()=>{
  const h=harness(),original=h.comparison.prepareNext(selected);
  const first=original.comparisons.find(c=>c.prior.record_id==="prior");
  h.corpus[1].createdAt="2026-01-01T00:00:00Z";
  h.corpus[1].updatedAt="2026-01-01T00:01:00Z";
  const later=h.comparison.prepareCurrent("incoming",selected).comparisons.find(c=>c.prior.record_id==="prior");
  assert.deepEqual(json(first),json(later));
  h.corpus[1].text+=" Ny betingelse.";
  const edited=h.comparison.prepareCurrent("incoming",selected).comparisons.find(c=>c.prior.record_id==="prior");
  assert.notEqual(edited.prior.claim,first.prior.claim);
  assert.deepEqual(h.writes,[]);
});

test("confirmed statement packet retains the actual feedback version",()=>{
  const h=harness(),before=h.comparison.prepareNext(selected).comparisons.find(c=>c.prior.record_id==="confirmed");
  const original=h.memory.getLatestFeedbackForClaim(before.prior.claim);
  assert.equal(before.prior.feedback_version,original.createdAt);
  const m=h.memory.loadMemory();
  // Change exactly the confirmed record without changing its wording.
  const confirmed=m.feedback.find(f=>f.claimId==="confirmed");
  confirmed.createdAt=new Date(Date.now()+20000).toISOString();
  h.memory.saveMemory(m);
  const after=h.comparison.prepareCurrent("incoming",selected).comparisons.find(c=>c.prior.record_id==="confirmed");
  assert.equal(after.prior.claim,before.prior.claim);
  assert.notEqual(after.prior.feedback_version,before.prior.feedback_version);
});
