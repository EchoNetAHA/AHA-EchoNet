// Read-only bridge to the real Knowledge Generator V16 source report.
// The generator owns retrieval; this adapter never fetches or approves truth.
const fail=reason=>{throw Error(reason);};
const digest=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const idOk=x=>typeof x==="string"&&/^[a-z0-9-]+$/.test(x);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function snapshotFromGeneratorReport({report,catalog,validateReceipt,approvedHashes,allowTestReport=false}={}){
 if(!report||report.version!==16||!(report.mode==="fixed-catalog-live"||allowTestReport===true&&report.mode==="injected-test")||report.stage!=="source-receipts-ready-for-review"||report.publicationAllowed!==false||report.productionEnabled!==false||report.newModelCalls!==0||report.newKnowledgeCandidates!==0||report.independentApprovals!==0)fail("generator_report_not_complete_or_read_only");
 if(!Array.isArray(catalog)||!catalog.length||catalog.length>64||catalog.some(s=>!idOk(s?.id))||new Set(catalog.map(s=>s.id)).size!==catalog.length||typeof validateReceipt!=="function")fail("generator_catalog_unavailable");
 if(!Array.isArray(report.sources)||report.sources.length!==catalog.length||report.sourceJobs!==catalog.length||report.completedSources!==catalog.length||new Set(report.sources.map(s=>s.id)).size!==catalog.length)fail("generator_report_incomplete");
 if(!approvedHashes||typeof approvedHashes!=="object"||Array.isArray(approvedHashes)||!equal(Object.keys(approvedHashes).sort(),catalog.map(s=>s.id).sort())||Object.values(approvedHashes).some(x=>!digest(x)))fail("explicit_source_hash_approval_required");
 const documents=[];
 for(const spec of catalog){
  const row=report.sources.find(r=>r.id===spec.id),receipt=row?.receipt;
  if(row?.status!=="done"||!Number.isSafeInteger(row.attempts)||row.attempts<1||row.attempts>3||row.error!==null||!receipt||approvedHashes[spec.id]!==receipt.sha256)fail("source_receipt_not_approved");
  // V16 stores the normalized receipt, not the transport flags. Rebuild
  // the acquisition envelope for the generator's actual receipt validator,
  // then compare its normalized output with the supplied receipt.
  const checked=validateReceipt(spec.id,{...receipt,status:"anchor-observed",retrievalMode:"https-fixed-catalog",publicationAllowed:false});
  if(!equal(checked,receipt))fail("generator_receipt_mismatch");
  if(typeof receipt.excerpt!=="string"||receipt.excerpt.length<12||receipt.excerpt.length>8000)fail("source_excerpt_invalid");
  documents.push({id:"kg-v16:"+receipt.id,revision:receipt.revision+"@"+receipt.sha256,url:receipt.url,title:receipt.title,text:receipt.excerpt,concepts:[],project:"",approved_for_local_analysis:true,public_research_approved:true,
   provenance:{generator_version:16,locator:receipt.locator,sha256:receipt.sha256,hash_scope:receipt.hashScope,source_authenticity:receipt.sourceAuthenticity,truth_status:"not_reviewed",evidence_scope:"anchor_excerpt_only"}});
 }
 // Complete only for this fixed catalog, not for the entire AHA universe.
 // Use a dedicated worker directory. No invented graph relationships.
 return {documents,graph:{nodes:[],edges:[]},completeSnapshot:true,completeGraph:true};
}
