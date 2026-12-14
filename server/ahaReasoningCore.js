// Domain-neutral, bounded, monotone reasoning over explicitly supplied premises.
// A caller must establish source provenance and scope before constructing rules.
// "necessary" means node implies the condition, not the converse.
// "equivalent" means the condition is necessary and sufficient within the model.
// No assertion of observed outcomes or causality is made here.
const validId = id => typeof id==="string" && id.length>0 && id.length<=100 && id.trim()===id && !/[\x00-\x1f]/u.test(id);
const validValue = v => v===true || v===false || v===null;
export function combineConditions(values,mode) {
  if(!Array.isArray(values)||!values.length||values.some(v=>!validValue(v))) return null;
  if(mode==="all") return values.includes(false)?false:values.every(v=>v===true)?true:null;
  if(mode==="any") return values.includes(true)?true:values.every(v=>v===false)?false:null;
  return null;
}
export function reasonFromPremises(rules,observations) {
  if(!Array.isArray(rules)||!Array.isArray(observations)||!rules.length||rules.length>32||observations.length>64) return null;
  const byNode=new Map(),facts=new Map(),referenced=new Set();
  for(const rule of rules) {
    if(!rule||!validId(rule.node)||!["all","any"].includes(rule.mode)||
        !["necessary","equivalent"].includes(rule.kind)||!Array.isArray(rule.inputs)||
        rule.inputs.length<1||rule.inputs.length>16||new Set(rule.inputs).size!==rule.inputs.length||
        rule.inputs.some(n=>!validId(n)||n===rule.node)||byNode.has(rule.node)) return null;
    byNode.set(rule.node,rule);
    rule.inputs.forEach(n=>referenced.add(n));
  }
  const roots=[...byNode.keys()].filter(n=>!referenced.has(n));
  if(roots.length!==1) return null;
  for(const fact of observations) {
    if(!fact||!referenced.has(fact.node)||byNode.has(fact.node)||!validValue(fact.available)||facts.has(fact.node)) return null;
    facts.set(fact.node,fact.available);
  }
  const visiting=new Set(),memo=new Map(),trace=new Map();
  let invalid=false;
  function evaluate(node) {
    if(memo.has(node)) return memo.get(node);
    if(visiting.has(node)){invalid=true;return null;}
    const rule=byNode.get(node);
    if(!rule) return facts.get(node)??null;
    visiting.add(node);
    const inputs=rule.inputs.map(n=>({node:n,available:evaluate(n)}));
    visiting.delete(node);
    const condition=combineConditions(inputs.map(x=>x.available),rule.mode);
    const value=rule.kind==="necessary"&&condition===true?null:condition;
    memo.set(node,value);
    trace.set(node,{node,kind:rule.kind,mode:rule.mode,inputs,condition,available:value});
    return value;
  }
  const root=roots[0],available=evaluate(root);
  if(invalid||memo.size!==rules.length) return null;
  return {root,available,unknown:[...referenced].filter(n=>!byNode.has(n)&&(facts.get(n)??null)===null).sort(),
    intermediate:[...memo].sort(([a],[b])=>a.localeCompare(b)),
    trace:[...trace.values()].sort((a,b)=>a.node.localeCompare(b.node))};
}
