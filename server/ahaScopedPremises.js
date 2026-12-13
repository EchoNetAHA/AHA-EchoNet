import {reasonFromPremises} from "./ahaReasoningCore.js";

// Controlled language adapter: labels are explicit, not inferred synonyms.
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
const observationForm=new RegExp("^"+label+" er (oppfylt|ikke oppfylt|uavklart)\\.$","u");
const states={"oppfylt":true,"ikke oppfylt":false,"uavklart":null};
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
  const result={role:h[1],scope:h[2],scopeEvidence:{source,...scope},rules:[],observations:[]};
  for(const span of body){
    const evidence={source,...span};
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
      const m=observationForm.exec(span.quote);
      if(!m) return null;
      result.observations.push({node:m[1],available:states[m[2]],evidence});
    }
  }
  return result;
}
export function reasonFromScopedText(pair) {
  const docs=["note","article"].map(source=>parseScopedPremises(pair?.[source],source));
  if(docs.some(x=>!x)||docs[0].scope!==docs[1].scope||docs[0].role===docs[1].role) return null;
  const rules=docs.flatMap(x=>x.rules),observations=docs.flatMap(x=>x.observations);
  const result=reasonFromPremises(rules,observations);
  if(!result) return null;
  return {...result,scope:docs[0].scope,rules,observations,scopeEvidence:docs.map(x=>x.scopeEvidence)};
}
export function scopedPremiseCandidate(pair) {
  const r=reasonFromScopedText(pair);
  if(!r) return null;
  const quotes=[pair.note.trim(),pair.article.trim()];
  const conclusion=r.available===true?"Modellen støtter at «"+r.root+"» er oppfylt.":
    r.available===false?"Ifølge modellen er «"+r.root+"» ikke oppfylt.":"Om «"+r.root+"» er oppfylt, er uavklart.";
  const insight=[...quotes].sort().join(" ")+" "+conclusion;
  if(insight.length>600) return null;
  return {type:r.available===false?"tension":"pattern",confidence:"medium",causal_status:"not_causal",insight,
    abstraction:"Konklusjonen er en logisk slutning fra eksplisitte vilkår og observasjoner i samme vurdering.",
    why_it_matters:r.unknown.length?"Kontroller uavklarte premisser dersom de kan endre konklusjonen.":"Kontroller at modellen gjelder i praksis og at resultatet er observert.",
    uncertainty:"Modellens gyldighet og faktisk utfall er ikke verifisert. Et oppfylt nødvendig vilkår alene dokumenterer ikke resultatet.",
    evidence:quotes.map(quote=>({quote,role:"supports"}))};
}
