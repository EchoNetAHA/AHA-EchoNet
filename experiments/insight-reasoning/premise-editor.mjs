// Explicit in-memory editor. No storage, network or automatic assessment.
const scopes=[["population","Hvem / hva"],["setting","Kontekst"],["outcome","Fenomen / utfall"],["period","Periode"],["condition","Vilkår"]];
const strengths=[["","Velg påstandstype"],["observation","Observasjon"],["association","Sammenheng"],["causal","Årsak"],["definition","Definisjon"],["hypothesis","Hypotese"],["recommendation","Anbefaling"]];
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
function field(container,label,tag="input"){const wrap=el("label",label),input=el(tag);wrap.append(input);container.append(wrap);return input;}
export function renderPremiseEditor({mount,sources,question,check}){
 const form=el("form");form.id="premise-editor";form.append(el("h3","Forbered faglige premisser"),el("p","Velg ett eksakt utdrag fra hver kilde. Vurder påstand, rekkevidde og belegg. Ukjente felt skal stå tomme."));
 const q=field(form,"Undersøkelsesspørsmål","textarea");q.value=question;
 const editors=sources.map(s=>{
  const group=el("fieldset");group.append(el("legend","Premiss fra kilde "+s.id));
  const quote=field(group,"Eksakt kildeutdrag","textarea");quote.maxLength=2000;
  const statement=field(group,"Avgrenset påstand","textarea");statement.maxLength=2000;
  const reason=field(group,"Hvorfor støtter utdraget påstanden?","textarea");reason.maxLength=2000;
  const strength=field(group,"Påstandstype","select");for(const [v,label] of strengths){const o=el("option",label);o.value=v;strength.append(o);}
  const scope=Object.fromEntries(scopes.map(([k,label])=>[k,field(group,label)]));
  const confirmed=field(group,"Jeg har vurdert kildebelegg og avgrensning");confirmed.type="checkbox";
  group.addEventListener("input",e=>{if(e.target!==confirmed)confirmed.checked=false;});
  form.append(group);
  return ()=>({source_id:s.id,quote:quote.value,statement:statement.value.trim(),reason:reason.value.trim(),strength:strength.value,scope:Object.fromEntries(Object.entries(scope).map(([k,v])=>[k,v.value.trim()||null])),confirmed:confirmed.checked});
 });
 const submit=el("button","Kontroller premissgrunnlaget");submit.type="submit";form.append(submit);
 const result=el("p");result.id="premise-result";result.setAttribute("role","status");form.append(result);
 form.addEventListener("input",()=>{result.textContent="Premissgrunnlaget er endret. Kontroller på nytt.";});
 form.addEventListener("submit",event=>{
  event.preventDefault();
  try{const r=check(q.value.trim(),editors.map(read=>read()));
   result.textContent=r.status==="ready_for_proposal"?"Premissgrunnlag klart for innsiktsforslag: "+r.usable.length+" strukturelt kontrollerte premisser. Ingen modellforespørsel sendt; faglig konklusjon ikke vurdert.":r.status==="needs_more_curation"?"Mer premissarbeid kreves: "+r.usable.length+" brukbare, "+r.unavailable.length+" uavklarte. Begge kilder må være representert.":"Premissgrunnlag stoppet: "+r.reason;
  }catch(e){result.textContent="Premissgrunnlag stoppet: "+e.message;}
 });
 mount.append(form);
}
