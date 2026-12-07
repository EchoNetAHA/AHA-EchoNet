import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {compareSsb13929Annual as compare} from "../server/ahaSsb13929AnnualPilot.js";
import {sourceSnapshotDigest} from "../server/ahaReviewedAnnualComparison.js";

const fixture=await readFile(new URL("./fixtures/sourced/ssb-13929-2023-2025.json",import.meta.url),"utf8");
const wanted={fromYear:2024,toYear:2025};
const run=mutate=>{
  const d=JSON.parse(fixture);
  mutate(d);
  return compare(JSON.stringify(d),wanted);
};

test("derive from the official table cells and avoid the other rows with same unit",()=>{
  const r=compare(fixture,wanted);
  assert.equal(r.status,"derived");
  assert.deepEqual([r.comparison.fromValue,r.comparison.toValue,r.comparison.delta],[15660,15277,-383]);
  assert.equal(r.comparison.scope.denominator,"per husholdning");
  assert.equal(r.source.snapshotDigest,sourceSnapshotDigest(fixture));
  assert.deepEqual(r.evidence.map(item=>[item.year,item.cellIndex,item.kind]),[
    [2024,1,"normalized_statbank_cell"],[2025,2,"normalized_statbank_cell"]
  ]);
});
test("honor declared axis order rather than array position by year alone",()=>{
  const r=run(d=>{
    d.id.reverse();
    d.value=[15716,7392,18713,15660,7385,18538,15277,7235,17962];
    d.dimension.Tid.category.index=["2023","2024","2025"];
  });
  assert.equal(r.comparison.delta,-383);
  assert.deepEqual(r.evidence.map(e=>e.cellIndex),[3,6]);
});
test("the adapter does not memorize numbers: another year pair and revised current value",()=>{
  assert.deepEqual(compare(fixture,{fromYear:2023,toYear:2024}).comparison.delta,-56);
  const r=run(d=>{d.value[2]=15460;});
  assert.equal(r.comparison.delta,-200);
});
test("refuse noncomparable scope or changed metadata",()=>{
  for(const mutate of [
    d=>{d.dimension.ContentsCode.category.label.ForbElBolig=d.dimension.ContentsCode.category.label.ForbElPers;},
    d=>{d.dimension.ContentsCode.category.unit.ForbElBolig.base="TWh";},
    d=>{d.dimension.ContentsCode.extension.measuringType.ForbElBolig="Stock";},
    d=>{d.dimension.Tid.label="måned";},
  ]) assert.equal(run(mutate).reason,"unexpected_series_scope");
  assert.equal(run(d=>{d.extension.px.tableid="11111";}).reason,"unexpected_table_schema");
  assert.equal(run(d=>{d.id.push("Region");}).reason,"unexpected_table_schema");
});
test("do not borrow a cell when a year is missing, duplicated, or flagged",()=>{
  assert.equal(compare(fixture,{fromYear:2022,toYear:2025}).reason,"year_not_available");
  assert.equal(run(d=>{d.dimension.Tid.category.index["2025"]=1;}).reason,"invalid_axis_or_values");
  for(const val of [null,0,"15277"]) assert.equal(run(d=>{d.value[2]=val;}).reason,"missing_or_flagged_value");
  assert.equal(run(d=>{d.status={"2":".."};}).reason,"missing_or_flagged_value");
});
test("a new footnote cannot silently alter the registered scope",()=>{
  assert.equal(run(d=>{d.dimension.Tid.category.note={"2025":["2025 gjelder bare helårsboliger."]};}).reason,"unreviewed_footnote");
  assert.equal(run(d=>{d.note=["2025 er foreløpig."];}).reason,"unreviewed_footnote");
});

test("the chosen series is exact even when another unflagged kWh series exists",()=>{
  const person={...wanted,seriesCode:"ForbElPers"};
  const d=JSON.parse(fixture);
  d.value[5]=7285;
  const r=compare(JSON.stringify(d),person);
  assert.equal(r.comparison.delta,-100);
  d.status={"5":".."};
  assert.equal(compare(JSON.stringify(d),person).reason,"missing_or_flagged_value");
  assert.equal(compare(JSON.stringify(d),wanted).comparison.delta,-383);
  delete d.status;
  d.dimension.ContentsCode.category.label.ForbElPers="Forbruk av elektrisitet i boliger, per person (kWh)";
  assert.equal(compare(JSON.stringify(d),person).reason,"unexpected_series_scope");
  for (const code of ["ForbEnBolig","constructor",null]) {
    assert.equal(compare(fixture,{...wanted,seriesCode:code}).reason,"unexpected_series_scope");
  }
});
