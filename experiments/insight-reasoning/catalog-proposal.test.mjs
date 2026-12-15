import test from "node:test";
import assert from "node:assert/strict";
import {prepareCatalog,checkProposal,proposeInsight} from "./catalog-proposal.mjs";
const sources=[{id:"A",url:"https://example.org/a",text:"Biblioteket åpner klokken ni på hverdager."},{id:"B",url:"https://example.org/b",text:"Skoleklassen ankommer klokken åtte på tirsdag."}];
const scope={population:"library_visit",setting:"test",outcome:"scheduled_time",period:"Tuesday",condition:"planned"};
const premises=sources.map(s=>({id:s.id,statement:s.text,strength:"observation",scope}));
const assessments=sources.map(s=>({premise_id:s.id,source_id:s.id,relation:"supports",quotes:[s.text],reason:"Eksakt utdrag.",scope,strength:"observation"}));
const steps=sources.map(s=>({id:s.id,kind:"premise",premise_id:s.id,source_ids:[s.id],scope,strength:"observation"}));
const input={question:"Hva må avklares før besøket?",sources,premises,assessments,steps};
const proposal={stance:"interpretation",basis_ids:["A","B"],claim:"Klassen må avklare adgang før ordinær åpningstid.",bridge:"Ankomsten er planlagt før åpningstid.",limitation:"En særavtale kan allerede finnes.",alternative:"Skolen kan endre ankomsttid.",next_check:"Kontakt biblioteket."};
test("proposal uses curated source catalog but remains semantically unverified",()=>{
 const r=checkProposal(input,proposal);assert.equal(r.status,"proposal");assert.equal(r.result.cross_source_basis,true);
 assert.equal(r.verification.semantic_conclusion,"not_verified");assert.equal(r.result.conclusion_verified,false);
});
test("fabricated basis, duplicate basis and disconnected source fail closed",()=>{
 assert.equal(checkProposal(input,{...proposal,basis_ids:["A","fake"]}).reason,"unavailable_basis");
 assert.equal(checkProposal(input,{...proposal,basis_ids:["A","A"]}).reason,"invalid_proposal");
 assert.equal(checkProposal(input,{...proposal,basis_ids:["A"]}).reason,"insufficient_cross_source_basis");
});
test("unknown or unsupported premise cannot be selected",()=>{
 const a={...input,assessments:assessments.slice(0,1)};
 assert.equal(prepareCatalog(a).unavailable[0].id,"B");
 assert.equal(checkProposal(a,proposal).reason,"unavailable_basis");
});
test("model cannot alter the evidence catalog or add a quantity",()=>{
 assert.equal(checkProposal(input,{...proposal,quantities:[{value:100}]}).reason,"invalid_proposal");
});
test("alternative explanation and explicit limitations are required",()=>{
 assert.equal(checkProposal(input,{...proposal,alternative:""}).reason,"invalid_proposal");
 assert.equal(checkProposal(input,{...proposal,limitation:""}).reason,"invalid_proposal");
});
test("negative findings are proposals, not automatic proof of absence",()=>{
 const r=checkProposal(input,{...proposal,stance:"insufficient",claim:"Utdragene avgjør ikke om det finnes en særavtale."});
 assert.equal(r.status,"proposal");assert.equal(r.stance,"insufficient");assert.equal(r.result.conclusion_verified,false);
});
test("single provider call receives validated catalog and never writes data",async()=>{
 const requests=[];
 const r=await proposeInsight({model:"test-model",input,client:{responses:{create:async req=>{requests.push(req);return {status:"completed",output_text:JSON.stringify(proposal)}}}}});
 assert.equal(r.status,"proposal");assert.equal(r.calls,1);assert.equal(requests.length,1);assert.equal(requests[0].store,false);
 const sent=JSON.parse(requests[0].input[1].content);assert.equal(sent.catalog.length,2);
 assert.equal(sent.catalog[0].status,"premise_supported");
});
test("insufficient evidence catalog prevents even a provider call",async()=>{
 const r=await proposeInsight({model:"test-model",input:{...input,assessments:assessments.slice(0,1)},client:{responses:{create:async()=>{throw Error("must not call")}}}});
 assert.equal(r.calls,0);assert.equal(r.reason,"insufficient_available_basis");
});
