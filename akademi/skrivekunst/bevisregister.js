"use strict";
// Read-only, derived local status: never creates or validates an external credential.
function certificateRegister(){
 const entries=[];
 for(const c of courses){
  const plan=studyPlans.find(p=>p.fag===c.id);
  const completed=plan.stages.filter((_,i)=>earned(c,plan,i)).length;
  entries.push({id:"grunnfag-"+c.id,category:"Grunnfag",title:c.title,earned:courseComplete(c,plan),completed,total:plan.stages.length,route:"#studier/"+c.id});
 }
 for(const t of deepTracks){
  entries.push({id:t.id,category:t.kind==="spesialist"?"Spesialisering":"Fordypning",title:t.title,earned:deepComplete(t),completed:t.studies.filter((_,i)=>deepEarned(t,i)).length,total:t.studies.length,route:deepTrackRoute(t)});
 }
 entries.push({id:academyExam.id,category:"Akademieksamen",title:"Akademiets avsluttende prøve",earned:examQualified(),completed:studyPlans.filter(p=>courseComplete(courses.find(c=>c.id===p.fag),p)).length,total:studyPlans.length,route:"#eksamen"});
 return entries;
}
function certificateRegisterView(){
 const root=el("section"),entries=certificateRegister(),count=entries.filter(x=>x.earned).length;
 heading(root,"Din kompetanse","Prøve- og bevisregister",count+" av "+entries.length+" mulige interne bevis. Status beregnes fra arbeidet og prøveresultatene i denne nettleseren.");
 root.append(el("p","Registeret er en lokal fremdriftsoversikt, ikke en offentlig autorisasjon eller uavhengig vurdering. Endringer i praktisk arbeid kan kreve ny egenvurdering. Ingen personopplysninger eller tekstutkast inngår i eksporten.","meta"));
 for(const category of ["Grunnfag","Fordypning","Spesialisering","Akademieksamen"]){
  const group=entries.filter(x=>x.category===category),panel=el("section",undefined,"panel");
  panel.append(el("h2",category+" · "+group.filter(x=>x.earned).length+"/"+group.length));
  for(const item of group){
   const row=el("div",undefined,"competency-row");
   row.append(add(el("div"),link(item.title,item.route),el("p",item.completed+"/"+item.total+(category==="Akademieksamen"?" grunnfag fullført":" trinn bestått")+" · "+(item.earned?"Internt bevis opptjent":"Bevis gjenstår"),"meta")));
   panel.append(row);
  }root.append(panel);
 }
 root.append(button("Eksporter lokal bevisoversikt",()=>{
  const payload={format:"skrivekunstakademiet-bevisoversikt-v1",status:"lokal selvrapportert studieprogresjon; ikke ekstern attest",entries:certificateRegister().map(({route,...item})=>item)};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"})),a=link("Last ned",url);a.download="skrivekunstakademiet-bevisoversikt.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 },"secondary"),link("Til porteføljen","#portefolje","button secondary"));return root;
}
