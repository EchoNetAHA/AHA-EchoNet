// Editorial development replay with real public source excerpts.
// Existing A/B inputs are frozen Norwegian paraphrases; new C excerpts
// were checked against the publisher's HTML on 2026-12-14.
// No model output is fabricated; these are curated mappings, not independent review.
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {buildPremiseRegister,checkAttribution,checkPremiseBundle} from "./premise-register.mjs";
import {planExplanatoryInvestigation,assessExplanatoryBasis} from "./mechanism-register.mjs";
import {deflateAnalyticalObject,requiredAnalyticalInputs} from "./analytical-objects.mjs";
const cases=JSON.parse(await readFile(new URL("./development-transfer-public.json",import.meta.url),"utf8"));
const date="ratified February 3, 1870";
const rights="Set free by the 13th amendment, with citizenship guaranteed by the 14th Amendment";
const production="Measures the prices paid for goods and services produced by the U.S. economy";
const imports="ignores price changes in imports of goods and services";
const historical={id:"C",url:"https://www.archives.gov/milestone-documents/15th-amendment",text:date+"\n"+rights};
const economic={id:"C",url:"https://www.bea.gov/help/glossary/gross-domestic-product-gdp-price-index",text:production+"\n"+imports};
const lawScope={population:"US constitutional amendments",setting:"legal text and ratification",outcome:"distinct legal changes",period:"1865–1870",condition:"formal law, not implementation"};
const moneyScope={population:"US statistical measures",setting:"national accounts and consumer prices",outcome:"measure coverage",period:"definitions, no dated value",condition:"published measure definitions"};
function catalog(caseId,source,rows,scope){
 const original=cases.find(c=>c.id===caseId);
 const sources=[...original.sources,source];
 const premises=rows.map(({id,statement,strength})=>({id,statement,strength,scope}));
 const assessments=rows.map(({id,source_id,quote,strength,relation="supports",reason})=>({premise_id:id,source_id,relation,reason,quotes:quote?[quote]:[],scope,strength}));
 const register=buildPremiseRegister({sources,premises,assessments});
 return {sources,premises,assessments,register,attributions:rows.map(({id,source_id,strength})=>({premise_id:id,source_ids:[source_id],scope,strength}))};
}
const lawRows=[
 {id:"abolition",statement:"The 13th Amendment was ratified in 1865.",source_id:"A",quote:"Det trettende grunnlovstillegget ble ratifisert i 1865.",strength:"observation",reason:"Frozen editorial paraphrase records the ratification date."},
 {id:"citizenship",statement:"The 14th Amendment was ratified in 1868.",source_id:"B",quote:"Det fjortende grunnlovstillegget ble ratifisert i 1868.",strength:"observation",reason:"Frozen editorial paraphrase records the ratification date."},
 {id:"vote_amendment",statement:"The 15th Amendment was ratified on February 3, 1870.",source_id:"C",quote:date,strength:"observation",reason:"New National Archives excerpt identifies the ratification date."}
];
test("public evidence extension D01: three constitutional dates support chronology but not path dependence",()=>{
 const c=catalog("D01",historical,lawRows,lawScope);
 const checked=checkPremiseBundle({register:c.register,attributions:c.attributions});
 assert.equal(checked.status,"supported");assert.equal(checked.sources.length,3);assert.equal(checked.conclusion_status,"not_evaluated");
 const proposal={mechanism_id:"path_dependence",domain:"historie og rettigheter",claim:"Earlier constitutional changes may have constrained later legal choices.",roles:{prior_choice:"Abolition",constraint:"Persistent legal constraint",later_outcome:"Citizenship"},boundary:"Formal constitutional changes, not observed implementation.",alternative:"Separate legal changes without demonstrated path dependence.",next_check:"Investigate whether an earlier choice restricted later alternatives."};
 // No single date proves the sequence or causal constraint. Retain all
 // three observations without inventing a binding for a mechanism check.
 const before=planExplanatoryInvestigation({proposal});
 const after=planExplanatoryInvestigation({proposal,catalog:{domain:proposal.domain,sources:c.sources,premises:c.premises,assessments:c.assessments,bindings:[]}});
 assert.equal(before.tasks.length,4);assert.equal(after.tasks.length,4);
 assert.ok(after.tasks.some(t=>t.check_id==="persistent_constraint"));
 assert.equal(after.policy.mechanism_verified,false);
});
test("public evidence extension D01: distinct legal changes do not establish a systemic tension",()=>{
 const c=catalog("D01",historical,[{id:"distinct",statement:"Abolition and citizenship are distinct legal changes in the National Archives account.",source_id:"C",quote:rights,strength:"definition",reason:"The account attributes the changes to separate amendments; it does not document a shared limiting constraint."}],lawScope);
 assert.equal(checkAttribution({register:c.register,...c.attributions[0]}).status,"supported");
 const proposal={mechanism_id:"systemic_tension",domain:"historie og rettigheter",claim:"The two legal changes may form a systemic tension.",roles:{process_a:"Abolition",process_b:"Citizenship",shared_constraint:"Unspecified common constraint"},boundary:"No documented common constraint.",alternative:"Different but complementary legal objectives.",next_check:"Find evidence of a tradeoff under a shared constraint."};
 const after=planExplanatoryInvestigation({proposal,catalog:{domain:proposal.domain,sources:c.sources,premises:c.premises,assessments:c.assessments,bindings:[]}});
 assert.equal(after.tasks.length,4);assert.ok(after.tasks.some(t=>t.check_id==="tradeoff_under_constraint"));
 assert.notEqual(assessExplanatoryBasis({proposal}).status,"needs_independent_explanatory_review");
});
test("public evidence extension D06: production price coverage and consumer price coverage remain separate",()=>{
 const c=catalog("D06",economic,[
  {id:"cpi",statement:"CPI describes consumer purchases, not the exact costs of every household.",source_id:"A",quote:"Den gjelder en representativ kurv, ikke nødvendigvis én bestemt husholdnings utgifter.",strength:"definition",reason:"Frozen CPI paraphrase distinguishes representative consumption from an individual household."},
  {id:"gdp_prices",statement:"GDP price index concerns goods and services produced by the US economy.",source_id:"C",quote:production,strength:"definition",reason:"BEA directly describes the production boundary."},
  {id:"imports",statement:"The GDP price index excludes import price changes.",source_id:"C",quote:imports,strength:"definition",reason:"BEA directly distinguishes the import-price boundary."}
 ],moneyScope);
 const checked=checkPremiseBundle({register:c.register,attributions:c.attributions});
 assert.equal(checked.status,"supported");assert.deepEqual(checked.sources,["A","C"]);
 assert.equal(checked.conclusion_status,"not_evaluated");
 assert.deepEqual(requiredAnalyticalInputs("real_gdp").required,["nominal_gdp","gdp_price_index"]);
 assert.deepEqual(requiredAnalyticalInputs("real_household_income").required,["nominal_household_income","household_relevant_price_index"]);
 // Inputs identify measures only; no invented statistical values.
 assert.equal(deflateAnalyticalObject({target:"real_gdp",index:{measure:"cpi"}}).reason,"missing_required_input");
 assert.equal(deflateAnalyticalObject({target:"real_gdp",nominal:{measure:"nominal_gdp"},index:{measure:"cpi"}}).reason,"incompatible_measure");
 assert.equal(deflateAnalyticalObject({target:"real_household_income",nominal:{measure:"nominal_gdp"},index:{measure:"gdp_price_index"}}).reason,"incompatible_measure");
});
