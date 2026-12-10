// Read-only, local suggestion adapter for explicitly promoted Psyko insights.
// No private-note storage, network, automatic classification of people or writes.
(function(global){
  "use strict";
  const MAX_ITEMS=30,MAX_RESULTS=3;
  const ACTIVE=new Set(["draft","suggested","accepted","edited"]);
  const key=(a,b)=>JSON.stringify([a,b].sort());
  const normalize=s=>s.normalize("NFC").toLocaleLowerCase("nb-NO").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const date=item=>{const n=Date.parse(item.updated_at||item.created_at||"");return Number.isFinite(n)?n:0;};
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
      const f=pair?.features;
      if(!f||pair.relation!=="resonant"||f.exact_text||f.same_candidate_signature||!Number.isFinite(f.semantic_score)||!Number.isFinite(f.text_jaccard))continue;
      const tension=f.polarity_conflict===true||f.direction_conflict===true;
      // Conservative heuristic. A linguistic contrast is NOT a logical contradiction.
      if(tension?(f.semantic_score<0.45||f.text_jaccard<0.3):(f.semantic_score<0.50||f.text_jaccard<0.33||f.text_jaccard>0.85))continue;
      const score=f.semantic_score+(tension?0.12:0);
      candidates.push({key:pairKey,parent_ids:[older.id,newer.id],kind:tension?"possible_tension":"possible_connection",score});
    }
    // At most three proposals; avoid repeating the same insight on the same surface.
    candidates.sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key));
    const used=new Set(),result=[];
    for(const c of candidates){
      if(c.parent_ids.some(id=>used.has(id)))continue;
      c.parent_ids.forEach(id=>used.add(id));
      result.push({key:c.key,parent_ids:c.parent_ids,kind:c.kind});
      if(result.length>=MAX_RESULTS)break;
    }
    return result;
  }
  global.AHAPsykoInsightDiscovery=Object.freeze({suggest});
})(typeof window!=="undefined"?window:globalThis);
