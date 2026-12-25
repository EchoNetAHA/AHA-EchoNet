const test=require("node:test"),assert=require("node:assert/strict");
const pilot=()=>import("../server/ahaDialecticalModelPilotV1.js");
const good={relation:"new_condition",reason:"Kamerareglene begrenser ikke alle virkemidler.",
 incoming_quote:"Gruppen prøvde flere uvanlige lydløsninger enn gruppe A.",
 contribution:"Begrenset handlingsrom i ett virkemiddel kan sameksistere med utforskning i et annet.",
 preserved:"Kamerareglene kan begrense kameravalg.",changed:"Skiller kameravalg fra lyd og klipping.",
 alternative:"Erfaring med lydarbeid kan forklare forskjellen.",open_question:"Hva skjer med utforskningen når erfaring holdes lik?",
 uncertainty:"Fiktive observasjoner viser ikke en kausal effekt."};
function fake(response){let calls=[];return {calls,client:{responses:{create:async req=>{calls.push(req);return response;}}}};}
test("explicit opt-in; no call by default",async()=>{
 const {runSyntheticDialecticalPilot:run}=await pilot(),f=fake({});
 await assert.rejects(run({client:f.client,model:"demo"}),/opt-in/);
 assert.equal(f.calls.length,0);
});
test("single bounded model request through actual source and review modules",async()=>{
 const {runSyntheticDialecticalPilot:run}=await pilot(),f=fake({status:"completed",output_parsed:good});
 const r=await run({client:f.client,model:"demo",allowPaidSynthetic:true});
 assert.equal(r.status,"structurally_validated");assert.equal(f.calls.length,1);
 const req=f.calls[0];assert.equal(req.store,false);assert.equal(req.max_output_tokens,1600);
 assert.equal(req.text.format.strict,true);
 assert.deepEqual(Object.keys(JSON.parse(req.input[1].content)).sort(),["new_source","previous_statement"]);
 assert.match(req.input[1].content,/fiktivt filmverksted/);
 assert.equal(r.draft.author,"supplied_model");assert.equal(r.draft.model_called,true);
 assert.equal(r.draft.source_anchor.quote,good.incoming_quote);assert.equal(r.draft.semantic_value_verified,false);
 assert.equal(r.canonical_write,false);assert.equal(r.persistent_write,false);
});
test("unsupported quotes and repeated content are rejected without retries",async()=>{
 const {runSyntheticDialecticalPilot:run}=await pilot();
 for(const bad of [{...good,incoming_quote:"Dette finnes ikke i teksten."},
   {...good,contribution:"Faste kameraregler kan begrense kreativ utforskning i et filmverksted."}]){
   const f=fake({status:"completed",output_parsed:bad});
   const r=await run({client:f.client,model:"demo",allowPaidSynthetic:true});
   assert.equal(r.status,"rejected_model_output");assert.equal(f.calls.length,1);assert.equal(r.draft,undefined);
 }
});
test("valid abstention creates no insight",async()=>{
 const {runSyntheticDialecticalPilot:run}=await pilot(),f=fake({status:"completed",output_parsed:{
 relation:"insufficient_evidence",reason:"Ikke tilstrekkelig grunnlag.",uncertainty:"Uklart.",incoming_quote:null,
 contribution:null,preserved:null,changed:null,alternative:null,open_question:null}});
 const r=await run({client:f.client,model:"demo",allowPaidSynthetic:true});
 assert.equal(r.status,"structurally_validated");assert.equal(r.draft.status,"suppressed_by_reviewer");
 assert.equal(r.draft.contribution,undefined);
});
test("incomplete response and provider failure are distinct and never expose raw output",async()=>{
 const {runSyntheticDialecticalPilot:run}=await pilot(),f=fake({status:"incomplete",output_text:"private raw"});
 const r=await run({client:f.client,model:"demo",allowPaidSynthetic:true});
 assert.equal(r.status,"incomplete_response");assert.ok(!JSON.stringify(r).includes("private raw"));
 let calls=0;const e=await run({client:{responses:{create:async()=>{calls++;throw Error("private secret");}}},model:"demo",allowPaidSynthetic:true});
 assert.equal(e.status,"provider_error");assert.equal(calls,1);assert.ok(!JSON.stringify(e).includes("private secret"));
});

test("model output may not use the optional explicit human source selector",async()=>{
 const {runSyntheticDialecticalPilot:run}=await pilot();
 // Construct even a correct source anchor from the known synthetic fixture.
 const a=fake({status:"completed",output_parsed:good});
 const valid=await run({client:a.client,model:"demo",allowPaidSynthetic:true});
 const {source_anchor:anchor}=valid.draft;
 assert.equal(anchor.claim_alignment,"within_single_literal_claim");
 const b=fake({status:"completed",output_parsed:{...good,incoming_anchor:{
   claim_id:anchor.literal_claim_ids[0],source_text_hash:anchor.source_text_hash,
   start_utf16:anchor.start_utf16,end_utf16:anchor.end_utf16}}});
 const result=await run({client:b.client,model:"demo",allowPaidSynthetic:true});
 assert.equal(result.status,"rejected_model_output");assert.equal(b.calls.length,1);
});
