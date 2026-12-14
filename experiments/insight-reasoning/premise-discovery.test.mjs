import test from "node:test";
import assert from "node:assert/strict";
import {emptyWorkRegister,beginWork} from "./tankekraft-work-register.mjs";
import {extractPremiseCandidates,proposePremiseMappings} from "./premise-discovery.mjs";
import {prepareInvestigationCatalog} from "./investigation-catalog.mjs";
const documents=[{id:"a",text:"Biblioteket åpner klokken ni på hverdager. En gammel bygning står ved havnen."},{id:"b",text:"Skoleklassen ankommer biblioteket klokken åtte på tirsdag. Det regner i dag."}].map(d=>({...d,revision:"1",url:"https://example.org/"+d.id,approved_for_local_analysis:true,public_research_approved:true}));
const refs=documents.map(({id,revision,url})=>({id,revision,url}));
const task_id=JSON.stringify(["association_v1",...refs.map(r=>[r.id,r.revision,r.url])]);
const state=emptyWorkRegister();state.associations.rows.push({id:task_id,refs,state:"pending",score:.5,created_at:1,updated_at:1});
const opened=beginWork({state,id:task_id,documents,graph:{nodes:[],edges:[]},now:2});
const ctx={state:opened.state,task_id,documents,opened_sources:opened.handoff.sources,question:"Når åpner biblioteket for skoleklassen?"};
const scope={population:null,setting:"bibliotek",outcome:"adgang",period:null,condition:null};
test("exact ranked source sentences from both sources retain offsets and never approve themselves",()=>{
 const r=extractPremiseCandidates({...ctx,limit:1});
 assert.equal(r.candidates.length,2);
 assert.ok(r.candidates.every(c=>c.quote.includes("biblioteket")||c.quote.includes("Biblioteket")));
 for(const c of r.candidates){const s=ctx.opened_sources.find(s=>s.id===c.source_id);assert.equal(s.text.slice(c.offset,c.offset+c.quote.length),c.quote);assert.equal(c.confirmed,false);}
 assert.equal(r.model_calls,0);
});
test("stale sources block extraction before processing",()=>{
 assert.equal(extractPremiseCandidates({...ctx,documents:[documents[0],{...documents[1],revision:"2"}]}).reason,"stale_or_unavailable_source");
});
test("model adapter refuses without explicit public research approval",async()=>{
 const client={responses:{create:()=>{throw Error("must not call");}}};
 assert.equal((await proposePremiseMappings({...ctx,client,model:"test"})).model_calls,0);
 assert.equal((await proposePremiseMappings({...ctx,client,model:"test",publicResearchOptIn:true,documents:[documents[0],{...documents[1],public_research_approved:false}]})).reason,"public_research_opt_in_required");
});
test("one structured model call produces only unreviewed mappings with original quotes",async()=>{
 let calls=0;
 const client={responses:{create:async r=>{
  calls++;assert.equal(r.store,false);assert.equal(r.text.format.name,"aha_premise_candidates");
  const e=JSON.parse(r.input[1].content).excerpts;
  return {status:"completed",output_text:JSON.stringify({candidates:[e[0],e.find(x=>x.source_id==="B")].map(x=>({excerpt_id:x.id,statement:x.quote,reason:"Eksplisitt tekst.",strength:"observation",scope}))})};
 }}};
 const r=await proposePremiseMappings({...ctx,client,model:"test",publicResearchOptIn:true});
 assert.equal(calls,1);assert.equal(r.status,"unreviewed_mappings");assert.equal(r.curation.length,2);assert.ok(r.curation.every(x=>x.confirmed===false&&x.scope.period===null));
 assert.equal(prepareInvestigationCatalog({...ctx,curation:r.curation}).reason,"unconfirmed_or_unanchored_premise");
});
test("invented excerpt identifiers are blocked",async()=>{
 const client={responses:{create:async()=>({output_text:JSON.stringify({candidates:[{excerpt_id:"invented",statement:"Fiktivt",reason:"Fiktivt",strength:"observation",scope}]})})}};
 assert.equal((await proposePremiseMappings({...ctx,client,model:"test",publicResearchOptIn:true})).reason,"invalid_premise_mapping");
});
