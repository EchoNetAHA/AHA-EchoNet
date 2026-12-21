"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const patchPath="docs/atlas-v17-editorial-candidate-patch.json",reviewPath="docs/atlas-v17-editorial-approval-review.md";
function buildReview(patch,patchBlob){
 const value=v=>v===undefined?"(mangler)":typeof v==="string"?v:JSON.stringify(v);
 const safe=v=>value(v).replace(/\r?\n/g," ").replace(/\|/g,"\\|");
 const lines=["# Dikotomiatlas V17 – redaksjonelt godkjenningsgrunnlag","","**Status: ikke godkjent for aktivering.** Dette er en maskinelt avledet gjennomgang av den integrerte rettelsespakken, ikke en ny faglig vurdering eller signatur.","","- Originalblob: `"+patch.baseline.blob+"`","- Rettelsespakkens Git-blob: `"+patchBlob+"`","- Artikkelrettelser: "+patch.article_edits.length,"- Spørsmålsrettelser: "+patch.quiz_edits.length,"- Beskyttet spørsmål: `"+patch.protected_quiz_id+"`","","## Forbehold","",...patch.hold_for_review.map(x=>"- "+x),"","## Artikkelrettelser",""];
 for(const e of patch.article_edits){
  lines.push("### "+e.id,"","| Felt | Før | Etter |","|---|---|---|");
  for(const [k,v] of Object.entries(e.after)){
   const b=e.before[k];if(k==="external_sources"){lines.push("| "+k+" | "+(b.present?safe(b.value):"(mangler)")+" | "+v.length+" kildeoppføringer (nedenfor) |");}else lines.push("| "+k+" | "+(b.present?safe(b.value):"(mangler)")+" | "+safe(v)+" |");
  }
  if(e.after.external_sources){lines.push("");for(const s of e.after.external_sources)lines.push("- "+s.title+" — "+s.url+"; "+(s.section??"")+"; evidens: "+(s.evidence??"ikke angitt")+"; rolle: "+(s.role??"ikke angitt")+"; kontrollert: "+(s.accessed??"ikke angitt"));}
  lines.push("");
 }
 lines.push("## Spørsmålsrettelser","");
 for(const e of patch.quiz_edits){lines.push("### "+e.id,"","| Felt | Før | Etter |","|---|---|---|");for(const k of new Set([...Object.keys(e.before),...Object.keys(e.after)])){if(JSON.stringify(e.before[k])!==JSON.stringify(e.after[k]))lines.push("| "+k+" | "+safe(e.before[k])+" | "+safe(e.after[k])+" |");}lines.push("Riktig svarindeks bevart: "+e.before.correct_index+".","");}
 lines.push("## Aktiveringsport","","- Kontroller alle 37 artikkelrettelser og tre spørsmål mot kildenes dokumenterte rekkevidde.","- Dokumenter eksplisitt redaksjonell godkjenning, inkludert gjenværende PDF-bildebegrensning, mot eksakt rettelsesblob.","- Generer separat versjon med eksisterende `apply-atlas-v17-editorial-candidate.cjs`; behold V17 byteidentisk.","- Kontroller stabile ID-er, alle øvrige data, quizfordeling og aktiv versjonspeker.","- Full CI, squash-merge og eksakt offentlig SHA-256-verifisering av ny versjon. Ingen aktivering i denne pakken.","");return lines.join("\n");
}
const bytes=fs.readFileSync(patchPath),patch=JSON.parse(bytes);
const blob=crypto.createHash("sha1").update(Buffer.from("blob "+bytes.length+"\0")).update(bytes).digest("hex");
assert.equal(patch.status,"draft_not_approved_for_activation");
assert.equal(patch.article_edits.length,37);assert.equal(patch.quiz_edits.length,3);
assert.equal(new Set(patch.article_edits.map(e=>e.id)).size,37);
assert.equal(new Set(patch.quiz_edits.map(e=>e.id)).size,3);
assert.equal(fs.readFileSync(reviewPath,"utf8"),buildReview(patch,blob),"Review packet must match exact patch bytes");
const base=fs.readFileSync(patch.baseline.path);
assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+base.length+"\0")).update(base).digest("hex"),patch.baseline.blob);
const {applyCandidate}=require("../scripts/apply-atlas-v17-editorial-candidate.cjs");
const original=JSON.parse(base),candidate=applyCandidate(original,patch);
assert.deepEqual(candidate.articles.map(a=>a.id),original.articles.map(a=>a.id));
assert.deepEqual(candidate.quiz.questions.map(q=>q.id),original.quiz.questions.map(q=>q.id));
assert.deepEqual(candidate.candidates,original.candidates);
const manifest=JSON.parse(fs.readFileSync("knowledge/dikotomiatlas/updates/2026-12-16-v18/UPDATE_MANIFEST.json","utf8"));
assert.equal(manifest.patch.blob,blob);
assert.equal(manifest.baseline.blob,patch.baseline.blob);
const activation=JSON.parse(fs.readFileSync("knowledge/dikotomiatlas/updates/2026-12-20-v19/UPDATE_MANIFEST.json","utf8"));
assert.deepEqual(activation.protected,[manifest.baseline,manifest.patch,manifest.candidate]);
const runtime=fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8");
assert.ok(runtime.includes('new URL("../'+activation.active.path+'",import.meta.url)'));
assert.ok(!runtime.includes(manifest.candidate.path));
assert.equal(manifest.status,"editorial_approved_for_activation");
assert.equal(manifest.editorial_approval.approved,true);
assert.equal(manifest.editorial_approval.patch_blob,manifest.patch.blob);
assert.equal(manifest.editorial_approval.candidate_blob,manifest.candidate.blob);
console.log("Editorial review packet matches exact patch; V17 preserved; V18 preserved; V19 activation pointer verified.");
