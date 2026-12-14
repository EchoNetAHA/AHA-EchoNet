import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {buildPremiseRegister,checkAttribution,checkPremiseBundle} from "./premise-register.mjs";
const corpus=JSON.parse(await readFile(new URL("./calibration-public.json",import.meta.url),"utf8"));
const p08=corpus.find(c=>c.id==="P08"),p04=corpus.find(c=>c.id==="P04");
const scope={population:"students_in_study_A",setting:"prose_learning",outcome:"confidence_in_recall",period:"study_period",condition:"repeated_reading"};
const premise={id:"confidence",statement:"Gjentatt lesing økte studentenes tro på egen hukommelse i forsøk A.",scope,strength:"observation"};
const qa="Gjentatt lesing økte samtidig studentenes tro på at de ville huske stoffet.";
const a={premise_id:"confidence",source_id:"A",relation:"supports",quotes:[qa],reason:"Utdrag A dokumenterer resultatet.",scope,strength:"observation"};
const b={premise_id:"confidence",source_id:"B",relation:"not_addressed",quotes:[],reason:"Utdrag B gjelder forsinket gjenkalling, ikke metakognitiv trygghet.",scope,strength:null};
const build=(assessments=[a,b],premises=[premise])=>buildPremiseRegister({sources:p08.sources,premises,assessments});
const request=(source_ids,overrides={})=>({premise_id:"confidence",source_ids,scope,strength:"observation",...overrides});
test("P08: result belongs to A, not both sources",()=>{
 const register=build();
 assert.equal(checkAttribution({register,...request(["A"])}).status,"supported");
 const r=checkAttribution({register,...request(["A","B"])});
 assert.equal(r.status,"unsupported");
 assert.equal(r.checks[1].reason,"not_addressed_in_excerpt");
});
test("absence in excerpt is not contradiction or a statement about the entire publication",()=>{
 const r=checkAttribution({register:build(),...request(["B"])});
 assert.equal(r.status,"unsupported");assert.equal(r.checks[0].reason,"not_addressed_in_excerpt");
 assert.equal(r.checks[0].evidence.quotes.length,0);
});
test("unassessed and uncertain source relationships remain unknown",()=>{
 assert.equal(checkAttribution({register:build([a]),...request(["B"])}).status,"unknown");
 assert.equal(checkAttribution({register:build([a,{...b,relation:"uncertain"}]),...request(["B"])}).status,"unknown");
});
test("fabricated or wrong-source quotes are rejected",()=>{
 assert.throws(()=>build([{...a,quotes:["This is a fabricated statement."]}]),/unanchored_premise_evidence/);
 assert.throws(()=>build([{...a,source_id:"B"}]),/unanchored_premise_evidence/);
 assert.throws(()=>build([{...a,quotes:[]}]),/missing_premise_evidence/);
});
test("scope cannot be broadened from one study to every student or learning outcome",()=>{
 const r=checkAttribution({register:build(),...request(["A"],{scope:{...scope,population:"all_students",outcome:"all_learning"}})});
 assert.equal(r.status,"unsupported");assert.deepEqual(r.differences,["population","outcome"]);
});
test("unknown scope is not a wildcard",()=>{
 const r=checkAttribution({register:build([{...a,scope:{...scope,period:null}}]),...request(["A"])});
 assert.equal(r.status,"unknown");assert.equal(r.checks[0].reason,"source_scope_unknown");
});
test("observational evidence cannot silently become a causal assertion",()=>{
 assert.equal(checkAttribution({register:build(),...request(["A"],{strength:"causal"})}).reason,"premise_strength_mismatch");
 const r=checkAttribution({register:build([a],[{...premise,strength:"causal"}]),...request(["A"],{strength:"causal"})});
 assert.equal(r.checks[0].reason,"evidence_strength_mismatch");
});
test("explicit curated contradiction is separate from missing evidence",()=>{
 const r=checkAttribution({register:build([{...a,relation:"contradicts"}]),...request(["A"])});
 assert.equal(r.status,"contradicted");
});
test("different supported premises can be combined without attributing both to each source",()=>{
 const heatScope={population:"urban_residents",setting:"urban_environment",outcome:"heat_related_illness",period:"not_time_specific",condition:"increased_tree_cover"};
 const airScope={population:"people_exposed_to_air_pollution",setting:"global",outcome:"premature_deaths",period:"2019",condition:"ambient_air_pollution"};
 const premises=[{id:"heat",statement:"Økt tredekke kan redusere varmerelatert sykdom.",scope:heatScope,strength:"hypothesis"},{id:"air",statement:"WHO anslår dødsfall knyttet til luftforurensning.",scope:airScope,strength:"observation"}];
 const assessments=[{premise_id:"heat",source_id:"A",relation:"supports",quotes:[premises[0].statement],reason:"Varmetiltak.",scope:heatScope,strength:"hypothesis"},{premise_id:"air",source_id:"B",relation:"supports",quotes:["WHO anslår at utendørs luftforurensning bidro til 4,2 millioner tidlige dødsfall i 2019."],reason:"Separat globalt estimat.",scope:airScope,strength:"observation"}];
 const register=buildPremiseRegister({sources:p04.sources,premises,assessments});
 const r=checkPremiseBundle({register,attributions:[{premise_id:"heat",source_ids:["A"],scope:heatScope,strength:"hypothesis"},{premise_id:"air",source_ids:["B"],scope:airScope,strength:"observation"}]});
 assert.equal(r.status,"supported");assert.equal(r.cross_source_basis,true);
 assert.equal(r.conclusion_status,"not_evaluated"); // No inferred combined effect.
});
test("bundles preserve a missing or unsupported premise and do not certify conclusions",()=>{
 const r=checkPremiseBundle({register:build(),attributions:[request(["A"]),request(["B"])]});
 assert.equal(r.all_premises_supported,false);assert.equal(r.cross_source_basis,false);assert.equal(r.status,"unsupported");
});
test("duplicate assessments and fabricated register objects are rejected",()=>{
 assert.throws(()=>build([a,a]),/invalid_premise_assessment/);
 assert.equal(checkAttribution({register:{...build()},...request(["A"])}).reason,"unvalidated_premise_register");
 assert.equal(checkAttribution({register:build(),...request(["A","A"])}).reason,"invalid_attribution_request");
});
test("source scope mismatch remains explicit even with exact literal evidence",()=>{
 const r=checkAttribution({register:build([{...a,scope:{...scope,setting:"different_setting"}}]),...request(["A"])});
 assert.equal(r.checks[0].reason,"source_scope_mismatch");
});
