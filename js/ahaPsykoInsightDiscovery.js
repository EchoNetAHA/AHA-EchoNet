// Read-only, local suggestion adapter for explicitly promoted Psyko insights.
// No private-note storage, network, automatic classification of people or writes.
(function(global){
  "use strict";
  const MAX_ITEMS=30,MAX_RESULTS=3;
  const ACTIVE=new Set(["draft","suggested","accepted","edited"]);
  const key=(a,b)=>JSON.stringify([a,b].sort());
  const normalize=s=>s.normalize("NFC").toLocaleLowerCase("nb-NO").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const date=item=>{const n=Date.parse(item.updated_at||item.created_at||"");return Number.isFinite(n)?n:0;};
  // Unicode word tokens avoid ASCII word-boundary errors (e.g. øker).
  const NEG=new Set(["ikke","aldri","ingen","intet","verken","uten","not","never","no","without"]);
  const UP=new Set(["øker","økte","økt","stiger","styrker","forsterker","mer","increase","increases","increased","raises","strengthens","more"]);
  const DOWN=new Set(["reduserer","reduserte","redusert","senker","svekker","mindre","decrease","decreases","decreased","reduces","weakens","less"]);
  const CONDITION=new Set(["når","hvis","dersom","fordi","mens","unless","when","if","because"]);
  const FILLER=new Set("jeg meg min mine mitt vi oss vår våre det den de dette disse der her som er var ble blir har hadde kan kunne vil ville skal skulle at og i på til av for med om fra etter før mellom under ved et en ei noe noen hvordan hva hvorfor om hvor tenkte tror trodde mente opplevde opplever oppfattet forstod forstår antok undersøkte undersøker fant observerte la merke merket ønsket ønsker videre først også svært veldig ganske mulig".split(" "));
  const tokens=s=>normalize(s).split(/\s+/).filter(Boolean);
  const anchors=ts=>ts.filter(w=>w.length>2&&!FILLER.has(w)&&!NEG.has(w)&&!UP.has(w)&&!DOWN.has(w)&&!CONDITION.has(w)&&!/^\d+$/.test(w));
  const marker=(ts,set)=>ts.some(w=>set.has(w));
  const condition=ts=>{const i=ts.findIndex(w=>CONDITION.has(w));return i<0?"":ts.slice(i).join(" ");};
  // Curated educational vocabulary, not inferred mental traits or a semantic model.
  // Two independent shared concepts are required when lexical overlap is weak.
  const VOCAB=Object.freeze([
    ["measurement_stability",/(?<![\p{L}\p{N}])(?:reliabilitet|målereliabilitet|stabil skåre|stabile skårer|stabil måling|samme resultat gjentatte ganger|gjentatte målinger|målekonsistens)(?![\p{L}\p{N}])/u],
    ["measurement_validity",/(?<![\p{L}\p{N}])(?:validitet|målevaliditet|gyldig|gyldighet|tilsiktede konstruktet|måler det tilsiktede|måle det tilsiktede|måler det den skal)(?![\p{L}\p{N}])/u],
    ["learning_retention",/(?<![\p{L}\p{N}])(?:retensjon|utsatt gjenhenting|senere gjenkalling|huske fagstoff|varig hukommelse|huske etter en uke|langtidshukommelse)(?![\p{L}\p{N}])/u],
    ["learning_transfer",/(?<![\p{L}\p{N}])(?:overføringsverdi|overføring til nye oppgaver|anvende fagstoff|nye problemer|anvendelse i nye situasjoner|bruk av kunnskap i nye oppgaver)(?![\p{L}\p{N}])/u],
    ["social_contact",/(?<![\p{L}\p{N}])(?:nettverksstørrelse|antall kontakter|sosial kontakt|deltakelsestall|oppmøte|deltakelse i gruppen|mange kontakter)(?![\p{L}\p{N}])/u],
    ["belonging",/(?<![\p{L}\p{N}])(?:tilhørighet|fortrolighet|nære relasjoner|relasjonell nærhet|opplevd ensomhet|følelse av fellesskap)(?![\p{L}\p{N}])/u],
    ["causal_mechanism",/(?<![\p{L}\p{N}])(?:mekanisme|mekanismen|årsaksprosess|årsaken|kausal forklaring|virkningsmekanisme|årsaksforklaring)(?![\p{L}\p{N}])/u],
    ["temporal_order",/(?<![\p{L}\p{N}])(?:tidsrekkefølge|endret seg først|tidlig bedring|først endret|før og etter|måle underveis|rekkefølgen på endringene)(?![\p{L}\p{N}])/u],
    ["actual_resources",/(?<![\p{L}\p{N}])(?:faktiske ressurser|praktisk støtte|faktisk tilgang til støtte|tilgjengelige ressurser|konkrete handlingsmuligheter)(?![\p{L}\p{N}])/u],
    ["resource_appraisal",/(?<![\p{L}\p{N}])(?:opplevde handlingsmuligheter|opplevd tilgang til støtte|vurdering av ressurser|vurderingen av krav|oppfattede ressurser)(?![\p{L}\p{N}])/u]
  ]);
  function concepts(text){
    const s=normalize(text);
    return VOCAB.filter(([,re])=>re.test(s)).map(([id])=>id);
  }
  function assess(left,right,pair){
    const f=pair?.features;
    if(!f||f.exact_text||f.same_candidate_signature||!Number.isFinite(f.semantic_score)||!Number.isFinite(f.text_jaccard))return null;
    const l=tokens(left),r=tokens(right),la=anchors(l),ra=anchors(r);
    if(!la.length||!ra.length)return null;
    const as=new Set(la),bs=new Set(ra),shared=[...as].filter(w=>bs.has(w));
    const overlap=shared.length/new Set([...as,...bs]).size;
    const neg=marker(l,NEG)!==marker(r,NEG);
    const direction=marker(l,UP)&&!marker(l,DOWN)&&marker(r,DOWN)&&!marker(r,UP)||marker(r,UP)&&!marker(r,DOWN)&&marker(l,DOWN)&&!marker(l,UP);
    const contrast=neg||direction;
    const contextDiff=condition(l)!==condition(r);
    const additiveNegation=/\bikke bare\b|\bnot only\b/u.test(normalize(left))||/\bikke bare\b|\bnot only\b/u.test(normalize(right));
    const exactAnchorOrder=la.join(" ")===ra.join(" ");
    if(contrast&&exactAnchorOrder&&shared.length>=3&&!contextDiff&&!additiveNegation&&f.text_jaccard>=0.5)
      return {kind:"possible_tension",reason:"same_anchor_contrast",score:0.85+Math.min(0.14,f.semantic_score*0.14)};
    if(contextDiff&&shared.length>=3&&overlap>=0.45&&f.text_jaccard>=0.33)
      return {kind:"possible_connection",reason:"different_conditions",score:0.58+overlap*0.15};
    const commonConcepts=concepts(left).filter(id=>concepts(right).includes(id));
    if(commonConcepts.length>=2&&!exactAnchorOrder&&shared.length<3)
      return {kind:"possible_connection",reason:"two_educational_concepts",score:0.61};
    if(pair.relation!=="resonant"||shared.length<3||overlap<0.35||overlap>0.85||f.semantic_score<0.50||f.text_jaccard<0.33||exactAnchorOrder)return null;
    return {kind:"possible_connection",reason:contrast?"contrast_with_other_changes":"shared_topic_new_aspect",score:0.50+overlap*0.20};
  }
  function suggest(input,excludedKeys=[]){
    const classifier=global.AHAInsightRelationClassifierV2;
    if(!classifier||typeof classifier.classifyPair!=="function"||!Array.isArray(input))return [];
    const counts=new Map();
    for(const p of input)if(typeof p?.id==="string")counts.set(p.id,(counts.get(p.id)||0)+1);
    const eligible=input.filter(p=>p&&typeof p.id==="string"&&p.id.length>0&&p.id.length<=200&&counts.get(p.id)===1&&p.source_app==="aha_psychology_room"&&p.claim_kind==="personal_reflection"&&p.meta?.manual_promotion===true&&p.local_only===true&&!p.merged_into&&ACTIVE.has(p.status)&&typeof p.summary==="string"&&p.summary.trim().length>=30&&p.summary.length<=1500)
      .sort((a,b)=>date(b)-date(a)||a.id.localeCompare(b.id));
    const items=eligible.slice(0,MAX_ITEMS);
    const known=new Set(Array.isArray(excludedKeys)?excludedKeys.filter(k=>typeof k==='string'):[]);
    for(const p of eligible){
      const d=p.meta?.user_dialectic;
      if(d?.schema==="psyko_user_dialectic_v1"&&Array.isArray(d.parent_ids)&&d.parent_ids.length===2&&d.parent_ids.every(id=>typeof id==="string")){
        known.add(key(...d.parent_ids));
        for(const id of d.parent_ids)known.add(key(p.id,id));
      }
    }
    const candidates=[];
    for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
      const newer=items[i],older=items[j],pairKey=key(newer.id,older.id);
      if(known.has(pairKey)||normalize(newer.summary)===normalize(older.summary))continue;
      // Repeated template text with only dates or numbers changed is not new understanding.
      const withoutNumbers=s=>normalize(s).replace(/\b\d+\b/g," ").replace(/\s+/g," ").trim();
      if(withoutNumbers(newer.summary)===withoutNumbers(older.summary))continue;
      // Deliberately pass only text and stable ID, not other metadata, evidence or user profiles.
      let pair;
      try{pair=classifier.classifyPair({id:older.id,summary:older.summary},{id:newer.id,summary:newer.summary});}catch{continue;}
      const quality=assess(older.summary,newer.summary,pair);
      if(!quality)continue;
      candidates.push({key:pairKey,parent_ids:[older.id,newer.id],...quality});
    }
    // At most three proposals; avoid repeating the same insight on the same surface.
    candidates.sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key));
    const used=new Set(),result=[];
    for(const c of candidates){
      if(c.parent_ids.some(id=>used.has(id)))continue;
      c.parent_ids.forEach(id=>used.add(id));
      result.push({key:c.key,parent_ids:c.parent_ids,kind:c.kind,reason:c.reason});
      if(result.length>=MAX_RESULTS)break;
    }
    return result;
  }
  global.AHAPsykoInsightDiscovery=Object.freeze({suggest});
})(typeof window!=="undefined"?window:globalThis);
