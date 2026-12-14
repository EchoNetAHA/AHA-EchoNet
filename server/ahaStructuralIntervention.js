import {auditResearchMethodSources} from "./ahaResearchSourceLineage.js";
import {planImperfectObservations} from "./ahaImperfectResearchPlanning.js";
import {planResourceConstrainedObservations} from "./ahaResourceResearchPlanning.js";
// Deterministic binary structural equations, not causal discovery.
// Counterfactuals keep the same explicit exogenous assignment and replace
// one structural equation; descendants are then recomputed.
const valid=x=>typeof x==="string"&&x.length>0&&x.length<=60&&x.trim()===x;
export function evaluateStructuralIntervention(equations,background,intervention,target,observed=[]){
  if(!Array.isArray(equations)||!equations.length||equations.length>12||!Array.isArray(background)||!background.length||
    !Array.isArray(observed)||!intervention||!valid(intervention.node)||typeof intervention.value!=="boolean"||
    !valid(target)||target===intervention.node)return null;
  const rules=new Map(),roots=new Map();
  for(const e of equations){
    if(!e||!valid(e.node)||rules.has(e.node)||!Array.isArray(e.inputs)||!["all","any","not"].includes(e.op)||
      !e.inputs.length||e.inputs.length>4||(e.op==="not"&&e.inputs.length!==1)||
      new Set(e.inputs).size!==e.inputs.length||e.inputs.some(x=>!valid(x)||x===e.node))return null;
    rules.set(e.node,e);
  }
  for(const f of background){
    if(!f||!valid(f.node)||typeof f.value!=="boolean"||roots.has(f.node)||rules.has(f.node))return null;
    roots.set(f.node,f.value);
  }
  if(rules.size+roots.size>16||!rules.has(target)||!rules.has(intervention.node))return null;
  const referenced=new Set(equations.flatMap(e=>e.inputs));
  if([...referenced].some(x=>!rules.has(x)&&!roots.has(x))||[...roots.keys()].some(x=>!referenced.has(x)))return null;
  // Validate the entire graph before replacing an equation. A cycle must
  // not become acceptable simply because the intervention breaks it.
  const active=new Set(),visited=new Set(),order=[];
  function visit(n){
    if(roots.has(n)||visited.has(n))return true;
    if(active.has(n))return false;
    active.add(n);
    for(const x of rules.get(n).inputs)if(!visit(x))return false;
    active.delete(n);visited.add(n);order.push(n);return true;
  }
  if([...rules.keys()].some(n=>!visit(n)))return null;
  function compute(action){
    const values=new Map(roots),trace=[];
    for(const node of order){
      const e=rules.get(node),inputs=e.inputs.map(n=>({node:n,value:values.get(n)}));
      const intervened=action?.node===node;
      const value=intervened?action.value:e.op==="not"?!inputs[0].value:e.op==="all"?inputs.every(x=>x.value):inputs.some(x=>x.value);
      values.set(node,value);trace.push({node,op:e.op,inputs,value,intervened});
    }
    return {values,trace};
  }
  const before=compute(null);
  const seen=new Set();
  for(const f of observed){
    if(!f||!before.values.has(f.node)||typeof f.value!=="boolean"||seen.has(f.node)||before.values.get(f.node)!==f.value)return null;
    seen.add(f.node);
  }
  const after=compute(intervention);
  const changed=[...rules.keys()].filter(n=>before.values.get(n)!==after.values.get(n)).sort();
  return {target,intervention:{...intervention},baseline:before.values.get(target),counterfactual:after.values.get(target),
    targetChanged:before.values.get(target)!==after.values.get(target),changed,
    baselineTrace:before.trace,counterfactualTrace:after.trace,background:[...roots].sort(([a],[b])=>a.localeCompare(b)).map(([node,value])=>({node,value}))};
}
// Enumerate explicitly unknown binary background variables. A compatible
// assignment is a possible world under the model, not a probability mass.
export function evaluateInterventionSensitivity(equations,background,intervention,target,observed=[]){
  if(!Array.isArray(background)||!background.length||background.length>16||
    background.some(f=>!f||!valid(f.node)||![true,false,null].includes(f.value))||
    new Set(background.map(f=>f.node)).size!==background.length||
    !Array.isArray(observed)||observed.some(f=>!f||!valid(f.node)||typeof f.value!=="boolean")||
    new Set(observed.map(f=>f.node)).size!==observed.length)return null;
  const unknown=background.filter(f=>f.value===null).map(f=>f.node).sort();
  if(!unknown.length||unknown.length>8)return null;
  const worlds=[],byMask=new Map(),transitions={"0->0":0,"0->1":0,"1->0":0,"1->1":0};
  for(let mask=0;mask<2**unknown.length;mask++){
    const assignment=background.map(f=>({...f,value:f.value===null?Boolean(mask&(1<<unknown.indexOf(f.node))):f.value}));
    // Validate every completed model separately from observation filtering.
    const r=evaluateStructuralIntervention(equations,assignment,intervention,target);
    if(!r)return null;
    const values=new Map([...r.background,...r.baselineTrace].map(f=>[f.node,f.value]));
    if(observed.some(f=>!values.has(f.node)))return null;
    if(observed.some(f=>values.get(f.node)!==f.value))continue;
    const w={mask,background:r.background,baseline:r.baseline,counterfactual:r.counterfactual,
      delta:Number(r.counterfactual)-Number(r.baseline)};
    worlds.push(w);byMask.set(mask,w);
    transitions[Number(w.baseline)+"->"+Number(w.counterfactual)]++;
  }
  if(!worlds.length)return null;
  const possible=key=>[...new Set(worlds.map(w=>w[key]))].sort((a,b)=>Number(a)-Number(b));
  const baselineValues=possible("baseline"),counterfactualValues=possible("counterfactual"),deltas=possible("delta");
  // A witness changes exactly one uncertain background input while all
  // other inputs stay fixed; both worlds must satisfy baseline observations.
  const sensitivity=unknown.map((node,i)=>{
    let outcomeWitness=null,effectWitness=null,comparablePairs=0;
    for(const w of worlds){
      if(w.mask&(1<<i))continue;
      const other=byMask.get(w.mask|(1<<i));if(!other)continue;
      comparablePairs++;
      if(!outcomeWitness&&w.counterfactual!==other.counterfactual)outcomeWitness=[w,other];
      if(!effectWitness&&w.delta!==other.delta)effectWitness=[w,other];
    }
    return {node,comparablePairs,outcomeWitness,effectWitness};
  });
  return {target,intervention:{...intervention},unknown,worlds,transitions,
    totalAssignments:2**unknown.length,compatibleAssignments:worlds.length,
    baselineValues,counterfactualValues,deltas,
    outcomeRobust:counterfactualValues.length===1,effectRobust:deltas.length===1,sensitivity};
}
const label="«([\\p{L}\\p{N}][\\p{L}\\p{N} -]{0,59})»";
const header=/^(Intervensjonsmodell|Intervensjonsscenario) for sak ([A-ZÆØÅ][A-ZÆØÅ0-9-]{2,39})\.$/u;
const equation=new RegExp("^"+label+" er aktiv hvis og bare hvis (.+) er aktiv\\.$","u");
const negation=new RegExp("^"+label+" er aktiv hvis og bare hvis "+label+" er inaktiv\\.$","u");
const root=new RegExp("^Bakgrunnsvariabel "+label+" er (aktiv|inaktiv|uavklart)\\.$","u");
const observed=new RegExp("^Observert "+label+" er (aktiv|inaktiv)\\.$","u");
const intervention=new RegExp("^Sett "+label+" til (aktiv|inaktiv) uavhengig av modellregelen\\.$","u");
const proposedObservation=new RegExp("^Mulig ny observasjon er "+label+"\\.$","u");
const target=new RegExp("^Vurder "+label+" med samme bakgrunnsverdier\\.$","u");
const tokens=new RegExp(label,"gu");
function parseInputs(text){
  const names=[...text.matchAll(tokens)].map(m=>m[1]),qs=names.map(n=>"«"+n+"»");
  if(names.length===1&&text===qs[0])return {op:"all",inputs:names};
  if(names.length<2||names.length>4)return null;
  for(const [sep,op] of [[" og ","all"],[" eller ","any"]]){
    if(text===qs.slice(0,-1).join(", ")+sep+qs.at(-1))return {op,inputs:names};
  }
  return null;
}
function read(text,source){
  if(typeof text!=="string"||text.length>420||!text.trimEnd().endsWith("."))return null;
  const spans=[];let start=0;
  for(const m of text.matchAll(/\.(?=\s|$)/gu)){
    const end=m.index+1,raw=text.slice(start,end),quote=raw.trim();
    if(!quote)return null;
    const offset=start+raw.indexOf(quote);spans.push({source,quote,start:offset,end:offset+quote.length});start=end;
  }
  if(text.slice(start).trim()||spans.length<2||spans.length>15)return null;
  const [h,...body]=spans,m=header.exec(h.quote);if(!m)return null;
  const d={role:m[1],id:m[2],header:h,equations:[],background:[],observed:[],interventions:[],targets:[],candidates:[]};
  for(const evidence of body){
    let a;
    if(d.role==="Intervensjonsmodell"){
      if((a=negation.exec(evidence.quote)))d.equations.push({node:a[1],op:"not",inputs:[a[2]],evidence});
      else if((a=equation.exec(evidence.quote))){
        const e=parseInputs(a[2]);if(!e)return null;d.equations.push({node:a[1],...e,evidence});
      }else return null;
    }else{
      if((a=root.exec(evidence.quote)))d.background.push({node:a[1],value:a[2]==="uavklart"?null:a[2]==="aktiv",evidence});
      else if((a=observed.exec(evidence.quote)))d.observed.push({node:a[1],value:a[2]==="aktiv",evidence});
      else if((a=intervention.exec(evidence.quote)))d.interventions.push({node:a[1],value:a[2]==="aktiv",evidence});
      else if((a=target.exec(evidence.quote)))d.targets.push({node:a[1],evidence});
      else if((a=proposedObservation.exec(evidence.quote)))d.candidates.push({node:a[1],evidence});
      else return null;
    }
  }
  return d;
}
export function reviewScopedIntervention(pair){
  const docs=["note","article"].map(source=>read(pair?.[source],source));
  if(docs.some(d=>!d)||docs[0].role===docs[1].role||docs[0].id!==docs[1].id)return null;
  const model=docs.find(d=>d.role==="Intervensjonsmodell"),scenario=docs.find(d=>d.role==="Intervensjonsscenario");
  if(scenario.interventions.length!==1||scenario.targets.length!==1||scenario.candidates.length)return null;
  const uncertain=scenario.background.some(f=>f.value===null);
  const evaluate=uncertain?evaluateInterventionSensitivity:evaluateStructuralIntervention;
  const r=evaluate(model.equations,scenario.background,scenario.interventions[0],scenario.targets[0].node,scenario.observed);
  return r?{...r,uncertain,id:model.id,equations:model.equations,backgroundEvidence:scenario.background,observed:scenario.observed,
    targetEvidence:scenario.targets[0].evidence,scopeEvidence:docs.map(d=>d.header)}:null;
}
// Compare explicitly competing deterministic models on the same background
// assignments, retaining observational exclusions and matched-world witnesses.
// Neither model counts nor assignment counts are probabilities.
// Set-based information value: no priors, sampling probabilities or costs
// are invented. All branches represent possible exact baseline measurements.
// Score single observations and pairs separately for three explicit objectives.
// Exact bounded minimax decision tree for perfect baseline observations.
// Optimize the maximum number of distinct possibilities remaining at any
// feasible leaf, then the smallest worst-case observation budget attaining
// that bound. No probability, expected cost or measurement accuracy inferred.
export function planAdaptiveObservations(worlds,candidates,maxDepth=3){
  if(!Array.isArray(worlds)||!worlds.length||worlds.length>1024||
    !Array.isArray(candidates)||!candidates.length||candidates.length>8||
    candidates.some(n=>!valid(n))||new Set(candidates).size!==candidates.length||
    !Number.isInteger(maxDepth)||maxDepth<1||maxDepth>4)return null;
  candidates=[...candidates].sort();
  const rows=[];
  for(const w of worlds){
    if(!w||!valid(w.model)||typeof w.counterfactual!=="boolean"||![-1,0,1].includes(w.delta)||
      !Array.isArray(w.measurements)||w.measurements.some(m=>!m||!valid(m.node)||typeof m.value!=="boolean")||
      new Set(w.measurements.map(m=>m.node)).size!==w.measurements.length)return null;
    const facts=new Map(w.measurements.map(m=>[m.node,m.value]));
    if(candidates.some(n=>!facts.has(n)))return null;
    rows.push({...w,bits:candidates.map(n=>facts.get(n))});
  }
  const limit=Math.min(maxDepth,candidates.length),objectives={};
  for(const [objective,field] of [["models","model"],["outcomes","counterfactual"],["deltas","delta"]]){
    const memo=new Map();
    const options=items=>[...new Set(items.map(w=>w[field]))].sort((a,b)=>typeof a==="string"?(a<b?-1:a>b?1:0):Number(a)-Number(b));
    function solve(items,state,budget){
      const key=state.join("")+":"+budget;
      if(memo.has(key))return memo.get(key);
      const remaining=options(items);
      const leaf={kind:"stop",remaining,worldCount:items.length,worstRemaining:remaining.length,minMeasurements:0,maxMeasurements:0};
      let best=leaf;
      if(budget&&remaining.length>1){
        for(let i=0;i<candidates.length;i++){
          if(state[i]!==2)continue;
          const parts=[items.filter(w=>!w.bits[i]),items.filter(w=>w.bits[i])];
          if(parts.some(p=>!p.length))continue; // constant measurement gives no information
          const branches=parts.map((part,value)=>{
            const next=state.slice();next[i]=value;
            return {value:Boolean(value),next:solve(part,next,budget-1)};
          });
          const worstRemaining=Math.max(...branches.map(b=>b.next.worstRemaining));
          const maxMeasurements=1+Math.max(...branches.map(b=>b.next.maxMeasurements));
          const minMeasurements=1+Math.min(...branches.map(b=>b.next.minMeasurements));
          if(worstRemaining<best.worstRemaining||(worstRemaining===best.worstRemaining&&maxMeasurements<best.maxMeasurements)){
            best={kind:"observe",node:candidates[i],remaining,worldCount:items.length,branches,worstRemaining,minMeasurements,maxMeasurements};
          }
        }
      }
      memo.set(key,best);return best;
    }
    const rootState=candidates.map(()=>2),optimal=solve(rows,rootState,limit);
    // Search all smaller budgets for the same minimax bound: this ensures
    // the secondary objective at the root even when branch bounds differ.
    let tree=optimal;
    for(let depth=0;depth<limit;depth++){
      const candidate=solve(rows,rootState,depth);
      if(candidate.worstRemaining===optimal.worstRemaining){tree=candidate;break;}
    }
    objectives[objective]={initialPossibilities:tree.remaining.length,
      guaranteedReduction:tree.remaining.length-tree.worstRemaining,
      worstRemaining:tree.worstRemaining,minMeasurements:tree.minMeasurements,maxMeasurements:tree.maxMeasurements,tree};
  }
  return {maxDepth:limit,objectives};
}

function reviewObservationValue(reviews,candidates){
  const worlds=reviews.flatMap(r=>r.worlds.map(w=>({...w,model:r.id})));
  const distinct=(items,key)=>[...new Set(items.map(w=>w[key]))].sort((a,b)=>typeof a==="string"?(a<b?-1:a>b?1:0):Number(a)-Number(b));
  const summarize=items=>({models:distinct(items,"model"),outcomes:distinct(items,"counterfactual"),deltas:distinct(items,"delta"),worldCount:items.length});
  const initial=summarize(worlds),sets=candidates.map(x=>[x]);
  for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++)sets.push([candidates[i],candidates[j]]);
  const plans=sets.map(nodes=>{
    const partitions=new Map();
    for(const w of worlds){
      const values=nodes.map(n=>w.measurements.find(f=>f.node===n).value);
      const key=values.map(Number).join("");
      if(!partitions.has(key))partitions.set(key,{values,worlds:[]});
      partitions.get(key).worlds.push(w);
    }
    const branches=[...partitions].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,p])=>({values:p.values,...summarize(p.worlds)}));
    const worst={},best={},guaranteedReduction={},possibleReduction={};
    for(const objective of ["models","outcomes","deltas"]){
      const counts=branches.map(b=>b[objective].length);
      worst[objective]=Math.max(...counts);best[objective]=Math.min(...counts);
      guaranteedReduction[objective]=initial[objective].length-worst[objective];
      possibleReduction[objective]=initial[objective].length-best[objective];
    }
    return {nodes,branches,worst,best,guaranteedReduction,possibleReduction};
  });
  const recommendations={};
  for(const objective of ["models","outcomes","deltas"]){
    // Prefer the largest guaranteed reduction, then fewer measurements.
    // No guaranteed improvement is reported as such, even if some outcomes
    // of the observation would be informative.
    const bestReduction=Math.max(0,...plans.map(p=>p.guaranteedReduction[objective]));
    const improving=plans.filter(p=>bestReduction>0&&p.guaranteedReduction[objective]===bestReduction);
    const minSize=Math.min(Infinity,...improving.map(p=>p.nodes.length));
    recommendations[objective]={guaranteedReduction:bestReduction,
      plans:improving.filter(p=>p.nodes.length===minSize).map(p=>p.nodes),
      possibleReduction:Math.max(0,...plans.map(p=>p.possibleReduction[objective]))};
  }
  return {initial,plans,recommendations,adaptive:planAdaptiveObservations(worlds,candidates)};
}

export function compareInterventionModels(models,background,action,target,observed=[],candidates=[],resourcePlanning=null,imperfectPlanning=null){
  if(!Array.isArray(models)||models.length<2||models.length>4||
    models.some(m=>!m||!valid(m.id)||!Array.isArray(m.equations))||
    new Set(models.map(m=>m.id)).size!==models.length||
    !Array.isArray(background)||!background.length||background.length>16||
    background.some(f=>!f||!valid(f.node)||![true,false,null].includes(f.value))||
    new Set(background.map(f=>f.node)).size!==background.length||
    !Array.isArray(observed)||observed.some(f=>!f||!valid(f.node)||typeof f.value!=="boolean")||
    new Set(observed.map(f=>f.node)).size!==observed.length)return null;
  if(!Array.isArray(candidates)||candidates.length>8||candidates.some(n=>!valid(n))||
    new Set(candidates).size!==candidates.length||candidates.some(n=>observed.some(f=>f.node===n)||background.some(f=>f.node===n&&f.value!==null)))return null;
  candidates=[...candidates].sort();
  const unknown=background.filter(f=>f.value===null).map(f=>f.node).sort();
  if(unknown.length>8)return null;
  const count=2**unknown.length;
  const reviews=[...models].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).map(m=>({id:m.id,worlds:[],excludedAssignments:0}));
  for(let mask=0;mask<count;mask++){
    const assignment=background.map(f=>({...f,value:f.value===null?Boolean(mask&(1<<unknown.indexOf(f.node))):f.value}));
    for(const review of reviews){
      const model=models.find(m=>m.id===review.id);
      // An invalid graph is not a competing model falsified by observation.
      const result=evaluateStructuralIntervention(model.equations,assignment,action,target);
      if(!result)return null;
      const facts=new Map([...result.background,...result.baselineTrace].map(f=>[f.node,f.value]));
      if(observed.some(f=>!facts.has(f.node))||candidates.some(n=>!facts.has(n)))return null;
      if(observed.some(f=>facts.get(f.node)!==f.value)){review.excludedAssignments++;continue;}
      review.worlds.push({mask,background:result.background,baseline:result.baseline,
        counterfactual:result.counterfactual,delta:Number(result.counterfactual)-Number(result.baseline),
        ...(candidates.length?{measurements:candidates.map(node=>({node,value:facts.get(node)}))}:{})});
    }
  }
  const values=(worlds,key)=>[...new Set(worlds.map(w=>w[key]))].sort((a,b)=>Number(a)-Number(b));
  for(const review of reviews){
    review.compatible=review.worlds.length>0;
    review.counterfactualValues=values(review.worlds,"counterfactual");
    review.deltas=values(review.worlds,"delta");
  }
  const compatible=reviews.filter(r=>r.compatible);
  if(!compatible.length)return null;
  const allWorlds=compatible.flatMap(r=>r.worlds);
  const counterfactualValues=values(allWorlds,"counterfactual"),deltas=values(allWorlds,"delta");
  const comparisons=[];
  for(let i=0;i<compatible.length;i++)for(let j=i+1;j<compatible.length;j++){
    const a=compatible[i],b=compatible[j],byMask=new Map(b.worlds.map(w=>[w.mask,w]));
    let matched=0,outcomeWitness=null,effectWitness=null;
    for(const w of a.worlds){
      const other=byMask.get(w.mask);if(!other)continue;
      matched++;
      if(!outcomeWitness&&w.counterfactual!==other.counterfactual)outcomeWitness=[w,other];
      if(!effectWitness&&w.delta!==other.delta)effectWitness=[w,other];
    }
    comparisons.push({models:[a.id,b.id],matched,outcomeWitness,effectWitness});
  }
  let resourceConstrained=null;
  if(resourcePlanning!==null){
    if(!resourcePlanning||!Array.isArray(resourcePlanning.candidates)||
      resourcePlanning.candidates.length!==candidates.length||
      resourcePlanning.candidates.some(c=>!c||!candidates.includes(c.node)))return null;
    resourceConstrained=planResourceConstrainedObservations(
      compatible.flatMap(r=>r.worlds.map(w=>({...w,model:r.id}))),
      resourcePlanning.candidates,resourcePlanning.budgets,resourcePlanning.maxDepth);
    if(!resourceConstrained)return null;
  }
  let imperfect=null;
  if(imperfectPlanning!==null){
    if(!imperfectPlanning||!Array.isArray(imperfectPlanning.methods)||
      imperfectPlanning.methods.some(m=>!m||!candidates.includes(m.node)))return null;
    imperfect=planImperfectObservations(compatible.flatMap(r=>r.worlds.map(w=>({...w,model:r.id}))),
      imperfectPlanning.methods,imperfectPlanning.budgets,imperfectPlanning.maxDepth);
    if(!imperfect)return null;
    if(imperfectPlanning.sourceAudit!==undefined){
      const config=imperfectPlanning.sourceAudit;
      if(!config)return null;
      const audit=auditResearchMethodSources(config.claim,config.records,imperfectPlanning.methods);
      if(!audit)return null;
      imperfect={...imperfect,sourceAudit:audit};
    }
  }
  return {target,intervention:{...action},unknown,totalAssignments:count,models:reviews,
    compatibleModels:compatible.map(r=>r.id),excludedModels:reviews.filter(r=>!r.compatible).map(r=>r.id),
    counterfactualValues,deltas,outcomeRobust:counterfactualValues.length===1,effectRobust:deltas.length===1,
    comparisons,...(candidates.length?{informationValue:{...reviewObservationValue(compatible,candidates),...(resourceConstrained?{resourceConstrained}:{}),...(imperfect?{imperfect}:{})}}:{})};
}
const competingHeader=/^Konkurrerende intervensjonsmodeller for sak ([A-ZÆØÅ][A-ZÆØÅ0-9-]{2,39})\.$/u;
const competingRule=/^Modell ([A-Z][A-Z0-9-]{0,15}): (.+)$/u;
function readCompetingModels(text,source){
  if(typeof text!=="string"||text.length>420||!text.trimEnd().endsWith("."))return null;
  const spans=[];let start=0;
  for(const m of text.matchAll(/\.(?=\s|$)/gu)){
    const end=m.index+1,raw=text.slice(start,end),quote=raw.trim();if(!quote)return null;
    const offset=start+raw.indexOf(quote);spans.push({source,quote,start:offset,end:offset+quote.length});start=end;
  }
  if(text.slice(start).trim()||spans.length<3||spans.length>15)return null;
  const [head,...body]=spans,h=competingHeader.exec(head.quote);if(!h)return null;
  const models=new Map();
  for(const evidence of body){
    const row=competingRule.exec(evidence.quote);if(!row)return null;
    const [,id,statement]=row;
    const neg=negation.exec(statement),eq=equation.exec(statement);
    let e;
    if(neg)e={node:neg[1],op:"not",inputs:[neg[2]],evidence};
    else if(eq){const group=parseInputs(eq[2]);if(!group)return null;e={node:eq[1],...group,evidence};}
    else return null;
    if(!models.has(id))models.set(id,{id,equations:[]});
    models.get(id).equations.push(e);
  }
  return {id:h[1],models:[...models.values()],header:head};
}
export function reviewCompetingIntervention(pair){
  for(const [modelSource,scenarioSource] of [["note","article"],["article","note"]]){
    const model=readCompetingModels(pair?.[modelSource],modelSource);
    if(!model)continue;
    const scenario=read(pair?.[scenarioSource],scenarioSource);
    if(!scenario||scenario.role!=="Intervensjonsscenario"||scenario.id!==model.id||
      scenario.interventions.length!==1||scenario.targets.length!==1)return null;
    const r=compareInterventionModels(model.models,scenario.background,scenario.interventions[0],scenario.targets[0].node,scenario.observed,scenario.candidates.map(c=>c.node));
    return r?{...r,id:model.id,candidateEvidence:scenario.candidates,modelEvidence:model.models,backgroundEvidence:scenario.background,
      observed:scenario.observed,targetEvidence:scenario.targets[0].evidence,scopeEvidence:[model.header,scenario.header]}:null;
  }
  return null;
}
export function competingInterventionCandidate(pair){
  const r=reviewCompetingIntervention(pair);if(!r)return null;
  const state=v=>v?"aktiv":"inaktiv";
  const sameBackground=r.comparisons.some(x=>x.outcomeWitness||x.effectWitness);
  const insight="I sak "+r.id+" er "+r.compatibleModels.length+" av "+r.models.length+" oppgitte modeller forenlige med minst én bakgrunnstildeling og observasjonene. Med «"+r.intervention.node+"» satt til "+state(r.intervention.value)+" er «"+r.target+"» "+r.counterfactualValues.map(state).join(" eller ")+". "+(r.outcomeRobust?"Utfallet er likt i alle forenlige modellscenarioer.":"Utfallet varierer mellom forenlige modellscenarioer.")+" "+(r.effectRobust?"Endringen fra utgangspunktet er lik.":"Endringen fra utgangspunktet varierer.")+(sameBackground?" Minst to modeller har ulike beregninger med identiske bakgrunnsverdier.":"");
  if(insight.length>600)return null;
  const info=r.informationValue?.recommendations;
  const describe=key=>info[key].plans[0]?.map(n=>"«"+n+"»").join(" og ");
  const fixedRecommendation=info?(info.outcomes.plans.length?"Observasjon av "+describe("outcomes")+" reduserer utfallsusikkerheten i alle mulige måleresultater.":info.deltas.plans.length?"Observasjon av "+describe("deltas")+" reduserer usikkerheten om endringen i alle mulige måleresultater.":info.models.plans.length?"Observasjon av "+describe("models")+" utelukker minst én modell ved alle mulige måleresultater.":"Ingen av de undersøkte enkeltobservasjonene eller parene garanterer mindre usikkerhet."):"";
  const adaptive=r.informationValue?.adaptive?.objectives;
  const priority=["outcomes","deltas","models"];
  const objective=adaptive&&priority.find(key=>adaptive[key].guaranteedReduction>0);
  const plan=objective?adaptive[objective]:null;
  const label=objective==="outcomes"?"utfallet":objective==="deltas"?"endringen":"modellvalget";
  // Keep the established fixed-plan wording when it achieves the same
  // guarantee with no greater worst-case depth and no early-stop advantage.
  const fixed=objective?info[objective]:null;
  const fixedDepth=fixed?.plans[0]?.length??Infinity;
  const useAdaptive=plan&&(plan.guaranteedReduction>fixed.guaranteedReduction||
    (plan.guaranteedReduction===fixed.guaranteedReduction&&(plan.maxMeasurements<fixedDepth||plan.minMeasurements<fixedDepth)));
  const recommendation=useAdaptive?"Start med å observere «"+plan.tree.node+"». Velg eventuelle neste observasjoner ut fra måleresultatet. Innenfor modellene reduserer strategien usikkerheten om "+label+" med høyst "+plan.maxMeasurements+" observasjoner.":fixedRecommendation;
  return {type:r.outcomeRobust&&r.effectRobust?"pattern":"tension",confidence:"medium",causal_status:"not_causal",insight,
    abstraction:"Robusthet må undersøkes både over uavklarte bakgrunnsverdier og konkurrerende modellregler. Samme bakgrunnsverdier kan brukes til å isolere modelluenighet.",
    why_it_matters:recommendation&&recommendation.length<=400?recommendation:"Undersøk hvilke modellregler som har selvstendig belegg, og hvilke nye observasjoner som kan skille de gjenværende modellene.",
    uncertainty:"Dette gjelder bare de eksplisitte modellene og oppgitte observasjonene. Forenlighet er ikke bekreftelse; antall modeller eller scenarioer er ikke sannsynligheter.",
    evidence:[pair.note.trim(),pair.article.trim()].map(quote=>({quote,role:"supports"}))};
}

export function structuralInterventionCandidate(pair){
  const competing=competingInterventionCandidate(pair);
  if(competing)return competing;
  const r=reviewScopedIntervention(pair);if(!r)return null;
  const state=v=>v?"aktiv":"inaktiv";
  if(r.uncertain){
    const values=r.counterfactualValues.map(state).join(" eller ");
    const insight="I modellen for "+r.id+" er "+r.compatibleAssignments+" av "+r.totalAssignments+" mulige bakgrunnstildelinger forenlige med de oppgitte observasjonene. Med «"+r.intervention.node+"» satt til "+state(r.intervention.value)+" er «"+r.target+"» "+values+". "+(r.outcomeRobust?"Utfallet er det samme i alle forenlige scenarioer.":"Utfallet varierer mellom forenlige scenarioer.")+" "+(r.effectRobust?"Endringen fra utgangspunktet er lik i alle forenlige scenarioer.":"Endringen fra utgangspunktet varierer mellom scenarioene.");
    if(insight.length>600)return null;
    return {type:"consequence",confidence:"medium",causal_status:"not_causal",insight,
      abstraction:"Robusthet vurderes over alle binære bakgrunnstildelinger som er forenlige med observasjonene. Et stabilt utfall er ikke nødvendigvis en stabil endring fra utgangspunktet.",
      why_it_matters:"Undersøk uavklarte variabler og alternative modellregler før slutningen brukes utenfor modellen.",
      uncertainty:"Scenarioantall er ikke sannsynligheter. Beregningen gjelder bare de oppgitte ligningene, binære bakgrunnsverdiene og observasjonene. Modellen og datakvaliteten er ikke verifisert.",
      evidence:[pair.note.trim(),pair.article.trim()].map(quote=>({quote,role:"supports"}))};
  }
  const insight="I den oppgitte modellen for "+r.id+" er «"+r.target+"» "+state(r.baseline)+" i utgangspunktet. Med «"+r.intervention.node+"» satt til "+state(r.intervention.value)+" uavhengig av sin modellregel, og med samme bakgrunnsverdier, er «"+r.target+"» "+state(r.counterfactual)+". "+(r.targetChanged?"Modellutfallet er forskjellig i de to scenarioene.":"Modellutfallet er likt i de to scenarioene.")+" Dette er en betinget modellberegning.";
  if(insight.length>600)return null;
  return {type:"consequence",confidence:"medium",causal_status:"not_causal",insight,
    abstraction:"En intervensjon erstatter én strukturell ligning, mens de øvrige ligningene og bakgrunnsverdiene beholdes. Mellomliggende variable beregnes på nytt.",
    why_it_matters:"Kontroller at de oppgitte modellreglene og bakgrunnsverdiene er gyldige, og at intervensjonen kan gjennomføres som forutsatt.",
    uncertainty:"Beregningen gjelder en eksplisitt deterministisk modell. Den dokumenterer ikke hva som ville skjedd i virkeligheten; utelatte variabler og modellens gyldighet er ikke verifisert.",
    evidence:[pair.note.trim(),pair.article.trim()].map(quote=>({quote,role:"supports"}))};
}
