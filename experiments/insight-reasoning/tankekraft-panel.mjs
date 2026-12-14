import {emptyWorkRegister,discoverWork,selectWork,beginWork,changeWorkStatus,loadWorkRegister,saveWorkRegister} from "./tankekraft-work-register.mjs";
import {readApprovedArticles,createLocalChangeRunner} from "./tankekraft-local-events.mjs";
import {discoverMetaSignals} from "./meta-signals.mjs";
import {compareOrganization} from "./organization-delta.mjs";
import {emptyLiving,followConcept,unfollowConcept,buildLivingViews,loadLiving,saveLiving} from "./living-collections.mjs";
import {prepareInvestigationCatalog} from "./investigation-catalog.mjs";
import {renderPremiseEditor} from "./premise-editor.mjs";
import {extractPremiseCandidates} from "./premise-discovery.mjs";
import {emptyResearchAgenda,enqueueResearch,currentResearch,reconcileResearchAgenda,changeResearch} from "./research-agenda.mjs";
import {RESEARCH_CHECKPOINT_KEY,saveResearchCheckpoint,restoreResearchCheckpoint,clearResearchCheckpoint} from "./research-checkpoint.mjs";
const $=id=>document.getElementById(id);
const apis={retrieval:window.AHASemanticRetrieval,projection:window.AHASemanticProjectionsV2},graphApi=window.AHAKnowledgeGraphIntelligence;
function example(){
 const concepts=["standardisering","fleksibilitet"];
 const documents=[["a","Standardisering gir sammenlignbarhet, mens valgfrie felt gir fleksibilitet."],["b","Fleksibilitet gjennom valgfrie felt kan gjøre lokal kvalitetssikring mer krevende."],["c","Historiske tidsserier kan synliggjøre endringer."]].map(([id,text])=>({id,text,revision:"1",url:"https://example.org/"+id,concepts:id==="c"?["historie"]:concepts,approved_for_local_analysis:true}));
 const insights=documents.slice(0,2).map(d=>({id:"ins_"+d.id,approved_for_local_analysis:true,source_event_id:"source_"+d.id,source_text_hash:"a".repeat(64),semantic_concepts:concepts,candidate:{insight:d.text,type:"principle",causal_status:"not_causal",evidence:[{quote:"Første eksempelbelegg for "+d.id+".",role:"supports"},{quote:"Andre eksempelbelegg for "+d.id+".",role:"supports"}]},gate_decision:{eligible_for_insight_review:true,blocking_reasons:[],metrics:{quality_score:0.86}}}));
 const nodes=[{id:"p",label:"Kunnskapsorganisering",nodeType:"project"},{id:"a",label:"Standardisering",nodeType:"concept",project:"Kunnskapsorganisering",concepts},{id:"b",label:"Fleksibilitet",nodeType:"concept",project:"Kunnskapsorganisering",concepts}].map(n=>({...n,revision:"1",approved_for_local_analysis:true}));
 return {documents,insights,graph:{nodes,edges:[{from:"p",to:"a"},{from:"p",to:"b"}]}};
}
let snapshot=example(),state=emptyWorkRegister(),mode="demo",previews=null,organizationDelta=null,selected=null;
let living=emptyLiving(),agenda=emptyResearchAgenda(),checkpointToken=null,checkpointBusy=false;
function setPreviews(next){organizationDelta=compareOrganization(previews,next);previews=next;}
function resetPreviews(){previews=null;organizationDelta=null;}
const now=()=>Date.now();
const notice=text=>{$("notice").textContent=text;};
const names={semantic_association:"Semantisk forbindelse",knowledge_gap:"Kunnskapshull",possible_link:"Mulig grafkobling"};
const states={pending:"Ventende",curating:"Under arbeid",review:"Til vurdering",done:"Avsluttet",dismissed:"Avvist",stale:"Utdatert"};
const kinds={project_without_corpus:"Prosjekt uten kunnskapskorpus",project_without_examples:"Prosjekt uten eksempler",concept_without_examples:"Begrep uten eksempler",shared_concept:"Felles begrep",same_project:"Samme prosjekt",isolated_node:"Isolert node"};
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
function button(text,action){const node=el("button",text);node.type="button";node.addEventListener("click",()=>{try{action()}catch(e){notice("Arbeidet ble stoppet: "+e.message);}});return node;}
function options(){return {...snapshot,apis,graphApi,now:now()};}
function rows(){return [...state.associations.rows.map(r=>({...r,type:"semantic_association"})),...state.graph_tasks];}
function currentRefs(r){
 const graph=r.type!=="semantic_association",all=graph?snapshot.graph.nodes:snapshot.documents;
 return (graph?r.node_refs:r.refs).every(ref=>all.some(n=>n.id===ref.id&&n.revision===ref.revision&&n.approved_for_local_analysis===true&&!n.private&&!n.sensitive&&!n.private_psychology&&!n.deleted&&!n.deleted_at&&!n.deletedAt&&!n.archived&&!["deleted","archived","rejected"].includes(n.status)&&(graph||n.url===ref.url)));
}
function label(r){
 const graph=r.type!=="semantic_association",all=graph?snapshot.graph.nodes:snapshot.documents;
 return (graph?r.node_refs:r.refs).map(ref=>{const n=all.find(d=>d.id===ref.id&&d.revision===ref.revision);return String(n?.label??n?.title??ref.id).slice(0,180)}).join(" · ");
}
function update(id,to){
 state=changeWorkStatus({state,id,to,now:now()});selected=null;render();notice("Arbeidsstatus oppdatert. Ingen innsikt er godkjent.");
}
function begin(id){
 const result=beginWork({...options(),state,id});state=result.state;selected=result.status==="blocked"?null:{...result,task_id:id};
 render();notice(result.status==="blocked"?"Undersøkelsen er ikke lenger tilgjengelig.":"Undersøkelsen er åpnet lokalt.");
}
function renderAgenda(){
 $("research-restore").disabled=mode!=="local"||checkpointBusy||agenda.rows.length>0;
 $("research-save").disabled=mode!=="local"||checkpointBusy||!agenda.rows.length;
 $("research-clear").disabled=mode!=="local"||checkpointBusy;
 agenda=reconcileResearchAgenda({agenda,documents:snapshot.documents,completeSnapshot:mode==="live"});
 const mount=$("research-agenda");mount.replaceChildren();
 const stages={proposed:"Forslag til vurdering",queued:"Godkjent for innhenting",collecting:"Innhenting påbegynt",review:"Til vurdering",closed:"Avsluttet",dismissed:"Avvist"};
 const rows=currentResearch({agenda,documents:snapshot.documents});
 for(const row of rows.slice(0,24)){
  const item=el("article",undefined,"task");item.append(el("h3",row.question),el("small",stages[row.state]+" · Prioritet "+row.priority+" · Ikke verifisert innsikt"),el("p","Hypotese: "+row.hypothesis_to_test),el("p","Uavklart: "+row.known_limitation),el("p","Alternativ: "+row.alternative_to_test));
  const controls=el("div",undefined,"controls");
  const change=(to,priority)=>{const r=changeResearch({agenda,documents:snapshot.documents,id:row.id,to,now:now(),priority});agenda=r.agenda;renderAgenda();notice(r.status==="updated"?"Forskningsstatus oppdatert. Ingen kunnskap godkjent.":"Forskningsoppgaven er ikke tilgjengelig.");};
  if(row.state==="proposed"){controls.append(button("Godkjenn for innhenting",()=>change("queued",1)),button("Prioriter høyt",()=>change("queued",3)));}
  if(row.state==="queued")controls.append(button("Start innhenting manuelt",()=>change("collecting")));
  if(row.state==="collecting")controls.append(button("Til faglig vurdering",()=>change("review")),button("Tilbake i forskningskø",()=>change("queued")));
  if(row.state==="review")controls.append(button("Avslutt forskningsoppgave",()=>change("closed")),button("Undersøk videre",()=>change("collecting")));
  if(!["closed","dismissed"].includes(row.state))controls.append(button("Avvis forskningsforslag",()=>change("dismissed")));
  item.append(controls);mount.append(item);
 }
 if(!mount.children.length)mount.append(el("p","Ingen oppfølgingsspørsmål registrert ennå.","muted"));
}
function render(){
 renderAgenda();
 const all=rows(),visible=all.filter(currentRefs);
 $("pending").textContent=visible.filter(r=>r.state==="pending").length;
 $("active").textContent=visible.filter(r=>r.state==="curating").length;
 $("review").textContent=visible.filter(r=>r.state==="review").length;
 $("finished").textContent=visible.filter(r=>["done","dismissed"].includes(r.state)).length;
 $("restore").disabled=mode!=="local";$("save").disabled=mode!=="local";$("live").disabled=mode==="live";$("stop-live").disabled=mode!=="live";$("run").disabled=mode==="live";
 const ready=selectWork({state,documents:snapshot.documents,graph:snapshot.graph,graphApi,limit:24});
 const active=visible.filter(r=>["curating","review"].includes(r.state)).slice(0,24);
 const list=$("tasks");list.replaceChildren();
 for(const r of [...active,...ready]){
  const item=el("article",undefined,"task");item.append(el("h3",names[r.type]),el("p",label(r)),el("small",[states[r.state],kinds[r.kind]??r.kind].filter(Boolean).join(" · ")));
  const controls=el("div",undefined,"controls");
  if(r.state==="pending")controls.append(button("Åpne undersøkelse",()=>begin(r.id)),button("Avvis",()=>update(r.id,"dismissed")));
  if(r.state==="curating")controls.append(button("Til vurdering",()=>update(r.id,"review")),button("Tilbake i kø",()=>update(r.id,"pending")));
  if(r.state==="review")controls.append(button("Avslutt arbeidsoppgave",()=>update(r.id,"done")));
  item.append(controls);list.append(item);
 }
 if(!list.children.length)list.append(el("p","Ingen tilgjengelige oppgaver. Kjør en arbeidsrunde.","muted"));
 const preview=$("previews");preview.replaceChildren();
 if(previews){
  for(const [title,items] of [["Lister",previews.lists],["Stier",previews.paths]]){
   const group=el("div",undefined,"preview");group.append(el("h3",title+" ("+items.length+")"));
   for(const p of items.slice(0,6))group.append(el("p",p.title??p.id));
   preview.append(group);
  }
  preview.append(el("p","Tankekart: "+(previews.mindmap?.nodes?.length??0)+" noder · "+(previews.mindmap?.edges?.length??0)+" forbindelser."));
 }else preview.append(el("p","Ingen godkjente projeksjonsforhåndsvisninger.","muted"));
 const liveView=$("living-collections");liveView.replaceChildren();
 $("living-restore").disabled=$("living-save").disabled=!["local","live"].includes(mode);
 const collections=buildLivingViews({state:living,documents:snapshot.documents,insights:snapshot.insights,projectionApi:apis.projection});
 for(const view of collections.views){
  const group=el("article",undefined,"task");
  group.append(el("h3",view.concept),el("p",view.documents.length+" artikler · "+view.insights.length+" projiserte innsikter"));
  if(view.status==="no_current_members")group.append(el("small","Ingen tilgjengelige medlemmer nå. Begrepet følges fortsatt."));
  for(const d of view.documents.slice(0,12))group.append(el("p",d.title));
  for(const i of view.insights.slice(0,12))group.append(el("p",i.title));
  if(view.documents.length>12||view.insights.length>12)group.append(el("small","Viser opptil 12 medlemmer av hver type."));
  if(view.path){group.append(el("h3",view.path.title));for(const step of view.path.steps)group.append(el("p",step.title));}
  else group.append(el("small","Ingen kildebasert sti tilgjengelig for dette begrepet."));
  if(view.map)group.append(el("small","Begrepskart: "+view.map.nodes.length+" noder · "+view.map.edges.length+" medlemskoblinger"));
  group.append(button("Slutt å følge "+view.concept,()=>{living=unfollowConcept({state:living,concept_key:view.concept});render();}));liveView.append(group);
 }
 for(const suggestion of collections.suggestions.slice(0,8)){
  const group=el("div",undefined,"task");group.append(el("p",suggestion.concept+" · "+suggestion.document_count+" artikler · "+suggestion.insight_count+" projiserte innsikter"),button("Følg "+suggestion.concept,()=>{living=followConcept({state:living,concept_key:suggestion.concept,now:now()});render();}));liveView.append(group);
 }
 if(!liveView.children.length)liveView.append(el("p","Ingen levende samlinger foreslått ennå.","muted"));
 const delta=$("organization-delta");delta.replaceChildren();
 if(organizationDelta?.changes){
  delta.append(el("p",organizationDelta.status==="initial"?"Første oversikt over organiseringsforslag.":"Endringer siden forrige arbeidsrunde."));
  for(const [type,title] of [["lists","Lister"],["paths","Stier"],["mindmap","Tankekartets noder og koblinger"]]){
   const d=organizationDelta.changes[type];const item=el("div",undefined,"task");
   item.append(el("h3",title),el("p",d.added.length+" nye · "+d.changed.length+" endret · "+d.withdrawn.length+" bortfalt · "+d.unchanged+" uendret"));
   for(const row of d.changed.slice(0,6))item.append(el("small",row.title+(type==="lists"?" · "+row.added_members+" nye medlemmer, "+row.withdrawn_members+" utgåtte medlemmer":"")));
   delta.append(item);
  }
 }else delta.append(el("p","Ingen sammenlignbar projeksjon ennå.","muted"));
 const meta=$("meta-signals");meta.replaceChildren();
 const metaResult=discoverMetaSignals({records:snapshot.meta_records??snapshot.documents,api:window.MetaInsightsEngine,limit:6});
 for(const signal of metaResult.signals){const item=el("div",undefined,"task");item.append(el("p",(signal.type==="possible_tension"?"Mulig spenning: ":"Begreper som opptrer sammen: ")+signal.concepts.join(" · ")),el("small",signal.record_refs.length+" registrerte poster · faglig ikke vurdert"));meta.append(item);}
 if(!meta.children.length)meta.append(el("p","Ingen gjentakende begreper eller vurderte spenninger i arbeidsgrunnlaget.","muted"));
 const detail=$("detail");detail.replaceChildren();
 if(!selected){detail.textContent="Ingen undersøkelse åpnet.";return;}
 if(selected.work_kind==="source_pair"){
  detail.append(el("p",selected.handoff.question));
  for(const source of selected.handoff.sources)detail.append(el("h3","Kilde "+source.id),el("p",source.text));
  renderPremiseEditor({mount:detail,sources:selected.handoff.sources,question:selected.handoff.question,discover:question=>extractPremiseCandidates({state,task_id:selected.task_id,documents:snapshot.documents,opened_sources:selected.handoff.sources,question}),check:(question,curation)=>prepareInvestigationCatalog({state,task_id:selected.task_id,documents:snapshot.documents,opened_sources:selected.handoff.sources,question,curation}),onFollowup:({question,curation,proposal})=>{const r=enqueueResearch({agenda,now:now(),state,task_id:selected.task_id,documents:snapshot.documents,opened_sources:selected.handoff.sources,question,curation,proposal});agenda=r.agenda;renderAgenda();return r;}});
 }else detail.textContent="Undersøk grafoppgaven: "+(kinds[selected.investigation.kind]??selected.investigation.kind)+". Nodereferanser er ikke kildebevis.";
}
const runner=createLocalChangeRunner({target:window,document,read:()=>readApprovedArticles({storage:localStorage}),onSnapshot(next){
 if(mode!=="live")return;
 const result=discoverWork({...next,apis,graphApi,now:now(),state,completeSnapshot:true,completeGraph:true});
 snapshot=next;state=result.state;setPreviews(result.association.pass?.previews??null);selected=null;render();notice("Automatisk lokal arbeidsrunde: "+result.added.associations+" nye kildepar. "+next.documents.length+" godkjente artikler; "+next.excluded+" øvrige poster utelatt.");
},onError(e){if(mode!=="live")return;snapshot={documents:[],insights:[],graph:{nodes:[],edges:[]}};selected=null;resetPreviews();render();notice("Automatisk arbeidsrunde stoppet: "+e.message);}});
function stopLive(){runner.stop();}
$("live").addEventListener("click",guarded(()=>{stopLive();living=emptyLiving();agenda=emptyResearchAgenda();checkpointToken=null;mode="live";snapshot={documents:[],insights:[],graph:{nodes:[],edges:[]}};state=emptyWorkRegister();resetPreviews();selected=null;$("mode").textContent="Følger godkjente artikler lokalt – bare mens siden er åpen.";render();notice("Leser godkjent arbeidsgrunnlag.");runner.start();}));
$("stop-live").addEventListener("click",guarded(()=>{stopLive();living=emptyLiving();agenda=emptyResearchAgenda();checkpointToken=null;mode="paused";snapshot={documents:[],insights:[],graph:{nodes:[],edges:[]}};state=emptyWorkRegister();resetPreviews();selected=null;$("mode").textContent="Automatikk stoppet – lokal sesjon avsluttet.";render();notice("Ingen videre automatiske arbeidsrunder.");}));
function run(){if(mode==="paused"){notice("Velg nytt arbeidsgrunnlag.");return;}
 const result=discoverWork({...options(),state});state=result.state;setPreviews(result.association.pass?.previews??null);selected=null;render();notice("Ny arbeidsrunde: "+result.added.associations+" kildepar og "+result.added.graph+" grafoppgaver.");
}
function guarded(fn){return()=>{try{fn()}catch(e){notice("Arbeidet ble stoppet: "+e.message);}};}
$("run").addEventListener("click",guarded(run));
$("demo").addEventListener("click",guarded(()=>{stopLive();living=emptyLiving();agenda=emptyResearchAgenda();checkpointToken=null;snapshot=example();state=emptyWorkRegister();mode="demo";resetPreviews();selected=null;$("mode").textContent="Eksempeldata – ikke din lagrede kunnskap.";render();notice("Eksempeldata lastet. Køen lagres ikke.");}));
$("snapshot").addEventListener("change",async event=>{
 const file=event.target.files?.[0];if(!file)return;
 try{
  if(file.size>2000000)throw Error("Utdraget er for stort.");
  const candidate=JSON.parse(await file.text());
  if(!Array.isArray(candidate?.documents)||!Array.isArray(candidate?.insights)||!Array.isArray(candidate?.graph?.nodes)||!Array.isArray(candidate?.graph?.edges))throw Error("Ugyldig JSON-struktur.");
  const next={documents:candidate.documents,insights:candidate.insights,graph:candidate.graph,...(candidate.meta_records===undefined?{}:{meta_records:candidate.meta_records})};
  discoverMetaSignals({records:next.meta_records??next.documents,api:window.MetaInsightsEngine});
  discoverWork({...next,apis,graphApi,now:now(),state:emptyWorkRegister()});
  stopLive();agenda=emptyResearchAgenda();checkpointToken=null;if(mode!=="local")living=emptyLiving();snapshot=next;state=emptyWorkRegister();mode="local";resetPreviews();selected=null;$("mode").textContent="Lokalt importert utdrag – ingen nettverksoverføring.";render();notice("Utdrag kontrollert. Velg arbeidsrunde eller hent lokal kø.");
 }catch(e){notice("Import avvist: "+e.message)}finally{event.target.value=""}
});
$("restore").addEventListener("click",guarded(()=>{if(mode!=="local")return;const result=discoverWork({...options(),state:loadWorkRegister(localStorage)});state=result.state;setPreviews(result.association.pass?.previews??null);selected=null;render();notice("Lokal kø hentet og kontrollert mot utdraget.");}));
$("save").addEventListener("click",guarded(()=>{if(mode!=="local")return;saveWorkRegister(localStorage,state);notice("Arbeidskøen er lagret lokalt. Ingen kildetekst lagret.");}));
$("living-restore").addEventListener("click",guarded(()=>{if(!["local","live"].includes(mode))return;living=loadLiving(localStorage);render();notice("Fulgte begreper hentet. Medlemmer beregnes fra gjeldende arbeidsgrunnlag.");}));
$("living-save").addEventListener("click",guarded(()=>{if(!["local","live"].includes(mode))return;living=saveLiving(localStorage,living);notice("Fulgte begreper lagret lokalt. Ingen samlingsmedlemmer lagret.");}));
async function checkpointAction(action){
 if(mode!=="local"||checkpointBusy)return;
 const original=snapshot,originalAgenda=agenda;checkpointBusy=true;renderAgenda();
 const execute=async()=>{
  if(mode!=="local"||snapshot!==original)throw Error("Arbeidsgrunnlaget er byttet.");
  if(action==="restore"){
   if(agenda.rows.length)throw Error("Forskningskøen er ikke tom.");
   const r=await restoreResearchCheckpoint({storage:localStorage,documents:original.documents});
   if(mode!=="local"||snapshot!==original||agenda.rows.length)throw Error("Arbeidsgrunnlaget er byttet eller køen er endret.");
   agenda=r.agenda;checkpointToken=r.token;notice(r.status==="empty"?"Ingen lagret forskningskø.":"Forskningskø gjenopptatt: "+r.agenda.rows.length+" oppgaver, "+r.resumed+" avbrutte innhentinger tilbake i kø.");
  }else if(action==="save"){
   const r=await saveResearchCheckpoint({storage:localStorage,agenda:originalAgenda,documents:original.documents,expectedToken:checkpointToken,editorialApproval:true,now:now()});
   if(mode==="local"&&snapshot===original){checkpointToken=r.token;notice("Forskningskø lagret lokalt: "+r.count+" oppgaver. Ingen kildeutdrag lagret.");}
  }else{
   if(!window.confirm("Slette det lagrede kontrollpunktet på denne enheten? Den åpne forskningskøen beholdes."))return;
   clearResearchCheckpoint({storage:localStorage,explicit:true});checkpointToken=null;notice("Lagret kontrollpunkt slettet.");
  }
 };
 try{if(navigator.locks?.request)await navigator.locks.request(RESEARCH_CHECKPOINT_KEY,execute);else await execute();}
 catch(e){notice("Kontrollpunkt stoppet: "+e.message);}
 finally{checkpointBusy=false;renderAgenda();}
}
$("research-restore").addEventListener("click",()=>void checkpointAction("restore"));
$("research-save").addEventListener("click",()=>void checkpointAction("save"));
$("research-clear").addEventListener("click",()=>void checkpointAction("clear"));
render();
