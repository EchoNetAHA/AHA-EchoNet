// Compare successive candidate projections without touching saved products.
// IDs in legacy projections often change with the corpus. Compare thematic
// identity and member references, not projection IDs. Never infer deletion
// from an unavailable projection.
const text=x=>typeof x==="string"?x:"";
const arr=x=>Array.isArray(x)?x:[];
const key=(...parts)=>JSON.stringify(parts);
const unique=xs=>[...new Set(xs)].sort();
const fail=reason=>{throw Error(reason);};
function normalize(preview){
 if(!preview||!Array.isArray(preview.lists)||!Array.isArray(preview.paths)||!Array.isArray(preview.mindmap?.nodes)||!Array.isArray(preview.mindmap?.edges))fail("invalid_organization_preview");
 if(preview.lists.length>4096||preview.paths.length>64||preview.mindmap.nodes.length>512||preview.mindmap.edges.length>4096)fail("organization_preview_budget");
 const units=new Map(arr(preview.insights).map(u=>[u.id,unique(arr(u.member_ids))]));
 const member=id=>units.has(id)?key("members",...units.get(id)):key("unit",id);
 const listKeys=new Map(),result={lists:new Map(),paths:new Map(),mindmap:new Map()};
 function add(bucket,id,row){if(bucket.has(id))fail("ambiguous_organization_identity");bucket.set(id,row);}
 for(const l of preview.lists){
  const basis=text(l.meta?.semantic_basis),label=text(l.meta?.semantic_basis_label);
  const members=arr(l.items).map(i=>({ref:member(i.refId),title:text(i.title),reason:text(i.membership_reason)})).sort((a,b)=>a.ref.localeCompare(b.ref));
  // Only named concepts have stable identities across membership changes.
  // Other candidates use membership itself to avoid guessing equivalence.
  const id=basis==="shared_concept"&&l.meta?.concept_id?key("concept",l.meta.concept_id):key(basis,label,...members.map(m=>m.ref));
  listKeys.set(l.id,id);
  add(result.lists,id,{title:text(l.title),members});
 }
 for(const p of preview.paths){
  const source=listKeys.get(p.meta?.source_list_candidate_id);
  if(!source)fail("unresolved_path_list");
  const steps=arr(p.steps).map(s=>({stage:text(s.meta?.stage),ref:member(s.refId),title:text(s.title),narrative:text(s.narrative),outcome:text(s.learningOutcome),order:s.order})).sort((a,b)=>a.order-b.order);
  add(result.paths,source,{title:text(p.title),steps});
 }
 const nodeKeys=new Map();
 for(const n of preview.mindmap.nodes){
  const id=n.type==="theme"?key("root"):n.type==="insight"?member(n.refId??n.id):key("branch",text(n.meta?.branch_basis),text(n.meta?.concept_key||n.meta?.semantic_role||n.title));
  nodeKeys.set(n.id,id);
  add(result.mindmap,key("node",id),{title:text(n.title),type:n.type});
 }
 for(const e of preview.mindmap.edges){
  if(!nodeKeys.has(e.from)||!nodeKeys.has(e.to))fail("unresolved_mindmap_edge");
  const endpoints=[nodeKeys.get(e.from),nodeKeys.get(e.to)];
  if(e.type==="resonates_with")endpoints.sort();
  add(result.mindmap,key("edge",e.type,...endpoints),{title:text(e.label),type:e.type});
 }
 return result;
}
export function compareOrganization(previous,current){
 const policy={candidate_only:true,automatic_write:false,canonical_write:false,persistent_write:false,model_calls:0};
 if(current===null)return {status:"unavailable",changes:null,policy};
 const next=normalize(current),before=previous===null?null:normalize(previous);
 const changes={};
 for(const type of ["lists","paths","mindmap"]){
  const a=before?.[type]??new Map(),b=next[type];
  const added=[],changed=[],withdrawn=[];
  for(const [id,row] of b){
   if(!a.has(id))added.push({title:row.title});
   else if(JSON.stringify(a.get(id))!==JSON.stringify(row)){
    const old=a.get(id),oldMembers=arr(old.members).map(m=>m.ref),newMembers=arr(row.members).map(m=>m.ref);
    changed.push({title:row.title,added_members:newMembers.filter(x=>!oldMembers.includes(x)).length,withdrawn_members:oldMembers.filter(x=>!newMembers.includes(x)).length});
   }
  }
  // Do not retain titles/text from old, possibly revoked material.
  for(const id of a.keys())if(!b.has(id))withdrawn.push({candidate_withdrawn:true});
  changes[type]={added,changed,withdrawn,unchanged:b.size-added.length-changed.length};
 }
 return {status:before?"compared":"initial",changes,policy};
}
