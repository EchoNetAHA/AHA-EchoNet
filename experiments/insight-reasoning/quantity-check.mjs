// Research-only arithmetic kernel. Explicit typed inputs, no language heuristics,
// eval, network calls or claim-specific exceptions. Does not verify the extraction
// of a number, its population, period, definition or source provenance.
const dimensions=["energy","time","length","mass","count","currency"];
const dim=(...pairs)=>dimensions.map(k=>pairs.find(p=>p[0]===k)?.[1]??0);
const units=Object.freeze({
 "1":{scale:1,d:dim()},"%":{scale:0.01,d:dim()},
 "Wh":{scale:1,d:dim(["energy",1])},"kWh":{scale:1e3,d:dim(["energy",1])},
 "MWh":{scale:1e6,d:dim(["energy",1])},"GWh":{scale:1e9,d:dim(["energy",1])},"TWh":{scale:1e12,d:dim(["energy",1])},
 "W":{scale:1,d:dim(["energy",1],["time",-1])},"kW":{scale:1e3,d:dim(["energy",1],["time",-1])},
 "MW":{scale:1e6,d:dim(["energy",1],["time",-1])},"GW":{scale:1e9,d:dim(["energy",1],["time",-1])},
 "h":{scale:1,d:dim(["time",1])},"min":{scale:1/60,d:dim(["time",1])},"s":{scale:1/3600,d:dim(["time",1])},"day":{scale:24,d:dim(["time",1])},
 "m":{scale:1,d:dim(["length",1])},"km":{scale:1e3,d:dim(["length",1])},
 "m2":{scale:1,d:dim(["length",2])},"km2":{scale:1e6,d:dim(["length",2])},
 "m3":{scale:1,d:dim(["length",3])},"L":{scale:0.001,d:dim(["length",3])},
 "kg":{scale:1,d:dim(["mass",1])},"g":{scale:0.001,d:dim(["mass",1])},"t":{scale:1e3,d:dim(["mass",1])},
 "count":{scale:1,d:dim(["count",1])},"kWh/count":{scale:1e3,d:dim(["energy",1],["count",-1])},
 "NOK":{scale:1,d:dim(["currency",1])},"NOK/count":{scale:1,d:dim(["currency",1],["count",-1])}
});
const same=(a,b)=>a.every((v,i)=>v===b[i]);
const issue=(code)=>{throw Object.assign(new Error(code),{code});};
function unit(name){if(typeof name!=="string"||!Object.hasOwn(units,name))issue("unsupported_unit");return units[name];}
function finite(n){if(typeof n!=="number"||!Number.isFinite(n))issue("invalid_number");return n;}
function readQuantity(q){
 if(!q||typeof q!=="object"||Array.isArray(q))issue("invalid_quantity");
 const u=unit(q.unit);
 return {n:finite(finite(q.value)*u.scale),d:u.d};
}
function evaluate(expr,inputs,budget,depth=0){
 if(++budget.nodes>128||depth>16)issue("expression_budget");
 if(!expr||typeof expr!=="object"||Array.isArray(expr))issue("invalid_expression");
 if(expr.op==="ref"){
  if(typeof expr.id!=="string"||!Object.hasOwn(inputs,expr.id)||inputs[expr.id]===null)issue("missing_input");
  budget.refs.add(expr.id);return readQuantity(inputs[expr.id]);
 }
 if(expr.op==="literal")return readQuantity(expr);
 if(!["add","sub","mul","div","relative_change"].includes(expr.op))issue("unsupported_operation");
 const a=evaluate(expr.left,inputs,budget,depth+1),b=evaluate(expr.right,inputs,budget,depth+1);
 if(["add","sub","relative_change"].includes(expr.op)&&!same(a.d,b.d))issue("dimension_mismatch");
 if(expr.op==="add"||expr.op==="sub")return {n:finite(expr.op==="add"?a.n+b.n:a.n-b.n),d:a.d};
 if(expr.op==="relative_change"){
  // left=new value, right=old value; percent change is undefined at zero baseline.
  if(b.n===0)issue("zero_denominator");
  return {n:finite((a.n-b.n)/b.n),d:dim()};
 }
 if(expr.op==="div"&&b.n===0)issue("zero_denominator");
 const sign=expr.op==="mul"?1:-1;
 return {n:finite(expr.op==="mul"?a.n*b.n:a.n/b.n),d:a.d.map((v,i)=>v+sign*b.d[i])};
}
function resultError(e){
 const reason=e?.code??"invalid_request";
 return {status:["missing_input","unsupported_unit","unsupported_operation","zero_denominator"].includes(reason)?"unknown":"invalid",reason};
}
export function calculate({expression,inputs={},output_unit}={}){
 try{
  if(!inputs||typeof inputs!=="object"||Array.isArray(inputs))issue("invalid_inputs");
  const budget={nodes:0,refs:new Set()},r=evaluate(expression,inputs,budget),u=unit(output_unit);
  if(!same(r.d,u.d))issue("dimension_mismatch");
  return {status:"calculated",value:finite(r.n/u.scale),unit:output_unit,input_ids:[...budget.refs]};
 }catch(e){return resultError(e);}
}
export function compareQuantities({left,right,relation,inputs={},relative_tolerance=0,absolute_tolerance=0}={}){
 try{
  if(!["eq","lt","lte","gt","gte"].includes(relation))issue("unsupported_operation");
  if(!inputs||typeof inputs!=="object"||Array.isArray(inputs))issue("invalid_inputs");
  if(!Number.isFinite(relative_tolerance)||relative_tolerance<0||relative_tolerance>0.01||
     !Number.isFinite(absolute_tolerance)||absolute_tolerance<0)issue("invalid_tolerance");
  // Absolute tolerance is in canonical units (Wh, h, m, kg, count, NOK).
  const budget={nodes:0,refs:new Set()},a=evaluate(left,inputs,budget),b=evaluate(right,inputs,budget);
  if(!same(a.d,b.d))issue("dimension_mismatch");
  const delta=finite(a.n-b.n),tol=finite(Math.max(absolute_tolerance,relative_tolerance*Math.max(Math.abs(a.n),Math.abs(b.n))));
  const holds=relation==="eq"?Math.abs(delta)<=tol:relation==="lt"?delta< -tol:relation==="lte"?delta<=tol:relation==="gt"?delta>tol:delta>= -tol;
  return {status:holds?"holds":"does_not_hold",relation,input_ids:[...budget.refs],canonical_difference:delta};
 }catch(e){return resultError(e);}
}
