const {test} = require("node:test");
const assert = require("node:assert/strict");

const note = "Omfang: Tirsdagsruten\nStørrelse: Last\nMålt: 8,1 kg";
const article = "Omfang: Tirsdagsruten\nStørrelse: Last\nGrense: <= 8,10 kg";
const withB = (from,to) => ({note,article:article.replace(from,to)});
const withA = (from,to) => ({note:note.replace(from,to),article});

(async function(){
  const {deriveReviewedThresholdDecision:derive,validateReviewedThresholdClaim:validate} =
    await import("../server/ahaReviewedThresholdDecision.js");

  test("both sources yield an exact calculation, with separate verbatim citations",()=>{
    const actual=derive({note,article});
    assert.equal(actual.claim.met,true);
    assert.equal(actual.claim.measured,8100);
    assert.equal(actual.claim.threshold,8100);
    assert.equal(actual.explanation,"Tirsdagsruten: Last, 8,1 kg. Kravet er ≤ 8,10 kg. Vilkåret er oppfylt.");
    assert.deepEqual(actual.evidence,[{source:"note",quote:note},{source:"article",quote:article}]);
  });

  for(const [label,sources,verdict] of [
    ["strict upper boundary",withB("<=","<"),false],
    ["inclusive lower boundary",withB("<=",">="),true],
    ["strict lower boundary",withB("<=",">"),false],
    ["lower boundary actually reached",{note,article:article.replace("<= 8,10","> 8,099")},true],
    ["tighter but still sufficient",withB("8,10","8,101"),true],
    ["new capacity just fails",withB("8,10","8,099"),false],
    ["new measurement just fails",withA("8,1","8,101"),false],
  ]) test(label,()=>assert.equal(derive(sources).claim.met,verdict));

  for(const [label,sources,reason] of [
    ["different count basis",withB("Last","Last uten emballasje"),"scope_or_quantity_mismatch"],
    ["different operating period",withB("Tirsdagsruten","Onsdagsruten"),"scope_or_quantity_mismatch"],
    ["same numbers, different units",withB("kg","cm"),"unit_mismatch"],
    ["source only applies to standing, not seats",{
      note:"Omfang: Seminar 2\nStørrelse: Nødvendige sitteplasser\nMålt: 18 personer",
      article:"Omfang: Seminar 2\nStørrelse: Tillatte ståplasser\nGrense: <= 20 personer"
    },"scope_or_quantity_mismatch"],
    ["qualifier in next paragraph",{note,article:article+"\n\nGjelder bare reservebil."},"missing_or_unrecognized_premise"],
    ["actual unknown, not a measurement",{note:note.replace("Målt:", "Anslått:"),article},"missing_or_unrecognized_premise"],
    ["article missing",{note},"missing_or_unrecognized_premise"],
    ["note missing",{article},"missing_or_unrecognized_premise"],
    ["source swapped",{note:article,article:note},"missing_or_unrecognized_premise"],
    ["identical sources",{note,article:note},"missing_or_unrecognized_premise"],
    ["fractional head count",{
      note:"Omfang: Seminar 2\nStørrelse: Påmeldte\nMålt: 18,1 personer",
      article:"Omfang: Seminar 2\nStørrelse: Påmeldte\nGrense: <= 20 personer"
    },"fractional_person_count"],
  ]) test(label,()=>assert.deepEqual(derive(sources),{status:"needs_review",reason}));

  test("same yes/no does not validate the stale old threshold",()=>{
    const baseline=derive({note,article}).claim;
    const revised=withB("8,10","8,11");
    assert.equal(derive(revised).claim.met,baseline.met);
    assert.deepEqual(validate(revised,baseline),{status:"needs_review",reason:"claim_not_equal_to_derived_decision"});
    assert.equal(validate(revised,{...baseline,threshold:8110}).status,"derived");
  });

  test("never marks unreviewed free prose as verified",()=>{
    const verified=derive({note,article}).claim;
    assert.equal(validate({note,article},{...verified,details:"kan alltid brukes"}).status,"needs_review");
    assert.equal(validate({note,article},{...verified,met:"true"}).status,"needs_review");
  });
})().catch(error=>{ console.error(error); process.exitCode=1; });
