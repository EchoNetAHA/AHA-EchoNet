// Read-only bridge of explicitly public editorial QA; no access to private insight stores.
export function adaptInsightReviewBridge(policy,bridge,sourceRef){
 const id=x=>typeof x==="string"&&x.length>0&&x.length<=150&&x.trim()===x;
 const str=x=>typeof x==="string"&&x.trim().length>0&&x.length<=4000;
 const hex=(x,n)=>typeof x==="string"&&x.length===n&&/^[a-f0-9]+$/.test(x);
 const unique=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
 const keys=(o,k)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).every(x=>k.includes(x))&&k.every(x=>Object.hasOwn(o,x));
 const kinds=["origin-independence-unestablished","proposal-not-validated"];
 const ref=x=>keys(x,["path","commit","blob"])&&typeof x.path==="string"&&/^data\/kunnskapsgenerator\/[a-z0-9.-]+\.json$/.test(x.path)&&hex(x.commit,40)&&hex(x.blob,40);
 if(!hex(sourceRef,40)||!keys(policy,["version","mode","pilotId","scope","allowedGapKinds","contractSources","inputs","writeEnabled"])||
 policy.version!==9||policy.mode!=="editorial-qa-only"||policy.scope!=="public-editorial"||policy.writeEnabled!==false||
 policy.pilotId!=="kg-pilot:source-provenance-v1"||!unique(policy.allowedGapKinds)||policy.allowedGapKinds.length!==2||!kinds.every(k=>policy.allowedGapKinds.includes(k))||
 !Array.isArray(policy.inputs)||policy.inputs.length!==3||!policy.inputs.every(ref)||new Set(policy.inputs.map(x=>x.path)).size!==3||
 !keys(bridge,["version","mode","pilotId","gapOrigin","gaps","qaReferences","approvedInsights","productionJobs","writeEnabled"])||
 bridge.version!==9||bridge.mode!==policy.mode||bridge.pilotId!==policy.pilotId||bridge.gapOrigin!=="generator-quality-report-not-live-insight"||
 bridge.approvedInsights!==0||bridge.productionJobs!==0||bridge.writeEnabled!==false||
 !Array.isArray(bridge.gaps)||bridge.gaps.length>100||!unique(bridge.gaps.map(g=>g?.id))||
 !Array.isArray(bridge.qaReferences)||bridge.qaReferences.length>100||!unique(bridge.qaReferences.map(q=>q?.id)))return null;
 const signature=x=>JSON.stringify([x.path,x.commit,x.blob]);
 const inputRefs=new Set(policy.inputs.map(signature));
 const qa=bridge.qaReferences;
 if(qa.some(q=>!keys(q,["id","claimId","statement","limitation","classification","sourceRefs","expectedGuard","status","runtimeAllowed","trainingAllowed"])||
 !id(q.claimId)||!str(q.statement)||!str(q.limitation)||!str(q.expectedGuard)||!["source-supported-description","proposed-application"].includes(q.classification)||
 q.status!=="unreviewed-qa-reference"||q.runtimeAllowed!==false||q.trainingAllowed!==false||
 !Array.isArray(q.sourceRefs)||!q.sourceRefs.length||q.sourceRefs.some(s=>!keys(s,["id","url","locator"])||!id(s.id)||typeof s.url!=="string"||!s.url.startsWith("https://")||!str(s.locator))||!unique(q.sourceRefs.map(s=>s.id))))return null;
 const claims=new Map(qa.map(q=>[q.claimId,q]));
 if(claims.size!==qa.length)return null;
 const items=[],notes=[],seen=new Set(),snapshotRef="AHA@"+sourceRef+":data/kunnskapsgenerator/insight-bridge.v9.json";
 for(const g of bridge.gaps){
  if(!keys(g,["id","claimId","kind","question","status","sourceIds","evidence","productionAllowed"])||!claims.has(g.claimId)||
   !kinds.includes(g.kind)||!str(g.question)||g.status!=="proposed-review"||g.productionAllowed!==false||
   !unique(g.sourceIds)||!g.sourceIds.length||g.sourceIds.some(s=>!claims.get(g.claimId).sourceRefs.some(q=>q.id===s))||
   !Array.isArray(g.evidence)||g.evidence.length!==inputRefs.size||!g.evidence.every(x=>ref(x)&&inputRefs.has(signature(x)))||
   new Set(g.evidence.map(signature)).size!==inputRefs.size)return null;
  const identity=JSON.stringify([g.claimId,g.kind]);if(seen.has(identity))return null;seen.add(identity);
  items.push({claim:"insight:"+g.claimId+":"+g.kind,scope:"public-editorial-qa",question:g.question,products:["AHA Innsiktsmotor","Kunnskapsgeneratoren"],
   rules:[{id:g.kind,kind:"insight-review",policyRef:"AHA:data/kunnskapsgenerator/insight-policy.v9.json",observed:{snapshotRef,state:"pending"}}]});
  notes.push({gapId:g.id,claimId:g.claimId,kind:g.kind,sourceIds:[...g.sourceIds],evidence:g.evidence.map(x=>({...x})),classification:claims.get(g.claimId).classification,productionAllowed:false});
 }
 return {items,notes,sourceRef,stats:{reviewCandidates:items.length,qaReferences:qa.length,proposals:qa.filter(q=>q.classification==="proposed-application").length,approvedInsights:0,productionJobs:0},scope:"public-editorial-qa-only",liveInsightInspection:false,writeEnabled:false};
}
