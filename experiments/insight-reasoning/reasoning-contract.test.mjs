import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {evaluateReasoning} from "./reasoning-contract.mjs";

const corpus=JSON.parse(await readFile(new URL("./calibration-public.json",import.meta.url),"utf8"));
const p02=corpus.find(c=>c.id==="P02");
const p08=corpus.find(c=>c.id==="P08");
const p04=corpus.find(c=>c.id==="P04");
const scope={population:"Norwegian_households",setting:"Norway",outcome:"aggregate_electricity_consumption",period:"2024_to_2025",condition:"reported_SSB_series"};
const totalQuote="SSB oppgir husholdningenes strømforbruk i 2025 til 40,4 TWh, en reduksjon på 1,2 prosent fra 2024.";
const premises=[{id:"aggregate_decline",statement:"Samlet strømforbruk i husholdningene falt 1,2 prosent.",scope,strength:"observation"}];
const assessments=[{premise_id:"aggregate_decline",source_id:"B",relation:"supports",quotes:[totalQuote],reason:"Oppgitt nedgang i utdraget.",scope,strength:"observation"}];
const quote="Strømforbruk i boliger og fritidsboliger per husholdning: 15 660 kWh i 2024 og 15 277 kWh i 2025.";
const context={measure:"electricity_consumption",geography:"Norway",population:"households",definition:"SSB13929_electricity_including_home_charging",denominator:"household",aggregation:"per_unit",statistic:"level"};
const record=(id,number_token,year)=>({id,source_id:"A",quote,number_token,unit_token:"kWh",token_offset:quote.indexOf(number_token),unit:"kWh/count",period:{start_year:year,end_year:year},context});
const quantities=[record("previous","15 660",2024),record("current","15 277",2025)];
const change={id:"rate",kind:"change",current:"current",previous:"previous",output_unit:"%"};
const total={id:"total",kind:"premise",premise_id:"aggregate_decline",source_ids:["B"],scope,strength:"observation"};
const conjunction={id:"basis",kind:"conjunction",depends_on:["rate","total"]};
const interpretation={id:"insight",kind:"interpretation",depends_on:["basis"],claim:"Nedgangen per husholdning er større enn den oppgitte nedgangen i totalforbruket.",bridge:"Sammenstill de to rapporterte endringene, men ikke identifiser en årsak.",limitation:"Seriene kan ha ulike avgrensninger og opplysninger om antall husholdninger mangler.",next_check:"Kontroller definisjonene og utviklingen i husholdningstall."};
const data={sources:p02.sources,premises,assessments,quantities,steps:[change,total,conjunction,interpretation],conclusion_id:"insight"};
test("frozen P02: source-bound arithmetic and qualitative premise form one inspectable chain",()=>{
 const r=evaluateReasoning(data),rate=r.steps.find(s=>s.id==="rate");
 assert.equal(rate.status,"calculated");assert.ok(Math.abs(rate.check.value+2.44572158365)<1e-9);
 assert.equal(r.steps.find(s=>s.id==="total").status,"premise_supported");
 assert.equal(r.steps.find(s=>s.id==="basis").status,"conjunction_supported");
 assert.equal(r.conclusion.status,"needs_semantic_review");
 assert.equal(r.conclusion_verified,false);assert.equal(r.cross_source_basis,true);
 assert.deepEqual(new Set(r.conclusion.source_urls),new Set(p02.sources.map(s=>s.url)));
 assert.equal(r.novelty_status,"not_evaluated");
});
test("a calculation is certified only in its structured arithmetic scope",()=>{
 const r=evaluateReasoning({...data,conclusion_id:"rate"});
 assert.equal(r.conclusion_verified,true);
 assert.equal(r.conclusion.proof_scope,"arithmetic_given_curated_input_context");
 assert.equal(r.cross_source_basis,false);
 assert.equal(Object.hasOwn(r.conclusion,"claim"),false);
});
test("cannot attach arbitrary prose to a mathematically correct result",()=>{
 assert.throws(()=>evaluateReasoning({...data,steps:[{...change,claim:"Husholdningstallet økte på grunn av politikken."}],conclusion_id:"rate"}),/invalid_reasoning_step/);
});
test("a missing quantitative operand propagates unknown instead of a fabricated result",()=>{
 const r=evaluateReasoning({...data,quantities:quantities.slice(0,1)});
 assert.equal(r.steps.find(s=>s.id==="rate").status,"unknown");
 assert.equal(r.conclusion.status,"unknown");assert.equal(r.conclusion_verified,false);
});
test("incompatible populations block downstream synthesis",()=>{
 const r=evaluateReasoning({...data,quantities:[quantities[0],{...quantities[1],context:{...context,population:"businesses"}}]});
 assert.equal(r.steps.find(s=>s.id==="rate").check.reason,"context_mismatch");
 assert.equal(r.conclusion.status,"blocked");
});
test("disconnected evidence cannot make a one-source conclusion cross-source",()=>{
 const r=evaluateReasoning({...data,steps:[change,total,{...interpretation,depends_on:["rate"]}]});
 assert.equal(r.conclusion.status,"needs_semantic_review");
 assert.equal(r.cross_source_basis,false);
 assert.equal(r.steps.find(s=>s.id==="total").status,"premise_supported");
});
test("a semantic interpretation cannot become a verified premise for a second conclusion",()=>{
 const second={...interpretation,id:"second",depends_on:["insight"],claim:"En årsak er dermed etablert."};
 const r=evaluateReasoning({...data,steps:[...data.steps,second],conclusion_id:"second"});
 assert.equal(r.conclusion.status,"unknown");assert.equal(r.conclusion.reason,"unresolved_dependency");
});
test("dependency order is independent of input step order",()=>{
 const r=evaluateReasoning({...data,steps:[...data.steps].reverse()});
 assert.equal(r.conclusion.status,"needs_semantic_review");assert.equal(r.cross_source_basis,true);
});
test("cycles, unknown dependencies, duplicate IDs and unknown conclusions fail before evaluation",()=>{
 assert.throws(()=>evaluateReasoning({...data,steps:[change,total,{...conjunction,depends_on:["insight"]},interpretation]}),/cyclic_reasoning/);
 assert.throws(()=>evaluateReasoning({...data,steps:[change,total,{...conjunction,depends_on:["missing"]},interpretation]}),/unknown_dependency/);
 assert.throws(()=>evaluateReasoning({...data,steps:[...data.steps,change]}),/invalid_reasoning_step/);
 assert.throws(()=>evaluateReasoning({...data,conclusion_id:"missing"}),/unknown_conclusion/);
});
test("hypotheses require a bridge, limitation and next check and never count as proven effects",()=>{
 const h={...interpretation,kind:"hypothesis"};
 assert.throws(()=>evaluateReasoning({...data,steps:[change,total,conjunction,{...h,next_check:""}]}),/invalid_semantic_bridge/);
 const r=evaluateReasoning({...data,steps:[change,total,conjunction,h]});
 assert.equal(r.conclusion.status,"needs_semantic_review");assert.equal(r.conclusion_verified,false);
});
test("frozen P08: attribution to both sources blocks a later conclusion",()=>{
 const s={population:"students_A",setting:"prose",outcome:"confidence",period:"study",condition:"repeated_reading"};
 const premise={id:"confidence",statement:"Gjentatt lesing økte studentenes tro på egen hukommelse i forsøk A.",scope:s,strength:"observation"};
 const a={premise_id:"confidence",source_id:"A",relation:"supports",quotes:["Gjentatt lesing økte samtidig studentenes tro på at de ville huske stoffet."],reason:"Dokumentert i A.",scope:s,strength:"observation"};
 const b={...a,source_id:"B",relation:"not_addressed",quotes:[],reason:"Ikke omtalt i utdrag B.",strength:null};
 const step={id:"premise",kind:"premise",premise_id:"confidence",source_ids:["A","B"],scope:s,strength:"observation"};
 const r=evaluateReasoning({sources:p08.sources,premises:[premise],assessments:[a,b],steps:[step,{...interpretation,depends_on:["premise"]}],conclusion_id:"insight"});
 assert.equal(r.steps.find(s=>s.id==="premise").check.status,"unsupported");
 assert.equal(r.conclusion.status,"blocked");
 assert.equal(r.conclusion_verified,false);
});
test("frozen P04: two valid premises support a qualitative hypothesis, not a combined quantified effect",()=>{
 const heatScope={population:"urban_residents",setting:"urban",outcome:"heat_illness",period:"not_time_specific",condition:"tree_cover"};
 const airScope={population:"exposed_people",setting:"global",outcome:"premature_deaths",period:"2019",condition:"ambient_air_pollution"};
 const heat={id:"heat",statement:"Økt tredekke kan redusere varmerelatert sykdom.",scope:heatScope,strength:"hypothesis"};
 const air={id:"air",statement:"WHO anslår dødsfall fra luftforurensning.",scope:airScope,strength:"observation"};
 const assessments=[{premise_id:"heat",source_id:"A",relation:"supports",quotes:[heat.statement],reason:"Varmetiltak.",scope:heatScope,strength:"hypothesis"},{premise_id:"air",source_id:"B",relation:"supports",quotes:["WHO anslår at utendørs luftforurensning bidro til 4,2 millioner tidlige dødsfall i 2019."],reason:"Separat estimat.",scope:airScope,strength:"observation"}];
 const steps=[{id:"heat",kind:"premise",premise_id:"heat",source_ids:["A"],scope:heatScope,strength:"hypothesis"},{id:"air",kind:"premise",premise_id:"air",source_ids:["B"],scope:airScope,strength:"observation"},{id:"hypothesis",kind:"hypothesis",depends_on:["heat","air"],claim:"Byplanen kan undersøke separate tiltak mot varme og luftforurensning.",bridge:"Ulike eksponeringer gir separate mål for tiltak.",limitation:"Ingen lokal felles helsegevinst er tallfestet.",next_check:"Mål lokal varme, luftkvalitet og helseutfall."}];
 const r=evaluateReasoning({sources:p04.sources,premises:[heat,air],assessments,steps,conclusion_id:"hypothesis"});
 assert.equal(r.cross_source_basis,true);assert.equal(r.conclusion.status,"needs_semantic_review");
 assert.equal(r.conclusion_verified,false);
});

test("same-period numerical comparison distinguishes a true relation from a false one",()=>{
 const sources=[{id:"A",url:"https://example.org/a",text:"Målt energibruk: 100 kWh i 2025."},{id:"B",url:"https://example.org/b",text:"Målt energibruk: 120 kWh i 2025."}];
 const ctx={measure:"energy_consumption",geography:"test_area",population:"test_group",definition:"test_meter",denominator:"none",aggregation:"total",statistic:"level"};
 const quantities=sources.map((s,i)=>({id:s.id,source_id:s.id,quote:s.text,number_token:i?"120":"100",token_offset:s.text.indexOf(i?"120":"100"),unit_token:"kWh",unit:"kWh",context:ctx,period:{start_year:2025,end_year:2025}}));
 const step={id:"cmp",kind:"comparison",left:"A",right:"B",relation:"lt"};
 const input={sources,quantities,steps:[step],conclusion_id:"cmp"};
 const a=evaluateReasoning(input);assert.equal(a.conclusion.status,"comparison_holds");assert.equal(a.conclusion_verified,true);
 const b=evaluateReasoning({...input,steps:[{...step,relation:"gt"}]});assert.equal(b.conclusion.status,"blocked");assert.equal(b.conclusion.check.status,"does_not_hold");
});
test("two IDs for the same source URL do not count as distinct source URLs",()=>{
 const r=evaluateReasoning({...data,sources:p02.sources.map(s=>({...s,url:p02.sources[0].url}))});
 assert.equal(r.conclusion.status,"needs_semantic_review");assert.equal(r.cross_source_basis,false);
});
test("contradictory curated evidence cannot enter a verified conjunction",()=>{
 const r=evaluateReasoning({...data,assessments:[{...assessments[0],relation:"contradicts"}]});
 assert.equal(r.steps.find(s=>s.id==="total").check.status,"contradicted");
 assert.equal(r.conclusion.status,"blocked");assert.equal(r.conclusion_verified,false);
});
