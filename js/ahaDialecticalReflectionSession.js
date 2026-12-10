// Session-only continuation of user-reviewed drafts. Not an insight store.
// Every display reconstructs the original approved source and prior, and
// reuses the canonical validator. Retained drafts are never evidence or canonical retrieval inputs.
(function(global){
  "use strict";
  const MAX=6,copy=x=>JSON.parse(JSON.stringify(x));
  function create({pilot,getRetrieval=()=>global.AHAPersonalRetrieval}={}){
    if(typeof pilot?.submit!=="function"||typeof pilot?.recheckHistorical!=="function")
      throw new TypeError("Existing local review pilot required");
    let next=1,records=[];
    function clear(){records=[];}
    function samePrior(a,b){
      return a?.kind===b?.kind&&a?.record_id===b?.record_id&&a?.claim===b?.claim;
    }
    function list(){
      // Validate the complete lineage in creation order. A child must not
      // survive an unavailable parent: it may depend on the parent's text.
      const keep=[],out=[],valid=new Set();
      for(const r of records.slice().sort((a,b)=>a.id-b.id)){
        if(r.parent_id!==null&&!valid.has(r.parent_id))continue;
        try{
          const draft=pilot.recheckHistorical(r.packet,r.decision);
          if(draft.status!=="draft_for_human_review")continue;
          keep.push(r);valid.add(r.id);
          out.push({id:r.id,parent_id:r.parent_id,draft:copy(draft)});
        }catch{/* changed or inaccessible sources: permanently discard */}
      }
      const retained=new Set(keep.map(r=>r.id));
      // Preserve the recency order for question prioritization.
      records=records.filter(r=>retained.has(r.id));
      const byId=new Map(out.map(r=>[r.id,r]));
      return records.map(r=>byId.get(r.id));
    }
    function save(packet,decision,options={}){
      if(!options||typeof options!=="object"||Array.isArray(options)||
         Object.keys(options).some(k=>k!=="parent_id"))throw Error("Invalid continuation options");
      const draft=pilot.submit(packet,decision);
      if(draft.status!=="draft_for_human_review")throw Error("Only a reviewed draft may be retained");
      if(pilot.recheckHistorical(packet,decision).status!==draft.status)
        throw Error("Retained draft unavailable");
      const live=list();
      const key=JSON.stringify(packet),existing=records.find(r=>JSON.stringify(r.packet)===key);
      const parent_id=Object.hasOwn(options,"parent_id")?options.parent_id:(existing?.parent_id??null);
      if(parent_id!==null){
        const parent=live.find(r=>r.id===parent_id);
        if(!Number.isInteger(parent_id)||!parent||
          !samePrior(parent.draft.prior_statement,draft.prior_statement)||
          parent.draft.source_event_id===draft.source_event_id||
          (existing&&parent_id>=existing.id))throw Error("Unavailable or incompatible previous reflection");
      }
      if(existing&&records.some(r=>r.parent_id===existing.id)){
        // Do not silently rewrite the premise of an already retained child.
        if(parent_id!==existing.parent_id||JSON.stringify(decision)!==JSON.stringify(existing.decision))
          throw Error("Reflection has linked later steps");
        return existing.id;
      }
      if(!existing&&records.length>=MAX)throw Error("Reflection session full");
      const record={id:existing?.id??next++,parent_id,packet:copy(packet),decision:copy(decision)};
      records=records.filter(r=>r.id!==record.id);
      records.push(record);
      return record.id;
    }
    function remove(id){
      const removed=new Set([id]);
      for(const r of records.slice().sort((a,b)=>a.id-b.id)){
        if(removed.has(r.parent_id))removed.add(r.id);
      }
      records=records.filter(r=>!removed.has(r.id));
    }
    function history(id){
      const rows=list(),byId=new Map(rows.map(r=>[r.id,r]));
      const chain=[];
      let cursor=byId.get(id);
      while(cursor){chain.unshift(cursor);cursor=byId.get(cursor.parent_id);}
      return chain;
    }
    function matchContext(packet,rows){
      // Only questions for the exact same still-approved prior qualify.
      // No retained contribution is used as evidence or added to the index.
      const candidates=rows.slice().reverse().filter(r=>
        r.draft.prior_statement.kind===packet?.prior?.kind&&
        r.draft.prior_statement.record_id===packet?.prior?.record_id&&
        r.draft.prior_statement.claim===packet?.prior?.claim&&
        r.draft.source_event_id!==packet?.incoming?.source_event_id);
      if(!candidates.length)return null;
      const scorer=getRetrieval()?.scoreItemAgainstQuery;
      let best=null;
      for(const r of candidates){
        let score=0;
        if(typeof scorer==="function"&&typeof packet?.incoming?.text==="string"){
          try{
            const q=r.draft.open_question;
            const result=scorer({source:"local_reflection",sourceId:String(r.id),
              sourceType:"reflection_question",title:q,text:q,excerpt:q,weight:1},
              packet.incoming.text,{ignoreSourceWeight:true});
            if(Number.isFinite(result?.score)&&result.score>0)score=result.score;
          }catch{/* scorer unavailable: only recency context */}
        }
        if(!best||score>best.question_score)best={...r,question_score:score,
          selection_reason:score>0?"lexical_question_overlap":"same_prior_recency",
          question_answered:false,semantic_relevance_verified:false};
      }
      return best;
    }
    function contextFor(packet){return matchContext(packet,list());}
    function prioritize(packets){
      if(!Array.isArray(packets)||!packets.length||packets.length>4)return null;
      const rows=list();
      let best=packets[0],bestScore=0;
      for(const packet of packets){
        const context=matchContext(packet,rows);
        if(context&&context.question_score>bestScore){
          best=packet;bestScore=context.question_score;
        }
      }
      // Always return an original canonical packet, never a synthesized one.
      return best;
    }
    return Object.freeze({save,list,remove,clear,contextFor,prioritize,history,limit:MAX});
  }
  global.AHADialecticalReflectionSession=Object.freeze({create});
})(window);
