// Shared minimal export validation. This validates shape, not truth or signature.
export const types=Object.freeze({research_hypothesis:"Hypotese",research_article:"Artikkel",research_article_version:"Kildeversjon",research_review:"Faglig vurdering",research_gap:"Forskningsbehov",concept:"Fagområde"});
export const relations=Object.freeze({curated_support:"Støtter",curated_counterevidence:"Motbevis",editorial_disagreement:"Uenige vurderinger",version_conflict:"Versjonskonflikt",evidence_not_established:"Belegg uavklart",editorial_domain_assignment:"Fagområde",version_of:"Versjon av",reviews_version:"Vurderer versjon",assessment_for_hypothesis:"Vurdering av hypotese",shared_lineage:"Felles forskningsgrunnlag",shared_risk:"Felles risiko",followup_for:"Oppfølging av"});
const str=(s,n)=>typeof s==="string"&&s.length>0&&s.length<=n&&s.trim().length>0;
const sha=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const allowed=(obj,keys)=>Object.keys(obj).every(k=>keys.includes(k));
export function parseResearchMapExport(raw){
  if(!raw||raw.schema!=="aha_research_map_export_v1"||raw.publicationAllowed!==false||raw.graphWrite!==false||!sha(raw.mapDigest)||!Array.isArray(raw.nodes)||!raw.nodes.length||raw.nodes.length>1024||!Array.isArray(raw.edges)||raw.edges.length>2048)throw Error("invalid");
  const ids=new Set();
  const nodes=raw.nodes.map(n=>{
   if(!n||!allowed(n,["id","nodeType","label","revision"])||!str(n.id,160)||ids.has(n.id)||!Object.hasOwn(types,n.nodeType)||!str(n.label,4000)||!sha(n.revision))throw Error("node");
   ids.add(n.id);return {id:n.id,nodeType:n.nodeType,label:n.label,revision:n.revision};
  });
  const edgeIds=new Set();
  const edges=raw.edges.map(e=>{
   if(!e||!allowed(e,["id","from","to","relationType"])||!str(e.id,160)||edgeIds.has(e.id)||!ids.has(e.from)||!ids.has(e.to)||e.from===e.to||!Object.hasOwn(relations,e.relationType))throw Error("edge");
   edgeIds.add(e.id);return {id:e.id,from:e.from,to:e.to,relationType:e.relationType};
  });
  return {schema:raw.schema,mapDigest:raw.mapDigest,publicationAllowed:false,graphWrite:false,nodes,edges};
 }
