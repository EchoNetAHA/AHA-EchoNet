import {planImperfectObservations} from "./ahaImperfectResearchPlanning.js";

// Execute a bounded policy using injected acquisition and trusted verification adapters.
export async function executeResearchPolicy({claim,objective,tree,methods,budgets,acquire,verify}={}){
  const keys=["cost","time","effort"], labels=["false","true","unavailable"];
  const str=x=>typeof x==="string"&&x.trim().length>0&&x.length<=4000;
  const quantity=x=>Number.isSafeInteger(x)&&x>=0&&x<=1_000_000_000;
  const vector=x=>x&&keys.every(k=>quantity(x[k]));
  if(!str(claim)||!["models","outcomes","deltas"].includes(objective)||!tree||
    !Array.isArray(methods)||!methods.length||methods.length>8||methods.some(m=>!m||!str(m.id)||!str(m.node)||!vector(m))||
    new Set(methods.map(m=>m.id)).size!==methods.length||!vector(budgets)||typeof acquire!=="function"||typeof verify!=="function")return null;
  const caps=Object.fromEntries(keys.map(k=>[k,budgets[k]]));
  const catalog=new Map(methods.map(m=>[m.id,{id:m.id,node:m.node,...Object.fromEntries(keys.map(k=>[k,m[k]]))}]));
  const valueOk=v=>objective==="models"?str(v):objective==="outcomes"?typeof v==="boolean":[-1,0,1].includes(v);
  // Validate the entire policy before invoking any external adapter.
  function validate(t,used,spent,parent){
    if(!t||!Array.isArray(t.remaining)||!t.remaining.length||!t.remaining.every(valueOk)||new Set(t.remaining).size!==t.remaining.length||
      (parent&&t.remaining.some(v=>!parent.includes(v))))return false;
    if(t.kind==="stop")return true;
    if(t.kind!=="observe"||used.length>=4||used.includes(t.method)||!Array.isArray(t.branches)||!t.branches.length||t.branches.length>3||
      t.branches.some(b=>!b||!labels.includes(b.report))||new Set(t.branches.map(b=>b.report)).size!==t.branches.length)return false;
    const m=catalog.get(t.method);
    if(!m||m.node!==t.node)return false;
    const next=Object.fromEntries(keys.map(k=>[k,spent[k]+m[k]]));
    if(keys.some(k=>next[k]>caps[k]))return false;
    return t.branches.every(b=>validate(b.next,[...used,m.id],next,t.remaining));
  }
  const zero=Object.fromEntries(keys.map(k=>[k,0]));
  if(!validate(tree,[],zero,null))return null;
  // Snapshot policy; adapters cannot mutate future branches or budgets.
  const policy=JSON.parse(JSON.stringify(tree));
  const spent={...zero}, journal=[];
  let current=policy;
  function finish(status,reason){
    return {claim,objective,status,reason,remaining:[...current.remaining],spent:{...spent},
      remainingBudget:Object.fromEntries(keys.map(k=>[k,caps[k]-spent[k]])),
      journal:JSON.parse(JSON.stringify(journal)),publication:"review-required",accounting:"reserved-declared-resources"};
  }
  while(current.kind==="observe"){
    const m=catalog.get(current.method);
    for(const k of keys)spent[k]+=m[k]; // charge attempted work, even when it fails
    const entry={method:m.id,node:m.node,reserved:Object.fromEntries(keys.map(k=>[k,m[k]])),status:"attempted"};
    journal.push(entry);
    let result;
    try{result=await acquire({claim,objective,method:m.id,node:m.node,resourceLimit:{...entry.reserved}});}
    catch{entry.status="acquisition-error";return finish("blocked","acquisition-error");}
    if(!result||!labels.includes(result.report)||!str(result.evidenceRef)||!str(result.excerpt)){
      entry.status="invalid-report";return finish("blocked","missing-or-invalid-evidence");
    }
    const evidence={claim,objective,method:m.id,node:m.node,report:result.report,evidenceRef:result.evidenceRef,excerpt:result.excerpt};
    let decision;
    try{decision=await verify({...evidence});}
    catch{entry.status="verification-error";return finish("blocked","verification-error");}
    // Only explicit approval of the exact report by the trusted verifier.
    if(!decision||decision.accepted!==true||decision.report!==evidence.report||decision.evidenceRef!==evidence.evidenceRef){
      entry.status="unverified";return finish("blocked","evidence-not-verified");
    }
    Object.assign(entry,{report:evidence.report,evidenceRef:evidence.evidenceRef,excerpt:evidence.excerpt,status:"verified"});
    const next=current.branches.find(b=>b.report===evidence.report);
    if(!next){entry.status="outside-model";return finish("replan-required","verified-report-outside-model");}
    current=next.next;
  }
  return finish(current.remaining.length===1?"resolved-within-model":"unresolved",current.remaining.length===1?"one-remaining-possibility":"policy-stopped");
}
export async function runResearchSession({claim,objective,worlds,methods,budgets,maxDepth=3,acquire,verify}={}){
  const plan=planImperfectObservations(worlds,methods,budgets,maxDepth);
  if(!plan||!Object.hasOwn(plan.objectives,objective))return null;
  return executeResearchPolicy({claim,objective,tree:plan.objectives[objective].tree,methods,budgets,acquire,verify});
}
