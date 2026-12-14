// Field-specific evidence inventories, no semantic source verification.
export function adaptLexiconResearch({sourceRef,language,cliches,includeOptional=false}={}){
 const str=x=>typeof x==="string"&&x.trim().length>0;
 const uniq=a=>Array.isArray(a)&&new Set(a).size===a.length;
 const verified=(s,field)=>s?.verification==="verified"&&typeof s.url==="string"&&s.url.startsWith("https://")&&(!field||typeof s.supports==="string"&&s.supports.split(",").map(x=>x.trim()).includes(field));
 if(!/^[a-f0-9]{40}$/.test(sourceRef)||typeof includeOptional!=="boolean"||language?.schema_version!==1||cliches?.schema_version!==1||
 !Array.isArray(language.entries)||!Array.isArray(cliches.entries)||language.entries.length+cliches.entries.length>20000||
 !uniq(language.entries.map(e=>e?.id))||!uniq(cliches.entries.map(e=>e?.id))||
 language.entries.some(e=>!/^sp-\d{5}$/.test(e.id)||!str(e.headword)||!["kandidat","kildekontrollert"].includes(e.status)||!Array.isArray(e.sources)||!uniq(e.related_cliche_ids)||e.related_cliche_ids.some(x=>!/^kl-\d{5}$/.test(x))||(e.lexical&& !Array.isArray(e.lexical.etymology_sources)))||
 cliches.entries.some(e=>!/^kl-\d{5}$/.test(e.id)||!str(e.expression)||!Array.isArray(e.sources)||!["utkast","kildekontrollert","faglig gjennomgått"].includes(e.status)))return null;
 const ids=new Set(cliches.entries.map(e=>e.id)),items=[],notes=[];
 const stats={language:{entries:language.entries.length,checkedStatus:0,meaningEvidence:0,etymologyText:0,etymologyEvidence:0,linkedEntries:0,danglingLinks:0},cliches:{entries:cliches.entries.length,anyVerified:0,meaningEvidence:0,usageEvidence:0,originText:0,originEvidence:0,drafts:0}};
 const snap=(p)=>"AHA@"+sourceRef+":knowledge/"+p;
 const policy=(p)=>"AHA:knowledge/"+p+"/README.md";
 const coverage=(id,required,present,p)=>({id,kind:"coverage",policyRef:policy(p.split("/")[0]),required,observed:{snapshotRef:snap(p),present,complete:true}});
 const sp="sprakbibliotek/intake.nb.json",kl="klisjebibliotek/nb.json";
 for(const e of language.entries){
  const checked=e.status==="kildekontrollert",meaning=str(e.meaning)&&e.sources.some(s=>verified(s,"meaning"));
  const etym=str(e.lexical?.etymology),etymEvidence=etym&&e.lexical.etymology_sources.some(s=>verified(s,"etymology"));
  const validLinks=e.related_cliche_ids.filter(x=>ids.has(x));
  const s=stats.language;s.checkedStatus+=Number(checked);s.meaningEvidence+=Number(meaning);s.etymologyText+=Number(etym);s.etymologyEvidence+=Number(etymEvidence);s.linkedEntries+=Number(e.related_cliche_ids.length>0);s.danglingLinks+=e.related_cliche_ids.length-validLinks.length;
  const rules=[coverage("meaning-documentation",["meaning-evidence"],meaning?["meaning-evidence"]:[],sp)];
  if(e.related_cliche_ids.length)rules.push(coverage("cliche-links",e.related_cliche_ids,validLinks,sp));
  if(etym||includeOptional)rules.push(coverage("etymology-documentation",["etymology-evidence"],etymEvidence?["etymology-evidence"]:[],sp));
  if(checked!==meaning)notes.push({id:e.id,kind:"meaning-status-evidence-mismatch"});
  if(!meaning||validLinks.length!==e.related_cliche_ids.length||((etym||includeOptional)&&!etymEvidence))items.push({claim:"lexicon:"+e.id,scope:"lexical-documentation",question:"Hvilken dokumentasjon mangler for "+e.headword.slice(0,300)+"?",products:["Språkbiblioteket","AHA"],rules});
 }
 for(const e of cliches.entries){
  const any=e.sources.some(s=>verified(s)),meaning=e.sources.some(s=>verified(s,"meaning")),usage=e.sources.some(s=>verified(s,"usage")),origin=str(e.origin),originEvidence=origin&&e.sources.some(s=>verified(s,"origin"));
  const s=stats.cliches;s.anyVerified+=Number(any);s.meaningEvidence+=Number(meaning);s.usageEvidence+=Number(usage);s.originText+=Number(origin);s.originEvidence+=Number(originEvidence);s.drafts+=Number(e.status==="utkast");
  // Usage, meaning and origin are independent documentation targets. Missing optional history is not proof of a false expression.
  const rules=[coverage("registered-language-evidence",["meaning-or-usage"],meaning||usage?["meaning-or-usage"]:[],kl)];
  if(origin||includeOptional)rules.push(coverage("origin-documentation",["origin-evidence"],originEvidence?["origin-evidence"]:[],kl));
  if(!meaning||!usage)notes.push({id:e.id,kind:"separate-evidence-coverage",meaning,usage});
  if(e.status==="utkast")rules.push({id:"editorial-review",kind:"insight-review",policyRef:policy("klisjebibliotek"),observed:{snapshotRef:snap(kl),state:"pending"}});
  if(!meaning&&!usage||((origin||includeOptional)&&!originEvidence)||e.status==="utkast")items.push({claim:"lexicon:"+e.id,scope:"expression-documentation",question:"Hvilket kildebelegg og hvilken vurdering trenger "+e.expression.slice(0,300)+"?",products:["Klisjébiblioteket","AHA"],rules});
 }
 // Detector accepts at most 1000 items per invocation; do not truncate.
 const batches=[];for(let i=0;i<items.length;i+=1000)batches.push(items.slice(i,i+1000));
 return {stats,notes,batches,candidateCount:items.length,sourceRef,includeOptional,verification:"registered-metadata-only"};
}
