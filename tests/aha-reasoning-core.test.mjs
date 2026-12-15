import test from "node:test";
import assert from "node:assert/strict";
import {combineConditions,reasonFromPremises} from "../server/ahaReasoningCore.js";
import {evaluateConditionScenario,evaluateDependencyNetwork} from "../server/ahaPairedSourceConflict.js";
const rule=(node,inputs,mode="all",kind="equivalent")=>({node,inputs,mode,kind});
const fact=(node,available)=>({node,available});
test("arbitrary domain IDs and variable arity; explicit unknowns and complete trace",()=>{
  const rules=[rule("leveranse",["kontroll","lager","transport"]),rule("transport",["tog","buss"],"any")];
  const facts=[fact("kontroll",true),fact("lager",true),fact("tog",false),fact("buss",true)];
  const result=reasonFromPremises(rules,facts);
  assert.equal(result.available,true);
  assert.deepEqual(result.trace.map(x=>x.node),["leveranse","transport"]);
  assert.deepEqual(reasonFromPremises(rules,facts.slice(0,-1)).unknown,["buss"]);
  assert.equal(reasonFromPremises(rules,facts.slice(0,-1)).available,null);
  assert.equal(reasonFromPremises(rules,[fact("kontroll",false)]).available,false);
});
test("necessary conditions never license a positive outcome",()=>{
  for(const state of [true,false,null]){
    const result=reasonFromPremises([rule("A",["B"],"all","necessary"),rule("B",["C"],"all","necessary")],[fact("C",state)]);
    assert.equal(result.available,state===false?false:null);
    assert.equal(result.trace.length,2);
  }
});
test("reject cycles, duplicate or contradictory assertions, unconnected rules and unknown types",()=>{
  for(const [rules,facts] of [
    [[rule("A",["B"]),rule("B",["A"])],[]],
    [[rule("A",["B"]),rule("C",["D"])],[]],
    [[rule("A",["B"]),rule("B",["C"]),rule("C",["B"])],[]],
    [[rule("A",["B","B"])],[]],
    [[rule("A",["B"]),rule("A",["C"])],[]],
    [[rule("A",["B"],"xor")],[]],
    [[rule("A",["B"],"all","causal")],[]],
    [[rule("A",["B"])],[fact("B",true),fact("B",false)]],
    [[rule("A",["B"])],[fact("C",true)]],
    [[rule("A",["B"])],[fact("A",true)]],
    [[rule("A",["B"])],[fact("B","true")]]
  ]) assert.equal(reasonFromPremises(rules,facts),null);
});
test("three-valued logic matches an independent exhaustive possible-world oracle",()=>{
  const values=[true,false,null], possible=v=>v===null?[false,true]:[v];
  for(const modeA of ["all","any"]) for(const modeB of ["all","any"])
    for(const kindA of ["necessary","equivalent"]) for(const kindB of ["necessary","equivalent"])
      for(const x of values)for(const y of values)for(const z of values){
        const rules=[rule("A",["B","Z"],modeA,kindA),rule("B",["X","Y"],modeB,kindB)];
        const states=[];
        for(const i of possible(x))for(const j of possible(y))for(const k of possible(z))
          for(const a of [true,false])for(const b of [true,false]){
            const cb=modeB==="all"?i&&j:i||j,ca=modeA==="all"?b&&k:b||k;
            if((kindB==="equivalent"?b===cb:!b||cb)&&(kindA==="equivalent"?a===ca:!a||ca))states.push(a);
          }
        const expected=states.every(Boolean)?true:states.every(v=>!v)?false:null;
        assert.equal(reasonFromPremises(rules,[fact("X",x),fact("Y",y),fact("Z",z)]).available,expected);
      }
});
test("legacy scenario and source-adapter network retain their public results",()=>{
  for(const x of [true,false])for(const y of [true,false]){
    const conditions=[{component:"terminal",working:x},{component:"nett",working:y}];
    const result=evaluateConditionScenario(conditions);
    assert.equal(result.feasible,x&&y);
    for(const c of result.changes)assert.equal(c.feasible,c.component==="terminal"?y:x);
  }
  assert.deepEqual(evaluateDependencyNetwork([rule("selvbetjening",["terminal","nettforbindelse"])],
    [fact("terminal",true),fact("nettforbindelse",false)]),{root:"selvbetjening",available:false,unknown:[],intermediate:[["selvbetjening",false]]});
  assert.equal(combineConditions([null,true],"all"),null);
});
