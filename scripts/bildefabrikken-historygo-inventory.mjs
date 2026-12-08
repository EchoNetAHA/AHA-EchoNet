// Read-only mapping of History Go's proposed shared map-logo registry.
// Never infer new motifs from unregistered files or ambiguous names.
const ID=/^[a-z0-9][a-z0-9_-]{0,95}$/;
const SHA=/^[a-f0-9]{40}$/;
const SRC=/^bilder\/kart\/steder\/[a-z0-9_-]+\.webp$/;
const FILE=/^data\/places\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.json$/;
function check(ok,msg){if(!ok)throw new Error(msg);}
export function importHistoryGoMapLogos(registry,{revision,targets=[],externalHolds=[]}={}){
  check(SHA.test(revision??''),'Exact History Go commit required');
  check(registry?.version===1&&['approved','candidates','intakeVariants'].every(k=>Array.isArray(registry[k])),'Complete map-logo registry required');
  check(Array.isArray(targets)&&Array.isArray(externalHolds),'Explicit targets and holds required');
  const variants=[...registry.candidates,...registry.intakeVariants], bySrc=new Map(), byPlace=new Map(), unbound=[];
  for(const v of variants){
    check(v&&SRC.test(v.src??'')&&SHA.test(v.gitBlob??'')&&!bySrc.has(v.src),'Invalid or duplicate variant');
    bySrc.set(v.src,v);
    if(v.placeId===null){
      check(v.visualReview?.approved!==true,'Unbound variant cannot be approved');
      unbound.push({src:v.src,gitBlob:v.gitBlob,variantId:v.variantId??null});
      continue;
    }
    check(ID.test(v.placeId??'')&&FILE.test(v.placeFile??'')&&typeof v.canonicalName==='string'&&v.canonicalName.trim(),'Invalid canonical place linkage');
    const list=byPlace.get(v.placeId)??[];
    check(list.every(x=>x.placeFile===v.placeFile&&x.canonicalName===v.canonicalName),'Conflicting canonical place identity');
    list.push(v);byPlace.set(v.placeId,list);
  }
  const approved=new Map();
  for(const a of registry.approved){
    const v=bySrc.get(a.src);
    check(v&&v.placeId===a.placeId&&!approved.has(a.placeId)&&v.visualReview?.approved===true&&v.visualReview.reviewedGitBlob===v.gitBlob&&typeof v.visualReview.reference==='string'&&v.visualReview.reference.trim(),'Invalid approval binding');
    approved.set(a.placeId,a.src);
  }
  const requested=new Map();
  for(const t of targets){
    check(t&&ID.test(t.id??'')&&typeof t.name==='string'&&t.name.trim()&&!requested.has(t.id),'Invalid or duplicate target');
    if(byPlace.has(t.id))check(byPlace.get(t.id)[0].canonicalName===t.name,'Target name mismatch');
    requested.set(t.id,t.name);
  }
  const holds=new Set();
  for(const h of externalHolds){check(ID.test(h??'')&&(byPlace.has(h)||requested.has(h)),'Invalid external hold');holds.add(h);}
  const ids=new Set([...byPlace.keys(),...requested.keys()]);
  const rows=[...ids].map(id=>{
    const list=byPlace.get(id)??[];
    return {project:'historygo',id,name:list[0]?.canonicalName??requested.get(id),
      action:approved.has(id)?'preserve':list.length?'review-existing':holds.has(id)?'recover':'review-new',
      approvedSrc:approved.get(id)??null,externalHold:holds.has(id),
      variants:list.map(v=>({src:v.src,gitBlob:v.gitBlob,review:v.review??null,visualApproved:v.visualReview?.approved===true}))};
  });
  return {project:'historygo',revision,rows,unbound,
    counts:{legacy:registry.candidates.length,intake:registry.intakeVariants.length,variants:variants.length,linkedPlaces:byPlace.size,approved:approved.size,unbound:unbound.length},
    existing:rows.filter(r=>r.action!=='review-new').map(({project,id})=>({project,id})),
    reviewQueue:rows.filter(r=>r.action==='review-new').map(({project,id,name})=>({project,id,name})),
    candidates:[],productionEnabled:false,
    reason:'Proposed registry only; verify exact place records, blobs, open PRs, unbound variants and geographic references before generation'};
}
