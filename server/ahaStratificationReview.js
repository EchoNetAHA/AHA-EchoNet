// Descriptive stratification review, not causal adjustment. An aggregate
// reversal is a property of the reported counts, not proof of confounding.
const label="«([\\p{L}\\p{N}][\\p{L}\\p{N} -]{0,59})»";
const header=new RegExp("^Gruppe "+label+" i undersøkelse ([A-ZÆØÅ][A-ZÆØÅ0-9-]{2,39})\\.$","u");
const outcome=new RegExp("^Utfallet er "+label+"\\.$","u");
const stratification=new RegExp("^Stratifisering etter "+label+"\\.$","u");
const partition=/^Strata er gjensidig utelukkende og dekker hele gruppen\.$/u;
const total=/^Samlet hadde ([0-9]{1,6}) av ([0-9]{1,6}) utfallet\.$/u;
const stratum=new RegExp("^I "+label+" hadde ([0-9]{1,6}) av ([0-9]{1,6}) utfallet\\.$","u");
function validCount(x,n){return Number.isSafeInteger(x)&&Number.isSafeInteger(n)&&n>0&&n<=999999&&x>=0&&x<=n;}
function readGroup(text,source){
  if(typeof text!=="string"||text.length>420||!text.trimEnd().endsWith("."))return null;
  const spans=[];let start=0;
  for(const m of text.matchAll(/\.(?=\s|$)/gu)){
    const end=m.index+1,raw=text.slice(start,end),quote=raw.trim();
    if(!quote)return null;
    const offset=start+raw.indexOf(quote);
    spans.push({source,quote,start:offset,end:offset+quote.length});start=end;
  }
  if(text.slice(start).trim()||spans.length<7||spans.length>11)return null;
  const [h,...body]=spans,m=header.exec(h.quote);
  if(!m)return null;
  const g={name:m[1],id:m[2],header:h,outcome:null,stratification:null,partition:null,total:null,strata:[]};
  for(const evidence of body){
    const q=evidence.quote;let match;
    if((match=outcome.exec(q))&&!g.outcome)g.outcome={value:match[1],evidence};
    else if((match=stratification.exec(q))&&!g.stratification)g.stratification={value:match[1],evidence};
    else if(partition.test(q)&&!g.partition)g.partition=evidence;
    else if((match=total.exec(q))&&!g.total)g.total={events:Number(match[1]),n:Number(match[2]),evidence};
    else if((match=stratum.exec(q)))g.strata.push({name:match[1],events:Number(match[2]),n:Number(match[3]),evidence});
    else return null;
  }
  if(!g.outcome||!g.stratification||!g.partition||!g.total)return null;
  return g;
}
export function compareStratifiedCounts(a,b){
  if(!a||!b||!Array.isArray(a.strata)||!Array.isArray(b.strata)||a.strata.length<2||a.strata.length>6||a.strata.length!==b.strata.length)return null;
  for(const group of [a,b]){
    if(!group.total||!validCount(group.total.events,group.total.n)||
      group.strata.some(s=>!s||typeof s.name!=="string"||!s.name.trim()||!validCount(s.events,s.n))||
      new Set(group.strata.map(s=>s.name)).size!==group.strata.length||
      group.strata.reduce((sum,s)=>sum+s.events,0)!==group.total.events||
      group.strata.reduce((sum,s)=>sum+s.n,0)!==group.total.n)return null;
  }
  const sign=(x,y)=>Math.sign(x.events*y.n-y.events*x.n);
  const rate=x=>x.events/x.n;
  const rows=[],byName=new Map(b.strata.map(x=>[x.name,x]));
  for(const x of [...a.strata].sort((x,y)=>x.name<y.name?-1:x.name>y.name?1:0)){
    const y=byName.get(x.name);if(!y)return null;
    rows.push({name:x.name,a:x,b:y,direction:sign(x,y),differencePoints:100*(rate(x)-rate(y)),
      weight:(x.n+y.n)/(a.total.n+b.total.n)});
  }
  const aggregateDirection=sign(a.total,b.total);
  const reversal=aggregateDirection!==0&&rows.every(r=>r.direction===-aggregateDirection);
  const compositionDiffers=rows.some(r=>r.a.n*b.total.n!==r.b.n*a.total.n);
  const standardizedPoints=rows.reduce((sum,r)=>sum+r.weight*r.differencePoints,0);
  return {rows,aggregateDirection,aggregatePoints:100*(rate(a.total)-rate(b.total)),
    reversal,compositionDiffers,standardizedPoints,
    classification:reversal?"strict_reversal":rows.every(r=>r.direction===0)?"no_within_stratum_difference":
      rows.every(r=>r.direction>=0)||rows.every(r=>r.direction<=0)?"consistent_or_tied":"mixed"};
}
export function reviewStratifiedGroups(pair){
  const docs=["note","article"].map(source=>readGroup(pair?.[source],source));
  if(docs.some(x=>!x))return null;
  const [a,b]=docs.sort((x,y)=>x.name<y.name?-1:x.name>y.name?1:0);
  if(a.name===b.name||a.id!==b.id||a.outcome.value!==b.outcome.value||a.stratification.value!==b.stratification.value)return null;
  const review=compareStratifiedCounts(a,b);
  return review?{...review,id:a.id,outcome:a.outcome.value,stratification:a.stratification.value,groups:[a,b]}:null;
}
export function stratificationCandidate(pair){
  const r=reviewStratifiedGroups(pair);if(!r)return null;
  const [a,b]=r.groups;
  const fmt=v=>Number(v.toFixed(2)).toString().replace(".",",");
  const signText=d=>d>0?"høyere":d<0?"lavere":"lik";
  const details=r.rows.map(x=>x.name+": "+fmt(100*x.a.events/x.a.n)+" % mot "+fmt(100*x.b.events/x.b.n)+" %").join("; ");
  const summary=r.reversal?"Samlet retning er motsatt av retningen i hvert stratum (Simpsons paradoks).":
    r.classification==="mixed"?"Retningen varierer mellom strata.":"Ingen streng retningsreversering i alle strata.";
  const insight="I undersøkelse "+r.id+" for «"+r.outcome+"» er andelen i «"+a.name+"» "+signText(r.aggregateDirection)+" enn i «"+b.name+"» samlet ("+fmt(100*a.total.events/a.total.n)+" % mot "+fmt(100*b.total.events/b.total.n)+" %). Etter «"+r.stratification+"»: "+details+". "+summary+" "+(r.compositionDiffers?"Gruppenes stratumvekter er ulike. ":"")+"Med felles, samlede stratumvekter er forskjellen "+fmt(r.standardizedPoints)+" prosentpoeng.";
  if(insight.length>600)return null;
  return {type:r.reversal?"tension":"pattern",confidence:"medium",causal_status:"not_causal",insight,
    abstraction:"Samlede andeler vektes av gruppenes sammensetning. En sammenligning innen strata og med felles vekter kan synliggjøre forskjeller som skjules av aggregering.",
    why_it_matters:"Undersøk seleksjon, målemetode og stratifiseringsvariabelens rolle før en årsaksforklaring vurderes. Standardisering her er deskriptiv, ikke en identifisert årsakseffekt.",
    uncertainty:"Strata og tall er rapportert, ikke uavhengig kontrollert. En reversering dokumenterer ikke at stratifiseringsvariabelen er en konfunderende årsak. Statistisk usikkerhet og øvrige skjevheter er ikke avklart.",
    evidence:[pair.note.trim(),pair.article.trim()].map(quote=>({quote,role:"supports"}))};
}
