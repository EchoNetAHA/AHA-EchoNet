// Research-only register of editorially curated numbers. It verifies literal
// anchors and explicit metadata contracts, NOT the truth of semantic metadata.
// No model extraction, network calls or arbitrary text-to-expression execution.
import {calculate,compareQuantities} from "./quantity-check.mjs";
const requiredContext=["measure","geography","population","definition","denominator","aggregation","statistic"];
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const unitTokens=Object.freeze({Wh:"Wh",kWh:"kWh",MWh:"MWh",GWh:"GWh",TWh:"TWh",W:"W",kW:"kW",MW:"MW",GW:"GW",h:"h",min:"min",s:"s",day:"day",m:"m",km:"km",m2:"m2",km2:"km2",m3:"m3",L:"L",kg:"kg",g:"g",t:"t",NOK:"NOK","%":"%","prosent":"%"});
const fail=(reason)=>{throw Error(reason);};
const builtRegisters=new WeakSet();
export function parseNorwegianNumber(token){
 if(typeof token!=="string"||!/^[-−]?(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:,\d+)?$/u.test(token))fail("invalid_numeric_token");
 const n=Number(token.replace(/[ \u00a0\u202f]/gu,"").replace("−","-").replace(",","."));
 if(!Number.isFinite(n)||Math.abs(n)>Number.MAX_SAFE_INTEGER)fail("invalid_numeric_token");
 return n;
}
function period(p){
 if(p===null)return null;
 if(!p||!Number.isInteger(p.start_year)||!Number.isInteger(p.end_year)||p.start_year<1||p.end_year>9999||p.start_year>p.end_year)fail("invalid_period");
 return {start_year:p.start_year,end_year:p.end_year};
}
function literalAnchor(source,record){
 if(!nonempty(record.quote)||!source.text.includes(record.quote)||record.quote.length>2000)fail("unanchored_quote");
 const quoteStart=source.text.indexOf(record.quote);
 if(quoteStart!==source.text.lastIndexOf(record.quote))fail("ambiguous_quote");
 const start=record.token_offset;
 if(!Number.isInteger(start)||start<0||typeof record.number_token!=="string"||typeof record.unit_token!=="string")fail("invalid_token_offset");
 const end=start+record.number_token.length;
 if(record.quote.slice(start,end)!==record.number_token)fail("unanchored_number");
 // Require the complete token, including grouping and sign, rather than a
 // substring of another number. Unit is an immediately following literal token.
 const before=source.text.slice(0,quoteStart+start),after=record.quote.slice(end);
 if(/[\d,−-]$/u.test(before)||/\d[ \u00a0\u202f]$/u.test(before))fail("partial_number");
 const suffix=after.match(/^[ \u00a0\u202f]+/u)?.[0]??"";
 if(!suffix&&record.unit_token!=="%")fail("unanchored_unit");
 const unitStart=end+suffix.length;
 if(record.quote.slice(unitStart,unitStart+record.unit_token.length)!==record.unit_token||/^[\p{L}\p{N}]/u.test(source.text.slice(quoteStart+unitStart+record.unit_token.length)))fail("unanchored_unit");
 return parseNorwegianNumber(record.number_token);
}
export function buildQuantityRegister({sources,records}){
 if(!Array.isArray(sources)||!Array.isArray(records)||!sources.length||records.length>200||new Set(sources.map(s=>s.id)).size!==sources.length||sources.some(s=>!nonempty(s?.id)||!nonempty(s.text)||!nonempty(s.url)))fail("invalid_register_input");
 const result=Object.create(null);
 for(const r of records){
  if(!r||!nonempty(r.id)||Object.hasOwn(result,r.id)||r.id.length>80)fail("invalid_record_id");
  const source=sources.find(s=>s.id===r.source_id);
  if(!source)fail("unknown_source");
  const value=literalAnchor(source,r);
  if(!Object.hasOwn(unitTokens,r.unit_token))fail("unsupported_unit_token");
  const base=unitTokens[r.unit_token];
  if(!r.context||!requiredContext.every(k=>r.context[k]===null||nonempty(r.context[k])))fail("invalid_context");
  const context=Object.fromEntries(requiredContext.map(k=>[k,r.context[k]]));
  const unit=r.unit;
  // Per-unit normalization is explicit editorial metadata; it is not inferred
  // from a bare unit token. Context remains necessary to distinguish denominators.
  const perUnit=(base==="kWh"||base==="NOK")&&unit===base+"/count"&&context.aggregation==="per_unit"&&nonempty(context.denominator)&&context.denominator!=="none";
  if(unit!==base&&!perUnit)fail("unit_mapping_mismatch");
  if(context.aggregation==="per_unit"&&!perUnit)fail("unsupported_denominator_unit");
  if(context.aggregation!=="per_unit"&&context.denominator!==null&&context.denominator!=="none")fail("inconsistent_denominator");
  if(context.statistic!==null&&!["level","change_rate"].includes(context.statistic))fail("unsupported_statistic");
  if(context.statistic==="change_rate"&&unit!=="%")fail("invalid_change_rate_unit");
  result[r.id]=Object.freeze({id:r.id,value,unit,context:Object.freeze(context),period:Object.freeze(period(r.period)),evidence:Object.freeze({source_id:source.id,url:source.url,quote:r.quote,number_token:r.number_token,unit_token:r.unit_token,token_offset:r.token_offset}),provenance:"editorially_mapped_excerpt"});
 }
 builtRegisters.add(result);
 return Object.freeze(result);
}
const ref=id=>({op:"ref",id});
function pair(register,left,right,mode){
 if(!builtRegisters.has(register))return {status:"invalid",reason:"unvalidated_register"};
 if(!Object.hasOwn(register,left)||!Object.hasOwn(register,right))return {status:"unknown",reason:"missing_registered_input"};
 const a=register[left],b=register[right];
 if(requiredContext.some(k=>a.context[k]===null||b.context[k]===null)||!a.period||!b.period)return {status:"unknown",reason:"incomplete_context"};
 const differences=requiredContext.filter(k=>a.context[k]!==b.context[k]);
 if(differences.length)return {status:"incomparable",reason:"context_mismatch",differences};
 if(a.context.statistic!=="level")return {status:"unknown",reason:"unsupported_statistic"};
 const samePeriod=a.period.start_year===b.period.start_year&&a.period.end_year===b.period.end_year;
 if(mode==="same_period"&&!samePeriod)return {status:"incomparable",reason:"period_mismatch"};
 if(mode==="change"){
  if(a.period.start_year<=b.period.end_year)return {status:"incomparable",reason:"period_order_or_overlap"};
  if(a.period.end_year-a.period.start_year!==b.period.end_year-b.period.start_year)return {status:"incomparable",reason:"period_duration_mismatch"};
 }
 return {a,b,inputs:{[left]:{value:a.value,unit:a.unit},[right]:{value:b.value,unit:b.unit}}};
}
export function compareRegisteredLevels({register,left,right,relation}){
 const p=pair(register,left,right,"same_period");if(p.status)return p;
 return {...compareQuantities({left:ref(left),right:ref(right),relation,inputs:p.inputs}),basis:"same_curated_context_and_period",evidence:[p.a.evidence,p.b.evidence]};
}
export function changeBetweenRegisteredLevels({register,current,previous,output_unit="%"}){
 const p=pair(register,current,previous,"change");if(p.status)return p;
 const expression={op:output_unit==="%"?"relative_change":"sub",left:ref(current),right:ref(previous)};
 return {...calculate({expression,inputs:p.inputs,output_unit}),basis:"same_curated_context_ordered_periods",periods:[p.b.period,p.a.period],evidence:[p.a.evidence,p.b.evidence]};
}
