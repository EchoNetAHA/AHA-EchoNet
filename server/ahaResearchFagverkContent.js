// Structural claim/source trace adapter; does not verify semantic support.
export function adaptFagverkClaimTrace({sourceRef,subject,chapter,modules,claimsRegistry,sourcesRegistry}={}){
 const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
 const str=x=>typeof x==="string"&&x.trim().length>0;
 const unique=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
 if(!/^[a-f0-9]{40}$/.test(sourceRef)||!["by","historie"].includes(subject)||
  chapter?.schema!=="history_go_fagverk_chapter_v1"||chapter.subject!==subject||!id(chapter.id)||
  !unique(chapter.moduleFiles)||!chapter.moduleFiles.length||chapter.moduleFiles.length>32||
  !chapter.moduleFiles.every(p=>p.startsWith("data/fagverk/"+subject+"/"+chapter.id+"/")&&p.endsWith(".json"))||
  !modules||typeof modules!=="object"||Array.isArray(modules)||Object.keys(modules).some(p=>!chapter.moduleFiles.includes(p)))return null;
 const city=subject==="by";
 if(city&&(chapter.claimTraceRequired!==true||claimsRegistry?.schema!=="history_go_fagverk_claim_registry_v1"||
   claimsRegistry.subject_id!==subject||claimsRegistry.chapter_id!==chapter.id))return null;
 if(!city&&(claimsRegistry?.subject_id!==subject||sourcesRegistry?.subject_id!==subject||
  claimsRegistry.registry_id!=="historie_claim_registry"&&typeof claimsRegistry.registry_id!=="string"||
  typeof sourcesRegistry.registry_id!=="string"))return null;
 const claims=claimsRegistry?.claims,sources=city?claimsRegistry.sources:sourcesRegistry?.sources;
 const claimId=x=>city?x?.id:x?.claim_id,sourceId=x=>city?x?.id:x?.source_id;
 if(!Array.isArray(claims)||!unique(claims.map(claimId))||!Array.isArray(sources)||!unique(sources.map(sourceId))||
   claims.some(c=>!unique(c.source_ids)))return null;
 const cm=new Map(claims.map(c=>[claimId(c),c])),sm=new Map(sources.map(s=>[sourceId(s),s]));
 const rules=[],issues=[],usedClaims=new Set(),usedSources=new Set();
 const stats={modulesExpected:chapter.moduleFiles.length,modulesInspected:0,paragraphs:0,paragraphsLinked:0,claimRefs:0,sourceRefs:0,keyPoints:0,keyPointsLinked:0};
 const policyRef="History-Go:docs/FACTUALITY_CONTRACT.md";
 function checkRows(section,field,traceField,prefix,path){
  if(!Array.isArray(section[field])||section[field].some(v=>!str(v)))return null;
  const n=section[field].length, links=section[traceField];
  if(n>128)return null;
  const isPara=field==="paragraphs";
  stats[isPara?"paragraphs":"keyPoints"]+=n;
  const required=Array.from({length:n},(_,i)=>prefix+"-"+(i+1)),present=[];
  for(let i=0;i<n;i++){
   const ids=Array.isArray(links)?links[i]:undefined;
   let reason=null;
   if(!unique(ids)||!ids.length)reason="missing-or-invalid-claim-links";
   else{
    for(const cid of ids){
     stats.claimRefs++;usedClaims.add(cid);
     const c=cm.get(cid);
     if(!c){reason??="unresolved-claim-id";continue;}
     if(city&&c.status!=="verified")reason??="claim-not-marked-verified";
     if(!c.source_ids.length)reason??="claim-has-no-source";
     for(const sid of c.source_ids){
      stats.sourceRefs++;usedSources.add(sid);
      if(!sm.has(sid))reason??="unresolved-source-id";
     }
    }
   }
   if(reason)issues.push({path,section:section.id,field,index:i+1,reason});
   else{present.push(required[i]);stats[isPara?"paragraphsLinked":"keyPointsLinked"]++;}
  }
  // Extra link rows are malformed even if every content row has a link.
  if(Array.isArray(links)&&links.length>n){required.push(prefix+"-trace-alignment");issues.push({path,section:section.id,field,reason:"extra-trace-rows"});}
  return {required,present};
 }
 for(let m=0;m<chapter.moduleFiles.length;m++){
  const path=chapter.moduleFiles[m],mod=modules[path],snap="History-Go@"+sourceRef+":"+path;
  if(snap.length>160)return null;
  if(mod==null){rules.push({id:"module-"+m,kind:"coverage",policyRef,required:["inspect-module"],observed:null});continue;}
  if(!Array.isArray(mod.sections)||!mod.sections.length||mod.sections.length>32||!unique(mod.sections.map(s=>s?.id)))return null;
  stats.modulesInspected++;
  for(let i=0;i<mod.sections.length;i++){
   const s=mod.sections[i],p=checkRows(s,"paragraphs","paragraphClaimIds","p",path);
   if(!p||!p.required.length)return null;
   rules.push({id:"m"+m+"-s"+i+"-paragraphs",kind:"coverage",policyRef,required:p.required,observed:{snapshotRef:snap,present:p.present,complete:true}});
   // Key-point trace is explicitly materialized in the city schema, not assumed for history.
   if(city){
    const k=checkRows(s,"keyPoints","keyPointClaimIds","k",path);
    if(!k)return null;
    if(k.required.length)rules.push({id:"m"+m+"-s"+i+"-keypoints",kind:"coverage",policyRef,required:k.required,observed:{snapshotRef:snap,present:k.present,complete:true}});
   }
  }
 }
 if(rules.length>64)return null;
 return {items:[{claim:"fagverk-trace:"+subject+":"+chapter.id,scope:"claim-source-links",question:"Har "+chapter.id+" fullstendige registrerte påstands- og kildekoblinger?",products:["AHA Fagverk","History Go"],rules}],
  stats:{...stats,distinctClaims:usedClaims.size,distinctSources:usedSources.size},issues,sourceRef,subject,chapterId:chapter.id,verification:"registered-links-only"};
}
