"use strict";
// Klassisk skript: deler akademiets eksisterende DOM-hjelpere og lokale tilstand.
const PASS_PERCENT=80;
function stageStatus(c,st){
 const chapters=Array.from({length:st.to-st.from+1},(_,i)=>st.from+i);
 return {chapters,total:chapters.length+st.tasks.length,done:chapters.filter(n=>state.done[key(c,n)]===true).length+st.tasks.filter(id=>state.practice[id]?.done===true).length};
}
function passed(test){const r=state.tests[test.id],size=test.attemptSize;return r?.version===test.version&&r.size===size&&Number.isInteger(r.best)&&r.best>=Math.ceil(size*PASS_PERCENT/100)&&r.best<=size;}
function earned(c,plan,i){for(let n=0;n<=i;n++){const v=stageStatus(c,plan.stages[n]);if(v.done!==v.total||!passed(courseTests[c.id][n]))return false;}return true;}
function projectReady(p,plan){return ["title","draft","final","evidence","reflection"].every(k=>typeof p?.[k]==="string"&&p[k].trim())&&plan.project.criteria.every((_,i)=>["0","1","2","3"].includes(String(p.ratings?.[i])));}
function courseComplete(c,plan){return earned(c,plan,2)&&projectReady(state.projects[c.id],plan)&&state.projects[c.id].done===true;}
function studyIndex(){
 const root=el("section");heading(root,"Fra grunnkurs til selvstendig arbeid","Studieløp","Tre trinn per fag. Les, øv og bestå flervalgstesten. Avslutt med et selvstendig arbeid.");
 const grid=el("div",undefined,"grid");
 for(const plan of studyPlans){const c=courses.find(x=>x.id===plan.fag);const n=plan.stages.filter((_,i)=>earned(c,plan,i)).length;grid.append(add(el("article",undefined,"course"),el("div","3 trinn · "+c.count+" kapitler","eyebrow"),el("h2",c.title),el("p",plan.project.title+" som avsluttende arbeid."),el("p",n+" av 3 kompetansemerker · "+(courseComplete(c,plan)?"Internt kursbevis opptjent":"Kursbevis gjenstår"),"meta"),link("Åpne studieløpet","#studier/"+c.id,"button secondary")));}
 root.append(grid,deepPortfolio(),examSummary(),link("Åpne skriveporteføljen","#portefolje"));return root;
}
async function studyView(id){
 const c=courses.find(x=>x.id===id),plan=studyPlans.find(x=>x.fag===id);if(!c||!plan)throw Error("Studieløpet finnes ikke.");
 const all=await lessons(c),root=el("section");root.append(add(el("div",undefined,"crumb"),link("Studieløp","#studier"),document.createTextNode(" / "+c.title)));heading(root,"Studieløp",c.title,c.description);
 plan.stages.forEach((st,i)=>{const v=stageStatus(c,st),test=courseTests[id][i],panel=el("section",undefined,"panel study-stage"),unlocked=i===0||earned(c,plan,i-1);
 panel.append(el("div","Trinn "+(i+1)+" · "+v.done+"/"+v.total+" læringsaktiviteter","eyebrow"),el("h2",st.title),el("p",st.goal),el("p",earned(c,plan,i)?"Kompetansemerke opptjent":passed(test)?"Test bestått – øvrige krav gjenstår":"Kompetansemerke gjenstår","meta"));
 const list=el("ul",undefined,"lesson-list");for(const n of v.chapters){const a=all.find(x=>x.n===n);list.append(add(el("li"),link(n+". "+(a?.title||"Kapittel "+n),"#fag/"+id+"/"+n),el("span",state.done[key(c,n)]===true?"Gjennomført":"Ikke markert","meta")));}
 for(const tid of st.tasks){const t=revisionTasks.find(x=>x.id===tid);list.append(add(el("li"),link("Øvelse: "+t.title,"#ovelser/"+tid),el("span",state.practice[tid]?.done===true?"Gjennomført":"Ikke markert","meta")));}
 panel.append(list);const record=state.tests[test.id];if(record?.version===test.version)panel.append(el("p","Beste resultat: "+record.best+"/"+test.attemptSize+" · Forsøk: "+record.attempts,"meta"));
 if(unlocked&&v.done===v.total)panel.append(link(passed(test)?"Ta testen på nytt":"Ta trinnprøven","#prove/"+id+"/"+(i+1),"button"));else panel.append(el("p",unlocked?"Fullfør trinnets kapitler og øvelser før testen.":"Opptjen kompetansemerket fra foregående trinn før denne testen.","meta"));root.append(panel);});
 const p=state.projects[id];root.append(add(el("section",undefined,"panel study-stage"),el("div","Avsluttende arbeid","eyebrow"),el("h2",plan.project.title),el("p",plan.project.brief),link("Arbeid med prosjektet","#prosjekt/"+id,"button"),el("p",courseComplete(c,plan)?"Internt kursbevis opptjent":"Kursbevis krever tre kompetansemerker og gjennomført avsluttende arbeid.","meta")));return root;
}
function shuffle(xs){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
// Stratified chapter coverage, at least minApplied applied questions.
function selectAttempt(test,previous=[]){
 const chapters=shuffle([...new Set(test.questions.map(q=>q.chapter))]);
 const selected=chapters.map(ch=>shuffle(test.questions.filter(q=>q.chapter===ch&&q.kind==="anvendelse"))[0]);
 if(selected.some(q=>!q))throw Error("Manglende anvendelsesspørsmål");
 const has=q=>selected.some(x=>x.id===q.id);
 while(selected.length<test.attemptSize){
  const q=shuffle(test.questions.filter(q=>!has(q)&&q.kind==="anvendelse"))[0];
  if(!q)throw Error("For liten prøvebank");
  selected.push(q);
 }
 // Allow a varying number of foundation questions without weakening the minimum.
 const targets=shuffle(selected.map((_,i)=>i));
 const maxFoundation=test.attemptSize-test.minApplied;
 const foundationCount=Math.floor(Math.random()*(maxFoundation+1));
 let changed=0;
 for(const i of targets){
  if(changed>=foundationCount)break;
  const alt=shuffle(test.questions.filter(q=>q.chapter===selected[i].chapter&&q.kind==="grunnlag"&&!has(q)))[0];
  if(alt){selected[i]=alt;changed++;}
 }
 const prev=new Set(Array.isArray(previous)?previous:[]);
 if(selected.length===prev.size&&selected.every(q=>prev.has(q.id))){
  const applied=selected.filter(q=>q.kind==="anvendelse").length;
  const swaps=selected.flatMap((old,i)=>test.questions.filter(q=>q.chapter===old.chapter&&!has(q)&&applied-(old.kind==="anvendelse"?1:0)+(q.kind==="anvendelse"?1:0)>=test.minApplied).map(q=>({i,q})));
  if(!swaps.length)throw Error("Prøvebanken mangler alternativt utvalg.");
  const swap=shuffle(swaps)[0];selected[swap.i]=swap.q;
 }
 return shuffle(selected);
}
function recordAttempt(test,score,qs,answers){
 const old=state.tests[test.id],same=old?.version===test.version&&old.size===qs.length;
 const prior=Array.isArray(old?.history)?old.history.slice():[];
 if(old&&!same){const {history,...snapshot}=old;prior.push(snapshot);}
 const attempts=(same&&Number.isInteger(old.attempts)?old.attempts:0)+1;
 const recent=Array.isArray(old?.recent)&&same?old.recent.slice(-19):[];
 recent.push({score,ids:qs.map(q=>q.id),at:new Date().toISOString(),...(answers instanceof Map?{items:qs.map(q=>({id:q.id,correct:answers.get(q.id)===q.correct}))}:{})});
 state.tests[test.id]={version:test.version,size:qs.length,best:Math.max(score,same&&Number.isInteger(old.best)?old.best:0),last:score,attempts,lastIds:qs.map(q=>q.id),recent,history:prior};
}
function testView(id,n){
 const c=courses.find(x=>x.id===id),plan=studyPlans.find(x=>x.fag===id),i=n-1,test=courseTests[id]?.[i];if(!c||!plan||!test)throw Error("Trinnprøven finnes ikke.");
 const status=stageStatus(c,plan.stages[i]),root=el("section",undefined,"reading");root.append(link("Tilbake til studieløpet","#studier/"+id));heading(root,"Trinnprøve "+n,plan.stages[i].title,test.attemptSize+" spørsmål fra "+test.questions.length+" i banken · Alle kapitler dekket · Minst "+test.minApplied+" anvendelsesoppgaver · Bestått ved "+Math.ceil(test.attemptSize*PASS_PERCENT/100)+"/"+test.attemptSize+" riktige.");
 if(status.done!==status.total||(i>0&&!earned(c,plan,i-1))){root.append(el("p","Fullfør læringsaktivitetene og eventuelle foregående trinn først."));return root;}
 const previous=state.tests[test.id]?.version===test.version?state.tests[test.id].lastIds:[];const qs=selectAttempt(test,previous),answers=new Map(),form=el("form"),feedback=el("section",undefined,"panel"),fields=[];feedback.hidden=true;
 qs.forEach((q,k)=>{const f=el("fieldset",undefined,"quiz-question");f.append(el("legend",(k+1)+". "+q.prompt));shuffle([q.correct,...q.distractors]).forEach((option,j)=>{const input=el("input");input.type="radio";input.name=q.id;input.id="q-"+k+"-"+j;input.value=option;input.required=true;input.addEventListener("change",()=>answers.set(q.id,option));const label=el("label");label.htmlFor=input.id;label.append(input,document.createTextNode(" "+option));f.append(label);});fields.push(f);form.append(f);});
 const submit=el("button","Lever svar");submit.type="submit";form.append(submit);let submitted=false;
 form.addEventListener("submit",e=>{e.preventDefault();if(submitted||answers.size!==qs.length)return;submitted=true;const score=qs.filter(q=>answers.get(q.id)===q.correct).length;recordAttempt(test,score,qs,answers);save();
 fields.forEach(f=>f.disabled=true);submit.disabled=true;feedback.hidden=false;feedback.tabIndex=-1;feedback.append(el("h2",(score>=Math.ceil(qs.length*PASS_PERCENT/100)?"Bestått":"Ikke bestått")+" – "+score+"/"+qs.length),el("p","Gjennomgå forklaringene før et eventuelt nytt forsøk."));
 qs.forEach(q=>{feedback.append(add(el("div",undefined,"quiz-explanation"),el("h3",q.prompt),el("p","Ditt svar: "+answers.get(q.id)),el("p","Riktig svar: "+q.correct),el("p",q.explanation),link("Repeter kapittel "+q.chapter,"#fag/"+id+"/"+q.chapter)));});
 feedback.append(button("Nytt forsøk",()=>{render();},"secondary"),link(" Til studieløpet","#studier/"+id));feedback.focus();});
 root.append(form,feedback);return root;
}
function projectRecord(id){
 let p=state.projects[id];if(!p||typeof p!=="object"||Array.isArray(p))p=state.projects[id]={title:"",draft:"",final:"",evidence:"",reflection:"",ratings:{},done:false};
 if(!p.ratings||typeof p.ratings!=="object"||Array.isArray(p.ratings))p.ratings={};return p;
}
function projectView(id){
 const c=courses.find(x=>x.id===id),plan=studyPlans.find(x=>x.fag===id);if(!c||!plan)throw Error("Prosjektet finnes ikke.");const p=projectRecord(id),root=el("section",undefined,"reading");
 root.append(link("Til studieløpet","#studier/"+id));heading(root,"Avsluttende arbeid",plan.project.title,plan.project.brief);root.append(el("p",plan.project.evidence),el("p","Lagres lokalt. Ikke legg inn fortrolige opplysninger. Ingen ekstern vurdering.","meta"));
 const fields=[["title","Arbeidets tittel"],["draft","Førsteutkast"],["final","Revidert arbeid"],["evidence","Dokumentasjon og faglige arbeidsnotater"],["reflection","Begrunn revisjonen"]];
 for(const [name,title] of fields){const label=el("label",title);label.htmlFor="project-"+name;label.className="practice-label";const input=el(name==="title"?"input":"textarea");input.id=label.htmlFor;input.value=typeof p[name]==="string"?p[name]:"";input.addEventListener("input",()=>{p[name]=input.value;sync();save();});root.append(label,input);}
 root.append(el("h2","Faglig egenvurdering"));plan.project.criteria.forEach((criterion,i)=>{const label=el("label",criterion),select=el("select");select.id="project-rating-"+i;label.htmlFor=select.id;for(const [v,t] of [["","Ikke vurdert"],["0","0 – alvorlig mangel"],["1","1 – må revideres"],["2","2 – funksjonelt"],["3","3 – presist"]]){const o=el("option",t);o.value=v;select.append(o);}select.value=String(p.ratings[i]??"");select.addEventListener("change",()=>{p.ratings[i]=select.value;sync();save();});root.append(add(el("div",undefined,"criterion"),label,select));});
 const check=el("input");check.type="checkbox";check.id="project-done";const label=el("label");label.htmlFor=check.id;label.className="practice-label";label.append(check,document.createTextNode(" Jeg har gjennomført arbeidet og egenvurderingen."));const hint=el("p","","meta");const note=el("p","Lagres lokalt.","meta");note.id="storage-note";
 function sync(){const ready=projectReady(p,plan);check.disabled=!ready;if(!ready)p.done=false;check.checked=p.done===true;hint.textContent=ready?"Gjennomføring er egenrapportert, ikke ekstern faglig godkjenning.":"Fyll ut alle arbeidsfeltene og kriteriene først.";}
 check.addEventListener("change",()=>{p.done=check.checked;save();});sync();root.append(label,hint,note,link("Se porteføljen","#portefolje"));return root;
}
function portfolioView(){
 const root=el("section");heading(root,"Mine arbeider","Skriveportefølje","Avsluttende arbeider, kompetansemerker og interne kursbevis. Opplysningene er lokale og ikke uavhengig verifisert.");
 for(const plan of studyPlans){const c=courses.find(x=>x.id===plan.fag),p=state.projects[c.id],n=plan.stages.filter((_,i)=>earned(c,plan,i)).length;const panel=el("section",undefined,"panel study-stage");panel.append(el("h2",c.title),el("p",n+"/3 kompetansemerker · "+(courseComplete(c,plan)?"Internt kursbevis opptjent":"Kursbevis gjenstår")),el("p",p?.title||plan.project.title),link("Åpne avsluttende arbeid","#prosjekt/"+c.id,"button secondary"));if(courseComplete(c,plan))panel.append(el("p","Gjennomføringsbevis for selvstudium. Ikke formell akkreditering eller dokumentasjon av ekstern vurdering.","meta"));root.append(panel);}
 root.append(deepPortfolio(),examSummary(),link("Min side – eksporter alle arbeider","#min-side"));return root;
}
