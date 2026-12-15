import test from "node:test";
import assert from "node:assert/strict";
import {reviewCausalGraph,reviewScopedCausalGraph,causalGraphCandidate} from "../server/ahaCausalGraphReview.js";
import {pairedSourceConflict} from "../server/ahaPairedSourceConflict.js";
const edges=pairs=>pairs.map(([from,to])=>({from,to}));
function exercise(check){
 const scenarios=[
  {p:[["X","M"],["M","Y"],["X","Y"]],z:[],direct:true,mediators:"M",shared:"",before:true,after:true,status:"backdoor_blocked"},
  {p:[["C","X"],["C","Y"],["X","Y"]],z:[],direct:true,mediators:"",shared:"C",before:false,after:false,status:"backdoor_open"},
  {p:[["C","X"],["C","Y"],["X","Y"]],z:["C"],direct:true,mediators:"",shared:"C",before:false,after:true,status:"backdoor_blocked"},
  {p:[["X","M"],["M","Y"]],z:["M"],direct:false,mediators:"M",shared:"",before:true,after:true,status:"descendant_not_allowed"},
  {p:[["C","X"],["C","K"],["D","K"],["D","Y"]],z:[],direct:false,mediators:"",shared:"",before:true,after:true,status:"backdoor_blocked"},
  {p:[["C","X"],["C","K"],["D","K"],["D","Y"]],z:["K"],direct:false,mediators:"",shared:"",before:true,after:false,status:"backdoor_open"},
  {p:[["C","X"],["C","K"],["D","K"],["D","Y"],["K","L"]],z:["L"],direct:false,mediators:"",shared:"",before:true,after:false,status:"backdoor_open"},
  {p:[["C","X"],["C","Y"],["X","M"],["M","Y"]],z:["C","M"],direct:false,mediators:"M",shared:"C",before:false,after:true,status:"descendant_not_allowed"}
 ];
 for(const v of scenarios)for(const pairs of [v.p,v.p.slice().reverse()]){
  const r=reviewCausalGraph(edges(pairs),"X","Y",v.z);
  check(r?.direct,v.direct,"direct");
  check(r?.mediators.join(","),v.mediators,"mediators");
  check(r?.sharedAncestors.join(","),v.shared,"shared");
  check(r?.unadjustedBlocked,v.before,"unadjusted");
  check(r?.adjustedBlocked,v.after,"adjusted");
  check(r?.adjustmentStatus,v.status,"status");
  check(r?.opensBackdoor,v.before&&!v.after,"opened");
 }
 // Independent active-path oracle for all DAGs on five nodes in a fixed
 // topological order, with every valid adjustment subset.
 const nodes=["A","B","X","C","Y"];
 const possible=[];for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++)possible.push([nodes[i],nodes[j]]);
 function oracle(p,z){
  const back=p.filter(([a])=>a!=="X");
  const directed=(a,b)=>back.some(([x,y])=>x===a&&y===b);
  const ancestors=new Set(z);
  let change=true;while(change){change=false;for(const [a,b] of back)if(ancestors.has(b)&&!ancestors.has(a)){ancestors.add(a);change=true;}}
  function activePath(path){
    for(let i=1;i<path.length-1;i++){
      const [a,b,c]=path.slice(i-1,i+2),collider=directed(a,b)&&directed(c,b);
      if(collider?!ancestors.has(b):z.includes(b))return false;
    }
    return true;
  }
  function dfs(path){
    const n=path.at(-1);if(n==="Y")return activePath(path);
    return nodes.some(x=>!path.includes(x)&&(directed(x,n)||directed(n,x))&&dfs([...path,x]));
  }
  return !dfs(["X"]);
 }
 for(let mask=1;mask<2**possible.length;mask++){
  const p=possible.filter((_,i)=>mask&(1<<i)),used=new Set(p.flat());
  if(!used.has("X")||!used.has("Y"))continue;
  const rest=nodes.filter(n=>n!=="X"&&n!=="Y"&&used.has(n));
  for(let j=0;j<2**rest.length;j++){
   const z=rest.filter((_,i)=>j&(1<<i)),r=reviewCausalGraph(edges(p),"X","Y",z);
   check(r?.adjustedBlocked,oracle(p,z),"active path oracle");
  }
 }
 const a="Årsaksmodell for sak SAK-2025-01. I modellen går en pil fra «C» til «X». I modellen går en pil fra «C» til «Y». I modellen går en pil fra «X» til «Y».";
 const b="Årsaksvurdering for sak SAK-2025-01. Vurder total sammenheng fra «X» til «Y». Foreslått kontrollvariabel er «C».";
 for(const [note,article] of [[a,b],[b,a]]){
  const r=reviewScopedCausalGraph({note,article});
  check(r?.adjustmentStatus,"backdoor_blocked","source integration");
  check(causalGraphCandidate({note,article})?.causal_status,"not_causal","causal restraint");
  for(const e of [...r.edges,r.question,...r.adjustmentEvidence].map(x=>x.evidence))check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"exact span");
 }
 for(const bad of [a+" I modellen går en pil fra «Y» til «X».",a+" I modellen går en pil fra «C» til «X».",a.replace("SAK-2025-01","SAK-2025-02"),a+" Modellen er trukket tilbake."])
  check(reviewScopedCausalGraph({note:bad,article:b}),null,"reject invalid model");
 for(const bad of [b.replace("«C»","«Z»"),b+" Foreslått kontrollvariabel er «C».",b.replace("«C»","«Y»")])check(reviewScopedCausalGraph({note:a,article:bad}),null,"reject invalid query");
}

test("explicit causal graph paths and backdoor separation match independent active-path oracle",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
test("causal graph review is wired into paired synthesis",()=>{const a="Årsaksmodell for sak SAK-2025-01. I modellen går en pil fra «X» til «Y».";const b="Årsaksvurdering for sak SAK-2025-01. Vurder total sammenheng fra «X» til «Y».";assert.deepEqual(pairedSourceConflict({note:a,article:b}),causalGraphCandidate({note:a,article:b}));});
