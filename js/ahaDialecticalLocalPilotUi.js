(function(global){
  "use strict";
  const doc=global.document,$=id=>doc.getElementById(id);
  const pilot=global.AHADialecticalLocalPilot.create();
  let choices=null;
  function el(tag,text){const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
  function clearResult(){pilot.stop();$("pilot-result").replaceChildren();}
  function stop(){clearResult();choices=null;$("pilot-incoming").replaceChildren();$("pilot-prior").replaceChildren();$("pilot-selection").hidden=true;$("pilot-status").textContent="";$("pilot-start").hidden=false;}
  function options(select,rows){
    select.replaceChildren();
    rows.forEach((row,i)=>{const o=el("option",row.title);o.value=String(i);select.append(o);});
  }
  $("pilot-start").addEventListener("click",()=>{
    stop();
    try{
      choices=pilot.list();
      options($("pilot-incoming"),choices.incoming);options($("pilot-prior"),choices.prior);
      $("pilot-selection").hidden=false;$("pilot-start").hidden=true;
      $("pilot-inspect").disabled=!choices.incoming.length||!choices.prior.length;
      $("pilot-status").textContent=$("pilot-inspect").disabled?
        "Ingen egnede kilder eller tidligere innsikter. Kilden må ha eksplisitt registrert innsiktsberettigelse og være godkjent for kunnskap.":
        "Velg én kilde og én tidligere innsikt.";
    }catch{stop();$("pilot-status").textContent="Kildene kunne ikke leses lokalt.";}
  });
  $("pilot-inspect").addEventListener("click",()=>{
    clearResult();
    try{
      const source=choices?.incoming[Number($("pilot-incoming").value)],prior=choices?.prior[Number($("pilot-prior").value)];
      if(!source||!prior)return;
      const report=pilot.inspect(source.id,{claim_ids:prior.kind==="claim"?[prior.id]:[],corpus_ids:prior.kind==="corpus"?[prior.id]:[]});
      if(report.status!=="awaiting_explicit_review"){
        $("pilot-status").textContent=report.status==="no_relevant_prior"?"Ingen relevant ny forbindelse funnet.":"Kildegrunnlaget er ikke lenger tilgjengelig.";
        return;
      }
      $("pilot-status").textContent="Mulig forbindelse. Ikke en ferdig innsikt.";
      for(const p of report.packets){
        const card=el("article");card.append(el("h2",p.question),el("p","Tidligere innsikt: "+p.prior.claim));
        const detail=el("details");detail.append(el("summary","Les den nye kilden"),el("p",p.incoming.text));card.append(detail);
        card.append(el("p","Dette er et språklig treff, ikke en verifisert motsetning eller ny innsikt."));
        $("pilot-result").append(card);
      }
    }catch{clearResult();$("pilot-status").textContent="Forbindelsen kunne ikke undersøkes.";}
  });
  for(const id of ["pilot-incoming","pilot-prior"])$(id).addEventListener("change",()=>{clearResult();$("pilot-status").textContent="Velg Undersøk forbindelsen.";});
  $("pilot-stop").addEventListener("click",stop);
  global.addEventListener("storage",stop);
  global.addEventListener("pagehide",stop);
  doc.addEventListener("visibilitychange",()=>{if(doc.hidden)stop();});
})(window);
