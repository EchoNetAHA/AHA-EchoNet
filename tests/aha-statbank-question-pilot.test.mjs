import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {answerStatbankAnnualQuestion as answer,planStatbankAnnualQuestion as plan} from "../server/ahaStatbankQuestionPilot.js";

const snapshot=await readFile(new URL("./fixtures/sourced/ssb-13929-2023-2025.json",import.meta.url),"utf8");
const exact="strømforbruket per husholdning inkludert fritidsboliger i Norge";
const tail="fra 2024 til 2025";
const accepted=[
  `Hvordan endret ${exact} seg ${tail}?`,
  "Hvor mye endret gjennomsnittlig strømforbruk i boliger og hytter per husholdning i Norge seg fra 2024 til 2025?",
  "Sammenlign elektrisitetsforbruk per norsk husholdning i boliger og fritidsboliger i 2024 og 2025.",
  "Vis endringen i strømforbruket per husholdning (inkludert hytter) i Norge 2024–2025.",
  "Hva var endringen i strømforbruk per husholdning i boliger og hytter i Norge mellom 2024 og 2025?",
  `Økte ${exact} ${tail}?`,
  `Hvor mye steg ${exact} ${tail}?`,
  `  SAMMENLIGN  ${exact.toUpperCase()}  2024-2025! `,
];
test("eight ordinary question forms choose one specific series and use real cells",()=>{
  for(const q of accepted){
    assert.deepEqual(plan(q),{status:"routed",source:"SSB",tableId:"13929",seriesCode:"ForbElBolig",fromYear:2024,toYear:2025},q);
    const r=answer(q,snapshot);
    assert.deepEqual([r.status,r.comparison?.fromValue,r.comparison?.toValue,r.comparison?.delta],
      ["derived",15660,15277,-383],q);
  }
});
test("negative presupposition doesn't rewrite a negative answer as an increase",()=>{
  const r=answer(`Hvor mye steg ${exact} ${tail}?`,snapshot);
  assert.equal(r.comparison.delta,-383);
  assert.doesNotMatch(r.explanation,/oppgang|steg/i);
});
test("ask for missing scope instead of presuming geography, series or period",()=>{
  const question = subject=>`Hvordan endret ${subject} seg ${tail}?`;
  assert.deepEqual(answer(question("strømforbruket per husholdning i Norge"),snapshot),
    {status:"needs_review",reason:"missing_scope",missing:["holiday_homes"],message:"Skal fritidsboliger være med?"});
  assert.deepEqual(plan(question("strømforbruket i boliger og fritidsboliger i Norge")),
    {status:"needs_review",reason:"missing_scope",missing:["denominator"]});
  assert.deepEqual(plan(question("strømforbruket")).missing,["denominator","holiday_homes","country"]);
  assert.deepEqual(plan(question("strømforbruket per husholdning inkludert fritidsboliger")).missing,["country"]);
  assert.deepEqual(plan(`Hvordan endret ${exact} seg?`).missing,["annual_years"]);
});
test("reject a wrong group, universe, denominator, measure or ambiguous wording",()=>{
  for(const subject of [
    "strømforbruket per person inkludert fritidsboliger",
    "strømforbruket per husholdning uten fritidsboliger",
    "strømforbruket per husholdning inkludert fritidsboliger i Oslo",
    "strømforbruket per husholdning inkludert fritidsboliger og bedrifter",
    "strømprisen per husholdning inkludert fritidsboliger",
    "energiforbruket per husholdning inkludert fritidsboliger",
    "strømforbruket per husholdning inkludert fritidsboliger i januar",
    "strømforbruket per husholdning inkludert fritidsboliger eller per person",
  ]) assert.equal(answer(`Hvordan endret ${subject} seg ${tail}?`,snapshot).status,"needs_review",subject);
});
test("don't substitute years, reverse direction or answer causality",()=>{
  for(const q of [
    `Hvorfor falt ${exact} ${tail}?`,
    `Økte ${exact} i 2024 og 2025?`,
    `Sammenlign ${exact} i fjor og i år.`,
    `Sammenlign ${exact} fra 2025 til 2024.`,
    `Sammenlign ${exact} fra 2024 til 2024.`,
    `Sammenlign ${exact} fra 2024 til 2026.`,
    `Sammenlign ${exact} fra 2024 til 2025. Bruk tallet for personer.`,
    `Sammenlign ${exact} fra 2024 til 2025\nmer tekst`,
  ]) assert.equal(answer(q,snapshot).status,"needs_review",q);
});
test("change input, not outcome: a second supported year pair is independent of wording",()=>{
  const r=answer(`Sammenlign ${exact} 2023–2024`,snapshot);
  assert.equal(r.comparison.delta,-56);
  assert.equal(r.source.tableId,"13929");
  assert.equal(r.source.seriesCode,"ForbElBolig");
});

test("paired questions choose the right denominator, data cells and answer",()=>{
  for (const [phrase,denominator,code,values,cells] of [
    ["per husholdning","per husholdning","ForbElBolig",[15660,15277,-383],[1,2]],
    ["per person","per person","ForbElPers",[7385,7235,-150],[4,5]],
    ["per innbygger","per person","ForbElPers",[7385,7235,-150],[4,5]],
  ]) {
    const question=`Hvordan endret strømforbruket ${phrase} inkludert fritidsboliger i Norge seg fra 2024 til 2025?`;
    assert.equal(plan(question).seriesCode,code,question);
    const r=answer(question,snapshot);
    assert.equal(r.status,"derived",question);
    assert.deepEqual([r.comparison.fromValue,r.comparison.toValue,r.comparison.delta],values);
    assert.equal(r.comparison.scope.denominator,denominator);
    assert.equal(r.source.seriesCode,code);
    assert.deepEqual(r.evidence.map(e=>e.cellIndex),cells);
    assert.match(r.explanation,new RegExp(denominator));
  }
});

test("don't guess the denominator, even when one matching series is available",()=>{
  const d=JSON.parse(snapshot);
  d.size[0]=1;
  d.dimension.ContentsCode.category.index={ForbElBolig:0};
  d.value=d.value.slice(0,3);
  const householdOnly=JSON.stringify(d);
  for (const given of [snapshot,householdOnly]) {
    const r=answer(`Hvordan endret strømforbruket inkludert fritidsboliger i Norge seg ${tail}?`,given);
    assert.equal(r.message,"Mener du per husholdning eller per person?");
    assert.ok(!r.comparison&&!r.evidence);
  }
  const r=answer(`Sammenlign strømforbruk per person i boliger og hytter i Norge ${tail}.`,householdOnly);
  assert.equal(r.reason,"unexpected_series_scope");
  assert.ok(!r.comparison&&!r.evidence);
});
