// Read-only adapters for actual versioned product snapshots.
export function adaptFagverkRelease(bridge,release,sourceRef){
 const valid=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
 const list=x=>Array.isArray(x)&&x.length<=128&&x.every(valid)&&new Set(x).size===x.length;
 const hash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 if(bridge?.schema!=="aha_history_go_fagverk_bridge_v2"||bridge.authority!=="history_go_canonical_fagverk"||
  bridge.canonical_source?.repository!=="Paradispartiet/History-Go"||bridge.canonical_source.pin_mode!=="exact_commit"||
  sourceRef!==bridge.canonical_source.source_ref||!/^[a-f0-9]{40}$/.test(sourceRef)||
  release?.schema!=="history_go_fagverk_release_v2"||release.source?.repository!==bridge.canonical_source.repository||
  !hash(release.release_sha256)||!bridge.expected||
  !["registry","subject_inventory","fag_manifest"].every(k=>hash(bridge.expected[k+"_sha256"])&&release[k]?.content_sha256===bridge.expected[k+"_sha256"])||
  !release.subjects||typeof release.subjects!=="object"||Array.isArray(release.subjects))return null;
 const entries=Object.entries(release.subjects);
 if(!entries.length||entries.length>128||entries.length!==release.summary?.subject_count||
  release.summary.root_subject_count!==bridge.expected.root_subject_count||
  release.summary.specialization_count!==bridge.expected.specialization_count||
  release.summary.chapter_count!==bridge.expected.chapter_count||
  release.summary.missing_file_count!==bridge.expected.missing_file_count||
  entries.length!==release.summary.root_subject_count+release.summary.specialization_count)return null;
 const items=[],notes=[];
 const snap="History-Go@"+sourceRef+":data/fagverk/fagverk_release.json";
 for(const [subject,s] of entries.sort(([a],[b])=>a.localeCompare(b))){
  if(!valid(subject)||subject.length>100||!s||!list(s.required_manifest_fields)||!s.required_manifest_fields.length||
   !list(s.present_manifest_fields)||!list(s.missing_manifest_fields)||!list(s.missing_required_files)||
   !list(s.missing_chapter_files)||!list(s.missing_optional_files)||
   !Array.isArray(s.chapters)||s.chapters.length!==s.chapter_count||
   !["materialized","not_materialized"].includes(s.chapter_status))return null;
  const missing=s.required_manifest_fields.filter(x=>!s.present_manifest_fields.includes(x)).sort();
  if(JSON.stringify(missing)!==JSON.stringify([...s.missing_manifest_fields].sort()))return null;
  const rules=[{id:"required-manifest-fields",kind:"coverage",policyRef:"History-Go:data/fagverk/subject_inventory.json",
    required:s.required_manifest_fields,observed:{snapshotRef:snap,present:s.present_manifest_fields,complete:true}}];
  for(const [ruleId,files] of [["required-package-files",s.missing_required_files],["referenced-chapter-files",s.missing_chapter_files]]){
   // Explicit release audit result, not a guessed list of required chapters.
   rules.push({id:ruleId,kind:"coverage",policyRef:"History-Go:data/fagverk/fagverk_release.json",
    required:files.length?files:["no-missing-files"],observed:{snapshotRef:snap,present:files.length?[]:["no-missing-files"],complete:true}});
  }
  items.push({claim:"fagverk:"+subject,scope:"release-structure",question:"Er de eksplisitte strukturkravene oppfylt for "+subject+"?",products:["History Go","AHA Fagverk"],rules});
  if(s.chapter_status==="not_materialized")notes.push({subject,kind:"chapter-not-materialized",status:"requires-policy-assessment"});
  for(const path of s.missing_optional_files)notes.push({subject,kind:"optional-file-missing",path,status:"optional"});
 }
 if(entries.reduce((n,[,s])=>n+s.chapter_count,0)!==release.summary.chapter_count)return null;
 return {items,notes,sourceRef,releaseDigest:release.release_sha256,chapterCount:release.summary.chapter_count,scope:"release-structure-only"};
}
export function adaptHistoryEvaluation(matrix,report,sourceRef){
 const valid=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
 const unique=x=>Array.isArray(x)&&x.every(valid)&&new Set(x).size===x.length;
 if(!/^[a-f0-9]{40}$/.test(sourceRef)||matrix?.schema!=="aha_history_fagverk_evaluation_matrix_v1"||
  report?.schema!=="aha_history_fagverk_evaluation_report_v1"||matrix.subject_id!=="historie"||
  matrix.source_ref!==sourceRef||report.source_ref!==sourceRef||matrix.corpus_sha256!==report.corpus_sha256||
  !/^[a-f0-9]{64}$/.test(matrix.corpus_sha256)||matrix.version!==report.matrix_version||
  !Array.isArray(matrix.positive_cases)||!matrix.positive_cases.length||
  !unique(matrix.positive_cases.map(x=>x?.id))||matrix.positive_cases.some(x=>!valid(x.expected_chapter_id))||
  !Array.isArray(report.cases)||!unique(report.cases.map(x=>x?.id))||
  report.cases.some(x=>typeof x.passed!=="boolean")||report.summary?.total!==report.cases.length||
  report.summary.passed!==report.cases.filter(x=>x.passed).length||report.summary.failed!==report.cases.filter(x=>!x.passed).length||
  !unique(report.chapter_coverage))return null;
 const required=[...new Set(matrix.positive_cases.map(x=>x.expected_chapter_id))].sort();
 if(required.length>128)return null;
 const byId=new Map(report.cases.map(c=>[c.id,c]));
 const complete=matrix.positive_cases.every(c=>byId.has(c.id));
 const present=required.filter(ch=>matrix.positive_cases.filter(c=>c.expected_chapter_id===ch).every(c=>byId.get(c.id)?.passed===true)&&report.chapter_coverage.includes(ch));
 const snapshotRef="AHA:history-evaluation:"+sourceRef;
 return {items:[{claim:"aha:history-grounding-evaluation",scope:"positive-matrix-coverage",question:"Har alle historiefagets positive evalueringsmål bestått?",products:["AHA Innsiktsmotor"],rules:[{id:"positive-chapter-cases",kind:"coverage",policyRef:"AHA:data/evaluation/aha-history-fagverk-evaluation-matrix.v1.json",required,observed:{snapshotRef,present,complete}}]}],
  sourceRef,requiredChapters:required.length,passedChapters:present.length,complete,reportTotal:report.summary.total,reportPassed:report.summary.passed};
}
