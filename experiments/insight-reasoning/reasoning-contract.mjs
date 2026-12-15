// Isolated reasoning contract: construct explicit, inspectable conclusions
// from curated premises and source-bound arithmetic. No arbitrary prose is
// certified by a successful calculation or by the presence of two sources.
import {buildPremiseRegister,checkAttribution} from "./premise-register.mjs";
import {buildQuantityRegister,compareRegisteredLevels,changeBetweenRegisteredLevels} from "./quantity-register.mjs";

const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const verified=new Set(["premise_supported","calculated","comparison_holds","conjunction_supported"]);
const terminal=new Set(["interpretation","hypothesis"]);
const kinds=new Set(["premise","change","comparison","conjunction",...terminal]);
const fail=reason=>{throw Error(reason);};
const unique=xs=>[...new Set(xs)];
const idsValid=xs=>Array.isArray(xs)&&xs.length>0&&xs.length<=40&&xs.every(nonempty)&&unique(xs).length===xs.length;
function exactKeys(o,allowed){
 return o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).every(k=>allowed.includes(k))&&allowed.every(k=>Object.hasOwn(o,k));
}
function evidenceSources(evidence){
 return unique(evidence.map(e=>e.url).filter(nonempty));
}
function evidenceUnion(items){
 const result=[],seen=new Set();
 for(const item of items)for(const e of item.evidence??[]){
  const key=JSON.stringify([e.url,e.source_id,e.quote??e.quotes??[],e.number_token??null,e.token_offset??null]);
  if(!seen.has(key)){seen.add(key);result.push(e);}
 }
 return result;
}
function outcome(id,kind,status,details={},evidence=[]){
 return {id,kind,status,...details,evidence,source_urls:evidenceSources(evidence)};
}
const shape={
 premise:["id","kind","premise_id","source_ids","scope","strength"],
 change:["id","kind","current","previous","output_unit"],
 comparison:["id","kind","left","right","relation"],
 conjunction:["id","kind","depends_on"],
 interpretation:["id","kind","depends_on","claim","bridge","limitation","next_check"],
 hypothesis:["id","kind","depends_on","claim","bridge","limitation","next_check"]
};
export function evaluateReasoning({sources,premises=[],assessments=[],quantities=[],steps,conclusion_id}={}){
 if(!Array.isArray(steps)||!steps.length||steps.length>100||!nonempty(conclusion_id))fail("invalid_reasoning_plan");
 const pr=buildPremiseRegister({sources,premises,assessments});
 const qr=buildQuantityRegister({sources,records:quantities});
 const plan=new Map();
 for(const s of steps){
  if(!s||!nonempty(s.id)||s.id.length>80||plan.has(s.id)||!kinds.has(s.kind)||!exactKeys(s,shape[s.kind]))fail("invalid_reasoning_step");
  if(["conjunction",...terminal].includes(s.kind)&&!idsValid(s.depends_on))fail("invalid_dependencies");
  if(terminal.has(s.kind)&&!["claim","bridge","limitation","next_check"].every(k=>nonempty(s[k])&&s[k].length<=4000))fail("invalid_semantic_bridge");
  if(s.kind==="change"&&(!nonempty(s.current)||!nonempty(s.previous)||!nonempty(s.output_unit)||s.current===s.previous))fail("invalid_change_request");
  if(s.kind==="comparison"&&(!nonempty(s.left)||!nonempty(s.right)||s.left===s.right||!["eq","lt","lte","gt","gte"].includes(s.relation)))fail("invalid_comparison_request");
  plan.set(s.id,s);
 }
 if(!plan.has(conclusion_id))fail("unknown_conclusion");
 // Validate entire dependency graph before evaluation, including unused steps.
 const visiting=new Set(),visited=new Set();
 function visit(id,depth=0){
  if(!plan.has(id))fail("unknown_dependency");
  if(visiting.has(id))fail("cyclic_reasoning");
  if(depth>40)fail("reasoning_depth_budget");
  if(visited.has(id))return;
  visiting.add(id);
  for(const d of plan.get(id).depends_on??[])visit(d,depth+1);
  visiting.delete(id);visited.add(id);
 }
 for(const id of plan.keys())visit(id);
 const results=new Map();
 function run(id){
  if(results.has(id))return results.get(id);
  const s=plan.get(id);
  let r;
  if(s.kind==="premise"){
   const check=checkAttribution({register:pr,premise_id:s.premise_id,source_ids:s.source_ids,scope:s.scope,strength:s.strength});
   const evidence=(check.checks??[]).filter(x=>x.status==="supported").map(x=>x.evidence);
   const status=check.status==="supported"?"premise_supported":check.status==="unknown"?"unknown":"blocked";
   r=outcome(id,s.kind,status,{check,proposition:pr.premises[s.premise_id]?.statement??null,proof_scope:"curated_source_assessments"},evidence);
  }else if(s.kind==="change"||s.kind==="comparison"){
   const check=s.kind==="change"?changeBetweenRegisteredLevels({register:qr,current:s.current,previous:s.previous,output_unit:s.output_unit}):compareRegisteredLevels({register:qr,left:s.left,right:s.right,relation:s.relation});
   const status=check.status==="calculated"?"calculated":check.status==="holds"?"comparison_holds":check.status==="unknown"?"unknown":"blocked";
   // Only the structured operation and its computed outcome are verified.
   // Do not attach arbitrary natural-language claims to these nodes.
   r=outcome(id,s.kind,status,{operation:s,check,proof_scope:"arithmetic_given_curated_input_context"},check.evidence??[]);
  }else{
   const deps=s.depends_on.map(run),evidence=evidenceUnion(deps);
   if(deps.some(d=>!verified.has(d.status))){
    r=outcome(id,s.kind,deps.some(d=>d.status==="blocked")?"blocked":"unknown",{reason:"unresolved_dependency",depends_on:deps.map(d=>({id:d.id,status:d.status}))},evidence);
   }else if(s.kind==="conjunction"){
    r=outcome(id,s.kind,"conjunction_supported",{members:s.depends_on,proof_scope:"conjunction_only_no_new_entailment"},evidence);
   }else{
    r=outcome(id,s.kind,"needs_semantic_review",{claim:s.claim,bridge:s.bridge,limitation:s.limitation,next_check:s.next_check,depends_on:s.depends_on,proof_scope:"premises_only_conclusion_not_verified"},evidence);
   }
  }
  results.set(id,r);return r;
 }
 const conclusion=run(conclusion_id);
 // Evaluate all supplied nodes for diagnostic visibility. A disconnected node
 // cannot contribute evidence to the selected conclusion.
 for(const id of plan.keys())run(id);
 return {conclusion,steps:[...results.values()],cross_source_basis:conclusion.source_urls.length>1,
  conclusion_verified:conclusion.status==="calculated"||conclusion.status==="comparison_holds",
  novelty_status:"not_evaluated",independent_review_status:"not_evaluated"};
}
