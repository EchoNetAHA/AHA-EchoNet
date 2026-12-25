// Source-bound local review drafts using the existing V2 relation classifier.
// A lexical signal is not a semantic finding. No model calls or domain writes.
(function(global){
  "use strict";
  const policy=Object.freeze({local_only:true,review_only:true,model_called:false,
    semantic_value_verified:false,truth_verified:false,canonical_write:false,
    persistent_write:false,remote_upload_enabled:false});
  const contributions=new Set(["new_condition","counterexample","scope_extension","hidden_assumption","new_mechanism","unresolved_tension"]);
  const suppressions=new Set(["duplicate","unrelated","insufficient_evidence"]);
  const norm=s=>s.normalize("NFC").toLowerCase().trim().replace(/\s+/g," ");
  function exact(o,keys){
    if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).sort().join(",")!==keys.slice().sort().join(","))
      throw new TypeError("Unexpected review fields");
  }
  function text(s,max=1500){
    if(typeof s!=="string"||!s.trim()||s.length>max)throw new TypeError("Invalid review text");
    return s.trim();
  }
  function create({comparison,getClassifier=()=>global.AHAInsightRelationClassifierV2}={}){
    if(typeof comparison?.prepareCurrent!=="function")throw new TypeError("Existing comparison adapter required");
    function prepare(sourceId,selection){
      const report=comparison.prepareCurrent(sourceId,selection);
      const out={format:"aha-dialectical-review-material-v1",source_event_id:sourceId,
        status:report.status,packets:[],...policy};
      if(report.status!=="material_for_review")return out;
      const classifier=getClassifier();
      if(typeof classifier?.classifyPair!=="function")return {...out,status:"relation_classifier_unavailable"};
      for(const entry of report.comparisons){
        const prior=entry.prior,incoming=report.incoming;
        const relation=classifier.classifyPair({id:"prior",insight:prior.claim},
          {id:"incoming",text:incoming.text});
        if(relation?.schema!=="aha_insight_relation_classification_v2"||
           relation.mode!=="shadow"||relation.policy?.canonical_write!==false||
           relation.policy?.production_gate_authority!==false||
           !["equivalent","resonant","distinct","uncertain"].includes(relation.relation)||
           !Number.isFinite(relation.features?.semantic_score))throw new Error("Invalid relation result");
        const f=relation.features;
        const conflict=f.polarity_conflict===true||f.direction_conflict===true||f.causal_conflict===true;
        const prompt=conflict?"Undersøk om påstandene faktisk gjelder samme fenomen og betingelser.":
          relation.relation==="equivalent"?"Tilfører den nye kilden noe annet enn en omformulering?":
          "Undersøk om den nye kilden gir en ny betingelse, mekanisme eller et moteksempel.";
        out.packets.push({prior:{...prior,evidence_kind:"previous_statement_not_original_evidence"},
          incoming:{...incoming,evidence_kind:"approved_source_text_not_verified_fact"},
          signals:{relation:relation.relation,lexical_overlap:f.semantic_score,
            polarity_conflict:f.polarity_conflict===true,direction_conflict:f.direction_conflict===true,
            causal_conflict:f.causal_conflict===true,conflict_verified:false,
            equivalence_verified:false},question:prompt,review_required:true});
      }
      // Priority only. Even apparent equivalence may hide a scope change.
      out.packets.sort((a,b)=>{
        const conflict=p=>p.signals.polarity_conflict||p.signals.direction_conflict||p.signals.causal_conflict;
        return Number(conflict(b))-Number(conflict(a));
      });
      return {...out,status:"awaiting_explicit_review"};
    }
    function review(sourceId,selection,packet,decision){
      exact(decision,["relation","reason","incoming_quote","contribution","preserved","changed","alternative","open_question","uncertainty"]);
      const current=prepare(sourceId,selection);
      // Reconstruct from live approvals and exact content instead of trusting a cached packet.
      const live=current.packets.find(p=>JSON.stringify(p)===JSON.stringify(packet));
      if(!live)throw new Error("Stale or unavailable review material");
      const reason=text(decision.reason),uncertainty=text(decision.uncertainty);
      const base={format:"aha-dialectical-review-draft-v1",source_event_id:sourceId,
        prior_record_id:live.prior.record_id,prior_kind:live.prior.kind,relation:decision.relation,
        reason,uncertainty,author:"explicit_local_reviewer",...policy};
      if(suppressions.has(decision.relation)){
        for(const k of ["incoming_quote","contribution","preserved","changed","alternative","open_question"])
          if(decision[k]!==null)throw new Error("Suppressed review cannot generate an insight");
        return {...base,status:"suppressed_by_reviewer"};
      }
      if(!contributions.has(decision.relation))throw new Error("Invalid review relation");
      const quote=text(decision.incoming_quote,4000),start=live.incoming.text.indexOf(quote);
      if(quote.length<12||start<0||live.incoming.text.indexOf(quote,start+1)>=0)
        throw new Error("Missing or ambiguous source quote");
      const contribution=text(decision.contribution),preserved=text(decision.preserved),changed=text(decision.changed),
        alternative=text(decision.alternative),open_question=text(decision.open_question);
      if([live.prior.claim,live.incoming.text,quote].some(s=>norm(s)===norm(contribution)))
        throw new Error("Contribution repeats existing material");
      if(norm(preserved)===norm(changed)||norm(alternative)===norm(reason))
        throw new Error("Distinguish preservation, change and alternative explanations");
      return {...base,status:"draft_for_human_review",contribution,preserved,changed,alternative,open_question,
        prior_statement:live.prior,source_anchor:{source_event_id:sourceId,corpus_id:live.incoming.corpus_id,
          source_type:live.incoming.source_type??null,source_app:live.incoming.source_app??null,
          quote,start_utf16:start,end_utf16:start+quote.length,interpretation_verified:false},
        revision_allowed:false};
    }
    return Object.freeze({prepare,review});
  }
  global.AHADialecticalReview=Object.freeze({create});
})(window);
