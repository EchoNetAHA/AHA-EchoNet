import test from "node:test";
import assert from "node:assert/strict";
import {deflateAnalyticalObject,requiredAnalyticalInputs} from "./analytical-objects.mjs";
const context={geography:"synthetic_norway",population:"whole_economy",period:"2025",base_period:"2020",definition:"curated_compatible_example"};
const nominal={id:"n",measure:"nominal_gdp",level:"economy",unit:"NOK",value:1200,context};
const index={id:"i",measure:"gdp_price_index",level:"economy",unit:"1",index_scale:100,value:120,context};
const run=(overrides={})=>deflateAnalyticalObject({target:"real_gdp",nominal,index,...overrides});
test("explicit index-based real GDP example preserves aggregate scope",()=>{
 const r=run();assert.equal(r.status,"calculated");assert.equal(r.value,1000);assert.equal(r.level,"economy");assert.equal(r.measure,"real_gdp");
 assert.equal(r.verification,"arithmetic_only_curated_compatibility_not_source_or_method_verified");
});
test("CPI cannot silently replace a GDP price index",()=>{
 assert.equal(run({index:{...index,measure:"consumer_price_index"}}).reason,"incompatible_measure");
});
test("GDP is not a household-level output",()=>{
 assert.equal(run({nominal:{...nominal,level:"household"}}).reason,"incompatible_analysis_level");
 assert.equal(run({target:"real_household_income"}).reason,"incompatible_measure");
});
test("household income uses separately identified compatible inputs",()=>{
 const c={...context,population:"household_1"};
 const r=deflateAnalyticalObject({target:"real_household_income",nominal:{...nominal,measure:"nominal_household_income",level:"household",context:c},index:{...index,measure:"household_relevant_price_index",level:"household",context:c}});
 assert.equal(r.status,"calculated");assert.equal(r.level,"household");assert.equal(r.value,1000);
});
test("missing inputs or values do not produce an estimate",()=>{
 assert.equal(run({index:null}).status,"unknown");assert.equal(run({nominal:{...nominal,value:null}}).reason,"missing_value");
});
test("mismatched time, population or base period prevents computation",()=>{
 assert.deepEqual(run({index:{...index,context:{...context,period:"2024",base_period:"2015",population:"other"}}}).differences,["population","period","base_period"]);
});
test("unknown context and malformed price index fail explicitly",()=>{
 assert.equal(run({index:{...index,context:{...context,base_period:null}}}).reason,"incomplete_context");
 assert.equal(run({index:{...index,value:0}}).reason,"invalid_value");
 assert.equal(run({index:{...index,index_scale:1}}).reason,"incompatible_unit_or_index_scale");
});
test("D06 required inputs distinguish GDP and household income without claiming actual values",()=>{
 assert.deepEqual(requiredAnalyticalInputs("real_gdp").required,["nominal_gdp","gdp_price_index"]);
 assert.deepEqual(requiredAnalyticalInputs("real_household_income").required,["nominal_household_income","household_relevant_price_index"]);
 assert.equal(requiredAnalyticalInputs("real_gdp_per_household"),null);
});
