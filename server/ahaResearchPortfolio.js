// Exact finite portfolio selection. Declared coverage is a planning assumption, not a research result.
export function planResearchPortfolio(queue,investigations,budgets,units){
 const keys=["cost","time","effort"],id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x,qty=(x,max=1e9)=>Number.isSafeInteger(x)&&x>=0&&x<=max,vector=x=>x&&keys.every(k=>qty(x[k])),unique=a=>Array.isArray(a)&&new Set(a).size===a.length,cmp=(a,b)=>a<b?-1:a>b?1:0;
 if(!queue||!Array.isArray(queue.assessed)||queue.assessed.length>20000||!unique(queue.assessed.map(x=>x?.id))||!Array.isArray(investigations)||investigations.length>16||!unique(investigations.map(x=>x?.id))||!vector(budgets)||!units||!keys.every(k=>id(units[k])))return null;
 const assessed=new Map(queue.assessed.map(c=>[c?.id,c])),allIds=new Set();
 if(queue.assessed.some(t=>!id(t?.id)||!t.assessment||!qty(t.assessment.consequence,4)||!qty(t.assessment.knowledgeValue,4)||!unique(t.products)||!t.products.every(id)))return null;
 for(const i of investigations){
  if(!i||!id(i.id)||!id(i.evidenceRef)||!id(i.reviewerRef)||!vector(i.resources)||!unique(i.covers)||!i.covers.length||i.covers.length>64||i.covers.some(g=>!id(g)||!assessed.has(g)))return null;
  for(const g of i.covers)allIds.add(g);
 }
 if(allIds.size>64)return null;
 const targets=[...allIds].sort(cmp).map(g=>assessed.get(g)),index=new Map(targets.map((t,i)=>[t.id,i]));
 const candidates=[...investigations].sort((a,b)=>cmp(a.id,b.id)).map(i=>({id:i.id,resources:keys.map(k=>i.resources[k]),mask:i.covers.reduce((m,g)=>m|(1n<<BigInt(index.get(g))),0n)}));
 const caps=keys.map(k=>budgets[k]);let best=null,feasible=0;const scores=new Map();
 function score(mask){
  if(scores.has(mask))return scores.get(mask);
  const severity=[0,0,0,0,0],products=new Set();let value=0;
  for(let i=0;i<targets.length;i++)if(mask&(1n<<BigInt(i))){const t=targets[i];severity[4-t.assessment.consequence]++;value+=t.assessment.knowledgeValue;for(const p of t.products)products.add(p);}
  const s=[...severity,value,products.size];scores.set(mask,s);return s;
 }
 function better(a,b){
  if(!b)return true;
  for(let i=0;i<a.score.length;i++)if(a.score[i]!==b.score[i])return a.score[i]>b.score[i];
  for(let i=0;i<3;i++)if(a.spent[i]!==b.spent[i])return a.spent[i]<b.spent[i];
  if(a.selected.length!==b.selected.length)return a.selected.length<b.selected.length;
  for(let i=0;i<a.selected.length;i++)if(a.selected[i]!==b.selected[i])return cmp(a.selected[i],b.selected[i])<0;
  return false;
 }
 function visit(i,mask,spent,selected){
  if(i===candidates.length){feasible++;const a={mask,spent,selected,score:score(mask)};if(better(a,best))best=a;return;}
  visit(i+1,mask,spent,selected);
  const c=candidates[i],next=spent.map((v,j)=>v+c.resources[j]);
  if(next.every((v,j)=>v<=caps[j]))visit(i+1,mask|c.mask,next,[...selected,c.id]);
 }
 visit(0,0n,[0,0,0],[]);
 const covered=targets.filter((_,i)=>best.mask&(1n<<BigInt(i))).map(t=>t.id),coveredSet=new Set(covered);
 const selected=investigations.filter(i=>best.selected.includes(i.id)).sort((a,b)=>cmp(a.id,b.id)).map(i=>({id:i.id,covers:[...i.covers].sort(cmp),resources:Object.fromEntries(keys.map(k=>[k,i.resources[k]])),evidenceRef:i.evidenceRef,reviewerRef:i.reviewerRef}));
 return {selected,coveredGapIds:covered,uncoveredCandidateGapIds:targets.map(t=>t.id).filter(g=>!coveredSet.has(g)),unofferedAssessedGapIds:queue.assessed.map(t=>t.id).filter(g=>!allIds.has(g)).sort(cmp),coverage:{byConsequence:Object.fromEntries([4,3,2,1,0].map((v,i)=>[v,best.score[i]])),knowledgeValue:best.score[5],distinctProductLabels:best.score[6]},spent:Object.fromEntries(keys.map((k,i)=>[k,best.spent[i]])),remaining:Object.fromEntries(keys.map((k,i)=>[k,caps[i]-best.spent[i]])),units:Object.fromEntries(keys.map(k=>[k,units[k]])),feasiblePortfolios:feasible,optimalWithinDeclaredCandidates:true,meaning:"planned-coverage-not-resolved-knowledge",publication:"review-required"};
}
