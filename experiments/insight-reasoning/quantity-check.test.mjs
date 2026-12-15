import test from "node:test";
import assert from "node:assert/strict";
import {calculate,compareQuantities} from "./quantity-check.mjs";
const q=(value,unit)=>({op:"literal",value,unit});
const ref=id=>({op:"ref",id});
const op=(op,left,right)=>({op,left,right});
const calc=(expression,output_unit,inputs={})=>calculate({expression,output_unit,inputs});
const cmp=(left,right,relation,inputs={})=>compareQuantities({left,right,relation,inputs});
test("energy units convert without changing dimension",()=>{
 assert.equal(calc(q(40.4,"TWh"),"GWh").value,40400);
 assert.equal(calc(q(1,"GW"),"GWh").reason,"dimension_mismatch");
});
test("P13: power cannot be numerically compared with energy",()=>{
 for(const relation of ["eq","lt","lte","gt","gte"]){
  assert.deepEqual(cmp(q(700,"GW"),q(700,"GWh"),relation),{status:"invalid",reason:"dimension_mismatch"});
 }
});
test("power times time is energy; numerical inequality depends on duration",()=>{
 assert.equal(calc(op("mul",q(700,"GW"),q(0.5,"h")),"GWh").value,350);
 assert.equal(calc(op("mul",q(700,"GW"),q(2,"h")),"GWh").value,1400);
 assert.equal(cmp(op("mul",q(700,"GW"),q(2,"h")),q(700,"GWh"),"gt").status,"holds");
});
test("missing duration remains unknown rather than a false quantity",()=>{
 const expression=op("mul",ref("power"),ref("duration"));
 assert.deepEqual(calc(expression,"GWh",{power:{value:700,unit:"GW"},duration:null}),{status:"unknown",reason:"missing_input"});
});
test("P02: 383 kWh per household and relative decrease of about 2.45 percent",()=>{
 const inputs={old:{value:15660,unit:"kWh/count"},next:{value:15277,unit:"kWh/count"}};
 assert.equal(calc(op("sub",ref("old"),ref("next")),"kWh/count",inputs).value,383);
 const result=calc(op("relative_change",ref("next"),ref("old")),"%",inputs);
 assert.equal(result.status,"calculated");assert.ok(Math.abs(result.value+2.44572158365)<1e-9);
 assert.deepEqual(result.input_ids,["next","old"]);
});
test("population denominators cannot be silently removed",()=>{
 assert.equal(cmp(q(1,"kWh/count"),q(1,"kWh"),"eq").reason,"dimension_mismatch");
 assert.equal(calc(op("mul",q(15000,"kWh/count"),q(2000,"count")),"MWh").value,30000);
});
test("ratios and percentage point differences are dimensionless",()=>{
 const r=calc(op("sub",q(-1.2,"%"),q(-2.44572158365,"%")),"%");
 assert.ok(Math.abs(r.value-1.24572158365)<1e-10);
});
test("compatible quantities can be summed across scales",()=>{
 assert.equal(calc(op("add",q(1,"km"),q(500,"m")),"m").value,1500);
 assert.equal(cmp(q(1,"km2"),q(1000000,"m2"),"eq").status,"holds");
 assert.equal(calc(op("add",q(1,"kg"),q(1,"L")),"kg").reason,"dimension_mismatch");
});
test("arithmetic distinguishes false comparisons from invalid dimensions",()=>{
 assert.equal(cmp(q(7,"kg"),q(6,"kg"),"lt").status,"does_not_hold");
 assert.equal(cmp(q(7,"kg"),q(6,"kg"),"gt").status,"holds");
});
test("zero denominators and unsupported units do not yield a number",()=>{
 assert.deepEqual(calc(op("relative_change",q(10,"count"),q(0,"count")),"%"),{status:"unknown",reason:"zero_denominator"});
 assert.equal(calc(q(1,"unregistered"),"1").status,"unknown");
 assert.equal(calc(op("div",q(1,"kWh"),q(0,"h")),"kW").reason,"zero_denominator");
});
test("malformed, nonfinite, overflow and excessive expressions are blocked",()=>{
 assert.equal(calc(q(Infinity,"kg"),"kg").status,"invalid");
 assert.equal(calc(q(1e308,"TWh"),"Wh").status,"invalid");
 assert.equal(calc(q("700","GW"),"GW").status,"invalid");
 let expression=q(1,"1");for(let i=0;i<20;i++)expression=op("add",expression,q(1,"1"));
 assert.equal(calc(expression,"1").reason,"expression_budget");
});
test("tolerances are explicit and unsupported operations fail closed",()=>{
 assert.equal(compareQuantities({left:q(1,"m"),right:q(1.00001,"m"),relation:"eq",absolute_tolerance:0.0001}).status,"holds");
 assert.equal(compareQuantities({left:q(1,"m"),right:q(1,"m"),relation:"eq",relative_tolerance:2}).reason,"invalid_tolerance");
 assert.equal(calc({op:"eval",code:"anything"},"1").reason,"unsupported_operation");
});

test("replay the documented numerical inputs from frozen calibration, without automated extraction",async()=>{
 const {readFile}=await import("node:fs/promises");
 const corpus=JSON.parse(await readFile(new URL("./calibration-public.json",import.meta.url),"utf8"));
 const p02=corpus.find(c=>c.id==="P02"),p13=corpus.find(c=>c.id==="P13");
 // Manually curated values, checked against the exact frozen excerpts.
 // This does not establish correctness of an arbitrary number extractor.
 assert.match(p02.sources[0].text,/15 660 kWh i 2024 og 15 277 kWh i 2025/);
 assert.match(p02.sources[1].text,/reduksjon på 1,2 prosent fra 2024/);
 assert.match(p13.sources[0].text,/700 GW/);
 const inputs={previous:{value:15660,unit:"kWh/count"},current:{value:15277,unit:"kWh/count"},power:{value:700,unit:"GW"},duration:null};
 const change=calc(op("relative_change",ref("current"),ref("previous")),"%",inputs);
 assert.equal(change.status,"calculated");
 assert.ok(Math.abs(change.value+2.44572158365)<1e-9);
 assert.equal(calc(op("mul",ref("power"),ref("duration")),"GWh",inputs).status,"unknown");
 assert.equal(cmp(ref("power"),q(700,"GWh"),"lt",inputs).reason,"dimension_mismatch");
});
