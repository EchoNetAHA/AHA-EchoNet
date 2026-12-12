const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function harness(){
  const context={console};context.window=context;vm.createContext(context);
  for(const path of ["js/ahaInsightRelationClassifierV2.js","js/ahaPersonalRetrieval.js","js/ahaDialecticalSourceBridge.js","js/ahaDialecticalComparison.js","js/ahaDialecticalReview.js"])
    vm.runInContext(fs.readFileSync(path,"utf8"),context);
  const src={id:"new-source",source_type:"note",source_app:"aha",content_type:"text",
    text:"Faste rammer styrker kreativ utforskning når virkemidlene er frie.",user_created:true,meta:{role:"user"}};
  const rows=[{id:"new-corpus",sourceId:src.id,text:src.text,status:"approved",local_only:true,consent:{useForKnowledge:true}},
    {id:"old",sourceId:"old-insight",sourceType:"insight",text:"Faste rammer svekker kreativ utforskning når virkemidlene er frie.",status:"approved",local_only:true,consent:{useForKnowledge:true}}];
  const handlers=new Map(),target={addEventListener(n,f){handlers.set(n,f);},removeEventListener(n){handlers.delete(n);}};
  const getCorpus=()=>({loadCorpus:()=>rows});
  const bridge=context.AHADialecticalSourceBridge.create({target,getCorpus,getSources:()=>({loadSourceEvents:()=>[src]})});
  bridge.start([src.id]);handlers.get("aha:ingested")({detail:{sourceEvent:src,signal:{source_event_id:src.id}}});
  const compare=context.AHADialecticalComparison.create({sourceBridge:bridge,getCorpus});
  const selection={claim_ids:[],corpus_ids:["old"]};compare.prepareNext(selection);
  const review=context.AHADialecticalReview.create({comparison:compare});
  const packet=review.prepare(src.id,selection).packets[0];
  return {src,rows,selection,packet,review,bridge,context,compare};
}
function draft(){return {relation:"unresolved_tension",reason:"Ulike utfall under tilsynelatende like rammer.",
  incoming_quote:"Faste rammer styrker kreativ utforskning",contribution:"Rammene kan ha forskjellige virkninger avhengig av hvilke valg som er åpne.",
  preserved:"Handlingsrommet kan påvirke utforskning.",changed:"Retningen er ikke avklart.",
  alternative:"Gruppene kan ha ulik erfaring.",open_question:"Hva skiller gruppenes handlingsrom?",uncertainty:"Kildene er ikke tilstrekkelige til å avgjøre årsak."};}
test("uses actual V2 classifier but does not establish a contradiction",()=>{
  const h=harness(),p=h.packet;assert.ok(p);
  assert.equal(p.signals.direction_conflict,true);assert.equal(p.signals.conflict_verified,false);
  assert.equal(p.signals.equivalence_verified,false);assert.equal(p.prior.evidence_kind,"previous_statement_not_original_evidence");
});
test("explicit contribution is a source-bound unverified draft",()=>{
  const h=harness(),d=h.review.review(h.src.id,h.selection,h.packet,draft());
  assert.equal(d.status,"draft_for_human_review");assert.equal(d.source_anchor.start_utf16,0);
  assert.equal(d.source_anchor.interpretation_verified,false);assert.equal(d.semantic_value_verified,false);
  assert.equal(d.revision_allowed,false);assert.equal(d.model_called,false);assert.equal(d.canonical_write,false);
});
test("rejected connection does not generate a contribution",()=>{
  const h=harness(),d={relation:"unrelated",reason:"No common mechanism.",uncertainty:"Limited context.",incoming_quote:null,contribution:null,preserved:null,changed:null,alternative:null,open_question:null};
  assert.equal(h.review.review(h.src.id,h.selection,h.packet,d).status,"suppressed_by_reviewer");
  assert.throws(()=>h.review.review(h.src.id,h.selection,h.packet,{...d,contribution:"Not allowed"}),/cannot generate/);
});
test("reject fabricated source quotes and mere repetition",()=>{
  const h=harness();
  assert.throws(()=>h.review.review(h.src.id,h.selection,h.packet,{...draft(),incoming_quote:"Dette står ikke i kilden."}),/source quote/);
  assert.throws(()=>h.review.review(h.src.id,h.selection,h.packet,{...draft(),contribution:h.packet.prior.claim}),/repeats/);
});
test("source or prior change invalidates a displayed packet",()=>{
  for(const mutate of [h=>h.rows[0].consent.useForKnowledge=false,h=>h.rows[1].status="raw",h=>h.rows[1].text+=" Ny betingelse."]){
    const h=harness();mutate(h);
    assert.throws(()=>h.review.review(h.src.id,h.selection,h.packet,draft()),/Stale/);
  }
});
test("missing classifier fails closed and never produces a draft",()=>{
  const h=harness();
  const r=h.context.AHADialecticalReview.create({comparison:h.compare,getClassifier:()=>null});
  assert.equal(r.prepare(h.src.id,h.selection).status,"relation_classifier_unavailable");
  assert.throws(()=>r.review(h.src.id,h.selection,h.packet,draft()),/Stale/);
});
