import {validateResearchSnapshot} from "./ahaResearchSnapshotContract.mjs";
const states={proposed:"Forslag",queued:"I kø",collecting:"Innhenting",review:"Til vurdering"};
const outcomes={supports:"Støtter",qualifies:"Nyanserer",contradicts:"Motsier",unrelated:"Urelatert",insufficient:"Utilstrekkelig"};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const date=at=>new Date(at).toLocaleString("nb-NO",{dateStyle:"short",timeStyle:"short"});
export function mountResearchSnapshot(root){
 const input=root.querySelector("[data-research-file]"),status=root.querySelector("[data-research-status]"),output=root.querySelector("[data-research-output]"),clear=root.querySelector("[data-research-clear]");
 let generation=0;
 function reset(message){output.replaceChildren();status.textContent=message;clear.disabled=true;}
 clear.addEventListener("click",()=>{generation++;input.value="";reset("Ingen eksport åpnet.");});
 input.addEventListener("change",async()=>{
  const version=++generation;reset("Kontrollerer fil …");
  try{
   const file=input.files?.[0];if(!file){reset("Ingen eksport åpnet.");return;}
   if(file.size>2_000_000)throw Error("file_size");
   const raw=await file.text();if(version!==generation)return;
   const snapshot=validateResearchSnapshot(JSON.parse(raw));
   const fragment=document.createDocumentFragment();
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
   output.replaceChildren(fragment);status.textContent="Importert øyeblikksbilde fra "+date(snapshot.exportedAt)+". Ikke live eller uavhengig verifisert.";clear.disabled=false;
  }catch{if(version===generation)reset("Kunne ikke åpne forskningsfilen. Kontroller at det er en gyldig AHA-eksport under 2 MB.");}
  finally{if(version===generation)input.value="";}
 });
}
const root=document.querySelector("[data-aha-research-snapshot]");if(root)mountResearchSnapshot(root);
