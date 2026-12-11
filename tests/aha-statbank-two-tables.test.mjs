import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {answerStatbankAnnualQuestion as answer,planStatbankAnnualQuestion as plan} from "../server/ahaStatbankQuestionPilot.js";

const [bus,energy]=await Promise.all(["06669-2024-2025","13929-2023-2025"]
  .map(name=>readFile(new URL(`./fixtures/sourced/ssb-${name}.json`,import.meta.url),"utf8")));
const q="Hvordan endret forskjellen i bussreiser per innbygger på fylkeskommunale bussruter mellom Oslo og Finnmark seg fra 2024 til 2025?";
const e="Hvordan endret strømforbruket per innbygger inkludert fritidsboliger i Norge seg fra 2024 til 2025?";
const mutate=(fn)=>{const d=JSON.parse(bus);fn(d);return JSON.stringify(d);};

test("same words per innbygger and same years do not determine the table",()=>{
  assert.equal(plan(q).tableId,"06669");
  assert.equal(plan(e).tableId,"13929");
  const r=answer(q,bus);
  assert.equal(r.status,"derived");
  assert.equal(r.source.tableId,"06669");
  assert.deepEqual([r.comparison.fromGap,r.comparison.toGap,r.comparison.delta],[137,143,6]);
  assert.deepEqual(r.evidence.map(x=>[x.region,x.year,x.value,x.cellIndex]),[
    ["Oslo",2024,157,0],["Finnmark",2024,20,4],["Oslo",2025,165,1],["Finnmark",2025,22,5],
  ]);
  assert.equal(answer(e,energy).comparison.delta,-150);
  for(const [question,snapshot] of [[q,energy],[e,bus]]) {
    const refused=answer(question,snapshot);
    assert.equal(refused.reason,"unexpected_table_schema");
    assert.ok(!refused.evidence);
  }
});

test("no numbers for all trips, unique passengers, wrong counties, missing scope or causality",()=>{
  for (const question of [
    q.replace("bussreiser","kollektivreiser"),
    q.replace("bussreiser per innbygger","unike busspassasjerer"),
    q.replace("på fylkeskommunale bussruter ",""),
    q.replace("Finnmark","Troms"),
    q.replace("Hvordan","Hvorfor"),
    q.replace("per innbygger ",""),
    q.replace("2024","2023"),
  ]) assert.equal(answer(question,bus).status,"needs_review",question);
});

test("the four cells are required; no substitution from the same table",()=>{
  for (const [change,reason] of [
    [d=>{d.status={"5":".."};},"missing_or_flagged_value"],
    [d=>{d.value[5]=null;},"missing_or_flagged_value"],
    [d=>{d.dimension.Region.category.label["56"]="Troms og Finnmark";},"unexpected_series_scope"],
    [d=>{d.note.push("2025 bruker ny avgrensing.");},"unreviewed_footnote"],
    [d=>{d.dimension.ContentsCode.category.index.ReiserInnb=1;},"invalid_axis_or_values"],
    [d=>{d.dimension.ContentsCode.category.unit.ReiserInnb.base="km";},"unexpected_series_scope"],
  ]) assert.equal(answer(q,mutate(change)).reason,reason);
  const changed=answer(q,mutate(d=>{d.value[5]=24;}));
  assert.equal(changed.comparison.delta,4);
});

test("correct outcomes survive axis reordering",()=>{
  const r=answer(q,mutate(d=>{
    d.id=["Tid","ContentsCode","Region"];
    d.value=[157,20,516,439,165,22,561,662];
  }));
  assert.equal(r.comparison.delta,6);
  assert.deepEqual(r.evidence.map(e=>e.cellIndex),[0,1,4,5]);
});

test("fronting time or geography does not erase a second explicit qualifier",()=>{
  for (const [question,snapshot] of [
    [`Fra 2024 til 2025, ${q.replace(/ fra 2024 til 2025\?$/," fra 2023 til 2024?")}`,bus],
    [`I Norge, ${e.replace("i Norge","i Finnmark")}`,energy],
    [e.replace("inkludert fritidsboliger",", kun i januar, inkludert fritidsboliger"),energy],
  ]) {
    const r=answer(question,snapshot);
    assert.equal(r.status,"needs_review",question);
    assert.ok(!r.evidence);
  }
});

test("the authored question replay prevents regressions in source selection and abstention",()=>{
  const script=fileURLToPath(new URL("../scripts/aha-statbank-question-replay.mjs",import.meta.url));
  const result=JSON.parse(execFileSync(process.execPath,[script],{
    encoding:"utf8",env:{...process.env,AHA_STRICT_REPLAY:"1"},
  }));
  assert.equal(result.wrongAnswers,0);
  assert.equal(result.rows.length,24);
});

test("the gap answer distinguishes absolute and relative growth from the four cells",()=>{
  const result=answer(q,bus);
  assert.match(result.explanation,/Oslo hadde størst økning i antall.*8 mot 2/u);
  assert.match(result.explanation,/Finnmark hadde størst prosentvis vekst.*10 % mot 5,1 %/u);
  const reversed=answer(q,mutate(d=>{
    [d.value[0],d.value[1],d.value[4],d.value[5]]=[20,22,157,165];
  }));
  assert.match(reversed.explanation,/Finnmark hadde størst økning i antall.*8 mot 2/u);
  assert.match(reversed.explanation,/Oslo hadde størst prosentvis vekst.*10 % mot 5,1 %/u);
});

test("avoid a ranking contrast when bases, growth or distinct rankings are missing",()=>{
  for (const [a,b,c,d] of [
    [157,165,0,2], [157,165,20,20], [157,165,20,19], [157,165,20,21],
    [157,165,20,28], [100,110,20,22],
    [10000,11000,9890,10880]
  ]) {
    const result=answer(q,mutate(source=>{
      [source.value[0],source.value[1],source.value[4],source.value[5]]=[a,b,c,d];
    }));
    assert.equal(result.status,"derived");
    assert.equal(result.comparison.delta,(b-a)-(d-c));
    assert.doesNotMatch(result.explanation,/størst|NaN|Infinity/u);
  }
});
