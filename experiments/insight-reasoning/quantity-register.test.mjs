import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {parseNorwegianNumber,buildQuantityRegister,compareRegisteredLevels,changeBetweenRegisteredLevels} from "./quantity-register.mjs";
const corpus=JSON.parse(await readFile(new URL("./calibration-public.json",import.meta.url),"utf8"));
const p02=corpus.find(c=>c.id==="P02"),p11=corpus.find(c=>c.id==="P11");
const context={measure:"electricity_consumption",geography:"Norway",population:"households",definition:"SSB13929_electricity_including_home_charging",denominator:"household",aggregation:"per_unit",statistic:"level"};
const year=y=>({start_year:y,end_year:y});
const quote="Strømforbruk i boliger og fritidsboliger per husholdning: 15 660 kWh i 2024 og 15 277 kWh i 2025.";
const record=(id,number_token,y,overrides={})=>({id,source_id:"A",quote,number_token,unit_token:"kWh",token_offset:quote.indexOf(number_token),unit:"kWh/count",period:year(y),context,...overrides});
const old=record("old","15 660",2024),current=record("current","15 277",2025);
const build=(records=[old,current],sources=p02.sources)=>buildQuantityRegister({sources,records});
const change=register=>changeBetweenRegisteredLevels({register,current:"current",previous:"old"});
test("Norwegian numeric tokens parse without guessing decimal or grouping",()=>{
 assert.equal(parseNorwegianNumber("15 660"),15660);
 assert.equal(parseNorwegianNumber("40,4"),40.4);
 assert.equal(parseNorwegianNumber("−1,2"),-1.2);
 assert.equal(parseNorwegianNumber("15\u202f660"),15660);
 for(const bad of ["1.200","15 66","1,2,3","1e3"," 12","9007199254740993"])assert.throws(()=>parseNorwegianNumber(bad),/invalid_numeric_token/);
});
test("frozen SSB excerpts anchor each operand, unit and period metadata",()=>{
 const r=build();assert.equal(r.old.value,15660);assert.equal(r.current.value,15277);
 assert.equal(r.old.evidence.url,p02.sources[0].url);assert.equal(r.current.period.start_year,2025);
 const c=change(r);assert.equal(c.status,"calculated");assert.ok(Math.abs(c.value+2.44572158365)<1e-9);
 assert.equal(c.evidence.length,2);assert.equal(c.basis,"same_curated_context_ordered_periods");
 assert.equal(changeBetweenRegisteredLevels({register:r,current:"current",previous:"old",output_unit:"kWh/count"}).value,-383);
});
test("wrong source, changed quote and number token cannot be registered",()=>{
 assert.throws(()=>build([{...old,source_id:"B"}]),/unanchored_quote/);
 assert.throws(()=>build([{...old,quote:"Invented 15 660 kWh"}]),/unanchored_quote/);
 assert.throws(()=>build([{...old,number_token:"15 661"}]),/unanchored_number/);
});
test("partial numeric token cannot be smuggled through a shortened quote",()=>{
 assert.throws(()=>build([{...old,quote:"660 kWh i 2024",number_token:"660",token_offset:0}]),/partial_number/);
 assert.throws(()=>build([{...old,quote:"5 660 kWh i 2024",number_token:"5 660",token_offset:0}]),/partial_number/);
});
test("unit token and explicit per-unit mapping cannot be silently substituted",()=>{
 assert.throws(()=>build([{...old,unit_token:"Wh"}]),/unanchored_unit/);
 assert.throws(()=>build([{...old,unit:"GWh"}]),/unit_mapping_mismatch/);
 assert.throws(()=>build([{...old,unit:"kWh"}]),/unsupported_denominator_unit/);
});
test("ambiguous source quotes and duplicate record identifiers are rejected",()=>{
 assert.throws(()=>build([old,old]),/invalid_record_id/);
 assert.throws(()=>build([old],[{...p02.sources[0],text:quote+" "+quote}]),/ambiguous_quote/);
});
test("same dimension does not establish geographic or population comparability",()=>{
 const r=build([old,{...current,context:{...context,geography:"World",population:"businesses"}}]);
 assert.deepEqual(change(r),{status:"incomparable",reason:"context_mismatch",differences:["geography","population"]});
});
test("definition and denominator mismatches are not treated as equivalent counts",()=>{
 const r=build([old,{...current,context:{...context,definition:"different_series",denominator:"person"}}]);
 assert.deepEqual(change(r).differences,["definition","denominator"]);
});
test("missing context or period gives unknown, not a calculated answer",()=>{
 assert.equal(change(build([old,{...current,context:{...context,definition:null}}])).reason,"incomplete_context");
 assert.equal(change(build([old,{...current,period:null}])).status,"unknown");
});
test("different, overlapping or reversed periods are handled explicitly",()=>{
 const r=build();
 assert.equal(compareRegisteredLevels({register:r,left:"old",right:"current",relation:"gt"}).reason,"period_mismatch");
 assert.equal(changeBetweenRegisteredLevels({register:r,current:"old",previous:"current"}).reason,"period_order_or_overlap");
 assert.equal(change(build([old,{...current,period:{start_year:2025,end_year:2026}}])).reason,"period_duration_mismatch");
});
test("same-period compatible values can be compared and forged registers rejected",()=>{
 const r=build([old,{...current,period:year(2024)}]);
 assert.equal(compareRegisteredLevels({register:r,left:"old",right:"current",relation:"gt"}).status,"holds");
 assert.equal(change({...r}).reason,"unvalidated_register");
 assert.equal(change(build([old])).reason,"missing_registered_input");
});
test("P11 global electricity growth and Norwegian household decline remain distinct series",()=>{
 const a=p11.sources[0],b=p11.sources[1];
 const qa="I 2024 økte verdens etterspørsel etter elektrisitet med 4,3 prosent.";
 const qb="SSB oppgir husholdningenes strømforbruk i 2025 til 40,4 TWh, en reduksjon på 1,2 prosent fra 2024.";
 const common={aggregation:"total",denominator:"none",statistic:"change_rate",measure:"electricity_consumption"};
 const r=buildQuantityRegister({sources:[a,b],records:[
 {id:"global",source_id:"A",quote:qa,number_token:"4,3",unit_token:"prosent",token_offset:qa.indexOf("4,3"),unit:"%",period:{start_year:2023,end_year:2024},context:{...common,geography:"World",population:"all",definition:"IEA_global_demand"}},
 {id:"norway",source_id:"B",quote:qb,number_token:"1,2",unit_token:"prosent",token_offset:qb.indexOf("1,2"),unit:"%",period:{start_year:2024,end_year:2025},context:{...common,geography:"Norway",population:"households",definition:"SSB_household_total"}}
 ]});
 assert.equal(r.norway.value,1.2); // literal magnitude, NOT an inferred signed change
 assert.equal(compareRegisteredLevels({register:r,left:"global",right:"norway",relation:"gt"}).reason,"context_mismatch");
});
