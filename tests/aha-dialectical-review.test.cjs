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

test("same words but revised source kind invalidate review material",()=>{
  for(const mutate of [
    h=>h.src.source_type="article",
    h=>h.src.source_app="other_app"
  ]){
    const h=harness(),p=h.packet;
    assert.equal(p.incoming.source_type,h.src.source_type);
    assert.equal(p.incoming.source_app,h.src.source_app);
    mutate(h);
    // Text and IDs still match: provenance is the thing that changed.
    assert.equal(h.review.prepare(h.src.id,h.selection).packets[0].incoming.text,p.incoming.text);
    assert.throws(()=>h.review.review(h.src.id,h.selection,p,draft()),/Stale/);
  }
});
test("source anchor preserves the kind and origin app as declared",()=>{
  const h=harness(),d=h.review.review(h.src.id,h.selection,h.packet,draft());
  assert.equal(d.source_anchor.source_type,h.src.source_type);
  assert.equal(d.source_anchor.source_app,h.src.source_app);
  assert.equal(d.source_anchor.interpretation_verified,false);
  assert.equal(d.semantic_value_verified,false);
});

test("a newer confirmation of the same prior wording invalidates retained review",()=>{
  const h=harness();
  let version="2026-01-01T00:00:00Z";
  const priorText=h.rows[1].text;
  const memory={summarizeMemory:()=>({confirmedClaims:[{claimId:"claim-1",claimText:priorText,createdAt:version}]}),
    getLatestFeedbackForClaim:()=>({claimId:"claim-1",claimText:priorText,createdAt:version,response:"stemmer"})};
  const comparison=h.context.AHADialecticalComparison.create({sourceBridge:h.bridge,getMemory:()=>memory});
  const review=h.context.AHADialecticalReview.create({comparison});
  const selection={claim_ids:["claim-1"],corpus_ids:[]};
  const packet=review.prepare(h.src.id,selection).packets[0];
  assert.equal(packet.prior.feedback_version,version);
  assert.equal(review.review(h.src.id,selection,packet,draft()).status,"draft_for_human_review");
  version="2026-01-02T00:00:00Z";
  const next=review.prepare(h.src.id,selection).packets[0];
  assert.equal(next.prior.claim,packet.prior.claim);
  assert.equal(next.prior.feedback_version,version);
  assert.throws(()=>review.review(h.src.id,selection,packet,draft()),/Stale/);
  assert.equal(review.review(h.src.id,selection,next,draft()).prior_statement.feedback_version,version);
});

test("actual semantic document supplies literal claims without approving meaning",()=>{
  const h=harness();
  vm.runInContext(fs.readFileSync("js/ahaChatIngestRuntime.js","utf8"),h.context);
  h.src.text="Faste rammer styrker kreativ utforskning når virkemidlene er frie. En annen gruppe hadde lengre erfaring med klipping.";
  h.rows[0].text=h.src.text;
  const report=h.review.prepare(h.src.id,h.selection),packet=report.packets[0];
  const frame=packet.source_claim_context;
  assert.equal(frame.status,"literal_claim_inventory");
  assert.equal(frame.semantic_identity_verified,false);
  assert.equal(frame.source_text_hash,h.context.AHASemanticDocument.sha256Hex(h.src.text));
  assert.equal(frame.claims.length,2);
  for(const item of frame.claims){
    assert.equal(item.text,h.src.text.slice(item.start_utf16,item.end_utf16));
    assert.equal(item.interpretation_status,"not_interpreted");
  }
  const d=h.review.review(h.src.id,h.selection,packet,draft());
  assert.equal(d.source_anchor.claim_alignment,"within_single_literal_claim");
  assert.deepEqual(JSON.parse(JSON.stringify(d.source_anchor.literal_claim_ids)),[frame.claims[0].id]);
  assert.equal(d.semantic_value_verified,false);
  const across=h.review.review(h.src.id,h.selection,packet,{...draft(),incoming_quote:h.src.text});
  assert.equal(across.source_anchor.claim_alignment,"crosses_literal_claims");
  assert.equal(across.source_anchor.literal_claim_ids.length,2);
  assert.equal(h.context.AHASemanticDocument.getLastShadowSemanticDocument(),null,"do not overwrite the global chat shadow");
});

test("source context stays non-authoritative when a short statement has no structural claim",()=>{
  const h=harness();
  vm.runInContext(fs.readFileSync("js/ahaChatIngestRuntime.js","utf8"),h.context);
  h.src.text="Faste rammer styrker utforskning.";
  h.rows[0].text=h.src.text;
  const packet=h.review.prepare(h.src.id,h.selection).packets[0];
  assert.equal(packet.source_claim_context.status,"no_literal_claims");
  const d=h.review.review(h.src.id,h.selection,packet,{...draft(),incoming_quote:h.src.text});
  assert.equal(d.source_anchor.claim_alignment,"outside_literal_claim_inventory");
  assert.equal(d.truth_verified,false);
});

test("malformed structural data fails closed without turning into approval",()=>{
  const h=harness(),fake={buildShadowSemanticDocument:()=>({}),applyClaimsRelations:()=>({claims:[]}),
    validateSemanticDocument:()=>({ok:false})};
  const review=h.context.AHADialecticalReview.create({comparison:h.compare,getSemanticDocument:()=>fake});
  const packet=review.prepare(h.src.id,h.selection).packets[0];
  assert.equal(packet.source_claim_context.status,"structural_context_unavailable");
  const r=review.review(h.src.id,h.selection,packet,draft());
  assert.equal(r.source_anchor.claim_alignment,"structural_context_unavailable");
  assert.equal(r.semantic_value_verified,false);
});
