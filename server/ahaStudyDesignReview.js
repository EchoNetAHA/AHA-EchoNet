// Explicit study-design review. Report descriptive rates separately from
// the design's ability to support a causal interpretation. Neither the
// stated design nor the observed difference establishes statistical certainty.
const id="([A-ZÆØÅ][A-ZÆØÅ0-9-]{2,39})";
const label="«([\\p{L}\\p{N}][\\p{L}\\p{N} -]{0,59})»";
const methodHeader=new RegExp("^Metode for undersøkelse "+id+"\\.$","u");
const resultHeader=new RegExp("^Resultater fra undersøkelse "+id+"\\.$","u");
const designForm=/^Undersøkelsen er en (observasjonsstudie|ikke-randomisert intervensjonsstudie|randomisert kontrollert studie)\.$/u;
const populationForm=new RegExp("^Deltakergruppen er "+label+"\\.$","u");
const groupForm=new RegExp("^Gruppe "+label+" består av ([0-9]{1,7}) deltakere\\.$","u");
const resultForm=new RegExp("^I gruppe "+label+" hadde ([0-9]{1,7}) av ([0-9]{1,7}) deltakere utfallet "+label+"\\.$","u");
const independentForm=/^Analysen (?:forutsetter|antar) uavhengige binomiske grupper\.$/u;
const thresholdForm=/^Forhåndsdefinert praktisk terskel er ([0-9]{1,3}(?:,[0-9]{1,2})?) prosentpoeng\.$/u;
// Wilson score limits and Newcombe hybrid score difference interval.
// Nominal 95%, independent binomial proportions, unadjusted.
const z95=1.959963984540054;
function validCount(x,n){
  return Number.isSafeInteger(x)&&Number.isSafeInteger(n)&&n>0&&n<=9999999&&x>=0&&x<=n;
}
export function wilson95(x,n){
  if(!validCount(x,n))return null;
  const p=x/n,z2=z95*z95,den=1+z2/n;
  const center=(p+z2/(2*n))/den;
  const half=z95*Math.sqrt(p*(1-p)/n+z2/(4*n*n))/den;
  return [x===0?0:Math.max(0,center-half),x===n?1:Math.min(1,center+half)];
}
export function differenceInterval95(x,n,y,m){
  const a=wilson95(x,n),b=wilson95(y,m);
  if(!a||!b)return null;
  const p=x/n,q=y/m,d=p-q;
  return {estimate:100*d,lower:100*Math.max(-1,d-Math.hypot(p-a[0],b[1]-q)),
    upper:100*Math.min(1,d+Math.hypot(a[1]-p,q-b[0])),level:0.95,method:"newcombe_wilson_unadjusted"};
}
export function assessDifferenceInterval(interval,threshold=null){
  if(!interval||![interval.lower,interval.upper,interval.estimate].every(Number.isFinite)||
    interval.lower< -100||interval.upper>100||interval.lower>interval.estimate||interval.estimate>interval.upper||
    (threshold!==null&&(!Number.isFinite(threshold)||threshold<=0||threshold>100)))return null;
  return {excludesZero:interval.lower>0||interval.upper<0,
    practical:threshold===null?"threshold_unspecified":
      interval.lower>threshold||interval.upper< -threshold?"beyond_threshold":
      interval.lower> -threshold&&interval.upper<threshold?"within_threshold":"threshold_unresolved",threshold};
}
const allocationForm=/^Deltakerne ble tilfeldig fordelt mellom gruppene\.$/u;
const completeForm=/^Alle fordelte deltakere inngår i analysen i sin opprinnelige gruppe\.$/u;
const observedForm=/^Gruppene ble observert uten tildeling av tiltak\.$/u;
const assignedForm=/^Tiltaket ble tildelt uten tilfeldig fordeling\.$/u;
function spans(text,source){
  if(typeof text!=="string"||text.length>420||!text.trimEnd().endsWith("."))return null;
  const out=[];let start=0;
  for(const m of text.matchAll(/\.(?=\s|$)/gu)){
    const end=m.index+1,raw=text.slice(start,end),quote=raw.trim();
    if(!quote)return null;
    const offset=start+raw.indexOf(quote);
    out.push({source,quote,start:offset,end:offset+quote.length});start=end;
  }
  return text.slice(start).trim()||out.length<2||out.length>9?null:out;
}
function readStudy(text,source){
  const list=spans(text,source);if(!list)return null;
  const [header,...body]=list;
  const method=methodHeader.exec(header.quote),result=resultHeader.exec(header.quote);
  if(!method&&!result)return null;
  const doc={role:method?"method":"result",id:(method??result)[1],header,groups:[],outcomes:[],design:null,population:null,allocation:null,complete:null,independent:null,threshold:null};
  for(const evidence of body){
    const q=evidence.quote;let m;
    if(method){
      if((m=designForm.exec(q))&&!doc.design)doc.design={value:m[1],evidence};
      else if((m=populationForm.exec(q))&&!doc.population)doc.population={value:m[1],evidence};
      else if((m=groupForm.exec(q)))doc.groups.push({name:m[1],n:Number(m[2]),evidence});
      else if(allocationForm.test(q)&&!doc.allocation)doc.allocation={value:"random",evidence};
      else if(observedForm.test(q)&&!doc.allocation)doc.allocation={value:"observed",evidence};
      else if(assignedForm.test(q)&&!doc.allocation)doc.allocation={value:"nonrandom",evidence};
      else if(completeForm.test(q)&&!doc.complete)doc.complete={value:true,evidence};
      else if(independentForm.test(q)&&!doc.independent)doc.independent={value:true,evidence};
      else if((m=thresholdForm.exec(q))&&!doc.threshold){
        const value=Number(m[1].replace(",","."));
        if(value<=0||value>100)return null;
        doc.threshold={value,evidence};
      }
      else return null;
    }else{
      m=resultForm.exec(q);if(!m)return null;
      doc.outcomes.push({name:m[1],events:Number(m[2]),n:Number(m[3]),outcome:m[4],evidence});
    }
  }
  return doc;
}
export function reviewStudyDesign(pair){
  const docs=["note","article"].map(source=>readStudy(pair?.[source],source));
  if(docs.some(x=>!x)||docs[0].id!==docs[1].id||docs[0].role===docs[1].role)return null;
  const method=docs.find(x=>x.role==="method"),result=docs.find(x=>x.role==="result");
  if(!method.design||!method.population||method.groups.length!==2||result.outcomes.length!==2)return null;
  const design=method.design.value;
  const expected={"observasjonsstudie":"observed","ikke-randomisert intervensjonsstudie":"nonrandom","randomisert kontrollert studie":"random"}[design];
  if(method.allocation?.value!==expected || (method.complete&&expected!=="random"))return null;
  const groups=new Map(method.groups.map(g=>[g.name,g]));
  if(groups.size!==2||new Set(result.outcomes.map(g=>g.name)).size!==2||result.outcomes[0].outcome!==result.outcomes[1].outcome)return null;
  const rows=[];
  for(const g of result.outcomes){
    const m=groups.get(g.name);
    if(!m||!m.n||!g.n||g.n>m.n||g.events>g.n)return null;
    if(method.complete&&g.n!==m.n)return null;
    rows.push({...g,enrolled:m.n,rate:g.events/g.n,groupEvidence:m.evidence});
  }
  rows.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  const [a,b]=rows;
  const complete=rows.every(x=>x.n===x.enrolled);
  const interpretation=expected==="random"&&method.complete&&complete?"randomized_comparison":"descriptive_only";
  // Do not infer sampling independence from study design. Require explicit
  // assumptions and complete denominators; never infer an exact p-value.
  const interval=method.independent&&complete?differenceInterval95(a.events,a.n,b.events,b.n):null;
  const statistical=interval?{interval,...assessDifferenceInterval(interval,method.threshold?.value??null)}:null;
  return {id:method.id,design,population:method.population.value,outcome:a.outcome,rows,statistical,
    practicalThreshold:method.threshold?.value??null,
    differencePoints:100*(a.rate-b.rate),complete,interpretation,
    limitations:[...(interpretation==="descriptive_only"?["causal_effect_not_established"]:["randomization_reported_not_verified"]),
      ...(!complete?["incomplete_followup"]:[]),"statistical_uncertainty_unreported",...(statistical?["binomial_assumptions_reported_not_verified","interval_unadjusted"]:[]),"external_validity_unestablished"],
    evidence:{method:method.header,result:result.header,design:method.design.evidence,population:method.population.evidence,allocation:method.allocation.evidence,complete:method.complete?.evidence??null,independent:method.independent?.evidence??null,threshold:method.threshold?.evidence??null}};
}
export function studyDesignCandidate(pair){
  const r=reviewStudyDesign(pair);if(!r)return null;
  const quotes=[pair.note.trim(),pair.article.trim()];
  const [a,b]=r.rows;
  const fmt=x=>Number(x.toFixed(2)).toString().replace(".",",");
  const comparison="For «"+r.outcome+"» er andelene "+fmt(a.rate*100)+" % i «"+a.name+"» og "+fmt(b.rate*100)+" % i «"+b.name+"». ";
  const difference="Forskjellen er "+fmt(Math.abs(r.differencePoints))+" prosentpoeng.";
  const conclusion=r.interpretation==="randomized_comparison"
    ?" Den oppgitte randomiseringen og analysen i opprinnelig gruppe gir et grunnlag for effektvurdering, men forskjellens statistiske usikkerhet er ikke oppgitt."
    :" Forskjellen er deskriptiv; den fastslår ikke en effekt av tiltak eller eksponering.";
  const st=r.statistical;
  // Round interval bounds outward. Classification uses unrounded bounds.
  const intervalText=st?" Beregnet nominelt 95 % intervall for "+a.name+" minus "+b.name+": "+
    fmt(Math.floor(st.interval.lower*100)/100)+" til "+fmt(Math.ceil(st.interval.upper*100)/100)+" prosentpoeng. "+
    (st.excludesZero?"Null ligger utenfor det uavrundede intervallet.":"Null ligger i intervallet."):"";
  const practicalText=st&&st.threshold!==null?" Mot den oppgitte terskelen på "+fmt(st.threshold)+" prosentpoeng er intervallet "+
    (st.practical==="beyond_threshold"?"helt utenfor terskelområdet.":st.practical==="within_threshold"?"helt innenfor terskelområdet.":"ikke entydig avgrenset til én side av terskelen."):"";
  const insight="Undersøkelse "+r.id+" er oppgitt som "+r.design+" blant «"+r.population+"». "+comparison+difference+conclusion+intervalText+practicalText;
  if(insight.length>600)return null;
  return {type:"pattern",confidence:"medium",causal_status:"not_causal",insight,
    abstraction:r.interpretation==="randomized_comparison"?"En rapportert randomisert sammenligning er et annet grunnlag for effektvurdering enn en observert gruppeforskjell. Gjennomføring og statistisk usikkerhet må fortsatt undersøkes.":"En forskjell mellom grupper er en deskriptiv sammenligning, ikke i seg selv en identifisert årsakseffekt.",
    why_it_matters:st?"Vurder praktisk betydning, multiple sammenligninger, gjennomføring og overførbarhet. Et intervall som omfatter null dokumenterer ikke fravær av forskjell.":r.complete?"Undersøk usikkerhetsintervall, gjennomføring, målemetode og overførbarhet før resultatet generaliseres.":"Undersøk frafall, gruppeforskjeller og statistisk usikkerhet før resultatet tolkes eller generaliseres.",
    uncertainty:st?"Intervallet er beregnet med Newcombe-Wilson under den oppgitte binomiske modellen, uten korreksjon for multiple sammenligninger. Antakelsene er ikke verifisert; intervallet avklarer ikke systematiske skjevheter eller overførbarhet.":"Metoden er rapportert, ikke uavhengig verifisert. Utdragene gir ikke et usikkerhetsintervall eller grunnlag for generalisering utover deltakergruppen.",
    evidence:quotes.map(quote=>({quote,role:"supports"}))};
}
