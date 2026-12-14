// Explicit in-memory editor. No storage, network or automatic assessment.
const scopes=[["population","Hvem / hva"],["setting","Kontekst"],["outcome","Fenomen / utfall"],["period","Periode"],["condition","Vilkår"]];
const strengths=[["","Velg påstandstype"],["observation","Observasjon"],["association","Sammenheng"],["causal","Årsak"],["definition","Definisjon"],["hypothesis","Hypotese"],["recommendation","Anbefaling"]];
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
function field(container,label,tag="input"){const wrap=el("label",label),input=el(tag);wrap.append(input);container.append(wrap);return input;}
export function renderPremiseEditor({mount,sources,question,check,discover,onFollowup}){
 const form=el("form");form.id="premise-editor";form.append(el("h3","Forbered faglige premisser"),el("p","Velg ett eksakt utdrag fra hver kilde. Vurder påstand, rekkevidde og belegg. Ukjente felt skal stå tomme."));
 const q=field(form,"Undersøkelsesspørsmål","textarea");q.value=question;
 const choices=new Map();
 const editors=sources.map(s=>{
  const group=el("fieldset");group.append(el("legend","Premiss fra kilde "+s.id));
  const picker=field(group,"Foreslåtte kildeutdrag","select");picker.append(el("option","Ingen forslag valgt"));picker.options[0].value="";choices.set(s.id,{picker,candidates:[]});
  const quote=field(group,"Eksakt kildeutdrag","textarea");quote.maxLength=2000;
  const statement=field(group,"Avgrenset påstand","textarea");statement.maxLength=2000;
  const reason=field(group,"Hvorfor støtter utdraget påstanden?","textarea");reason.maxLength=2000;
  const strength=field(group,"Påstandstype","select");for(const [v,label] of strengths){const o=el("option",label);o.value=v;strength.append(o);}
  const scope=Object.fromEntries(scopes.map(([k,label])=>[k,field(group,label)]));
  const confirmed=field(group,"Jeg har vurdert kildebelegg og avgrensning");confirmed.type="checkbox";
  group.addEventListener("input",e=>{if(e.target!==confirmed)confirmed.checked=false;});
  picker.addEventListener("change",()=>{const candidate=choices.get(s.id).candidates.find(c=>c.id===picker.value);if(!candidate)return;quote.value=candidate.quote;statement.value="";reason.value="";strength.value="";for(const v of Object.values(scope))v.value="";confirmed.checked=false;result.textContent="Kildeutdrag valgt. Faglig vurdering gjenstår.";});
  form.append(group);
  return ()=>({source_id:s.id,quote:quote.value,statement:statement.value.trim(),reason:reason.value.trim(),strength:strength.value,scope:Object.fromEntries(Object.entries(scope).map(([k,v])=>[k,v.value.trim()||null])),confirmed:confirmed.checked});
 });
 const suggest=el("button","Finn mulige premisser");suggest.type="button";form.insertBefore(suggest,form.querySelector("fieldset"));
 suggest.addEventListener("click",()=>{try{const r=discover(q.value.trim());for(const [id,entry] of choices){entry.picker.replaceChildren(el("option","Ingen forslag valgt"));entry.picker.options[0].value="";entry.candidates=r.status==="candidates"?r.candidates.filter(c=>c.source_id===id):[];for(const c of entry.candidates){const o=el("option",c.quote.length>180?c.quote.slice(0,177)+"…":c.quote);o.value=c.id;entry.picker.append(o);}}result.textContent=r.status==="candidates"?r.candidates.length+" eksakte kildeutdrag funnet. Ingen premisser er faglig godkjent.":"Utdrag ikke tilgjengelige: "+r.reason;}catch(e){result.textContent="Utdrag ikke tilgjengelige: "+e.message;}});
 const submit=el("button","Kontroller premissgrunnlaget");submit.type="submit";form.append(submit);
 const result=el("p");result.id="premise-result";result.setAttribute("role","status");form.append(result);
 const proposalGroup=el("fieldset");proposalGroup.hidden=true;
 proposalGroup.append(el("legend","Oppfølgingsundersøkelse"),el("p","Formuler en hypotese eller fortolkning, et alternativ og hva som må undersøkes videre. Dette er ikke en faglig godkjenning."));
 const stance=field(proposalGroup,"Forslagstype","select");
 for(const [v,label] of [["hypothesis","Hypotese"],["interpretation","Fortolkning"],["insufficient","Utilstrekkelig grunnlag"]]){const o=el("option",label);o.value=v;stance.append(o);}
 const draftFields=Object.fromEntries([["claim","Forslag til innsikt"],["bridge","Hvorfor følger forslaget av premissene?"],["limitation","Hva er ikke dokumentert?"],["alternative","Alternativ forklaring"],["next_check","Neste undersøkelsesspørsmål"]].map(([k,label])=>[k,field(proposalGroup,label,"textarea")]));
 for(const input of Object.values(draftFields))input.maxLength=3000;
 const add=el("button","Registrer forskningsforslag");add.type="button";proposalGroup.append(add);form.append(proposalGroup);
 const followResult=el("p");followResult.setAttribute("role","status");followResult.id="followup-result";proposalGroup.append(followResult);
 add.addEventListener("click",()=>{
  try{
   const question=q.value.trim(),curation=editors.map(read=>read()),verified=check(question,curation);
   if(verified.status!=="ready_for_proposal"){followResult.textContent="Premissgrunnlaget må kontrolleres på nytt.";return;}
   const proposal={stance:stance.value,basis_ids:verified.usable.map(r=>r.id),...Object.fromEntries(Object.entries(draftFields).map(([k,input])=>[k,input.value.trim()]))};
   const r=onFollowup({question,curation,proposal});
   followResult.textContent=r.status==="registered"?"Forskningsforslag registrert. Krever godkjenning før innhenting.":r.status==="already_registered"?"Dette oppfølgingsspørsmålet er allerede registrert.":"Forslag ikke registrert: "+(r.reason??r.status);
  }catch(e){followResult.textContent="Forslag ikke registrert: "+e.message;}
 });
 form.addEventListener("input",e=>{if(!proposalGroup.contains(e.target)){proposalGroup.hidden=true;result.textContent="Premissgrunnlaget er endret. Kontroller på nytt.";}});
 form.addEventListener("submit",event=>{
  event.preventDefault();
  try{const r=check(q.value.trim(),editors.map(read=>read()));
   proposalGroup.hidden=r.status!=="ready_for_proposal";
   result.textContent=r.status==="ready_for_proposal"?"Premissgrunnlag klart for innsiktsforslag: "+r.usable.length+" strukturelt kontrollerte premisser. Ingen modellforespørsel sendt; faglig konklusjon ikke vurdert.":r.status==="needs_more_curation"?"Mer premissarbeid kreves: "+r.usable.length+" brukbare, "+r.unavailable.length+" uavklarte. Begge kilder må være representert.":"Premissgrunnlag stoppet: "+r.reason;
  }catch(e){result.textContent="Premissgrunnlag stoppet: "+e.message;}
 });
 mount.append(form);
}
