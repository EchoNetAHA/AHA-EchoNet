// Session-only continuation of user-reviewed drafts. Not an insight store.
// Every display reconstructs the original approved source and prior, and
// reuses the canonical validator. Retained drafts are never retrieval inputs.
(function(global){
  "use strict";
  const MAX=6,copy=x=>JSON.parse(JSON.stringify(x));
  function create({pilot}={}){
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
    function contextFor(packet){
      // Same approved prior, different source. An earlier draft is a question
      // for the person, not a source, answer, verified fact or new prior.
      return list().reverse().find(r=>r.draft.prior_statement.kind===packet?.prior?.kind&&
        r.draft.prior_statement.record_id===packet?.prior?.record_id&&
        r.draft.prior_statement.claim===packet?.prior?.claim&&
        r.draft.source_event_id!==packet?.incoming?.source_event_id)||null;
    }
    return Object.freeze({save,list,remove,clear,contextFor,limit:MAX});
  }
  global.AHADialecticalReflectionSession=Object.freeze({create});
})(window);
