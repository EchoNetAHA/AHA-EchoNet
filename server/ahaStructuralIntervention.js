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
  const d={role:m[1],id:m[2],header:h,equations:[],background:[],observed:[],interventions:[],targets:[]};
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
      else return null;
    }
  }
  return d;
}
export function reviewScopedIntervention(pair){
  const docs=["note","article"].map(source=>read(pair?.[source],source));
  if(docs.some(d=>!d)||docs[0].role===docs[1].role||docs[0].id!==docs[1].id)return null;
  const model=docs.find(d=>d.role==="Intervensjonsmodell"),scenario=docs.find(d=>d.role==="Intervensjonsscenario");
  if(scenario.interventions.length!==1||scenario.targets.length!==1)return null;
  const uncertain=scenario.background.some(f=>f.value===null);
  const evaluate=uncertain?evaluateInterventionSensitivity:evaluateStructuralIntervention;
  const r=evaluate(model.equations,scenario.background,scenario.interventions[0],scenario.targets[0].node,scenario.observed);
  return r?{...r,uncertain,id:model.id,equations:model.equations,backgroundEvidence:scenario.background,observed:scenario.observed,
    targetEvidence:scenario.targets[0].evidence,scopeEvidence:docs.map(d=>d.header)}:null;
}
export function structuralInterventionCandidate(pair){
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
