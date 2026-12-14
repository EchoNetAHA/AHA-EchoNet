// Reuse legacy organizing views in the existing durable cognitive cycle.
// Hash only the normalized identities and content of candidate structures.
// No saved list/path/map, source text or automatic publication.
import {createHash} from "node:crypto";
import {buildLivingViews,validateLiving,emptyLiving} from "./living-collections.mjs";
import {runAssociationPass} from "./association-bridge.mjs";
import {fingerprintOrganization,compareOrganizationFingerprints,validateOrganizationFingerprints} from "./organization-delta.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=s=>{throw Error(s)};
export function validateCognitiveOrganization(o){
 if(o===null||o===undefined)return null;
 if(o.schema!=="aha_cognitive_organization_v1"||!Array.isArray(o.members)||o.members.length>64||o.members.some(m=>!m||!/^[a-f0-9]{64}$/.test(m.id)||!/^[a-f0-9]{64}$/.test(m.content))||new Set(o.members.map(m=>m.id)).size!==o.members.length)fail("invalid_organization_checkpoint");
 return {schema:o.schema,projections:validateOrganizationFingerprints(o.projections),members:o.members.map(m=>({id:m.id,content:m.content}))};
}
export function deriveCognitiveOrganization({documents,insights,subscriptions=emptyLiving(),apis,previous=null,pass=null}){
 const state=validateLiving(subscriptions),old=validateCognitiveOrganization(previous);
 const association=pass??runAssociationPass({documents,insights,apis,limit:1});
 const living=buildLivingViews({state,documents,insights,projectionApi:apis.projection});
 const projection=association.previews;
 const fingerprints=fingerprintOrganization(projection,hash);
 const delta=compareOrganizationFingerprints(old?.projections??null,fingerprints);
 // Only hashes of subscription view identities and current memberships persist.
 const members=living.views.map(v=>({id:hash(v.concept),content:hash([v.documents.map(d=>[d.id,d.revision]),v.insights.map(i=>[i.id,i.member_ids]),v.path,v.map])})).sort((a,b)=>a.id.localeCompare(b.id));
 const before=new Map((old?.members??[]).map(x=>[x.id,x.content])),after=new Map(members.map(x=>[x.id,x.content]));
 const collections={added:members.filter(m=>!before.has(m.id)).length,changed:members.filter(m=>before.has(m.id)&&before.get(m.id)!==m.content).length,withdrawn:[...before.keys()].filter(id=>!after.has(id)).length,unchanged:members.filter(m=>before.get(m.id)===m.content).length};
 return {checkpoint:validateCognitiveOrganization({schema:"aha_cognitive_organization_v1",projections:fingerprints??old?.projections??null,members}),view:{status:"derived_review_only",projection_status:association.projection_status,collections:living.views,suggestions:living.suggestions,previews:projection,changes:delta,collection_changes:collections,policy:{canonical_write:false,lists_write:false,paths_write:false,mindmap_write:false,model_calls:0}}};
}
