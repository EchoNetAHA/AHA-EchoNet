// Read-only adapter of canonical V3 workflow decisions, not content or live QA.
export function adaptPlaceWorkflows(records,sourceRef){
 const id=x=>typeof x==="string"&&/^[a-z0-9_]{1,80}$/.test(x);
 const str=x=>typeof x==="string"&&x.trim().length>0;
 const object=x=>x&&typeof x==="object"&&!Array.isArray(x);
 const statuses=["PASS","BEGRUNNET_NA","BLOCKED"];
 if(!/^[a-f0-9]{40}$/.test(sourceRef)||!Array.isArray(records)||records.length>1000||new Set(records.map(x=>x?.place_id)).size!==records.length)return null;
 const items=[],notes=[],stats={places:records.length,complete:0,blocked:0,otherState:0,pass:0,notApplicable:0,blockedDecisions:0,blockerNotes:0,unknownChecks:0};
 const policyRef="History-Go:docs/PLACE_PRODUCTION_V3.md";
 for(const rec of records){
  if(rec?.schema!=="history_go_place_production_workflow_v3"||!id(rec.place_id)||rec.contracts?.place_production!=="v3"||
  !str(rec.state)||!object(rec.collections)||!object(rec.modules)||!object(rec.manual_reviews)||
  !Array.isArray(rec.blockers)||!rec.blockers.every(str))return null;
  const snapshotRef="History-Go@"+sourceRef+":data/places/workflow/"+rec.place_id+".json";
  if(snapshotRef.length>160)return null;
  const rows=[];
  const check=(area,key,state,reason)=>{
   const row={area,key,state,reason:reason??null};rows.push(row);
   const approved=state==="PASS"||state==="BEGRUNNET_NA";
   if(state==="PASS")stats.pass++;
   else if(state==="BEGRUNNET_NA")stats.notApplicable++;
   else if(state==="BLOCKED")stats.blockedDecisions++;
   else stats.unknownChecks++;
   items.push({claim:"place:"+rec.place_id+":"+area+":"+key,scope:"production-workflow",question:"Hva kreves for å avklare "+area+" / "+key+" for "+rec.place_id+"?",products:["History Go","AHA"],rules:[{id:"workflow-status",kind:"coverage",policyRef,required:["review-completed"],observed:state==="UNKNOWN"?null:{snapshotRef,present:approved?["review-completed"]:[],complete:true}}]});
  };
  for(const [area,entries] of [["collection",rec.collections],["module",rec.modules]]){
   for(const [key,v] of Object.entries(entries)){
    if(!id(key)||!v||!statuses.includes(v.status)||((v.status==="BLOCKED"||v.status==="BEGRUNNET_NA")&&!str(v.reason)))return null;
    check(area,key,v.status,v.reason);
   }
  }
  // Do not assume omitted module decisions are absent content; historical V3 records vary.
  for(const key of ["images","final_ui"]){
   const state=rec.manual_reviews[key]?.status;
   check("manual",key,state==="PASS"?"PASS":state==="BLOCKED"?"BLOCKED":"UNKNOWN",null);
  }
  check("gate","read_first",rec.read_first?.status==="PASS"?"PASS":rec.read_first?.status==="BLOCKED"?"BLOCKED":"UNKNOWN",null);
  check("gate","source_review",rec.source_review?.status==="complete"?"PASS":rec.source_review?.status==="blocked"?"BLOCKED":"UNKNOWN",null);
  // Aggregate blocker notes are annotations, not duplicate research tasks.
  stats.blockerNotes+=rec.blockers.length;
  if(rec.state==="complete")stats.complete++;
  else if(rec.state==="blocked")stats.blocked++;
  else stats.otherState++;
  notes.push({placeId:rec.place_id,recordedState:rec.state,blockers:[...rec.blockers],decisions:rows,
   stateConflict:rec.state==="complete"&&(rows.some(x=>x.state==="BLOCKED")||rec.blockers.length>0)});
 }
 const batches=[];for(let i=0;i<items.length;i+=1000)batches.push(items.slice(i,i+1000));
 return {sourceRef,stats,notes,batches,scope:"recorded-workflow-only"};
}
