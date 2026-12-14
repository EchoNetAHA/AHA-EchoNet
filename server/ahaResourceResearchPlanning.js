// Exact finite minimax policy with explicit integer resource caps.
// Units must be consistent within each dimension; no probabilities or estimated costs.
// Guarantees apply only to enumerated worlds and perfect observations.
export function planResourceConstrainedObservations(worlds,candidates,budgets,maxDepth=3){
  const keys=["cost","time","effort"];
  const valid=x=>typeof x==="string"&&x.length>0&&x.length<=60&&x.trim()===x;
  const quantity=x=>Number.isSafeInteger(x)&&x>=0&&x<=1_000_000_000;
  const vector=x=>x&&typeof x==="object"&&keys.every(k=>quantity(x[k]));
  if(!vector(budgets)||!Array.isArray(worlds)||!worlds.length||worlds.length>1024||
    !Array.isArray(candidates)||!candidates.length||candidates.length>8||
    candidates.some(c=>!c||!valid(c.node)||!vector(c))||
    new Set(candidates.map(c=>c.node)).size!==candidates.length||
    !Number.isInteger(maxDepth)||maxDepth<1||maxDepth>4)return null;
  const cs=[...candidates].sort((a,b)=>a.node<b.node?-1:a.node>b.node?1:0).map(c=>({node:c.node,...Object.fromEntries(keys.map(k=>[k,c[k]]))}));
  const limit=Math.min(maxDepth,cs.length), caps=keys.map(k=>budgets[k]), rows=[];
  for(const w of worlds){
    if(!w||!valid(w.model)||typeof w.counterfactual!=="boolean"||![-1,0,1].includes(w.delta)||
      !Array.isArray(w.measurements)||w.measurements.some(m=>!m||!valid(m.node)||typeof m.value!=="boolean")||
      new Set(w.measurements.map(m=>m.node)).size!==w.measurements.length)return null;
    const facts=new Map(w.measurements.map(m=>[m.node,m.value]));
    if(cs.some(c=>!facts.has(c.node)))return null;
    rows.push({...w,bits:cs.map(c=>facts.get(c.node))});
  }
  const obj={};
  for(const [name,field] of [["models","model"],["outcomes","counterfactual"],["deltas","delta"]]){
    const distinct=items=>[...new Set(items.map(w=>w[field]))].sort((a,b)=>a<b?-1:a>b?1:0);
    function solve(bounds,depth,build=false){
      const memo=new Map();
      function visit(items,state,spent,left){
        const key=state.join("");
        if(memo.has(key))return memo.get(key);
        const remaining=distinct(items);
        let best={kind:"stop",remaining,worldCount:items.length,worstRemaining:remaining.length};
        if(left&&remaining.length>1){
          for(let i=0;i<cs.length;i++){
            if(state[i]!==2)continue;
            const cost=keys.map((k,j)=>spent[j]+cs[i][k]);
            if(cost.some((v,j)=>v>bounds[j]))continue;
            const parts=[items.filter(w=>!w.bits[i]),items.filter(w=>w.bits[i])];
            if(parts.some(p=>!p.length))continue;
            const children=parts.map((p,v)=>{const next=state.slice();next[i]=v;return visit(p,next,cost,left-1);});
            const worst=Math.max(...children.map(c=>c.worstRemaining));
            if(worst<best.worstRemaining){
              best={kind:"observe",node:cs[i].node,remaining,worldCount:items.length,worstRemaining:worst,
                ...(build?{branches:children.map((next,v)=>({value:Boolean(v),next}))}:{})};
            }
            if(best.worstRemaining===1)break;
          }
        }
        memo.set(key,best);return best;
      }
      return visit(rows,cs.map(()=>2),[0,0,0],depth);
    }
    const optimum=solve(caps,limit).worstRemaining;
    // Lexicographic root-level tightening avoids combining locally optimal
    // branches into a globally suboptimal resource policy.
    const tightened=caps.slice();
    for(let j=0;j<keys.length;j++){
      let lo=0,hi=tightened[j];
      while(lo<hi){
        const mid=Math.floor((lo+hi)/2), trial=tightened.slice();trial[j]=mid;
        if(solve(trial,limit).worstRemaining===optimum)hi=mid;else lo=mid+1;
      }
      tightened[j]=lo;
    }
    let depth=0;
    while(depth<limit&&solve(tightened,depth).worstRemaining!==optimum)depth++;
    const tree=solve(tightened,depth,true);
    function usage(t){
      if(t.kind==="stop")return {minMeasurements:0,maxMeasurements:0,worstResources:Object.fromEntries(keys.map(k=>[k,0]))};
      const c=cs.find(x=>x.node===t.node), children=t.branches.map(b=>usage(b.next));
      return {minMeasurements:1+Math.min(...children.map(x=>x.minMeasurements)),
        maxMeasurements:1+Math.max(...children.map(x=>x.maxMeasurements)),
        worstResources:Object.fromEntries(keys.map(k=>[k,c[k]+Math.max(...children.map(x=>x.worstResources[k]))]))};
    }
    const stats=usage(tree);
    obj[name]={initialPossibilities:tree.remaining.length,guaranteedReduction:tree.remaining.length-optimum,
      worstRemaining:optimum,...stats,tree};
  }
  return {maxDepth:limit,budgets:Object.fromEntries(keys.map((k,i)=>[k,caps[i]])),
    priority:["worstRemaining","cost","time","effort","maxMeasurements"],objectives:obj};
}
