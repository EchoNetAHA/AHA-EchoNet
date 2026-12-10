"use strict";
// Formative chapter quizzes. Stage tests remain the mandatory certification gates.
// V3 chapter attempt lengths are frozen to preserve previously passed results when banks expand.
const chapterAttemptSizesV3 = {
  "skrivekunst": {
    "1": 3,
    "2": 3,
    "3": 3,
    "4": 3,
    "5": 3,
    "6": 3,
    "7": 3,
    "8": 3,
    "9": 3,
    "10": 3,
    "11": 3,
    "12": 3
  },
  "retorikk": {
    "1": 3,
    "2": 3,
    "3": 3,
    "4": 3,
    "5": 3,
    "6": 3,
    "7": 3,
    "8": 3,
    "9": 3,
    "10": 3,
    "11": 3,
    "12": 3,
    "13": 3,
    "14": 3
  },
  "journalistikk": {
    "1": 2,
    "2": 3,
    "3": 3,
    "4": 2,
    "5": 3,
    "6": 3,
    "7": 3,
    "8": 3,
    "9": 2,
    "10": 3,
    "11": 3,
    "12": 3,
    "13": 3,
    "14": 3,
    "15": 3,
    "16": 3
  },
  "historieskriving": {
    "1": 3,
    "2": 3,
    "3": 2,
    "4": 3,
    "5": 3,
    "6": 3,
    "7": 3,
    "8": 3,
    "9": 3,
    "10": 3,
    "11": 3,
    "12": 3,
    "13": 3,
    "14": 3,
    "15": 3,
    "16": 3
  },
  "avistegning": {
    "1": 3,
    "2": 3,
    "3": 3,
    "4": 2,
    "5": 3,
    "6": 2,
    "7": 2,
    "8": 3,
    "9": 3,
    "10": 2,
    "11": 2,
    "12": 2,
    "13": 2,
    "14": 2,
    "15": 3,
    "16": 3,
    "17": 3,
    "18": 3,
    "19": 2
  }
};
function chapterBank(id,n){
 const bank=courseTests[id]?.find(t=>t.questions.some(q=>q.chapter===n));
 if(!bank)return null;
 const questions=bank.questions.filter(q=>q.chapter===n);
 const attemptSize=bank.version===3?chapterAttemptSizesV3[id]?.[n]:Math.min(3,questions.length);
 if(!Number.isInteger(attemptSize)||attemptSize<1||attemptSize>questions.length)throw Error("Ugyldig kapittelprøvelengde");
 return {id:"kapittel-"+id+"-"+n,version:bank.version,attemptSize,questions,bank};
}
function chapterDraw(t,previous=[]){
 const selected=shuffle(t.questions).slice(0,t.attemptSize);
 if(!selected.some(q=>q.kind==="anvendelse")){
  selected[0]=shuffle(t.questions.filter(q=>q.kind==="anvendelse"))[0];
 }
 const prev=new Set(Array.isArray(previous)?previous:[]);
 if(selected.length===prev.size&&selected.every(q=>prev.has(q.id))){
  const swaps=selected.flatMap((q,i)=>t.questions.filter(a=>!selected.some(x=>x.id===a.id)&&(a.kind==="anvendelse"||selected.some((x,j)=>j!==i&&x.kind==="anvendelse"))).map(a=>({i,a})));
  if(swaps.length){const {i,a}=shuffle(swaps)[0];selected[i]=a;}
 }
 return shuffle(selected);
}
function chapterEvidence(id,n){
 const t=chapterBank(id,n);if(!t)return {status:"untested",count:0};
 const items=new Map(t.questions.map(q=>[q.id,q])),observations=[];
 const addRecent=(r,source,version)=>{if(r?.version!==version||!Array.isArray(r.recent))return;
  for(const attempt of r.recent){if(!Array.isArray(attempt.items)||!attempt.at)continue;for(const item of attempt.items){if(items.has(item.id)&&typeof item.correct==="boolean")observations.push({...item,source,at:attempt.at});}}
 };
 addRecent(state.tests[t.id],"Kapittelprøve",t.version);
 addRecent(state.tests[t.bank.id],"Trinnprøve",t.bank.version);
 // v1 used v3 course questions. Preserve compatible individual observations from history.
 if(t.bank.version===3&&typeof academyExam!=="undefined"){
  const rec=state.tests[academyExam.id];addRecent(rec,"Akademieksamen v1",1);
  for(const prior of (Array.isArray(rec?.history)?rec.history:[]))addRecent(prior,"Akademieksamen v1",1);
 }
 observations.sort((a,b)=>a.at.localeCompare(b.at));
 const latest=new Map();for(const o of observations)latest.set(o.id,o);
 const values=[...latest.values()],correct=values.filter(x=>x.correct).length;
 const last=observations.at(-1);
 return {status:!values.length?"untested":values.some(v=>!v.correct)?"review":values.length<2?"limited":"secure",count:values.length,correct,last,passed:passed(t),missed:values.filter(v=>!v.correct).map(v=>v.id)};
}
const evidenceLabels={untested:"Ingen registrerte svar",review:"Bør repeteres",limited:"Foreløpig forståelse",secure:"Godt resultat i øvingsspørsmål"};
function chapterQuizEntry(c,n){
 const t=chapterBank(c.id,n),v=chapterEvidence(c.id,n),panel=el("section",undefined,"panel workshop-entry");
 panel.append(el("h2","Kapittelprøve"),el("p",t.attemptSize+" spørsmål · Bestått ved "+Math.ceil(t.attemptSize*PASS_PERCENT/100)+"/"+t.attemptSize+" riktige. Frivillig repetisjon før den obligatoriske trinnprøven."),el("p",evidenceLabels[v.status],"meta"),link("Ta kapittelprøven","#kapittelprove/"+c.id+"/"+n,"button secondary"));
 return panel;
}
async function chapterQuizView(id,n){
 const c=courses.find(c=>c.id===id),t=chapterBank(id,n);if(!c||!t||n<1||n>c.count)throw Error("Kapittelprøven finnes ikke.");
 const all=await lessons(c),chapter=all.find(x=>x.n===n),root=el("section",undefined,"reading");root.append(link("Til kapittelet","#fag/"+id+"/"+n));heading(root,"Kapittelprøve",chapter.title,t.attemptSize+" spørsmål fra en bank på "+t.questions.length+". Bestått ved "+Math.ceil(t.attemptSize*PASS_PERCENT/100)+"/"+t.attemptSize+".");
 const qs=chapterDraw(t,state.tests[t.id]?.version===t.version?state.tests[t.id].lastIds:[]),answers=new Map(),form=el("form"),feedback=el("section",undefined,"panel"),fields=[];feedback.hidden=true;
 for(const [i,q] of qs.entries()){const f=el("fieldset",undefined,"quiz-question");f.append(el("legend",(i+1)+". "+q.prompt));for(const [j,option] of shuffle([q.correct,...q.distractors]).entries()){const input=el("input");input.type="radio";input.name=q.id;input.id="chapter-q-"+i+"-"+j;input.value=option;input.required=true;input.addEventListener("change",()=>answers.set(q.id,option));const lab=el("label");lab.htmlFor=input.id;lab.append(input,document.createTextNode(" "+option));f.append(lab);}fields.push(f);form.append(f);}
 const submit=el("button","Lever svar");submit.type="submit";form.append(submit);let submitted=false;
 form.addEventListener("submit",e=>{e.preventDefault();if(submitted||answers.size!==qs.length)return;submitted=true;const score=qs.filter(q=>answers.get(q.id)===q.correct).length;recordAttempt(t,score,qs,answers);save();fields.forEach(f=>f.disabled=true);submit.disabled=true;feedback.hidden=false;feedback.tabIndex=-1;feedback.append(el("h2",(score>=Math.ceil(qs.length*PASS_PERCENT/100)?"Bestått":"Ikke bestått")+" – "+score+"/"+qs.length));
 for(const q of qs)feedback.append(add(el("div",undefined,"quiz-explanation"),el("h3",q.prompt),el("p","Ditt svar: "+answers.get(q.id)),el("p","Riktig svar: "+q.correct),el("p",q.explanation)));
 feedback.append(link("Repeter kapittelet","#fag/"+id+"/"+n,"button secondary"),button("Nytt forsøk",()=>render(),"secondary"),link("Kompetansekart","#kompetanse"));feedback.focus();});
 root.append(form,feedback);return root;
}
// Multi-chapter exam cases are repetition hints, not proof of a fault in every chapter.
function examReviewHints(filter="alle"){
 const rec=state.tests[academyExam.id];
 if(rec?.version!==academyExam.version||!Array.isArray(rec.recent))return [];
 const cases=new Map(Object.values(examBank).flat(2).map(q=>[q.id,q])),latest=new Map();
 for(const attempt of rec.recent)for(const item of (Array.isArray(attempt.items)?attempt.items:[])){
  if(cases.has(item.id)&&typeof item.correct==="boolean")latest.set(item.id,item.correct);
 }
 return [...latest].filter(([id,correct])=>!correct&&(filter==="alle"||cases.get(id).fag===filter)).map(([id])=>cases.get(id));
}
async function competencyView(filter="alle"){
 const root=el("section");heading(root,"Personlig læringsoversikt","Kompetansekart","Se hvilke kapitler du har besvart spørsmål fra, og hvilke du bør repetere. Kartet viser siste registrerte svar per spørsmål, ikke en uavhengig vurdering av ferdigheter.");
 const nav=el("nav",undefined,"task-filter");for(const [id,title] of [["alle","Alle fag"],...courses.map(c=>[c.id,c.title])]){const a=link(title,id==="alle"?"#kompetanse":"#kompetanse/"+id);if(id===filter)a.setAttribute("aria-current","page");nav.append(a);}root.append(nav);
 const selected=courses.filter(c=>filter==="alle"||c.id===filter);const records=[];
 for(const c of selected){const all=await lessons(c);for(const x of all)records.push({c,x,v:chapterEvidence(c.id,x.n)});}
 const counts=Object.fromEntries(Object.keys(evidenceLabels).map(k=>[k,records.filter(r=>r.v.status===k).length]));
 const stats=el("div",undefined,"stats");for(const [k,label] of Object.entries(evidenceLabels))stats.append(add(el("div",undefined,"stat"),el("strong",String(counts[k])),el("span",label)));root.append(stats);
 const review=records.filter(r=>r.v.status==="review");const next=review[0]||records.find(r=>r.v.status==="limited")||records.find(r=>r.v.status==="untested");if(next)root.append(add(el("section",undefined,"panel"),el("h2",review.length?"Anbefalt repetisjon":"Neste faglige øvelse"),el("p",next.c.title+" – "+next.x.title),link("Les kapittelet","#fag/"+next.c.id+"/"+next.x.n,"button secondary"),link(" Ta kapittelprøven","#kapittelprove/"+next.c.id+"/"+next.x.n)));
 const hints=examReviewHints(filter);
 if(hints.length){const panel=el("section",undefined,"panel study-stage");panel.append(el("h2","Repetisjon etter eksamen"),el("p","Sammensatte oppgaver med feil i siste registrerte svar. Repetér de relevante kapitlene; ett feil svar fastslår ikke hvilken enkeltkompetanse som mangler.","meta"));for(const q of hints){const row=el("div",undefined,"quiz-explanation"),c=courses.find(c=>c.id===q.fag),refs=el("div",undefined,"row");for(const n of q.chapters)refs.append(link("Kapittel "+n,"#fag/"+q.fag+"/"+n));row.append(el("h3",c.title+" – trinn "+q.stage),el("p",q.prompt),refs);panel.append(row);}root.append(panel);}
 for(const c of selected){const panel=el("section",undefined,"panel study-stage");panel.append(el("h2",c.title));for(const {x,v} of records.filter(r=>r.c.id===c.id)){const item=el("div",undefined,"competency-row");item.append(add(el("div"),link(x.n+". "+x.title,"#fag/"+c.id+"/"+x.n),el("div",evidenceLabels[v.status]+(v.count?" · "+v.correct+"/"+v.count+" siste svar":""),"meta")),link("Øv","#kapittelprove/"+c.id+"/"+x.n,"button secondary"));panel.append(item);}root.append(panel);}
 root.append(el("p","Tidligere prøver med bare totalscore gir ikke kapitteldata. Kartet bygger på de inntil 20 siste forsøkene per prøve i gjeldende versjon. Et godt resultat er et begrenset signal fra en liten spørsmålsbank.","meta"));return root;
}
