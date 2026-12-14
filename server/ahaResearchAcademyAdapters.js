// Read-only structural audit of the writing academy foundation curriculum.
export function adaptAcademyCoverage({sourceRef,courses,plans,banks,workshops}={}){
 const id=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
 const str=x=>typeof x==="string"&&x.trim().length>0;
 const unique=a=>Array.isArray(a)&&new Set(a).size===a.length;
 if(!/^[a-f0-9]{40}$/.test(sourceRef)||!Array.isArray(courses)||!courses.length||courses.length>32||!unique(courses.map(c=>c?.id))||
 courses.some(c=>!id(c.id)||!Number.isInteger(c.count)||c.count<1||c.count>128)||!Array.isArray(plans)||!unique(plans.map(p=>p?.fag))||
 !banks||typeof banks!=="object"||!workshops||typeof workshops!=="object")return null;
 const items=[],stats=[],issues=[];
 const policyRef="AHA:akademi/skrivekunst/KURSSTANDARD.md";
 const snap="AHA@"+sourceRef+":akademi/skrivekunst/";
 for(const course of courses){
  const c=course.id,p=plans.find(x=>x.fag===c),bs=banks[c],ws=workshops[c];
  const all=Array.from({length:course.count},(_,i)=>String(i+1));
  const rules=[],row={course:c,chapters:course.count,stages:0,stageTests:0,questions:0,testedChapters:0,workshopChapters:0,plannedChapters:0};
  const add=(name,required,present,path,complete=true)=>rules.push({id:name,kind:"coverage",policyRef,required,observed:present===null?null:{snapshotRef:snap+path,present,complete}});
  if(!p){add("study-plan",all,null,"studielop.js");}
  else{
   if(!Array.isArray(p.stages)||!p.stages.length||p.stages.length>32||p.stages.some(s=>!s||!Number.isInteger(s.from)||!Number.isInteger(s.to)||s.from<1||s.to<s.from||s.to>course.count))return null;
   row.stages=p.stages.length;
   const required=p.stages.map((_,i)=>"stage-"+(i+1)),planned=all.filter(n=>p.stages.filter(s=>Number(n)>=s.from&&Number(n)<=s.to).length===1);
   row.plannedChapters=planned.length;
   add("study-plan",all,planned,"studielop.js");
   add("stage-goals",required,required.filter((_,i)=>str(p.stages[i].goal)),"studielop.js");
   add("stage-order",["ordered"],p.stages.every((s,i)=>s.from===(i?p.stages[i-1].to+1:1))&&p.stages.at(-1).to===course.count?["ordered"]:[],"studielop.js");
   add("final-project",["brief","criteria","evidence"],["brief","criteria","evidence"].filter(k=>k==="criteria"?Array.isArray(p.project?.criteria)&&p.project.criteria.length&&p.project.criteria.every(str):str(p.project?.[k])),"studielop.js");
   if(bs==null)add("stage-tests",required,null,"kurstester.js");
   else{
    if(!Array.isArray(bs)||!unique(bs.map(b=>b?.id))||bs.some(b=>!id(b.id)||!Array.isArray(b.questions)||!unique(b.questions.map(q=>q?.id))||b.questions.some(q=>!id(q.id))))return null;
    const allQuestions=bs.flatMap(b=>b.questions);if(!unique(allQuestions.map(q=>q.id)))return null;
    row.questions=allQuestions.length;
    const validQuestion=q=>str(q.prompt)&&str(q.correct)&&Array.isArray(q.distractors)&&q.distractors.length===3&&q.distractors.every(str)&&new Set([q.correct,...q.distractors].map(x=>x.trim())).size===4&&str(q.explanation);
    const presentStages=[],covered=new Set(),shapeOk=[];
    p.stages.forEach((s,i)=>{
     const bank=bs.find(b=>b.id===c+"-"+(i+1));
     if(!bank||!bank.questions.length)return;
     presentStages.push(required[i]);
     if(bank.questions.every(q=>validQuestion(q)&&Number.isInteger(q.chapter)&&q.chapter>=s.from&&q.chapter<=s.to))shapeOk.push(required[i]);
     else issues.push({course:c,stage:i+1,kind:"question-shape-or-scope"});
     for(const q of bank.questions)if(validQuestion(q)&&Number.isInteger(q.chapter)&&q.chapter>=s.from&&q.chapter<=s.to)covered.add(String(q.chapter));
    });
    row.stageTests=presentStages.length;row.testedChapters=covered.size;
    add("stage-tests",required,presentStages,"kurstester.js");
    add("question-shape",required,shapeOk,"kurstester.js");
    add("chapter-test-coverage",all,all.filter(n=>covered.has(n)),"kurstester.js");
   }
  }
  if(ws==null)add("practical-workshops",all,null,"kapittelverksted/"+c+".js");
  else{
   if(!Array.isArray(ws)||!unique(ws.map(w=>w?.id))||ws.some(w=>!id(w.id)||w.fag!==c||!Number.isInteger(w.chapter)||w.chapter<1||w.chapter>course.count))return null;
   const good=all.filter(n=>ws.some(w=>w.chapter===Number(n)&&w.chapterWorkshop===true&&["task","before","after","why"].every(k=>str(w[k]))&&Array.isArray(w.criteria)&&w.criteria.length>=3&&w.criteria.every(str)));
   row.workshopChapters=good.length;add("practical-workshops",all,good,"kapittelverksted/"+c+".js");
  }
  items.push({claim:"academy:writing:"+c,scope:"foundation-pedagogy-structure",question:"Er dokumenterte undervisnings- og prøvekrav oppfylt for "+c+"?",products:["Skrivekunstakademiet","AHA"],rules});stats.push(row);
 }
 return {items,stats,issues,sourceRef,scope:"foundation-structure-only"};
}
