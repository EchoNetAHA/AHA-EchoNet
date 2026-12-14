// Set-valued report model; no probabilities or independence of errors are assumed.
// Every combination of marginally permitted reports is considered possible.
export function planImperfectObservations(worlds,methods,budgets,maxDepth=3){
  const keys=["cost","time","effort"], labels=["false","true","unavailable"];
  const valid=x=>typeof x==="string"&&x.length>0&&x.length<=60&&x.trim()===x;
  const quantity=x=>Number.isSafeInteger(x)&&x>=0&&x<=1_000_000_000;
  const vector=x=>x&&keys.every(k=>quantity(x[k]));
  const reportList=a=>Array.isArray(a)&&a.length>0&&a.every(v=>labels.includes(v))&&new Set(a).size===a.length;
  if(!vector(budgets)||!Array.isArray(worlds)||!worlds.length||worlds.length>1024||
    !Array.isArray(methods)||!methods.length||methods.length>8||
    methods.some(m=>!m||!valid(m.id)||!valid(m.node)||!vector(m)||!reportList(m.reports?.false)||!reportList(m.reports?.true))||
    new Set(methods.map(m=>m.id)).size!==methods.length||!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>4)return null;
  const ms=[...methods].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const cap=keys.map(k=>budgets[k]), limit=Math.min(maxDepth,ms.length), rows=[];
  for(const w of worlds){
    if(!w||!valid(w.model)||typeof w.counterfactual!=="boolean"||![-1,0,1].includes(w.delta)||
      !Array.isArray(w.measurements)||w.measurements.some(m=>!m||!valid(m.node)||typeof m.value!=="boolean")||
      new Set(w.measurements.map(m=>m.node)).size!==w.measurements.length)return null;
    const facts=new Map(w.measurements.map(m=>[m.node,m.value]));
    if(ms.some(m=>!facts.has(m.node)))return null;
    rows.push({...w,allowed:ms.map(m=>m.reports[String(facts.get(m.node))])});
  }
  const objectives={};
  for(const [name,field] of [["models","model"],["outcomes","counterfactual"],["deltas","delta"]]){
    const possibilities=items=>[...new Set(items.map(w=>w[field]))].sort((a,b)=>a<b?-1:a>b?1:0);
    function solve(bounds,depth,build=false){
      const memo=new Map();
      function visit(items,state,spent,left){
        const key=state.join("");
        if(memo.has(key))return memo.get(key);
        const remaining=possibilities(items);
        let best={kind:"stop",remaining,worldCount:items.length,worstRemaining:remaining.length};
        if(left&&remaining.length>1){
          for(let i=0;i<ms.length;i++){
            if(state[i]!==3)continue;
            const m=ms[i], nextSpent=keys.map((k,j)=>spent[j]+m[k]);
            if(nextSpent.some((v,j)=>v>bounds[j]))continue;
            const groups=labels.map((report,v)=>({report,v,items:items.filter(w=>w.allowed[i].includes(report))})).filter(g=>g.items.length);
            // A method with no possible exclusion cannot improve this rectangular model.
            if(groups.every(g=>g.items.length===items.length))continue;
            const branches=groups.map(g=>{const next=state.slice();next[i]=g.v;return {report:g.report,next:visit(g.items,next,nextSpent,left-1)};});
            const worst=Math.max(...branches.map(b=>b.next.worstRemaining));
            if(worst<best.worstRemaining){
              best={kind:"observe",method:m.id,node:m.node,remaining,worldCount:items.length,worstRemaining:worst,...(build?{branches}:{})};
            }
            if(best.worstRemaining===1)break;
          }
        }
        memo.set(key,best);return best;
      }
      return visit(rows,ms.map(()=>3),[0,0,0],depth);
    }
    const optimum=solve(cap,limit).worstRemaining, tight=cap.slice();
    for(let j=0;j<keys.length;j++){
      let lo=0,hi=tight[j];
      while(lo<hi){
        const mid=Math.floor((lo+hi)/2), trial=tight.slice();trial[j]=mid;
        if(solve(trial,limit).worstRemaining===optimum)hi=mid;else lo=mid+1;
      }
      tight[j]=lo;
    }
    let depth=0;
    while(depth<limit&&solve(tight,depth).worstRemaining!==optimum)depth++;
    const tree=solve(tight,depth,true);
    function usage(t){
      if(t.kind==="stop")return {minMeasurements:0,maxMeasurements:0,worstResources:Object.fromEntries(keys.map(k=>[k,0]))};
      const m=ms.find(x=>x.id===t.method), children=t.branches.map(b=>usage(b.next));
      return {minMeasurements:1+Math.min(...children.map(x=>x.minMeasurements)),maxMeasurements:1+Math.max(...children.map(x=>x.maxMeasurements)),
        worstResources:Object.fromEntries(keys.map(k=>[k,m[k]+Math.max(...children.map(x=>x.worstResources[k]))]))};
    }
    objectives[name]={initialPossibilities:tree.remaining.length,guaranteedReduction:tree.remaining.length-optimum,worstRemaining:optimum,...usage(tree),tree};
  }
  return {maxDepth:limit,budgets:Object.fromEntries(keys.map((k,i)=>[k,cap[i]])),reportModel:"rectangular-possibility-sets",priority:["worstRemaining","cost","time","effort","maxMeasurements"],objectives};
}
export function followImperfectObservationPlan(tree,history){
  if(!tree||!Array.isArray(history))return null;
  let current=tree;
  for(let i=0;i<history.length;i++){
    const h=history[i];
    if(!h||current.kind!=="observe"||h.method!==current.method||!Array.isArray(current.branches))
      return {status:"replan-required",reason:"unexpected-method-or-extra-observation",index:i};
    const b=current.branches.find(b=>b.report===h.report);
    if(!b)return {status:"replan-required",reason:"report-outside-model",index:i};
    current=b.next;
  }
  if(current.kind==="observe")return {status:"observe",method:current.method,node:current.node,remaining:current.remaining};
  if(current.kind==="stop")return {status:current.remaining.length===1?"resolved-within-model":"unresolved",remaining:current.remaining};
  return null;
}
