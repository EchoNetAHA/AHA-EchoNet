import {runResearchSession} from "./ahaResearchExecution.js";
import {auditResearchMethodSources,auditResearchSources} from "./ahaResearchSourceLineage.js";
import {replayResearchKnowledge} from "./ahaResearchKnowledgeRevision.js";

function createResearchWorkflow({runResearchSession,auditResearchMethodSources,auditResearchSources,replayResearchKnowledge}){
 return async function runResearchWorkflow(input={}){
  const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
  const text=x=>typeof x==="string"&&x.trim().length>0&&x.length<=4000;
  const clone=x=>JSON.parse(JSON.stringify(x));
  const {acquire,verify,review}=input;
  if(typeof acquire!=="function"||typeof verify!=="function"||typeof review!=="function"||
    !id(input.claim)||!id(input.scope)||!id(input.eventId)||!text(input.question)||!text(input.statement)||
    !Array.isArray(input.dependsOn)||input.dependsOn.length>32||!input.dependsOn.every(id)||
    new Set(input.dependsOn).size!==input.dependsOn.length||
    !Array.isArray(input.events)||input.events.length>=2000||!Array.isArray(input.methods)||
    !Array.isArray(input.sourceRecords)||!Array.isArray(input.worlds)||!input.budgets)return null;
  let c;
  try{c=clone({claim:input.claim,scope:input.scope,eventId:input.eventId,question:input.question,
    statement:input.statement,expected:input.expected,dependsOn:input.dependsOn,events:input.events,
    subscriptions:input.subscriptions??[],methods:input.methods,sourceRecords:input.sourceRecords,
    worlds:input.worlds,budgets:input.budgets,objective:input.objective,maxDepth:input.maxDepth??3});}catch{return null;}
  const previous=replayResearchKnowledge(c.events,c.subscriptions);
  if(!previous)return null;
  const head=previous.heads.find(x=>x.claim===c.claim);
  if(c.expected!==(head?.version??null)||(head&&head.scope!==c.scope)||c.events.some(e=>e.id===c.eventId))return null;
  const eventBase={id:c.eventId,claim:c.claim,scope:c.scope,action:head?"revise":"register",expected:c.expected,
    statement:c.statement,dependsOn:c.dependsOn};
  // Validate dependency closure and scope before acquiring any evidence.
  if(!replayResearchKnowledge([...c.events,{...eventBase,evidenceRef:"preflight",reviewRef:"preflight",reason:"preflight"}],c.subscriptions))return null;
  const plannedAudit=auditResearchMethodSources(c.claim,c.sourceRecords,c.methods);
  if(!plannedAudit)return null;
  const byId=new Map(c.sourceRecords.map(x=>[x.id,x]));
  const allowed=new Map(c.methods.map(m=>[m.id,m.sourceIds.map(s=>byId.get(s))]));
  const used=new Map();
  const outcome=await runResearchSession({claim:c.claim,objective:c.objective,worlds:c.worlds,methods:c.methods,budgets:c.budgets,maxDepth:c.maxDepth,
    acquire:request=>acquire({...request,question:c.question,scope:c.scope,sourceIds:allowed.get(request.method).map(s=>s.id)}),
    verify:async evidence=>{
      const matches=allowed.get(evidence.method)?.filter(s=>s.evidence===evidence.evidenceRef)??[];
      if(matches.length!==1)return {accepted:false};
      const source=matches[0];
      const decision=await verify({...evidence,scope:c.scope,question:c.question,sourceId:source.id});
      if(decision?.accepted===true&&decision.report===evidence.report&&decision.evidenceRef===evidence.evidenceRef&&decision.sourceId===source.id){
        used.set(evidence.method,source.id);return {accepted:true,report:evidence.report,evidenceRef:evidence.evidenceRef};
      }
      return {accepted:false};
    }});
  if(!outcome)return null;
  const stop=(status,reason,extra={})=>({status,reason,session:outcome,publication:"review-required",...extra});
  if(outcome.status!=="resolved-within-model")return stop(outcome.status,outcome.reason);
  const observations=outcome.journal.filter(j=>j.status==="verified");
  if(!observations.length||observations.length!==outcome.journal.length||observations.some(j=>!used.has(j.method)))
    return stop("blocked","no-verified-observation");
  const observedSourceIds=[...new Set(observations.map(j=>used.get(j.method)))];
  const observedAudit=auditResearchSources(c.claim,c.sourceRecords,observedSourceIds);
  if(!observedAudit)return stop("blocked","source-audit-failed");
  // Only observed sources count in the final review. An incomplete provenance
  // is a research gap, not a license to treat a source as independent.
  if(observedAudit.sources.some(s=>!s.lineageComplete))return stop("blocked","source-lineage-incomplete",{sourceAudit:observedAudit});
  const packet={candidate:eventBase,question:c.question,objective:c.objective,modelResult:outcome.remaining,
    modelLimit:"conditional-on-enumerated-worlds-and-report-sets",sourceAudit:observedAudit,
    observations:observations.map(j=>({...j,sourceId:used.get(j.method)})),spent:outcome.spent,
    statisticalIndependence:"not-established"};
  const reviewPacket=JSON.stringify(packet);
  let decision;
  try{decision=await review(clone(packet));}catch{return stop("blocked","review-error",{sourceAudit:observedAudit});}
  if(decision?.accepted!==true||decision.reviewPacket!==reviewPacket||!id(decision.reviewRef)||!text(decision.reason))
    return stop("review-required","review-not-approved",{sourceAudit:observedAudit,packet});
  const event={...eventBase,evidenceRef:JSON.stringify(observations.map(j=>({sourceId:used.get(j.method),ref:j.evidenceRef}))),
    reviewRef:decision.reviewRef,reason:decision.reason};
  const nextEvents=[...c.events,event],projection=replayResearchKnowledge(nextEvents,c.subscriptions);
  if(!projection)return stop("blocked","revision-rejected");
  return stop("proposed-revision","reviewed-candidate",{sourceAudit:observedAudit,packet,event,
    expectedLedgerEventIds:c.events.map(e=>e.id),nextEvents,projection});
 };
}
export const runResearchWorkflow=createResearchWorkflow({runResearchSession,auditResearchMethodSources,auditResearchSources,replayResearchKnowledge});
