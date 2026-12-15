// Research-only qualitative premise register. Exact evidence anchors + curated
// semantic assessments. A source reference is not by itself evidence of truth.
// No automatic entailment, language extraction or inference from silence.
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const fail=code=>{throw Error(code);};
const validated=new WeakSet();
const scopeKeys=["population","setting","outcome","period","condition"];
const relations=["supports","contradicts","not_addressed","uncertain"];
const strengths=["observation","association","causal","definition","hypothesis","recommendation"];
const levels={observation:0,association:1,causal:2};
function scopeOf(scope){
 if(!scope||!scopeKeys.every(k=>scope[k]===null||nonempty(scope[k])))fail("invalid_premise_scope");
 return Object.freeze(Object.fromEntries(scopeKeys.map(k=>[k,scope[k]])));
}
function uniqueIds(ids,allowed){
 return Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(id=>allowed.includes(id));
}
export function buildPremiseRegister({sources,premises,assessments}){
 if(!Array.isArray(sources)||sources.length<2||sources.length>20||sources.some(s=>!nonempty(s?.id)||!nonempty(s.text)||!nonempty(s.url))||new Set(sources.map(s=>s.id)).size!==sources.length||
 !Array.isArray(premises)||premises.length>200||!Array.isArray(assessments)||assessments.length>1000)fail("invalid_premise_register");
 const p=Object.create(null),a=Object.create(null);
 for(const row of premises){
  if(!row||!nonempty(row.id)||Object.hasOwn(p,row.id)||!nonempty(row.statement)||!strengths.includes(row.strength))fail("invalid_premise");
  p[row.id]=Object.freeze({id:row.id,statement:row.statement,strength:row.strength,scope:scopeOf(row.scope)});
  a[row.id]=Object.create(null);
 }
 for(const row of assessments){
  const premise=p[row?.premise_id],source=sources.find(s=>s.id===row?.source_id);
  if(!premise||!source||Object.hasOwn(a[premise.id],source.id)||!relations.includes(row.relation)||!nonempty(row.reason)||!Array.isArray(row.quotes)||row.quotes.length>8||new Set(row.quotes).size!==row.quotes.length)fail("invalid_premise_assessment");
  if(row.quotes.some(q=>!nonempty(q)||q.length<12||q.length>2000||!source.text.includes(q)))fail("unanchored_premise_evidence");
  if(["supports","contradicts"].includes(row.relation)&&!row.quotes.length)fail("missing_premise_evidence");
  // Silence can only describe the supplied excerpt. It is not evidence that
  // the full original publication excludes or disproves the proposition.
  a[premise.id][source.id]=Object.freeze({source_id:source.id,url:source.url,relation:row.relation,reason:row.reason,quotes:Object.freeze([...row.quotes]),scope:scopeOf(row.scope),strength:row.strength===null?null:strengths.includes(row.strength)?row.strength:fail("invalid_assessment_strength")});
 }
 for(const id of Object.keys(a))Object.freeze(a[id]);
 const register=Object.freeze({premises:Object.freeze(p),assessments:Object.freeze(a),source_ids:Object.freeze(sources.map(s=>s.id)),provenance:"editorially_assessed_supplied_excerpts"});
 validated.add(register);
 return register;
}
function strengthFits(actual,requested){
 if(actual===requested)return true;
 return Object.hasOwn(levels,actual)&&Object.hasOwn(levels,requested)&&levels[actual]>=levels[requested];
}
function checkScope(actual,requested){
 // Strict identity is a conservative comparability policy, not an ontology.
 // Unknown fields do not become universal scope.
 const unknown=scopeKeys.filter(k=>actual[k]===null||requested[k]===null);
 const differences=scopeKeys.filter(k=>actual[k]!==null&&requested[k]!==null&&actual[k]!==requested[k]);
 return {unknown,differences};
}
export function checkAttribution({register,premise_id,source_ids,scope,strength}){
 if(!validated.has(register))return {status:"invalid",reason:"unvalidated_premise_register"};
 const premise=register.premises[premise_id];
 if(!premise||!uniqueIds(source_ids,register.source_ids)||!strengths.includes(strength))return {status:"invalid",reason:"invalid_attribution_request"};
 let requested;try{requested=scopeOf(scope)}catch{return {status:"invalid",reason:"invalid_scope"}}
 const premiseScope=checkScope(premise.scope,requested);
 if(premiseScope.differences.length)return {status:"unsupported",reason:"premise_scope_mismatch",differences:premiseScope.differences};
 if(premiseScope.unknown.length)return {status:"unknown",reason:"premise_scope_unknown",fields:premiseScope.unknown};
 if(!strengthFits(premise.strength,strength))return {status:"unsupported",reason:"premise_strength_mismatch"};
 const checks=source_ids.map(id=>{
  const row=register.assessments[premise_id][id];
  if(!row)return {source_id:id,status:"unknown",reason:"not_assessed"};
  const base={source_id:id,evidence:row};
  if(row.relation==="not_addressed")return {...base,status:"unsupported",reason:"not_addressed_in_excerpt"};
  if(row.relation==="uncertain")return {...base,status:"unknown",reason:"uncertain_assessment"};
  const s=checkScope(row.scope,requested);
  if(s.differences.length)return {...base,status:"unsupported",reason:"source_scope_mismatch",differences:s.differences};
  if(s.unknown.length)return {...base,status:"unknown",reason:"source_scope_unknown",fields:s.unknown};
  if(row.relation==="contradicts")return {...base,status:"contradicted",reason:"curated_contradictory_evidence"};
  if(row.strength===null)return {...base,status:"unknown",reason:"unknown_evidence_strength"};
  if(!strengthFits(row.strength,strength))return {...base,status:"unsupported",reason:"evidence_strength_mismatch"};
  return {...base,status:"supported"};
 });
 const status=checks.some(c=>c.status==="contradicted")?"contradicted":checks.some(c=>c.status==="unsupported")?"unsupported":checks.some(c=>c.status==="unknown")?"unknown":"supported";
 return {status,checks,basis:"curated_per_source_assessments_not_automatic_entailment"};
}
// A conjunction may combine different supported premises from different
// sources. It must never be reinterpreted as each source supporting each premise.
export function checkPremiseBundle({register,attributions}){
 if(!validated.has(register)||!Array.isArray(attributions)||!attributions.length||attributions.length>40)return {status:"invalid",reason:"invalid_bundle"};
 const checks=attributions.map(a=>checkAttribution({...a,register}));
 const status=["invalid","contradicted","unsupported","unknown"].find(s=>checks.some(c=>c.status===s))??"supported";
 const sources=[...new Set(checks.flatMap(c=>(c.checks??[]).filter(s=>s.status==="supported").map(s=>s.source_id)))];
 return {status,checks,sources,all_premises_supported:status==="supported",cross_source_basis:status==="supported"&&sources.length>1,conclusion_status:"not_evaluated"};
}
