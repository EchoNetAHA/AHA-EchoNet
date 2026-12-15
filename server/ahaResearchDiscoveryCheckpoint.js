// Portable public metadata checkpoint. Only a trusted, independently
// pinned digest authorizes import. Hashes alone do not authenticate origin.
import {DatabaseSync} from "node:sqlite";
import {createHash} from "node:crypto";
import {isAbsolute} from "node:path";
import {previewResearchSourceDiscovery} from "./ahaResearchSourceDiscovery.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=(s,n)=>typeof s==="string"&&s.length>0&&s.length<=n&&s.trim()===s&&!/[\u0000-\u001f\u007f]/.test(s);
const sha=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const doi=s=>str(s,250)&&/^10\.\d{4,9}\/[a-z0-9._;()/:+-]+$/.test(s)&&!s.split("/").some(x=>!x||x==="."||x==="..");
const blocked=reason=>({status:"blocked",reason,publicationAllowed:false});
const keys=["id","doi","url","title","publisher","type","provider","status","fullTextRetrieved","independence","publicationAllowed"];
function candidates(rows,p){
 if(!Array.isArray(rows)||rows.length>p.limit||new Set(rows.map(r=>r?.doi)).size!==rows.length)throw Error("invalid_candidates");
 for(const r of rows){
  if(!r||Object.keys(r).length!==keys.length||!keys.every(k=>Object.hasOwn(r,k))||!doi(r.doi)||r.id!=="doi:"+hash(r.doi)||r.url!=="https://doi.org/"+r.doi.split("/").map(encodeURIComponent).join("/")||!str(r.title,1000)||!(r.publisher===null||str(r.publisher,300))||!(r.type===null||str(r.type,100))||r.provider!=="crossref"||r.status!=="metadata-candidate-awaiting-review"||r.fullTextRetrieved!==false||r.independence!=="not-established"||r.publicationAllowed!==false)throw Error("invalid_candidate");
 }
 return rows.map(r=>Object.fromEntries(keys.map(k=>[k,r[k]])));
}
function terms(p,rows){return {schema:"aha_discovery_checkpoint_v1",discoveryDigest:p.approvalDigest,requestDigest:p.requestDigest,provider:"crossref",candidates:candidates(rows,p),publicationAllowed:false};}
export function exportDiscoveryCheckpoint({context,filename,editorialApproval=false}={}){
 if(editorialApproval!==true||!isAbsolute(filename??""))return blocked("explicit_checkpoint_export_required");
 let db;
 try{
  const v=previewResearchSourceDiscovery(context);if(v.status!=="awaiting_discovery_approval")return blocked("current_discovery_required");
  const p=v.preview;db=new DatabaseSync(filename,{readOnly:true});
  const row=db.prepare("SELECT state,result FROM aha_discovery_v1 WHERE digest=?").get(p.approvalDigest);
  if(row?.state!=="completed"||typeof row.result!=="string"||row.result.length>200000)return blocked("completed_discovery_required");
  const out=terms(p,JSON.parse(row.result));return {...out,checkpointDigest:hash(out)};
 }catch{return blocked("checkpoint_export_failed");}finally{db?.close();}
}
export function restoreDiscoveryCheckpoint({context,filename,checkpoint,expectedDigest,operatorApproved=false}={}){
 if(operatorApproved!==true||!sha(expectedDigest)||!isAbsolute(filename??""))return blocked("explicit_pinned_checkpoint_required");
 let db;
 try{
  const v=previewResearchSourceDiscovery(context);if(v.status!=="awaiting_discovery_approval")return blocked("current_discovery_required");
  const p=v.preview,out=terms(p,checkpoint?.candidates);
  if(checkpoint.schema!==out.schema||checkpoint.discoveryDigest!==out.discoveryDigest||checkpoint.requestDigest!==out.requestDigest||checkpoint.provider!==out.provider||checkpoint.publicationAllowed!==false||checkpoint.checkpointDigest!==expectedDigest||hash(out)!==expectedDigest)return blocked("checkpoint_identity_mismatch");
  db=new DatabaseSync(filename);
  db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_discovery_v1(digest TEXT PRIMARY KEY,state TEXT NOT NULL,result TEXT)");
  db.exec("BEGIN IMMEDIATE");
  try{
   const previous=db.prepare("SELECT state,result FROM aha_discovery_v1 WHERE digest=?").get(p.approvalDigest),body=JSON.stringify(out.candidates);
   if(previous){
    if(previous.state!=="completed"||JSON.stringify(candidates(JSON.parse(previous.result),p))!==body)throw Error("existing_record_conflict");
    db.exec("COMMIT");return {status:"already_restored",checkpointDigest:expectedDigest,sourceRequests:0,publicationAllowed:false};
   }
   if(db.prepare("SELECT COUNT(*) AS n FROM aha_discovery_v1").get().n>=12)throw Error("ledger_capacity");
   db.prepare("INSERT INTO aha_discovery_v1 VALUES(?,'completed',?)").run(p.approvalDigest,body);
   db.exec("COMMIT");return {status:"restored",checkpointDigest:expectedDigest,sourceRequests:0,publicationAllowed:false};
  }catch(e){db.exec("ROLLBACK");throw e;}
 }catch{return blocked("checkpoint_restore_failed");}finally{db?.close();}
}
