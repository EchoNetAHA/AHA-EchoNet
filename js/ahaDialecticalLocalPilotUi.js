(function(global){
  "use strict";
  const doc=global.document,$=id=>doc.getElementById(id);
  const pilot=global.AHADialecticalLocalPilot.create();
  const reflections=global.AHADialecticalReflectionSession.create({pilot});
  const watch=global.AHADialecticalWatch.create({pilot,reflections});
  let choices=null,watching=false,rendered=null,scanBusy=false,scanAgain=false,epoch=0;
  const extras=new Set();
  const relevantStorage=new Set(["aha_notes_v1","aha_source_events_v1","aha_training_corpus_v1","aha_meta_insights_memory_v1"]);
  const types=[["unresolved_tension","Uløst motsetning"],["new_condition","Ny betingelse"],["counterexample","Moteksempel"],
    ["scope_extension","Utvidelse"],["hidden_assumption","Skjult antakelse"],["new_mechanism","Ny mekanisme"]];
  function el(tag,text){const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
  function button(text,id){const n=el("button",text);n.type="button";n.id=id;return n;}
  function clearResult(){pilot.stop();$("pilot-result").replaceChildren();}
  function stop(){extras.clear();$("pilot-extra-priors").replaceChildren();$("pilot-scope-count").textContent="";$("pilot-watch-scope").hidden=false;$("pilot-watch-scope").open=false;reflections.clear();clearReflections();epoch++;watching=false;rendered=null;scanAgain=false;watch.stop();clearResult();choices=null;$("pilot-incoming").replaceChildren();$("pilot-prior").replaceChildren();$("pilot-incoming").disabled=false;$("pilot-prior").disabled=false;$("pilot-inspect").hidden=false;$("pilot-watch").hidden=false;$("pilot-selection").hidden=true;$("pilot-status").textContent="";$("pilot-start").hidden=false;}
  function options(select,rows){
    select.replaceChildren();
    const placeholder=el("option","Velg …");placeholder.value="";placeholder.disabled=true;placeholder.selected=true;select.append(placeholder);
    rows.forEach((row,i)=>{const o=el("option",row.title);o.value=String(i);select.append(o);});
  }
  function mainPriorIndex(){
    const value=$("pilot-prior").value;
    return value===""?null:Number(value);
  }
  function selectedWatchPriors(){
    const main=mainPriorIndex();
    if(main===null||!choices?.prior[main])return [];
    return [main,...Array.from(extras).filter(i=>i!==main)].map(i=>choices.prior[i]).filter(Boolean);
  }
  function renderScope(){
    const main=mainPriorIndex();
    extras.delete(main);
    $("pilot-extra-priors").replaceChildren();
    for(const [i,prior] of (choices?.prior||[]).entries()){
      if(i===main)continue;
      const label=el("label");label.className="pilot-extra-prior";
      const input=el("input");input.type="checkbox";input.checked=extras.has(i);
      input.disabled=!input.checked&&(main===null||extras.size>=watch.maxPriors-1);
      input.addEventListener("change",()=>{
        if(input.checked){if(extras.size<watch.maxPriors-1)extras.add(i);}
        else extras.delete(i);
        renderScope();updateButton();
      });
      label.append(input,el("span",prior.title));$("pilot-extra-priors").append(label);
    }
    $("pilot-scope-count").textContent=selectedWatchPriors().length+" av "+watch.maxPriors+" innsikter valgt.";
  }
  function updateButton(){
    $("pilot-inspect").disabled=!choices?.incoming.length||!choices?.prior.length||$("pilot-incoming").value===""||$("pilot-prior").value==="";
    $("pilot-watch").disabled=selectedWatchPriors().length===0;
  }
  function addField(form,key,label,initial="",max=1500){
    const l=el("label",label),t=el("textarea");t.id="pilot-"+key;l.htmlFor=t.id;
    t.rows=2;t.required=true;t.maxLength=max;t.value=initial;form.append(l,t);return t;
  }
  function clearReflections(){
    $("pilot-reflection-list").replaceChildren();
    $("pilot-reflections").hidden=true;
  }
  function renderReflections(){
    clearReflections();
    if(doc.hidden)return;
    const rows=reflections.list();
    $("pilot-reflections").hidden=!rows.length;
    for(const {id,parent_id,draft} of rows.slice().reverse()){
      const item=el("details");item.className="pilot-retained";
      item.append(el("summary",draft.open_question),el("p",draft.contribution));
      if(parent_id!==null){
        const history=reflections.history(id);
        if(history.length>1){
          const lineage=el("ol");lineage.className="pilot-reflection-history";
          for(const step of history){
            const row=el("li");row.append(el("strong",step.draft.open_question),el("p",step.draft.contribution),el("p","Eget kildebelegg: "+step.draft.source_anchor.quote));lineage.append(row);
          }
          item.append(el("h3","Utvikling av spørsmålet"),lineage);
        }
      }
      for(const [label,value] of [["Tidligere innsikt",draft.prior_statement.claim],["Belegg",draft.source_anchor.quote],
        ["Bevart",draft.preserved],["Endret",draft.changed],["Alternativ",draft.alternative],
        ["Usikkerhet",draft.uncertainty],["Begrunnelse",draft.reason]]){
        const p=el("p");p.append(el("strong",label+": "),doc.createTextNode(value));item.append(p);
      }
      const remove=button(rows.some(r=>r.parent_id===id)?"Fjern trinn og tilknyttede senere trinn":"Fjern fra økten","pilot-remove-reflection-"+id);
      remove.addEventListener("click",()=>{
        reflections.remove(id);renderReflections();
        // A displayed follow-up may refer to the removed draft.
        for(const node of doc.querySelectorAll(".pilot-follow-context"))node.remove();
      });
      item.append(remove);$("pilot-reflection-list").append(item);
    }
  }
  function showDraft(card,packet,decision,draft){
    card.replaceChildren(el("p","Ditt lokale refleksjonsutkast"),el("h2",draft.contribution));
    const fields=[["Tidligere innsikt",draft.prior_statement.claim],["Kildebelegg",draft.source_anchor.quote],
      ["Hva bevares",draft.preserved],["Hva endres",draft.changed],["Alternativ forklaring",draft.alternative],
      ["Usikkerhet",draft.uncertainty],["Tenk videre",draft.open_question],["Begrunnelse",draft.reason]];
    for(const [label,value] of fields){const d=el("details");d.append(el("summary",label),el("p",value));card.append(d);}
    card.append(el("p",draft.manual_selection_only===true?"Du valgte sammenligningen manuelt. Ingen automatisk relevans eller faglig konklusjon er bekreftet. Utkastet er ikke lagret.":"Ditt utkast er kildeforankret, men ikke en verifisert faglig konklusjon. Det er ikke lagret."));
    const earlier=reflections.contextFor(packet);
    let link=null;
    if(earlier){
      const label=el("label");label.className="pilot-extra-prior";
      link=el("input");link.type="checkbox";link.id="pilot-link-previous";
      label.append(link,el("span","Knytt utkastet til tidligere spørsmål: "+earlier.draft.open_question));
      card.append(label,el("p","En kobling viser hvordan du har tenkt videre. Den gjør ikke tidligere utkast til kildebelegg."));
    }
    const actions=el("div");actions.className="pilot-actions";
    const revise=button("Bearbeid utkast","pilot-revise"),keep=button("Behold spørsmålet i økten","pilot-keep"),end=button("Ferdig – tøm utkast","pilot-finish");
    const feedback=el("p");feedback.id="pilot-retain-status";feedback.setAttribute("role","status");
    revise.addEventListener("click",()=>{
      if(!pilot.isCurrent(packet)){stop();$("pilot-status").textContent="Kildegrunnlaget er endret.";return;}
      card.replaceChildren(el("h2","Bearbeid utkastet videre"),el("p",packet.prior.claim));
      const source=el("details");source.append(el("summary","Les den nye kilden"),el("p",packet.incoming.text));card.append(source);
      openEditor(card,packet,null,decision,()=>showDraft(card,packet,decision,draft));
    });
    keep.addEventListener("click",()=>{
      try{
        reflections.save(packet,decision,link?.checked?{parent_id:earlier.id}:{});renderReflections();
        if(watching){finishCurrent();}
        else{clearResult();$("pilot-status").textContent="Spørsmålet er beholdt i denne økten. Velg en ny godkjent kilde for å tenke videre.";}
      }catch{
        if(!pilot.isCurrent(packet)){stop();$("pilot-status").textContent="Kildegrunnlaget er endret.";return;}
        feedback.textContent="Utkastet kunne ikke beholdes. Kontroller en eventuell kobling eller fjern en tråd hvis økten er full (maks "+reflections.limit+"), eller kontroller kildene.";
      }
    });
    end.addEventListener("click",finishCurrent);actions.append(revise,keep,end);card.append(actions,feedback);
  }
  function openEditor(card,packet,actions,initialDecision=null,onCancel=null){
    actions?.remove();
    const heading=el("h3","Bearbeid forbindelsen");
    const form=el("form");form.id="pilot-review-form";
    const l=el("label","Type faglig bidrag"),relation=el("select");relation.id="pilot-relation";l.htmlFor=relation.id;
    for(const [value,label] of types){const o=el("option",label);o.value=value;relation.append(o);}
    if(initialDecision)relation.value=initialDecision.relation;
    form.append(l,relation);
    const fields={};
    for(const [key,label,initial,max] of [
      ["incoming_quote","Ordrett sitat fra den nye kilden","",4000],
      ["contribution","Ny eller videreutviklet innsikt",""],
      ["preserved","Hva holder fortsatt?",""],
      ["changed","Hva endres eller utfordres?",""],
      ["alternative","Alternativ forklaring",""],
      ["open_question","Hva bør undersøkes videre?",""],
      ["reason","Hvorfor er forbindelsen verdt å undersøke?",""],
      ["uncertainty","Hva er fortsatt usikkert?",""]]){
      fields[key]=addField(form,key,label,initialDecision?.[key]??initial,max);
    }
    let sourceChoice=null;
    const context=packet.source_claim_context,claims=context?.status==="literal_claim_inventory"?context.claims:[];
    if(claims.length){
      const label=el("label","Velg en bestemt setning i kilden (valgfritt)");
      sourceChoice=el("select");sourceChoice.id="pilot-source-claim";label.htmlFor=sourceChoice.id;
      const manual=el("option","Skriv eget entydig sitat");manual.value="";sourceChoice.append(manual);
      claims.forEach((claim,i)=>{
        const o=el("option",(i+1)+". "+claim.text);o.value=String(i);sourceChoice.append(o);
      });
      // Keep the source picker adjacent to the existing quote input.
      const quoteLabel=fields.incoming_quote.previousSibling;
      form.insertBefore(label,quoteLabel);form.insertBefore(sourceChoice,quoteLabel);
      const chosen=initialDecision?.incoming_anchor;
      if(chosen?.source_text_hash===context.source_text_hash){
        const i=claims.findIndex(c=>c.id===chosen.claim_id&&c.start_utf16===chosen.start_utf16&&
          c.end_utf16===chosen.end_utf16&&c.text===fields.incoming_quote.value);
        if(i>=0)sourceChoice.value=String(i);
      }
      sourceChoice.addEventListener("change",()=>{
        if(sourceChoice.value!=="")fields.incoming_quote.value=claims[Number(sourceChoice.value)].text;
      });
      fields.incoming_quote.addEventListener("input",()=>{
        if(sourceChoice.value!==""&&fields.incoming_quote.value!==claims[Number(sourceChoice.value)].text)sourceChoice.value="";
      });
    }
    const footer=el("div");footer.className="pilot-actions";
    const submit=el("button","Vis utkast");submit.type="submit";submit.id="pilot-submit";
    const cancel=button("Avbryt","pilot-cancel");cancel.addEventListener("click",()=>{if(!pilot.isCurrent(packet)){stop();$("pilot-status").textContent="Kildegrunnlaget er endret.";return;}if(onCancel){onCancel();return;}heading.remove();form.remove();if(actions)card.append(actions);});
    footer.append(submit,cancel);form.append(footer);
    const feedback=el("p");feedback.id="pilot-review-status";feedback.setAttribute("role","status");form.append(feedback);
    card.append(heading,form);fields.incoming_quote.focus();
    form.addEventListener("submit",event=>{
      event.preventDefault();
      const decision={relation:relation.value};
      for(const [key,input] of Object.entries(fields))decision[key]=input.value;
      if(sourceChoice&&sourceChoice.value!==""){
        const c=claims[Number(sourceChoice.value)];
        if(decision.incoming_quote===c.text)decision.incoming_anchor={claim_id:c.id,
          source_text_hash:context.source_text_hash,start_utf16:c.start_utf16,end_utf16:c.end_utf16};
      }
      try{const d=pilot.submit(packet,decision);showDraft(card,packet,decision,d);$("pilot-status").textContent="Utkast kontrollert mot gjeldende kilder.";}
      catch{
        if(!pilot.isCurrent(packet)){stop();$("pilot-status").textContent="Kildegrunnlaget er endret eller godkjenningen er trukket tilbake.";return;}
        feedback.textContent="Utkastet kunne ikke valideres. Kontroller at sitatet finnes ordrett og entydig, og skill mellom bevart innsikt, endring og alternativ forklaring.";
      }
    });
  }
  function showPacket(packet){
    const card=el("article");card.append(el("h2",packet.question),el("p","Tidligere innsikt: "+packet.prior.claim));
    const detail=el("details");detail.append(el("summary","Les den nye kilden"),el("p",packet.incoming.text));card.append(detail);
    const previous=reflections.contextFor(packet);
    if(previous){
      const context=el("aside");context.className="pilot-follow-context";
      context.append(el("h3",previous.question_score>0?"Mulig treff på et tidligere spørsmål":"Fortsett en tidligere undersøkelse"),
        el("p",previous.draft.open_question),el("p",previous.draft.contribution),
        el("p","Ditt tidligere utkast er en hypotese til refleksjon, ikke belegg for den nye kilden. Et språklig treff betyr ikke at spørsmålet er besvart."));
      card.append(context);
    }
    card.append(el("p",packet.manual_selection_only===true?"Dette paret er valgt av deg. Ingen ordtreff eller verifisert forbindelse ble funnet.":"Dette er et språklig treff, ikke en verifisert motsetning eller ny innsikt."));
    const actions=el("div");actions.className="pilot-actions";
    const discuss=button("Tenk videre","pilot-discuss"),dismiss=button("Avvis","pilot-dismiss");
    discuss.addEventListener("click",()=>{if(!pilot.isCurrent(packet)){stop();$("pilot-status").textContent="Kildegrunnlaget er endret.";return;}openEditor(card,packet,actions);});
    dismiss.addEventListener("click",()=>{if(watching){finishCurrent();return;}clearResult();$("pilot-status").textContent="Forbindelsen er avvist i denne økten. Ingen innsikt ble opprettet.";});
    actions.append(discuss,dismiss);card.append(actions);$("pilot-result").append(card);
  }
  $("pilot-start").addEventListener("click",()=>{
    stop();
    try{
      choices=pilot.list();
      options($("pilot-incoming"),choices.incoming);options($("pilot-prior"),choices.prior);renderScope();
      $("pilot-selection").hidden=false;$("pilot-start").hidden=true;updateButton();
      $("pilot-status").textContent=!choices.incoming.length||!choices.prior.length?
        "Ingen egnede kilder eller tidligere innsikter. Godkjenn et aktuelt notat og en tidligere innsikt i Training Corpus.":
        "Velg én kilde og én tidligere innsikt.";
    }catch{stop();$("pilot-status").textContent="Kildene kunne ikke leses lokalt.";}
  });
  $("pilot-inspect").addEventListener("click",()=>{
    clearResult();renderReflections();
    try{
      if($("pilot-incoming").value===""||$("pilot-prior").value==="")return;
      const source=choices?.incoming[Number($("pilot-incoming").value)],prior=choices?.prior[Number($("pilot-prior").value)];
      if(!source||!prior)return;
      const selected={claim_ids:prior.kind==="claim"?[prior.id]:[],corpus_ids:prior.kind==="corpus"?[prior.id]:[]};
      const report=pilot.inspect(source.id,selected);
      if(report.status!=="awaiting_explicit_review"){
        $("pilot-status").textContent=report.status==="no_relevant_prior"?"Ingen språklig forbindelse funnet.":"Kildegrunnlaget er ikke lenger tilgjengelig.";
        if(report.status==="no_relevant_prior"){
          const manual=button("Undersøk det valgte paret manuelt","pilot-manual-inspect");
          manual.addEventListener("click",()=>{
            clearResult();renderReflections();
            try{
              if(watching||choices?.incoming[Number($("pilot-incoming").value)]?.id!==source.id||
                  choices?.prior[Number($("pilot-prior").value)]?.id!==prior.id||
                  choices?.prior[Number($("pilot-prior").value)]?.kind!==prior.kind)return;
              const examined=pilot.inspect(source.id,selected,{manualSelectedPrior:true});
              if(examined.status!=="awaiting_explicit_review"){
                $("pilot-status").textContent="Det valgte paret kan ikke undersøkes.";return;
              }
              $("pilot-status").textContent="Manuell gjennomgang, ikke en bekreftet forbindelse.";
              for(const p of examined.packets)showPacket(p);
            }catch{$("pilot-status").textContent="Kildegrunnlaget kunne ikke kontrolleres.";}
          });
          $("pilot-result").append(el("p","Du kan fortsatt sammenligne den valgte kilden med akkurat denne tidligere innsikten. Ingen automatisk relevans er bekreftet."),manual);
        }
        return;
      }
      $("pilot-status").textContent="Mulig forbindelse. Ikke en ferdig innsikt.";
      for(const p of report.packets)showPacket(p);
    }catch{clearResult();$("pilot-status").textContent="Forbindelsen kunne ikke undersøkes.";}
  });
  function finishCurrent(){
    if(!watching){stop();return;}
    watch.dismiss();rendered=null;$("pilot-result").replaceChildren();runWatchScan();
  }
  async function runWatchScan(){
    if(!watching||doc.hidden)return;
    if(scanBusy){scanAgain=true;return;}
    const captured=epoch;scanBusy=true;
    let more=false;
    try{
      const report=await watch.scan();
      if(!watching||captured!==epoch)return;
      if(doc.hidden){rendered=null;$("pilot-result").replaceChildren();return;}
      if(!report.enabled){stop();$("pilot-status").textContent=report.outcome==="prior_changed"?
        "Oppfølgingen er avsluttet. En valgt innsikt er endret. Velg innsiktene på nytt.":
        "Oppfølgingen er avsluttet. Kildegrunnlaget er ikke lenger tilgjengelig.";return;}
      renderReflections();
      // Recompute any displayed earlier question after live approval checks.
      const context=report.active?reflections.contextFor(report.active):null;
      const key=report.active?JSON.stringify([report.active,context]):null;
      if(key!==rendered){
        $("pilot-result").replaceChildren();rendered=key;
        if(report.active){showPacket(report.active);$("pilot-status").textContent="Ny mulig forbindelse. Ikke en ferdig innsikt.";}
      }
      if(!report.active)$("pilot-status").textContent=report.limit_reached?
        "Øktens grense er nådd. Start en ny økt ved behov.":"Følger nye godkjente notater lokalt. Ingen ny forbindelse nå.";
      more=!report.active&&report.pending_count>0&&!report.limit_reached;
    }catch{if(captured===epoch){stop();$("pilot-status").textContent="Oppfølgingen kunne ikke fortsette.";}}
    finally{
      scanBusy=false;
      if(watching&&(scanAgain||more)){scanAgain=false;global.setTimeout(runWatchScan,0);}
    }
  }
  $("pilot-watch").addEventListener("click",()=>{
    try{
      if($("pilot-prior").value==="")return;
      const priors=selectedWatchPriors();
      if(!priors.length)return;
      clearResult();
      watch.start({claim_ids:priors.filter(p=>p.kind==="claim").map(p=>p.id),corpus_ids:priors.filter(p=>p.kind==="corpus").map(p=>p.id)});
      epoch++;watching=true;rendered=null;
      $("pilot-incoming").disabled=true;$("pilot-prior").disabled=true;
      $("pilot-inspect").hidden=true;$("pilot-watch").hidden=true;$("pilot-watch-scope").hidden=true;
      $("pilot-status").textContent="Følger nye godkjente notater lokalt. Ingen ny forbindelse nå.";
      runWatchScan();
    }catch{stop();$("pilot-status").textContent="Oppfølgingen kunne ikke startes.";}
  });
  for(const id of ["pilot-incoming","pilot-prior"])$(id).addEventListener("change",()=>{clearResult();if(id==="pilot-prior")renderScope();updateButton();$("pilot-status").textContent="Velg Undersøk forbindelsen.";});
  $("pilot-stop").addEventListener("click",stop);
  global.addEventListener("storage",event=>{
    if(watching){if(event.key===null||relevantStorage.has(event.key)){
      clearReflections();rendered=null;$("pilot-result").replaceChildren();
      runWatchScan();
    }}else stop();
  });
  // A source-only invalidation is stronger than a cached historical marker.
  // End the entire session rather than allowing retained material to reappear.
  global.addEventListener("aha:source-only",()=>stop());
  global.addEventListener("pagehide",stop);
  doc.addEventListener("visibilitychange",()=>{if(watching){if(doc.hidden){rendered=null;$("pilot-result").replaceChildren();clearReflections();}else runWatchScan();}else if(doc.hidden)stop();});
})(window);
