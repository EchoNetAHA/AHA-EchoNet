import test from "node:test";
import assert from "node:assert/strict";
import {emptyWorkRegister,beginWork} from "./tankekraft-work-register.mjs";
import {prepareInvestigationCatalog,checkInvestigationDraft} from "./investigation-catalog.mjs";
const documents=[{id:"a",text:"Biblioteket åpner klokken ni på hverdager."},{id:"b",text:"Skoleklassen ankommer klokken åtte på tirsdag."}].map(d=>({...d,revision:"1",url:"https://example.org/"+d.id,approved_for_local_analysis:true}));
const refs=documents.map(({id,revision,url})=>({id,revision,url}));
const task_id=JSON.stringify(["association_v1",...refs.map(r=>[r.id,r.revision,r.url])]);
const state=emptyWorkRegister();state.associations.rows.push({id:task_id,refs,state:"pending",score:0.5,created_at:1,updated_at:1});
const scope={population:"skoleklasse",setting:"bibliotekbesøk",outcome:"adgang",period:"tirsdag",condition:"planlagt besøk"};
const opened=beginWork({state,id:task_id,documents,graph:{nodes:[],edges:[]},now:2});
const curation=opened.handoff.sources.map(s=>({source_id:s.id,statement:s.text,quote:s.text,reason:"Opplysningen er eksplisitt i utdraget.",scope,strength:"observation",confirmed:true}));
const ctx={state:opened.state,task_id,documents,opened_sources:opened.handoff.sources,question:"Hva må avklares før besøket?",curation};
const draft={stance:"interpretation",basis_ids:["premise_1","premise_2"],claim:"Klassen må avklare adgang før ordinær åpningstid.",bridge:"Ankomsten skjer før oppgitt åpningstid.",limitation:"Særavtale kan finnes.",alternative:"Ankomsttid kan endres.",next_check:"Kontakt biblioteket."};
test("actual task handoff produces an eligible two-source reasoning catalog",()=>{
 const r=prepareInvestigationCatalog(ctx);assert.equal(r.status,"ready_for_proposal");assert.equal(r.usable.length,2);assert.equal(r.model_calls,0);assert.equal(r.semantic_conclusion,"not_verified");
});
test("manual draft uses the existing reasoning contract without approving a new insight",()=>{
 const r=checkInvestigationDraft({...ctx,proposal:draft});assert.equal(r.status,"proposal");assert.equal(r.result.conclusion_verified,false);assert.equal(r.canonical_write,false);
});
test("unreviewed or fabricated quotations cannot enter the catalog",()=>{
 assert.equal(prepareInvestigationCatalog({...ctx,curation:[curation[0],{...curation[1],confirmed:false}]}).reason,"unconfirmed_or_unanchored_premise");
 assert.equal(prepareInvestigationCatalog({...ctx,curation:[curation[0],{...curation[1],quote:"Dette står ikke i kilden."}]}).reason,"unconfirmed_or_unanchored_premise");
});
test("unknown scope is retained and blocks readiness rather than becoming universal",()=>{
 const r=prepareInvestigationCatalog({...ctx,curation:[curation[0],{...curation[1],scope:{...scope,period:null}}]});
 assert.equal(r.status,"needs_more_curation");assert.equal(r.unavailable[0].status,"unknown");
});
test("two premises from one source are not a cross-source basis",()=>{
 const r=prepareInvestigationCatalog({...ctx,curation:[curation[0],curation[0]]});assert.equal(r.status,"needs_more_curation");
});
test("changed revision or revoked source blocks the current task",()=>{
 for(const patch of [{revision:"2"},{approved_for_local_analysis:false},{deleted:true}])assert.equal(prepareInvestigationCatalog({...ctx,documents:[documents[0],{...documents[1],...patch}]}).reason,"stale_or_unavailable_source");
});
test("changed content with incorrectly unchanged revision still invalidates open editor",()=>{
 const r=prepareInvestigationCatalog({...ctx,documents:[documents[0],{...documents[1],text:"Ankomst klokken ti."}]});assert.equal(r.reason,"opened_source_changed");
});
test("pending and graph tasks cannot bypass curation",()=>{
 assert.equal(prepareInvestigationCatalog({...ctx,state}).reason,"source_task_not_in_curation");
 assert.equal(prepareInvestigationCatalog({...ctx,task_id:"graph"}).reason,"source_task_not_in_curation");
});
test("unavailable or fake premise selection is blocked by catalog proposal checks",()=>{
 const r=checkInvestigationDraft({...ctx,proposal:{...draft,basis_ids:["premise_1","fake"]}});assert.equal(r.reason,"unavailable_basis");
});
