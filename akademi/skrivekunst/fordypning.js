"use strict";
function deepRecord(id){let r=state.deep[id];if(!r||typeof r!=="object"||Array.isArray(r))r=state.deep[id]={draft:"",revision:"",reflection:"",done:false};return r;}
function deepWorkReady(r){return ["draft","revision","reflection"].every(k=>typeof r?.[k]==="string"&&r[k].trim());}
// Migrate only previously completed practical work with a valid pass. Do not invent rubric ticks.
function migrateDeepRubrics(target){
 if(Number.isInteger(target.deepRubricVersion)&&target.deepRubricVersion>=1)return false;
 for(const s of Object.values(deepStudies)){
  if(!s.legacyRubric)continue;
  const r=target.deep[s.id],t=target.tests[s.test.id],size=s.test.attemptSize;
  if(deepWorkReady(r)&&r.done===true&&t?.version===s.test.version&&t.size===size&&Number.isInteger(t.best)&&t.best>=Math.ceil(size*PASS_PERCENT/100)&&t.best<=size)r.legacyRubric=true;
 }
 target.deepRubricVersion=1;return true;
}
function deepDeliverablesReady(s,r){return !s.deliverables?.length||s.deliverables.every(d=>typeof r?.deliverables?.[d.id]==="string"&&r.deliverables[d.id].trim());}
function deepAssessmentReady(s,r){return deepWorkReady(r)&&deepDeliverablesReady(s,r)&&(!s.criteria?.length||s.criteria.every((_,i)=>r?.criteria?.[i]===true));}
function deepLegacyEarned(s,r){return s.legacyRubric===true&&r?.legacyRubric===true&&r.done===true&&deepWorkReady(r)&&passed(s.test);}
function deepEarned(track,i){return track.studies.slice(0,i+1).every(id=>{const s=deepStudies[id],r=state.deep[id];return r?.done===true&&passed(s.test)&&(deepAssessmentReady(s,r)||deepLegacyEarned(s,r));});}
function deepCanAttempt(t,i){
 const s=deepStudies[t.studies[i]],r=state.deep[s.id];
 return deepAssessmentReady(s,r)&&r.done===true&&(i===0||deepEarned(t,i-1));
}
function deepDraw(test,previous=[]){
 const selected=shuffle(test.questions).slice(0,test.attemptSize);
 const prev=new Set(Array.isArray(previous)?previous:[]);
 if(prev.size===selected.length&&selected.every(q=>prev.has(q.id))){
  const alternatives=test.questions.filter(q=>!selected.some(x=>x.id===q.id));
  if(alternatives.length)selected[selected.length-1]=shuffle(alternatives)[0];
 }
 return shuffle(selected);
}
function deepComplete(track){return deepEarned(track,track.studies.length-1);}
function deepTrackRoute(t){return (t.kind==="spesialist"?"#spesialist/":"#fordypning/")+t.id;}
function deepCertificateLabel(t){return t.kind==="spesialist"?"Spesialistbevis":"Fordypningsbevis";}
function deepIndex(kind="fordypning"){
 const specialist=kind==="spesialist",tracks=deepTracks.filter(t=>(t.kind==="spesialist")===specialist),root=el("section");
 heading(root,specialist?"Praktisk spesialisering":"Fordypning",specialist?"Spesialistkurs":"Fordypningskurs",specialist?tracks.length+" praksisnære kurs med egne undervisningstrinn og avsluttende fagarbeid.":"Selvstendige fordypningsløp fra akademiets avgrensede studier. Hver studie har praktisk arbeid og obligatorisk flervalgstest.");
 const grid=el("div",undefined,"grid");for(const t of tracks){const n=t.studies.filter((_,i)=>deepEarned(t,i)).length;grid.append(add(el("article",undefined,"course"),el("div",specialist?(t.studies.filter(id=>!deepStudies[id].capstone).length+" undervisningstrinn · "+t.studies.filter(id=>deepStudies[id].capstone).length+" sluttarbeid"):t.studies.length+" studietrinn","eyebrow"),el("h2",t.title),el("p",t.goal),el("p",n+"/"+t.studies.length+" studiemerker · "+(deepComplete(t)?deepCertificateLabel(t)+" opptjent":"Bevis gjenstår"),"meta"),link("Åpne kurset",deepTrackRoute(t),"button secondary")));}
 root.append(grid,el("p",specialist?"Sluttarbeid og kriterier er egenrapportert. Interne spesialistbevis er ikke ekstern sertifisering.":"Kursene bygger på avgrensede studier. Kompetansebevis er interne selvstudiebevis.","meta"),link(specialist?"Alle fordypningskurs":"Alle spesialistkurs",specialist?"#fordypning":"#spesialist","button secondary"));return root;
}
function deepTrackView(id){
 const t=deepTracks.find(t=>t.id===id);if(!t)throw Error("Kurset finnes ikke.");
 const specialist=t.kind==="spesialist",root=el("section");root.append(link(specialist?"Alle spesialistkurs":"Alle fordypningskurs",specialist?"#spesialist":"#fordypning"));heading(root,specialist?"Praktisk spesialisering":"Fordypningskurs",t.title,t.goal);
 for(const [i,id] of t.studies.entries()){const s=deepStudies[id];const p=el("section",undefined,"panel study-stage");p.append(el("div",(s.capstone?"Sluttarbeid":"Trinn "+(i+1))+" · "+id,"eyebrow"),el("h2",s.method),el("p",deepEarned(t,i)?"Studiemerke opptjent":"Studiemerke gjenstår","meta"));if(s.capstone)p.append(el("p",s.exercise),el("p","Sluttprøve: "+Math.ceil(s.test.attemptSize*PASS_PERCENT/100)+"/"+s.test.attemptSize+" riktige. Alle tidligere trinn må være bestått.","meta"));p.append(link(s.capstone?"Åpne sluttarbeidet":"Les og øv","#fordypningsstudie/"+id,"button secondary"));root.append(p);}
 root.append(el("p",deepComplete(t)?"Internt "+deepCertificateLabel(t).toLowerCase()+" opptjent.":"Fullfør alle studiene, eventuelt sluttarbeid og testene i rekkefølge for å opptjene bevis."));return root;
}
async function deepText(s){
 const raw=await read(s.source),sections=raw.split(/(?=^##\s)/m),section=sections.find(x=>x.startsWith("## "+s.id+" "));
 if(!section)throw Error("Studien ble ikke funnet i kildedokumentet.");
 return section;
}
function deepModelParts(section){
 const blocks=section.trim().split(/\n\s*\n/),basisIndex=blocks.findIndex(x=>x.startsWith("**Eksempelgrunnlag:** "));
 if(basisIndex<0||blocks.length<=basisIndex+1)throw Error("Modellbesvarelsen mangler eksempelgrunnlag eller løsning.");
 return {basis:blocks[basisIndex].replace(/^\*\*Eksempelgrunnlag:\*\*\s*/,""),solution:blocks.slice(basisIndex+1).join("\n\n")};
}
async function deepStudyView(id){
 const s=deepStudies[id],t=deepTracks.find(t=>t.studies.includes(id));if(!s||!t)throw Error("Studien finnes ikke.");
 const section=await deepText(s),title=section.split("\n")[0].replace(/^##\s+/,""),r=deepRecord(id),i=t.studies.indexOf(id),root=el("section",undefined,"reading deep-study");root.append(link(t.title,deepTrackRoute(t)));heading(root,s.capstone?"Avsluttende fagarbeid":(t.kind==="spesialist"?"Spesialisering":"Fordypning")+" · trinn "+(i+1),title);root.append(markdown(section.split("\n").slice(1).join("\n"),s.source),el("h2","Praktisk arbeid"),el("p",s.exercise));
 let modelPanel=null;
 if(s.model){try{const parts=deepModelParts(await deepText({...s,source:s.model}));root.append(add(el("section",undefined,"sample"),el("h3","Eksempelgrunnlag"),el("p",parts.basis)));modelPanel=el("details",undefined,"sample deep-model");modelPanel.hidden=true;modelPanel.append(el("summary","Sammenlign med akademiets løsningsforslag"),el("p","Dette er én mulig løsning på et konstruert case. Bruk den til egen revisjon, ikke som obligatorisk ordlyd.","meta"),markdown(parts.solution,s.model));}catch{root.append(el("p","Modellbesvarelsen kunne ikke lastes. Du kan fortsatt gjennomføre oppgaven med eget konstruert eksempel.","meta"));}}
 for(const [k,label] of [["draft","Førsteutkast eller analyse"],["revision","Revidert arbeid"],["reflection","Begrunn endringene og metodevalget"]]){const lab=el("label",label);lab.htmlFor="deep-"+k;lab.className="practice-label";const field=el("textarea");field.id=lab.htmlFor;field.value=typeof r[k]==="string"?r[k]:"";field.addEventListener("input",()=>{r[k]=field.value;r.done=false;delete r.legacyRubric;if(s.criteria?.length){r.criteria={};for(const c of criterionChecks)c.checked=false;}sync();save();});root.append(lab,field);if(k==="draft"&&modelPanel){if(s.fullModel)modelPanel.append(link("Les den utvidede sluttarbeidsmodellen",docRoute(s.fullModel),"button secondary"));root.append(modelPanel);}}
 // Capstone deliverables are text, logs or references to independently created work.
 if(s.deliverables?.length){
  root.append(el("h2","Obligatoriske leveranser"),el("p","Registrer arbeidet eller referer til egne filer. Filer lastes ikke opp eller kontrolleres automatisk. Unngå fortrolige opplysninger.","meta"));
  for(const d of s.deliverables){
   const lab=el("label",d.label);lab.htmlFor="deep-deliverable-"+d.id;lab.className="practice-label";
   const hint=el("p",d.hint,"meta"),field=el("textarea");field.id=lab.htmlFor;
   field.value=typeof r.deliverables?.[d.id]==="string"?r.deliverables[d.id]:"";
   field.addEventListener("input",()=>{if(!r.deliverables||typeof r.deliverables!=="object"||Array.isArray(r.deliverables))r.deliverables={};r.deliverables[d.id]=field.value;r.done=false;r.criteria={};for(const c of criterionChecks)c.checked=false;sync();save();});
   root.append(lab,hint,field);
  }
 }
 // Self-assessed practical rubric; these checks are not an independent assessment of the submitted work.
 const criterionChecks=[];
 if(s.criteria?.length){
  root.append(el("h2","Egenvurdering av praktisk arbeid"),el("p","Prøv revisjonen mot hvert kriterium. Kryss av først når kriteriet er gjennomgått. Vurderingen er din egen, ikke automatisk faglig godkjenning.","meta"));
  s.criteria.forEach((criterion,j)=>{const c=el("input");c.type="checkbox";c.id="deep-criterion-"+j;c.checked=r.criteria?.[j]===true;const lab=el("label");lab.htmlFor=c.id;lab.className="practice-label";lab.append(c,document.createTextNode(" "+criterion));criterionChecks.push(c);c.addEventListener("change",()=>{if(!r.criteria||typeof r.criteria!=="object"||Array.isArray(r.criteria))r.criteria={};r.criteria[j]=c.checked;if(!deepLegacyEarned(s,r))r.done=false;sync();save();});root.append(lab);});
 }
 const check=el("input");check.type="checkbox";check.id="deep-done";const label=el("label");label.htmlFor=check.id;label.className="practice-label";label.append(check,document.createTextNode(" Jeg har utført og revidert oppgaven."));const hint=el("p","","meta"),action=link("Ta studietesten","#fordypningsprove/"+id,"button");const note=el("p","Arbeid lagres lokalt. Ikke legg inn fortrolige opplysninger.","meta");note.id="storage-note";
 function sync(){if(modelPanel){modelPanel.hidden=!(typeof r.draft==="string"&&r.draft.trim());if(modelPanel.hidden)modelPanel.open=false;}const ready=deepAssessmentReady(s,r);check.disabled=!ready;for(const c of criterionChecks)c.disabled=!(deepWorkReady(r)&&deepDeliverablesReady(s,r));const legacy=deepLegacyEarned(s,r);if(!ready&&!legacy)r.done=false;check.checked=r.done===true;const allowed=deepCanAttempt(t,i);action.hidden=!allowed;hint.textContent=allowed?"Studietesten er tilgjengelig.":legacy?"Tidligere bestått studiearbeid er bevart. Gjennomgå de nye kriteriene før et nytt prøveforsøk.":ready&&r.done?"Bestå foregående studietrinn før testen.":"Fullfør arbeidsfeltene, eventuelle leveranser og vurderingskriterier, og marker oppgaven gjennomført før testen.";}
 check.addEventListener("change",()=>{r.done=check.checked;if(!r.done)delete r.legacyRubric;sync();save();});sync();root.append(label,hint,note,action,link(" Originalstudien",docRoute(s.source)));return root;
}
function deepQuizView(id){
 const s=deepStudies[id],t=deepTracks.find(t=>t.studies.includes(id));if(!s||!t)throw Error("Studietesten finnes ikke.");
 const i=t.studies.indexOf(id),r=state.deep[id],test=s.test,root=el("section",undefined,"reading");root.append(link("Til studien","#fordypningsstudie/"+id));heading(root,s.capstone?"Avsluttende spesialistprøve":"Studieprøve",s.method,test.attemptSize+" flervalgsspørsmål fra en bank på "+test.questions.length+". Bestått krever "+Math.ceil(test.attemptSize*PASS_PERCENT/100)+"/"+test.attemptSize+" riktige.");
 if(!deepCanAttempt(t,i)){root.append(el("p","Fullfør studiearbeidet og foregående studietrinn først."));return root;}
 const prior=state.tests[test.id],qs=deepDraw(test,prior?.version===test.version?prior.lastIds:[]),answers=new Map(),form=el("form"),feedback=el("section",undefined,"panel"),fields=[];feedback.hidden=true;
 for(const [k,q] of qs.entries()){const f=el("fieldset",undefined,"quiz-question");f.append(el("legend",(k+1)+". "+q.prompt));for(const [j,opt] of shuffle([q.correct,...q.distractors]).entries()){const input=el("input");input.type="radio";input.name=q.id;input.id="deep-q-"+k+"-"+j;input.value=opt;input.required=true;input.addEventListener("change",()=>answers.set(q.id,opt));const label=el("label");label.htmlFor=input.id;label.append(input,document.createTextNode(" "+opt));f.append(label);}form.append(f);fields.push(f);}
 const submit=el("button","Lever svar");submit.type="submit";form.append(submit);let submitted=false;
 form.addEventListener("submit",e=>{e.preventDefault();if(submitted||answers.size!==qs.length||!deepCanAttempt(t,i))return;submitted=true;const score=qs.filter(q=>answers.get(q.id)===q.correct).length;recordAttempt(test,score,qs,answers);save();fields.forEach(f=>f.disabled=true);submit.disabled=true;feedback.hidden=false;feedback.tabIndex=-1;feedback.append(el("h2",(score>=Math.ceil(qs.length*PASS_PERCENT/100)?"Bestått":"Ikke bestått")+" – "+score+"/"+qs.length));for(const q of qs)feedback.append(add(el("div",undefined,"quiz-explanation"),el("h3",q.prompt),el("p","Ditt svar: "+answers.get(q.id)),el("p","Riktig svar: "+q.correct),el("p",q.explanation)));if(deepComplete(t))feedback.append(el("p",deepCertificateLabel(t)+" opptjent."));feedback.append(button("Nytt forsøk",()=>render(),"secondary"),link(" Repeter studien","#fordypningsstudie/"+id),link(" Til kurset",deepTrackRoute(t)));feedback.focus();});
 root.append(form,feedback);return root;
}
function deepPortfolio(){const panel=el("section",undefined,"panel study-stage");for(const specialist of [false,true]){panel.append(el("h2",specialist?"Spesialistbevis":"Fordypningsbevis"));for(const t of deepTracks.filter(t=>(t.kind==="spesialist")===specialist)){const n=t.studies.filter((_,i)=>deepEarned(t,i)).length;panel.append(add(el("div",undefined,"competency-row"),add(el("div"),link(t.title,deepTrackRoute(t)),el("p",n+"/"+t.studies.length+" studiemerker · "+(deepComplete(t)?"Bevis opptjent":"Bevis gjenstår"),"meta"))));}panel.append(link(specialist?"Alle spesialistkurs":"Alle fordypningskurs",specialist?"#spesialist":"#fordypning"));}return panel;}
