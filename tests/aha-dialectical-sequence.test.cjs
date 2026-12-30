"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const load=()=>import("../server/ahaDialecticalModelPilotV1.js");
const make=text=>({relation:"new_condition",reason:"Nye opplysninger om forståelighet.",uncertainty:"Ulik erfaring kan bidra.",
 incoming_quote:text,contribution:"Felles merkeregler kan gjøre kostymer lettere å finne, men forkortelsene må være forståelige for gjester.",
 preserved:"Felles format kan støtte orientering.",changed:"Formatet alene er ikke tilstrekkelig.",
 alternative:"Erfaring med lageret kan påvirke resultatet.",open_question:"Hvilke begreper forstår gjestene?"});
const abstain={relation:"insufficient_evidence",reason:"Ingen relevant resultatmåling.",uncertainty:"Virkningen er ukjent.",
 incoming_quote:null,contribution:null,preserved:null,changed:null,alternative:null,open_question:null};
test("carry model contribution through abstention without authored replacement",async()=>{
 const {runLocalSyntheticDialecticalSequence:run}=await load(),calls=[];
 const client={responses:{create:async req=>{
   const data=JSON.parse(req.input[1].content);calls.push(data);
   assert.deepEqual(Object.keys(data).sort(),["new_source","previous_statement"]);assert.equal(req.store,false);
   const d=calls.length===2?abstain:make(data.new_source);
   if(calls.length===3){d.contribution="Forståelig merking kan hjelpe kostymsøk, men et register kan være nødvendig ved tidligere forestillinger.";d.open_question="Når trengs et forestillingsregister?";}
   return {status:"completed",output_parsed:d};
 }}};
 const r=await run({client,model:"mock",allowLocalSynthetic:true,maxCalls:3});
 assert.equal(r.structurally_valid,3,JSON.stringify(r.rows.map(row=>({id:row.id,status:row.status,transition:row.transition}))));assert.equal(r.author_agreement,3);
 assert.equal(calls.length,3);assert.equal(calls[1].previous_statement,r.rows[0].draft.contribution);
 assert.equal(calls[2].previous_statement,calls[1].previous_statement);assert.equal(r.rows[1].transition,"retain");
 assert.equal(r.semantic_value_verified,false);assert.equal(r.canonical_write,false);
});
test("invalid response stops sequence",async()=>{
 const {runLocalSyntheticDialecticalSequence:run}=await load();let calls=0;
 const client={responses:{create:async()=>{calls++;return {status:"completed",output_text:"invalid"};}}};
 const r=await run({client,model:"mock",allowLocalSynthetic:true,maxCalls:3});
 assert.equal(calls,1);assert.equal(r.rows[0].status,"rejected_model_output");assert.equal(r.rows[1].status,"chain_deferred");assert.equal(r.rows[2].status,"chain_deferred");
});
test("explicit local opt-in and fixed budget",async()=>{
 const {runLocalSyntheticDialecticalSequence:run}=await load();
 const client={responses:{create:async()=>{throw Error("unexpected");}}};
 await assert.rejects(run({client,model:"mock",maxCalls:3}),/Explicit/);
 await assert.rejects(run({client,model:"mock",allowLocalSynthetic:true,maxCalls:4}),/Explicit/);
});

test("a structurally accepted but lexically disconnected hypothesis stops at retrieval, not at inference",async()=>{
 const {runLocalSyntheticDialecticalSequence:run}=await load();
 const calls=[];
 const client={responses:{create:async req=>{
   const data=JSON.parse(req.input[1].content);calls.push(data);
   return {status:"completed",output_parsed:{...make(data.new_source),
      contribution:"Søvnmangel svekker konsentrasjon under lange arbeidsøkter."}};
 }}};
 const r=await run({client,model:"mock",allowLocalSynthetic:true,maxCalls:3});
 assert.equal(r.structurally_valid,1);
 assert.equal(r.rows[0].transition,"provisional_revision");
 assert.equal(r.rows[1].status,"not_retrieved");
 assert.equal(r.rows[1].transition,"stop_not_retrieved");
 assert.equal(r.not_retrieved,1);assert.equal(r.invalid_or_failed,0);assert.equal(r.chain_deferred,1);
 assert.equal(r.rows[1].model_request_attempted,false);
 assert.equal(r.rows[1].previous_statement,"Søvnmangel svekker konsentrasjon under lange arbeidsøkter.");
 assert.equal(r.rows[2].status,"chain_deferred");
 assert.equal(r.rows[2].model_request_attempted,false);
 assert.equal(calls.length,1);
 assert.equal(r.semantic_value_verified,false);
});

test("fixed lineage anchor can continue an English model hypothesis against Norwegian sources",async()=>{
 const {runLocalSyntheticDialecticalSequence:run}=await load();
 const calls=[];
 const english="The new source demonstrates that standardization can introduce new challenges, contradicting the original assertion about ease of finding.";
 const client={responses:{create:async req=>{
   const data=JSON.parse(req.input[1].content);calls.push(data);
   const output=calls.length===2?abstain:{...make(data.new_source),contribution:calls.length===1?english:
      "Felles merking kan hjelpe gjester, men registreringskategorier og tilgang til register kan også være avgjørende."};
   return {status:"completed",output_parsed:output};
 }}};
 const r=await run({client,model:"mock",allowLocalSynthetic:true,maxCalls:3,retrievalMode:"lineage_anchor"});
 assert.equal(r.structurally_valid,3,JSON.stringify(r.rows.map(x=>({id:x.id,status:x.status,retrieval_basis:x.retrieval_basis}))));
 assert.equal(r.anchor_fallbacks,2);
 assert.equal(r.rows[0].retrieval_basis,"current_hypothesis");
 assert.equal(r.rows[1].retrieval_basis,"original_lineage_anchor");
 assert.equal(r.rows[2].retrieval_basis,"original_lineage_anchor");
 assert.equal(calls[1].previous_statement,english);
 assert.equal(calls[2].previous_statement,english);
 assert.equal(r.rows[1].transition,"retain");
 assert.equal(r.semantic_retrieval_verified,false);
 assert.equal(r.semantic_value_verified,false);
 assert.equal(r.canonical_write,false);
});
test("synthetic anchor is explicit and does not permit an invented source quote",async()=>{
 const {runLocalSyntheticDialecticalSequence:run}=await load();
 let calls=0;
 const client={responses:{create:async req=>{
   calls++;
   const data=JSON.parse(req.input[1].content);
   return {status:"completed",output_parsed:{...make(data.new_source),
     contribution:"Standardization may produce new barriers.",
     ...(calls===2?{incoming_quote:"This fabricated sentence is not in the source."}:{})}};
 }}};
 const opts={client,model:"mock",allowLocalSynthetic:true,maxCalls:3};
 await assert.rejects(run({...opts,retrievalMode:"arbitrary"}),/Unknown synthetic/);
 assert.equal(calls,0);
 const r=await run({...opts,retrievalMode:"lineage_anchor"});
 assert.equal(calls,2);
 assert.equal(r.rows[1].retrieval_basis,"original_lineage_anchor");
 assert.equal(r.rows[1].status,"rejected_model_output");
 assert.equal(r.rows[2].status,"chain_deferred");
 assert.equal(r.invalid_or_failed,1);
});
