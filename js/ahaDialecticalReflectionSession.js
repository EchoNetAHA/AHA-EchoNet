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
    function list(){
      const keep=[],out=[];
      for(const r of records){
        try{
          const draft=pilot.recheckHistorical(r.packet,r.decision);
          if(draft.status!=="draft_for_human_review")continue;
          keep.push(r);out.push({id:r.id,draft:copy(draft)});
        }catch{/* changed or inaccessible sources: permanently discard */}
      }
      records=keep;
      return out;
    }
    function save(packet,decision){
      // Revalidate the active review and the retained historical provenance.
      // Suppression is not a reflection draft and must never enter the session.
      const draft=pilot.submit(packet,decision);
      if(draft.status!=="draft_for_human_review")throw Error("Only a reviewed draft may be retained");
      if(pilot.recheckHistorical(packet,decision).status!==draft.status)
        throw Error("Retained draft unavailable");
      list();
      const key=JSON.stringify(packet),existing=records.find(r=>JSON.stringify(r.packet)===key);
      if(!existing&&records.length>=MAX)throw Error("Reflection session full");
      const record={id:existing?.id??next++,packet:copy(packet),decision:copy(decision)};
      records=records.filter(r=>r.id!==record.id);
      records.push(record);
      return record.id;
    }
    function remove(id){records=records.filter(r=>r.id!==id);}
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
    return Object.freeze({save,list,remove,clear,contextFor,prioritize,limit:MAX});
  }
  global.AHADialecticalReflectionSession=Object.freeze({create});
})(window);
