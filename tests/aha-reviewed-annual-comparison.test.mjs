import assert from "node:assert/strict";
import {test} from "node:test";
import {deriveReviewedAnnualComparison as compare,verifyReviewedAnnualComparison as verify,sourceSnapshotDigest as digest}
  from "../server/ahaReviewedAnnualComparison.js";

const scope={
 measure:"Utlån",unit:"utlån",denominator:"per låner",group:"Sentrumsbiblioteket",
 coverage:"fysiske bøker",series:"årsregister",
};
const note="I årsregisteret for 2024 er tallet 1 200 utlån per låner.";
const article="I årsregisteret for 2025 er tallet 1 198 utlån per låner.";
const sources={note,article};
const review=(source,quote,year,numberLiteral,value,overrides={})=>({
  source,digest:digest(quote),quote,year,numberLiteral,value,numberOffset:quote.indexOf(numberLiteral),
  period:"calendar_year",scope,exact:true,...overrides
});
const one=review("note",note,2024,"1 200",1200);
const two=review("article",article,2025,"1 198",1198);
const correct={scope,fromYear:2024,toYear:2025,fromValue:1200,toValue:1198,delta:-2};

test("calculate only from independently reviewed observations and keep exact evidence",()=>{
  const got=verify(sources,one,two,correct);
  assert.equal(got.status,"derived");
  assert.deepEqual(got.comparison,correct);
  assert.deepEqual(got.evidence,[{source:"note",quote:note,year:2024},{source:"article",quote:article,year:2025}]);
  assert.doesNotMatch(got.explanation,/fordi|årsaken/i);
});
test("withhold two plausible but incomplete/contradictory versions of the same claim",()=>{
  assert.equal(verify(sources,one,two,{...correct,delta:2}).reason,"different_claim_values");
  assert.equal(verify(sources,one,two,{...correct,cause:"endrede åpningstider"}).reason,"different_claim");
});
test("reject any difference of scope even with numerically plausible decline",()=>{
  for (const [field,value] of Object.entries({
    unit:"bøker",denominator:"per innbygger",group:"en annen filial",coverage:"alle medier",
    series:"et annet register",measure:"besøk",
  })) assert.deepEqual(compare(sources,one,{...two,scope:{...scope,[field]:value}}),
    {status:"needs_review",reason:"noncomparable_scope",field});
});
test("partial years, backwards periods and approximate observations must withhold",()=>{
  assert.equal(compare(sources,one,{...two,period:"quarter"}).reason,"unreviewed_premise");
  assert.equal(compare(sources,two,one).reason,"nonchronological_periods");
  assert.equal(compare(sources,one,{...two,exact:false}).reason,"approximate_value");
});
test("check the full source snapshot even when the old quote still exists",()=>{
  assert.equal(compare({...sources,article:article+" Tallet gjelder bare voksne."},one,two).reason,"unreviewed_premise");
  const repeated=article+"\n"+article;
  assert.equal(compare({...sources,article:repeated},one,{...two,digest:digest(repeated)}).reason,"unreviewed_premise");
});
test("validate numeric token boundaries and exact placement in a unique quote",()=>{
  assert.equal(compare(sources,one,{...two,numberOffset:two.numberOffset+2,numberLiteral:"198",value:198}).reason,"unreviewed_premise");
  assert.equal(compare(sources,one,{...two,numberOffset:two.numberOffset+2}).reason,"unreviewed_premise");
  assert.equal(compare(sources,one,{...two,value:11198}).reason,"unreviewed_premise");
});
