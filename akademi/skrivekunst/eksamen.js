"use strict";
// Samlet selvstudieeksamen v2. Bruker en egen bank, adskilt fra øvingsbankene.
const academyExam={id:"akademi-eksamen",version:2,attemptSize:15,minPerCourse:2,passScore:12};
function examEligible(){return studyPlans.every(p=>courseComplete(courses.find(c=>c.id===p.fag),p));}
function examQualified(){const r=state.tests[academyExam.id];return examEligible()&&r?.version===academyExam.version&&r.size===academyExam.attemptSize&&r.qualified===true&&r.qualifiedScore>=academyExam.passScore&&r.qualifiedScore<=academyExam.attemptSize&&studyPlans.every(p=>Number.isInteger(r.qualifiedByCourse?.[p.fag])&&r.qualifiedByCourse[p.fag]>=academyExam.minPerCourse&&r.qualifiedByCourse[p.fag]<=3)&&Object.values(r.qualifiedByCourse).reduce((a,b)=>a+b,0)===r.qualifiedScore;}
function examDraw(previous=[]){
 const groups=studyPlans.flatMap(p=>examBank[p.fag].map(items=>({fag:p.fag,items})));
 const drawn=groups.map(g=>({...shuffle(g.items)[0],fag:g.fag}));
 const prev=new Set(Array.isArray(previous)?previous:[]);
 if(prev.size===drawn.length&&drawn.every(q=>prev.has(q.id))){
  const choices=groups.map((g,i)=>({g,i})).filter(({g,i})=>g.items.some(q=>q.id!==drawn[i].id));
  const {g,i}=shuffle(choices)[0];drawn[i]={...shuffle(g.items.filter(q=>q.id!==drawn[i].id))[0],fag:g.fag};
 }
 return shuffle(drawn);
}
function examResult(qs,answers){
 const byCourse=Object.fromEntries(studyPlans.map(p=>[p.fag,0]));
 for(const q of qs)if(answers.get(q.id)===q.correct)byCourse[q.fag]++;
 const score=Object.values(byCourse).reduce((a,b)=>a+b,0);
 return {score,byCourse,qualified:score>=academyExam.passScore&&Object.values(byCourse).every(n=>n>=academyExam.minPerCourse)};
}
function recordExam(qs,result,answers){
 const old=state.tests[academyExam.id],same=old?.version===academyExam.version&&old.size===academyExam.attemptSize;
 const keep= same&&old.qualified===true;
 recordAttempt(academyExam,result.score,qs,answers);
 const rec=state.tests[academyExam.id];
 rec.lastByCourse=result.byCourse;rec.lastQualified=result.qualified;
 rec.recent[rec.recent.length-1].byCourse=result.byCourse;rec.recent[rec.recent.length-1].qualified=result.qualified;
 rec.qualified=!!keep||result.qualified;
 if(result.qualified&&(!keep||result.score>old.qualifiedScore)){rec.qualifiedScore=result.score;rec.qualifiedByCourse=result.byCourse;}
 else if(keep){rec.qualifiedScore=old.qualifiedScore;rec.qualifiedByCourse=old.qualifiedByCourse;}
}
function examSummary(){
 const panel=el("section",undefined,"panel study-stage");
 const completed=studyPlans.filter(p=>courseComplete(courses.find(c=>c.id===p.fag),p)).length;
 panel.append(el("div","Samlet akademiløp","eyebrow"),el("h2","Avsluttende tverrfaglig eksamen"),el("p","15 sammensatte anvendelsesspørsmål fra en egen bank på 45 – tre fra hvert fag, ett fra hvert trinn. Krav: minst 12/15 totalt og minst 2/3 i hvert fag."));
 panel.append(el("p",completed+"/5 fag fullført · "+(examQualified()?"Samlet kompetansebevis opptjent":examEligible()?"Eksamen tilgjengelig":"Eksamen åpnes etter alle fem fagbevis"),"meta"));
 const r=state.tests[academyExam.id];if(r?.version===academyExam.version)panel.append(el("p","Siste eksamen: "+r.last+"/15 · "+(r.lastQualified?"Bestått":"Ikke bestått"),"meta"));else if(r)panel.append(el("p","Tidligere eksamensresultat er bevart. Nytt samlet kompetansebevis krever eksamen v"+academyExam.version+".","meta"));
 if(examQualified())panel.append(el("p","Samlet internt kompetansebevis for selvstudium. Ikke eksternt verifisert eller akkreditert.","meta"));
 panel.append(link(examEligible()?"Åpne eksamen":"Se eksamenskrav","#eksamen","button secondary"));
 return panel;
}
function examView(){
 const root=el("section",undefined,"reading");root.append(link("Til studieløp","#studier"));heading(root,"Avsluttende eksamen","Skrivekunstakademiets felles prøve","Tre nye, sammensatte anvendelsesspørsmål fra hvert av de fem fagene, adskilt fra kapittel- og trinnprøvene. Bestått krever 12 av 15 riktige totalt og minst to av tre i hvert fag.");
 if(!examEligible()){root.append(examSummary(),el("p","Fullfør alle fag, trinnprøver og avsluttende arbeider før eksamen."));return root;}
 if(examQualified())root.append(el("p","Du har allerede opptjent det interne kompetansebeviset. Et nytt forsøk opphever ikke en tidligere bestått eksamen i samme versjon.","meta"));
 const previous=state.tests[academyExam.id]?.version===academyExam.version?state.tests[academyExam.id].lastIds:[];
 const qs=examDraw(previous),answers=new Map(),form=el("form"),feedback=el("section",undefined,"panel"),fields=[];feedback.hidden=true;
 qs.forEach((q,k)=>{const f=el("fieldset",undefined,"quiz-question");const c=courses.find(c=>c.id===q.fag);f.append(el("legend",(k+1)+". "+c.title+" – "+q.prompt));shuffle([q.correct,...q.distractors]).forEach((option,j)=>{const input=el("input");input.type="radio";input.name=q.id;input.id="exam-"+k+"-"+j;input.required=true;input.value=option;input.addEventListener("change",()=>answers.set(q.id,option));const label=el("label");label.htmlFor=input.id;label.append(input,document.createTextNode(" "+option));f.append(label);});fields.push(f);form.append(f);});
 const submit=el("button","Lever eksamen");submit.type="submit";form.append(submit);let submitted=false;
 form.addEventListener("submit",e=>{e.preventDefault();if(submitted||answers.size!==qs.length||!examEligible())return;submitted=true;const result=examResult(qs,answers);recordExam(qs,result,answers);save();fields.forEach(f=>f.disabled=true);submit.disabled=true;feedback.hidden=false;feedback.tabIndex=-1;
 feedback.append(el("h2",(result.qualified?"Bestått":"Ikke bestått")+" – "+result.score+"/15"));
 for(const c of courses)feedback.append(el("p",c.title+": "+result.byCourse[c.id]+"/3"+(result.byCourse[c.id]>=2?" – fagkrav oppfylt":" – fagkrav ikke oppfylt")));
 if(examQualified())feedback.append(el("p","Samlet internt kompetansebevis er opptjent."));
 for(const q of qs){const refs=el("div",undefined,"row");for(const n of q.chapters)refs.append(link("Kapittel "+n,"#fag/"+q.fag+"/"+n));feedback.append(add(el("div",undefined,"quiz-explanation"),el("h3",q.prompt),el("p","Ditt svar: "+answers.get(q.id)),el("p","Riktig svar: "+q.correct),el("p",q.explanation),el("p","Relevant fagstoff:"),refs));}
 feedback.append(button("Nytt forsøk",()=>render(),"secondary"),link(" Til porteføljen","#portefolje"));feedback.focus();
 });
 root.append(form,feedback);return root;
}
