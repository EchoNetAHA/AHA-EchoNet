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
  // Reuse the existing source document; literal sentences are evidence
  // locations, not normalized propositions or verified semantics.
  function sourceClaimContext(incoming,api){
    const unavailable={status:"structural_context_unavailable",source_text_hash:null,claims:[],
      source_coverage_non_whitespace:null,semantic_identity_verified:false};
    if(!api?.buildShadowSemanticDocument||!api?.applyClaimsRelations||!api?.validateSemanticDocument)return unavailable;
    try{
      const doc=api.applyClaimsRelations(api.buildShadowSemanticDocument({
        source_event_id:incoming.source_event_id,source_text:incoming.text,
        source_type:incoming.source_type
      }),incoming.text);
      if(api.validateSemanticDocument(doc,incoming.text)?.ok!==true||
         doc.provenance?.canonical_write!==false||doc.provenance?.persistent_write!==false||
         doc.quality?.semantic_quality_gate?.synthesis_allowed!==false||
         doc.source_event_id!==incoming.source_event_id||
         doc.source_text_hash!==api.sha256Hex(incoming.text)||!Array.isArray(doc.claims))return unavailable;
      const claims=doc.claims.map(c=>({id:c.id,text:c.text,start_utf16:c.spans[0].start_offset,
        end_utf16:c.spans[0].end_offset,interpretation_status:c.interpretation_status}));
      return {status:claims.length?"literal_claim_inventory":"no_literal_claims",
        source_text_hash:doc.source_text_hash,claims,
        source_coverage_non_whitespace:doc.quality.source_coverage_non_whitespace??null,semantic_identity_verified:false};
    }catch{return unavailable;}
  }
  function quoteClaimContext(context,start,end){
    const overlaps=context.claims.filter(c=>start<c.end_utf16&&end>c.start_utf16);
    const within=overlaps.length===1&&start>=overlaps[0].start_utf16&&end<=overlaps[0].end_utf16;
    return {source_text_hash:context.source_text_hash,literal_claim_ids:overlaps.map(c=>c.id),
      claim_alignment:context.status==="structural_context_unavailable"?context.status:
        within?"within_single_literal_claim":overlaps.length>1?"crosses_literal_claims":
        overlaps.length?"overlaps_literal_claim":"outside_literal_claim_inventory"};
  }
  function create({comparison,getClassifier=()=>global.AHAInsightRelationClassifierV2,
    getSemanticDocument=()=>global.AHASemanticDocument}={}){
    if(typeof comparison?.prepareCurrent!=="function")throw new TypeError("Existing comparison adapter required");
    function prepare(sourceId,selection,manualSelectedPrior=false){
      if(manualSelectedPrior===true&&typeof comparison.prepareManualCurrent!=="function")throw new Error("Manual comparison not enabled");
      const report=manualSelectedPrior===true?comparison.prepareManualCurrent(sourceId,selection):comparison.prepareCurrent(sourceId,selection);
      const out={format:"aha-dialectical-review-material-v1",source_event_id:sourceId,
        status:report.status,packets:[],...policy};
      if(report.status!=="material_for_review")return out;
      const classifier=getClassifier();
      if(typeof classifier?.classifyPair!=="function")return {...out,status:"relation_classifier_unavailable"};
      let semanticApi=null;
      try{semanticApi=getSemanticDocument();}catch{/* fall back to explicit review of raw source */}
      const claimContext=sourceClaimContext(report.incoming,semanticApi);
      for(const entry of report.comparisons){
        const prior=entry.prior,incoming=report.incoming;
        if(entry.retrieval_method==="explicit_selected_prior_no_lexical_match"){
          // Explicit selection is not evidence of relevance. Do not classify
          // or imply a conflict; a person must examine this pair.
          out.packets.push({prior:{...prior,evidence_kind:"previous_statement_not_original_evidence"},
            incoming:{...incoming,evidence_kind:"approved_source_text_not_verified_fact"},
            source_claim_context:claimContext,
            signals:{relation:"uncertain",lexical_overlap:0,polarity_conflict:false,
              direction_conflict:false,causal_conflict:false,conflict_verified:false,equivalence_verified:false},
            manual_selection_only:true,
            question:"Ingen ordtreff. Undersøk selv om den valgte kilden faktisk kan belyse den tidligere påstanden.",
            review_required:true});
          continue;
        }
        const relation=classifier.classifyPair({id:"prior",insight:prior.claim},
          {id:"incoming",text:incoming.text});
        if(relation?.schema!=="aha_insight_relation_classification_v2"||
           relation.mode!=="shadow"||relation.policy?.canonical_write!==false||
           relation.policy?.production_gate_authority!==false||
           !["equivalent","resonant","distinct","uncertain"].includes(relation.relation)||
           !Number.isFinite(relation.features?.semantic_score))throw new Error("Invalid relation result");
        const f=relation.features;
        const conflict=f.polarity_conflict===true||f.direction_conflict===true||f.causal_conflict===true;
        const cues=[];
        if(f.literal_quantity_change===true)cues.push("tall eller enheter");
        if(f.literal_time_change===true)cues.push("tidspunkt eller periode");
        if(f.literal_scope_change===true)cues.push("hvem eller hva påstanden gjelder");
        if(f.literal_status_change===true)cues.push("mål, anslag eller observasjon");
        const prompt=cues.length?"Sammenlign "+cues.join(", ")+" i originaltekstene. Ordtreff alene viser ikke om kildene motsier hverandre.":
          conflict?"Undersøk om påstandene faktisk gjelder samme fenomen og betingelser.":
          relation.relation==="equivalent"?"Sammenlign hvem eller hva, handlingen, omfanget og betingelsene før du vurderer om påstandene er like.":
          "Undersøk om den nye kilden gir en ny betingelse, mekanisme eller et moteksempel.";
        out.packets.push({prior:{...prior,evidence_kind:"previous_statement_not_original_evidence"},
          incoming:{...incoming,evidence_kind:"approved_source_text_not_verified_fact"},
          source_claim_context:claimContext,
          signals:{relation:relation.relation,lexical_overlap:f.semantic_score,
            polarity_conflict:f.polarity_conflict===true,direction_conflict:f.direction_conflict===true,
            causal_conflict:f.causal_conflict===true,literal_review_cues:cues,conflict_verified:false,
            equivalence_verified:false},question:prompt,review_required:true});
      }
      // Priority only. Even apparent equivalence may hide a scope change.
      out.packets.sort((a,b)=>{
        const conflict=p=>p.signals.polarity_conflict||p.signals.direction_conflict||p.signals.causal_conflict||Boolean(p.signals.literal_review_cues?.length);
        return Number(conflict(b))-Number(conflict(a));
      });
      return {...out,status:"awaiting_explicit_review"};
    }
    function review(sourceId,selection,packet,decision,manualSelectedPrior=false){
      const explicitAnchor=decision&&Object.hasOwn(decision,"incoming_anchor");
      const fields=["relation","reason","incoming_quote","contribution","preserved","changed","alternative","open_question","uncertainty"];
      exact(decision,explicitAnchor?[...fields,"incoming_anchor"]:fields);
      const current=prepare(sourceId,selection,manualSelectedPrior);
      // Reconstruct from live approvals and exact content instead of trusting a cached packet.
      const live=current.packets.find(p=>JSON.stringify(p)===JSON.stringify(packet));
      if(!live)throw new Error("Stale or unavailable review material");
      const reason=text(decision.reason),uncertainty=text(decision.uncertainty);
      const base={format:"aha-dialectical-review-draft-v1",source_event_id:sourceId,
        prior_record_id:live.prior.record_id,prior_kind:live.prior.kind,relation:decision.relation,
        reason,uncertainty,author:"explicit_local_reviewer",...policy,
        ...(live.manual_selection_only===true?{manual_selection_only:true}:{})};
      if(suppressions.has(decision.relation)){
        if(explicitAnchor)throw new Error("Suppressed review cannot select an evidence anchor");
        for(const k of ["incoming_quote","contribution","preserved","changed","alternative","open_question"])
          if(decision[k]!==null)throw new Error("Suppressed review cannot generate an insight");
        return {...base,status:"suppressed_by_reviewer"};
      }
      if(!contributions.has(decision.relation))throw new Error("Invalid review relation");
      const quote=text(decision.incoming_quote,4000);
      let start=live.incoming.text.indexOf(quote);
      if(explicitAnchor){
        // Only a complete literal span in the current validated document can
        // disambiguate a repeated quote or a very short source declaration.
        const anchor=decision.incoming_anchor,context=live.source_claim_context;
        exact(anchor,["claim_id","source_text_hash","start_utf16","end_utf16"]);
        const matches=context.claims.filter(c=>c.id===anchor.claim_id);
        const claim=matches[0];
        if(context.status!=="literal_claim_inventory"||!context.source_text_hash||
           anchor.source_text_hash!==context.source_text_hash||matches.length!==1||
           !Number.isInteger(anchor.start_utf16)||!Number.isInteger(anchor.end_utf16)||
           anchor.start_utf16!==claim.start_utf16||anchor.end_utf16!==claim.end_utf16||
           quote!==claim.text||live.incoming.text.slice(anchor.start_utf16,anchor.end_utf16)!==quote)
          throw new Error("Invalid or stale source quote anchor");
        start=anchor.start_utf16;
      }else if(quote.length<12||start<0||live.incoming.text.indexOf(quote,start+1)>=0)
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
          quote,start_utf16:start,end_utf16:start+quote.length,
          ...quoteClaimContext(live.source_claim_context,start,start+quote.length),
          ...(explicitAnchor?{selection_method:"explicit_literal_span"}:{}),interpretation_verified:false},
        revision_allowed:false};
    }
    return Object.freeze({prepare,review});
  }
  global.AHADialecticalReview=Object.freeze({create});
})(window);
