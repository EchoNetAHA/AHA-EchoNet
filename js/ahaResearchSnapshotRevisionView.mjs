import {compareResearchSnapshots} from "./ahaResearchSnapshotRevisions.mjs";
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const date=at=>new Date(at).toLocaleString("nb-NO",{dateStyle:"short",timeStyle:"short"});
const rows=[
 ["sourceMembershipsAdded","Nye kildemedlemskap"],["sourceMembershipsAbsent","Kildemedlemskap ikke lenger synlige"],
 ["questionsAdded","Nye spørsmålsmedlemskap"],["questionsAbsent","Spørsmålsmedlemskap ikke lenger synlige"],
 ["questionStateChanges","Endret arbeidsstatus"],["questionWordingChanges","Endret spørsmålsordlyd"],
 ["parentMembershipChanges","Endrede foreldrekoblinger"],["reviewEventsAdded","Nye synlige vurderingshendelser"],
 ["reviewEventsAbsent","Vurderingshendelser ikke lenger synlige"],["reviewStatusChanges","Endret vurderingsstatus"]
];
function definitionList(values){
 const dl=el("dl",undefined,"aha-research-work-counts");
 for(const [label,value] of values)dl.append(el("dt",label),el("dd",String(value)));
 return dl;
}
export function renderResearchRevisionComparison(current){
 const details=el("details",undefined,"aha-research-revisions");
 details.append(el("summary","Sammenlign forskningsøyeblikksbilder"));
 details.append(el("p","Åpne en eldre AHA-forskningsfil for å sammenligne med det valgte øyeblikksbildet. Filen behandles lokalt og lagres ikke.","aha-research-meta"));
 const label=el("label","Tidligere forskningsfil"),input=el("input");input.type="file";input.accept=".json,application/json";input.setAttribute("aria-label","Tidligere forskningsfil");label.append(input);
 const clear=el("button","Fjern sammenligning");clear.type="button";clear.disabled=true;
 const status=el("p","Ingen tidligere fil valgt.","aha-research-meta");status.setAttribute("role","status");
 const result=el("div");details.append(label,clear,status,result);
 let generation=0;
 const reset=message=>{result.replaceChildren();status.textContent=message;clear.disabled=true;};
 clear.addEventListener("click",()=>{generation++;input.value="";reset("Ingen tidligere fil valgt.");});
 input.addEventListener("change",async()=>{
  const version=++generation;reset("Kontrollerer tidligere fil …");
  try{
   const file=input.files?.[0];if(!file){reset("Ingen tidligere fil valgt.");return;}
   if(file.size>2_000_000)throw Error("file_size");
   const raw=await file.text();if(version!==generation||!details.isConnected)return;
   const comparison=compareResearchSnapshots(JSON.parse(raw),current);
   render(comparison);clear.disabled=false;status.textContent=(comparison.testData?"Testdata · ":"")+date(comparison.previousAt)+" → "+date(comparison.currentAt);
  }catch(e){if(version===generation&&details.isConnected)reset(e.message==="research_comparison_requires_older_snapshot"?"Velg en fil med tidligere eksporttidspunkt.":"Kunne ikke sammenligne. Kontroller at filen er en gyldig AHA-eksport under 2 MB.");}
  finally{if(version===generation)input.value="";}
 });
 function render(c){
  const fragment=document.createDocumentFragment();
  fragment.append(el("p","Forskjeller mellom to eksporterte utvalg. Samme omfang er ikke bekreftet. Fravær betyr ikke sletting, tilbakekalling eller motbevis.","aha-research-meta"));
  const grid=el("dl",undefined,"aha-research-metrics");
  for(const [label,value] of [["Nye temakoblinger",c.connections.added],["Ikke lenger synlige temakoblinger",c.connections.absent],["Endrede temakoblinger",c.connections.changed],["Endret vurderingsstatus",c.totals.reviewStatusChanges]]){
   const cell=el("div");cell.append(el("dt",label),el("dd",String(value)));grid.append(cell);
  }
  fragment.append(grid,definitionList([["Nye temaer",c.topics.added],["Temaer ikke lenger synlige",c.topics.absent],...rows.map(([key,label])=>[label,c.totals[key]])]));
  fragment.append(el("p","Kilder, spørsmål og vurderinger telles som medlemskap per tema. Vurderingsendringer sammenlignes bare for spørsmål med samme identitet og ordlyd.","aha-research-meta"));
  if(c.currentTopics.length){
   const label=el("label","Undersøk endringer i tema"),select=el("select");select.setAttribute("aria-label","Undersøk endringer i tema");
   for(const [i,t] of c.currentTopics.entries()){const option=el("option",t.concept);option.value=String(i);select.append(option);}
   const topicResult=el("div");
   const update=()=>{const t=c.currentTopics[Number(select.value)];topicResult.replaceChildren(el("h4",t.concept),definitionList([["Nye temakoblinger",t.connectionsAdded],["Temakoblinger ikke lenger synlige",t.connectionsAbsent],["Endrede temakoblinger",t.connectionsChanged],...rows.map(([key,label])=>[label,t[key]])]));};
   label.append(select);select.addEventListener("change",update);fragment.append(label,topicResult);update();
  }
  result.replaceChildren(fragment);
 }
 return details;
}
