import {validateResearchSnapshot} from "./ahaResearchSnapshotContract.mjs";
import {renderResearchRevisionComparison} from "./ahaResearchSnapshotRevisionView.mjs";
import {renderResearchExplorer} from "./ahaResearchSnapshotExplorer.mjs";
import {fetchOwnedResearchSnapshot} from "./ahaResearchSnapshotClient.mjs";
const states={proposed:"Forslag",queued:"I kø",collecting:"Innhenting",review:"Til vurdering"};
const outcomes={supports:"Støtter",qualifies:"Nyanserer",contradicts:"Motsier",unrelated:"Urelatert",insufficient:"Utilstrekkelig"};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const date=at=>new Date(at).toLocaleString("nb-NO",{dateStyle:"short",timeStyle:"short"});

const phaseNames={review_hypothesis:"Vurder hypoteser",review_evidence:"Vurder belegg",generator_collection:"Innhenting",check_generator_progress:"Følg innhenting",resume_curation:"Fortsett kuratering",review_source_pair:"Vurder kildepar",review_graph_investigation:"Vurder grafundersøkelse",resume_graph_investigation:"Fortsett grafundersøkelse",investigate_graph_signal:"Undersøk grafkobling",open_source_pair:"Åpne kildepar"};
function renderWorkStatus(s){
 const section=el("section",undefined,"aha-research-work");
 section.setAttribute("aria-label","Arbeidsoversikt");
 section.append(el("h3","Arbeidsoversikt"),el("p",(s.mode==="injected-test"?"Testdata · ":"")+"Observert "+date(s.observedAt)+" · Ikke live driftsstatus","aha-research-meta"));
 const metrics=el("dl",undefined,"aha-research-metrics");
 const metric=(label,value)=>{const cell=el("div");cell.append(el("dt",label),el("dd",String(value)));metrics.append(cell);};
 metric("Innhentede kilder (nivå 1)",s.firstLevel.retrieved);
 metric("Godkjente utdrag for lokal analyse",s.approvedSources);
 metric("Ventende kilder (nivå 1)",s.firstLevel.pending);
 metric("Kildegjennomganger foreslått",s.work.sourceReviewProposals);
 metric("Spørsmål i forskningskø",s.work.queuedResearch);
 metric("Hypoteser til revurdering",s.work.hypothesisReassessments);
 section.append(metrics);
 section.append(el("p","Innhenting: "+(s.acquisitionMode==="approved_targeted_only"?"Bare godkjente målrettede bestillinger":"Ordinær avgrenset kø"),"aha-research-meta"));
 const detail=el("details",undefined,"aha-research-work-details");
 detail.append(el("summary","Arbeidsfaser og kildeprioritering"));
 const phases=el("ul");
 for(const [k,v] of Object.entries(s.continuation))phases.append(el("li",phaseNames[k]+": "+v));
 if(!phases.children.length)phases.append(el("li",s.localDiscovery==="not_reported"?"Lokal oppdagelsesrunde ikke rapportert.":"Ingen oppgaver i den avgrensede fortsettelseslisten."));
 detail.append(el("h4","Neste arbeidsfaser (maks 6)"),phases);
 const counts=el("dl",undefined,"aha-research-work-counts");
 const add=(label,value)=>{counts.append(el("dt",label),el("dd",String(value)));};
 add("Registrerte kildevurderinger",s.work.currentReviews);
 add("Målrettede kildeforslag (ikke bestilt)",s.work.targetedAcquisitionProposals);
 add("Godkjente ventende kilder",s.work.approvedPendingSources);
 add("Utdaterte mappinger",s.work.staleMappings);
 add("Spørsmål uten kildeforslag",s.work.unmatchedResearch);
 add("Utsatte spørsmål",s.work.deferredResearch);
 add("Reserverte / feilede kilder (nivå 1)",s.firstLevel.reserved+" / "+s.firstLevel.failed);
 if(s.graph.status==="graph_review_inventory_ready"){
  add("Innhentede / ventende kilder (nivå 2)",s.graph.retrieved+" / "+s.graph.pending);
  add("Vitenskapelige vurderingsforslag",s.graph.reviewItems);
  add("Ikke vurdert i planlegging",s.graph.scientificReviewQueue.unassessed);
  if(s.graph.scientificPlanning){
   add("Valgte undersøkelsesalternativer",s.graph.scientificPlanning.selected);
   add("Deklarerte aktive undersøkelser",s.graph.scientificPlanning.active);
  }
 }else add("Kunnskapsgraf","Venter på komplett første nivå");
 detail.append(counts,el("p","Automatiske modellkall i driftsrunden: 0. Planlegging, kildeinnhenting og vurderinger er ikke faglig godkjenning.","aha-research-meta"));
 section.append(detail);return section;
}


function renderNetworkHistory(history){
 const details=el("details",undefined,"aha-research-revisions");
 details.setAttribute("aria-label","Registrert nettverksutvikling");
 details.append(el("summary","Registrert nettverksutvikling · "+history.observations.length+" observasjoner"),el("p",(history.mode==="injected-test"?"Testdata · ":"")+"Automatisk registrerte, daterte utvalg. Samme omfang er ikke bekreftet. Ingen faglig godkjenning.","aha-research-meta"));
 const latest=history.observations.at(-1),metrics=el("dl",undefined,"aha-research-metrics");
 for(const [label,n] of [["Temaer",latest.counts.topics],["Temakoblinger",latest.counts.edges],["Kildemedlemskap",latest.counts.sources],["Spørsmålsmedlemskap",latest.counts.questions]]){
  const cell=el("div");cell.append(el("dt",label),el("dd",String(n)));metrics.append(cell);
 }
 details.append(metrics);
 const list=el("ol",undefined,"aha-research-trail");
 for(const row of history.observations.slice(-12).reverse()){
  const item=el("li");
  item.append(el("strong",date(row.at)),el("p",row.counts.topics+" temaer · "+row.counts.edges+" koblinger · "+row.counts.reviewEvents+" synlige vurderingshendelser","aha-research-meta"));
  if(row.baselineReset)item.append(el("p","Nytt sammenligningsgrunnlag."));
  else{
   const d=row.changes;
   item.append(el("p","Temakoblinger: "+d.edges.added+" nye, "+d.edges.absent+" ikke lenger synlige. Kildemedlemskap: "+d.sources.added+" nye, "+d.sources.absent+" ikke lenger synlige."));
   item.append(el("p","Vurderingshendelser: "+d.reviewEvents.added+" nye synlige, "+d.reviewEvents.absent+" ikke lenger synlige.","aha-research-meta"));
  }
  list.append(item);
 }
 details.append(el("p","Viser de siste "+Math.min(12,history.observations.length)+" registreringene. Fravær betyr ikke sletting eller motbevis.","aha-research-meta"),list);
 return details;
}

export function mountResearchSnapshot(root){
 const input=root.querySelector("[data-research-file]"),status=root.querySelector("[data-research-status]"),output=root.querySelector("[data-research-output]"),clear=root.querySelector("[data-research-clear]");
 let generation=0,remote=false,expiry=null;
 const fetchButton=root.querySelector("[data-research-fetch]");
 function reset(message){if(expiry!==null){clearTimeout(expiry);expiry=null;}remote=false;output.replaceChildren();status.textContent=message;clear.disabled=true;fetchButton.disabled=false;}
 clear.addEventListener("click",()=>{generation++;input.value="";reset("Ingen eksport åpnet.");});
 input.addEventListener("change",async()=>{
  const version=++generation;reset("Kontrollerer fil …");
  try{
   const file=input.files?.[0];if(!file){reset("Ingen eksport åpnet.");return;}
   if(file.size>2_000_000)throw Error("file_size");
   const raw=await file.text();if(version!==generation)return;
   const snapshot=validateResearchSnapshot(JSON.parse(raw));
   render(snapshot,false);
  }catch{if(version===generation)reset("Kunne ikke åpne forskningsfilen. Kontroller at det er en gyldig AHA-eksport under 2 MB.");}
  finally{if(version===generation)input.value="";}
 });
 function render(snapshot,fromServer){
   const fragment=document.createDocumentFragment();
   if(snapshot.workStatus)fragment.append(renderWorkStatus(snapshot.workStatus));
   if(snapshot.networkHistory)fragment.append(renderNetworkHistory(snapshot.networkHistory));
   if(snapshot.collections.length)fragment.append(renderResearchExplorer(snapshot.collections));
   fragment.append(renderResearchRevisionComparison(snapshot));
   for(const c of snapshot.collections){
    const section=el("section",undefined,"aha-research-collection");
    section.append(el("h3",c.concept),el("p",c.documents.length+" kilder · "+c.questions.length+" forskningsspørsmål","aha-research-meta"));
    if(c.documents.length){
     const list=el("ul",undefined,"aha-research-sources");
     for(const d of c.documents){const li=el("li"),a=el("a",d.title);a.href=d.url;a.target="_blank";a.rel="noopener noreferrer";li.append(a);list.append(li);}
     section.append(list);
    }
    for(const q of c.questions){
     const details=el("details",undefined,"aha-research-question"),summary=el("summary",q.question);
     details.append(summary,el("p",states[q.state]+" · Ikke etablert kunnskap","aha-research-meta"),el("p",(q.membership==="all_parent_sources"?"Alle":"Noen")+" foreldrekilder tilhører temaet: "+q.memberSourceIds.map(id=>id.slice(7).toUpperCase()).join(", ")));
     if(q.trail.length){
      const list=el("ol",undefined,"aha-research-trail");
      for(const e of [...q.trail].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)))list.append(el("li",date(e.at)+" · "+e.sourceId.toUpperCase()+" · "+(e.action==="withdraw"?"Trukket tilbake":outcomes[e.disposition])+(e.assessmentStatus==="withdrawn"?" (tilbaketrukket vurdering)":"")));
      details.append(el("h4","Vurderingshistorikk"),list);
     }else details.append(el("p","Ingen synlige vurderingshendelser."));
     section.append(details);
    }
    fragment.append(section);
   }
   if(!snapshot.collections.length)fragment.append(el("p","Eksporten inneholder ingen temaer."));
   output.replaceChildren(fragment);status.textContent=(fromServer?"Autentisert øyeblikksbilde fra ":"Importert øyeblikksbilde fra ")+date(snapshot.exportedAt)+". Ikke live eller uavhengig verifisert.";clear.disabled=false;fetchButton.disabled=false;remote=fromServer;
   if(fromServer)expiry=setTimeout(()=>{generation++;reset("Forskningsbildet er utløpt. Hent på nytt.");},Math.max(0,(snapshot.workStatus?.observedAt??snapshot.exportedAt)+45*60_000-Date.now()));
 }
 fetchButton.addEventListener("click",async()=>{
  const version=++generation;reset("Henter forskningsbilde …");fetchButton.disabled=true;remote=true;
  try{
   const auth=window.AHAAuth,client=window.AHADb?.getClient?.();
   if(!client||!auth)throw Error("research_sign_in_required");
   if(!root.dataset.authWatch){client.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"||event==="USER_UPDATED"||event==="SIGNED_IN"){if(remote){generation++;reset("Innlogging endret. Hent på nytt.");}}});root.dataset.authWatch="yes";}
   const snapshot=await fetchOwnedResearchSnapshot({getSession:()=>auth.getSession(),origin:window.location.origin});
   if(version===generation)render(snapshot,true);
  }catch(e){if(version===generation)reset(e.message==="research_sign_in_required"?"Logg inn i Mitt AHA før du henter forskningsbildet.":"Forskningsbildet er ikke tilgjengelig eller godkjent for denne kontoen.");}
 });
 window.addEventListener("aha:auth-ready",e=>{if(remote&&!e.detail?.user){generation++;reset("Innlogging avsluttet.");}});
}
const root=document.querySelector("[data-aha-research-snapshot]");if(root)mountResearchSnapshot(root);
