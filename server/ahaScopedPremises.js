import {reasonFromPremises} from "./ahaReasoningCore.js";

// Controlled language adapter: labels are explicit; equivalence requires a cited definition.
// Preserve the complete document and every exact premise span.
const scopeHeader=/^(Modell|Observasjoner) for vurdering ([A-ZÆØÅ][A-ZÆØÅ0-9-]{2,39})\.$/u;
const label="«([\\p{L}\\p{N}][\\p{L}\\p{N} -]{0,59})»";
const labelToken=new RegExp(label,"gu");
function readList(text) {
  const found=[...text.matchAll(labelToken)].map(m=>m[1]);
  if(!found.length||found.length>6||new Set(found).size!==found.length) return null;
  const quoted=found.map(x=>"«"+x+"»");
  if(quoted.length===1) return text===quoted[0]?{inputs:found,mode:"all"}:null;
  for(const [join,mode] of [[" og ","all"],[" eller ","any"]]){
    if(text===quoted.slice(0,-1).join(", ")+join+quoted.at(-1)) return {inputs:found,mode};
  }
  return null;
}
const premiseForms=[
  [new RegExp("^"+label+" er oppfylt hvis og bare hvis (.+) er oppfylt\\.$","u"),"equivalent"],
  [new RegExp("^"+label+" forutsetter at (.+) er oppfylt\\.$","u"),"necessary"],
  [new RegExp("^For at "+label+" skal være oppfylt, må (.+) være oppfylt\\.$","u"),"necessary"],
  [new RegExp("^"+label+" er bare oppfylt dersom (.+) er oppfylt\\.$","u"),"necessary"]
];
const equivalenceForms=[
  new RegExp("^"+label+" og "+label+" betegner samme begrep i denne vurderingen\\.$","u"),
  new RegExp("^Med "+label+" menes "+label+" i denne vurderingen\\.$","u")
];
const distinctionForm=new RegExp("^"+label+" og "+label+" betegner forskjellige begreper i denne vurderingen\\.$","u");
const observationForm=new RegExp("^"+label+" er (oppfylt|ikke oppfylt|uavklart)\\.$","u");
const states={"oppfylt":true,"ikke oppfylt":false,"uavklart":null};
// These labels describe the source's own epistemic stance, not an independent
// verification of its methods, trustworthiness or truth.
const epistemicForms=[
  ["reported_measurement","Målingen dokumenterer at "],
  ["professional_assessment","Fagvurderingen antar at "],
  ["hypothesis","Hypotesen er at "],
  ["unsupported_assertion","Den udokumenterte påstanden er at "]
].map(([status,prefix])=>[status,new RegExp("^"+prefix+label+" er (oppfylt|ikke oppfylt|uavklart)\\.$","u")]);
function readEpistemicObservation(quote,evidence){
  for(const [epistemic,pattern] of epistemicForms){
    const m=pattern.exec(quote);
    if(!m)continue;
    const asserted=states[m[2]];
    return {node:m[1],available:epistemic==="reported_measurement"?asserted:null,
      asserted,epistemic,evidence};
  }
  return null;
}
// A later claim replaces an earlier one only through an explicit, scoped
// revision reference. No chronological or source-quality preference is guessed.
const observationId="(O-[0-9]{2,6})";
const versionedObservation=new RegExp("^Observasjon "+observationId+": "+label+" er (oppfylt|ikke oppfylt|uavklart)\\.$","u");
const correction=new RegExp("^Rettelse "+observationId+" erstatter "+observationId+": "+label+" er (oppfylt|ikke oppfylt|uavklart)\\.$","u");
const withdrawal=new RegExp("^Tilbaketrekking "+observationId+" erstatter "+observationId+": "+label+" er trukket tilbake\\.$","u");
function readObservationVersions(history){
  const byId=new Map(),active=new Map(),initial=new Map();
  for(const item of history){
    if(byId.has(item.id))return null;
    if(item.replaces){
      const prior=byId.get(item.replaces);
      if(!prior||prior.node!==item.node||active.get(item.node)?.id!==prior.id)return null;
    }else{
      if(active.has(item.node))return null;
      initial.set(item.node,item);
    }
    byId.set(item.id,item);active.set(item.node,item);
  }
  return {active:[...active.values()],initial:[...initial.values()]};
}
function premiseSpans(text) {
  if(typeof text!=="string"||text.length>420||!text.trimEnd().endsWith(".")) return null;
  const spans=[]; let start=0;
  for(const end of [...text.matchAll(/\.(?=\s|$)/gu)].map(m=>m.index+1)){
    const raw=text.slice(start,end),quote=raw.trim();
    if(!quote) return null;
    const offset=start+raw.indexOf(quote);
    spans.push({quote,start:offset,end:offset+quote.length});
    start=end;
  }
  if(text.slice(start).trim()||spans.length<2||spans.length>12) return null;
  return spans;
}
export function parseScopedPremises(text,source) {
  if(!["note","article"].includes(source)) return null;
  const spans=premiseSpans(text);
  if(!spans) return null;
  const [scope,...body]=spans,h=scopeHeader.exec(scope.quote);
  if(!h) return null;
  const result={role:h[1],scope:h[2],scopeEvidence:{source,...scope},rules:[],observations:[],equivalences:[],distinctions:[],revisionHistory:[],initialObservations:[]};
  for(const span of body){
    const evidence={source,...span};
    const eq=equivalenceForms.map(pattern=>pattern.exec(span.quote)).find(Boolean);
    const distinct=distinctionForm.exec(span.quote);
    if(eq||distinct){
      const [,left,right]=eq??distinct;
      if(left===right) return null;
      result[eq?"equivalences":"distinctions"].push({left,right,evidence});
      continue;
    }
    if(result.role==="Modell"){
      let matched=false;
      for(const [pattern,kind] of premiseForms){
        const m=pattern.exec(span.quote);
        if(!m) continue;
        const group=readList(m[2]);
        if(!group||group.inputs.includes(m[1])) return null;
        result.rules.push({node:m[1],kind,...group,evidence});
        matched=true;break;
      }
      if(!matched) return null;
    }else{
      const v=versionedObservation.exec(span.quote),r=correction.exec(span.quote),w=withdrawal.exec(span.quote);
      if(v){result.revisionHistory.push({id:v[1],node:v[2],available:states[v[3]],kind:"original",evidence});continue;}
      if(r){result.revisionHistory.push({id:r[1],replaces:r[2],node:r[3],available:states[r[4]],kind:"correction",evidence});continue;}
      if(w){result.revisionHistory.push({id:w[1],replaces:w[2],node:w[3],available:null,kind:"withdrawal",evidence});continue;}
      const typed=readEpistemicObservation(span.quote,evidence);
      if(typed){result.observations.push(typed);continue;}
      const m=observationForm.exec(span.quote);
      if(!m) return null;
      result.observations.push({node:m[1],available:states[m[2]],evidence});
    }
  }
  if(result.role==="Observasjoner"){
    const versions=readObservationVersions(result.revisionHistory);
    if(!versions)return null;
    result.initialObservations=[...result.observations,...versions.initial];
    result.observations.push(...versions.active);
  }
  if(result.role==="Modell"?!result.rules.length:!result.observations.length) return null;
  return result;
}
// Only explicit scoped identity licenses transitive equivalence. Prefer a
// model label over an observation label, never a guessed linguistic synonym.
export function resolveScopedConcepts(rules,observations,equivalences,distinctions){
  const parent=new Map(),modelLabels=new Set(rules.flatMap(r=>[r.node,...r.inputs]));
  const used=new Set([...modelLabels,...observations.map(f=>f.node)]);
  const find=x=>{
    if(!parent.has(x))parent.set(x,x);
    let root=x;
    while(parent.get(root)!==root)root=parent.get(root);
    return root;
  };
  for(const {left,right} of equivalences){
    const a=find(left),b=find(right);
    if(a!==b)parent.set(b,a);
  }
  for(const {left,right} of distinctions)if(find(left)===find(right))return null;
  // Reject unrelated equivalence groups and distinctions: each must concern
  // a concept actually used in a premise or connected to one by definition.
  const usedRoots=new Set([...used].map(find));
  if([...equivalences,...distinctions].some(e=>!usedRoots.has(find(e.left))||!usedRoots.has(find(e.right))))return null;
  const groups=new Map();
  for(const name of new Set([...used,...parent.keys()])){
    const key=find(name);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(name);
  }
  const canonical=new Map();
  for(const names of groups.values()){
    names.sort();
    const preferred=names.filter(n=>modelLabels.has(n));
    // Two distinct labels in the model must not be silently collapsed.
    if(preferred.length>1)return null;
    const id=preferred[0]??names[0];
    for(const name of names)canonical.set(name,id);
  }
  const normalizedRules=rules.map(r=>({...r,node:canonical.get(r.node),inputs:r.inputs.map(n=>canonical.get(n)),originalNode:r.node,originalInputs:r.inputs}));
  const normalizedObservations=observations.map(f=>({...f,node:canonical.get(f.node),originalNode:f.node}));
  return {rules:normalizedRules,observations:normalizedObservations,
    concepts:[...canonical].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([label,canonical])=>({label,canonical}))};
}
export function reasonFromScopedText(pair) {
  const docs=["note","article"].map(source=>parseScopedPremises(pair?.[source],source));
  if(docs.some(x=>!x)||docs[0].scope!==docs[1].scope||docs[0].role===docs[1].role) return null;
  const originalRules=docs.flatMap(x=>x.rules),originalObservations=docs.flatMap(x=>x.observations);
  const equivalences=docs.flatMap(x=>x.equivalences),distinctions=docs.flatMap(x=>x.distinctions);
  const resolved=resolveScopedConcepts(originalRules,originalObservations,equivalences,distinctions);
  if(!resolved)return null;
  const {rules,observations,concepts}=resolved;
  const result=reasonFromPremises(rules,observations);
  if(!result) return null;
  const revisionHistory=docs.flatMap(x=>x.revisionHistory);
  const qualified=observations.filter(o=>o.epistemic);
  const assumptions=qualified.filter(o=>o.epistemic!=="reported_measurement");
  // Re-evaluate a clearly separate hypothetical scenario. Do not use it to
  // strengthen the main conclusion or to assign a numerical confidence score.
  let epistemicReview=null;
  if(qualified.length){
    const scenario=reasonFromPremises(rules,observations.map(o=>({...o,
      available:o.epistemic&&o.epistemic!=="reported_measurement"?o.asserted:o.available})));
    if(!scenario)return null;
    epistemicReview={reported:result.available,conditional:scenario.available,
      changesConclusion:result.available!==scenario.available,
      assumptions:assumptions.map(o=>({node:o.node,asserted:o.asserted,epistemic:o.epistemic,evidence:o.evidence})),
      reportedTrace:result.trace,conditionalTrace:scenario.trace};
  }
  let revision=null;
  if(revisionHistory.some(x=>x.replaces)){
    const initial=resolveScopedConcepts(originalRules,docs.flatMap(x=>x.initialObservations),equivalences,distinctions);
    const previous=initial&&reasonFromPremises(initial.rules,initial.observations);
    if(!previous)return null;
    revision={previous:previous.available,current:result.available,changed:previous.available!==result.available,
      previousTrace:previous.trace,currentTrace:result.trace,
      superseded:revisionHistory.filter(x=>revisionHistory.some(y=>y.replaces===x.id)).map(x=>x.id)};
  }
  return {...result,scope:docs[0].scope,rules,observations,concepts,equivalences,distinctions,revisionHistory,revision,epistemicReview,scopeEvidence:docs.map(x=>x.scopeEvidence)};
}
export function scopedPremiseCandidate(pair) {
  const r=reasonFromScopedText(pair);
  if(!r) return null;
  const quotes=[pair.note.trim(),pair.article.trim()];
  const conclusion=r.available===true?"Modellen støtter at «"+r.root+"» er oppfylt.":
    r.available===false?"Ifølge modellen er «"+r.root+"» ikke oppfylt.":"Om «"+r.root+"» er oppfylt, er uavklart.";
  const stateText=v=>v===true?"oppfylt":v===false?"ikke oppfylt":"uavklart";
  const revisionText=r.revision?" Revisjonen endrer "+(r.revision.changed?"modellens konklusjon fra "+stateText(r.revision.previous)+" til "+stateText(r.revision.current):"ikke modellens konklusjon")+".":"";
  const review=r.epistemicReview;
  const epistemicText=review?.assumptions.length
    ? (review.changesConclusion
      ? " Hvis de uttrykte antakelsene legges til grunn, blir modellens konklusjon "+stateText(review.conditional)+". Dette er en betinget slutning."
      : " De uttrykte antakelsene endrer ikke modellens konklusjon.")
    : "";
  const insight=[...quotes].sort().join(" ")+" "+conclusion+revisionText+epistemicText;
  if(insight.length>600) return null;
  return {type:r.available===false?"tension":"pattern",confidence:"medium",causal_status:"not_causal",insight,
    abstraction:review?.assumptions.length?"Hypoteser, faglige antakelser og udokumenterte påstander behandles som uavklarte i hovedvurderingen. De kan undersøkes separat som betingede premisser.":r.revision?"En uttrykkelig rettelse eller tilbaketrekking erstatter sitt identifiserte premiss. Den tidligere slutningen og premisshistorikken beholdes.":r.equivalences.length?"Konklusjonen kombinerer eksplisitte vilkår, observasjoner og kildebelagte begrepskoblinger innenfor samme vurdering.":"Konklusjonen er en logisk slutning fra eksplisitte vilkår og observasjoner i samme vurdering.",
    why_it_matters:r.unknown.length?"Kontroller uavklarte premisser dersom de kan endre konklusjonen.":"Kontroller at modellen gjelder i praksis og at resultatet er observert.",
    uncertainty:review?"Kildens egen angivelse av måling, fagvurdering eller hypotese er ikke uavhengig kvalitetskontroll. Antakelsene og modellens gyldighet er ikke verifisert.":r.revision?"Revisjonen følger kildens uttrykkelige rettelse, ikke en uavhengig rangering av kildenes pålitelighet. Modellens gyldighet og faktisk utfall er ikke verifisert.":"Modellens gyldighet og faktisk utfall er ikke verifisert. Et oppfylt nødvendig vilkår alene dokumenterer ikke resultatet.",
    evidence:quotes.map(quote=>({quote,role:"supports"}))};
}
