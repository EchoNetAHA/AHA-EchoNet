const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const host = {
  dataset: { sourceText: "Aktiv kildetekst" },
  innerHTML: "",
  querySelector() { return null; },
  querySelectorAll() { return []; }
};
const context = {
  console,
  document: { getElementById: (id) => id === "aha-auto-output" ? host : null },
  Date,
  JSON,
  String,
  Number,
  Array,
  Object,
  Math,
  Set,
  Map
};
context.window = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync("js/ahaAnalysisQualityEvaluator.js", "utf8"), context, { filename: "js/ahaAnalysisQualityEvaluator.js" });
vm.runInContext(fs.readFileSync("js/ahaChatAutoOutputView.js", "utf8"), context, { filename: "js/ahaChatAutoOutputView.js" });

const api = context.AHAChatAutoOutputView;
assert.equal(typeof api.create, "function");
assert.equal(typeof api.harmonizeAnalysisPayload, "function");
assert.equal(typeof api.finalizeAnalysisQuality, "function");
assert.equal(typeof api.collapseCanonicalSubjectMatches, "function");
assert.throws(() => api.create({}), /mangler avhengighet: enforceCanonicalSourceGrounding/);

const harmonized = api.harmonizeAnalysisPayload({
  canonicalAnalysis: {
    contentType: "academic_article",
    theme: "AI som støtte for læring og kollektiv kunnskapsbygging",
    mainTension: "automatisert tilgang til kunnskap kontra menneskelig vurdering og forståelse",
    keyInsight: "Læringsteknologi bør styrke kritisk egenarbeid, ikke bare levere raske svar.",
    fieldConnections: ["pedagogikk", "teknologi", "pedagogikk", "kunnskapsteori"],
    suggestedActions: [
      "Presiser hvilke læringssituasjoner som støttes av AI.",
      "Legg til kriterier for å skille nyttig oppsummering fra ukritisk fasitbruk."
    ]
  },
  sortItems: [
    { label: "Problem", text: "AI endrer forholdet mellom individuell læring og kollektiv kunnskap." },
    { label: "Funn", text: "AI endrer forholdet mellom individuell læring og kollektiv kunnskap." },
    { label: "Spenning", text: "Svarene kan skjule usikkerhet dersom de tas som fasit." }
  ],
  list: ["Første kildepunkt", "Første kildepunkt", "Andre kildepunkt"]
}, "En aktiv tekst om AI og læring.");
assert.equal(harmonized.ahaSer.tema, "AI som støtte for læring og kollektiv kunnskapsbygging");
assert.equal(harmonized.ahaSer.viktigsteInnsikt, "Læringsteknologi bør styrke kritisk egenarbeid, ikke bare levere raske svar.");
assert.equal(harmonized.sortItems.length, 2, "visible structure must remove repeated source sentences");
assert.equal(harmonized.list.length, 2, "visible list must remove repeated items");
assert.ok(harmonized.path.some((step) => /automatisert tilgang/i.test(step)), "learning path must use the active tension");
assert.ok(harmonized.path.some((step) => /læringssituasjoner/i.test(step)), "learning path must use the reviewed next action");
assert.ok(harmonized.path.some((step) => /pedagogikk/i.test(step)), "learning path must use active field connections");
assert.equal(harmonized.qualityProfile.sourceBound, true);

const qualitySource = "Kommunen tester en ny skolemodell i høst. Lærerne får to timer ekstra planlegging hver uke. Elevene skal vurderes før og etter forsøket.";
const finalized = api.finalizeAnalysisQuality({
  canonicalAnalysis: {
    theme: "Ny skolemodell",
    mainTension: "Tid til planlegging kontra måling av effekt",
    keyInsight: "Forsøket må vurderes med både arbeidsvilkår og elevresultater.",
    suggestedActions: ["Se nærmere på temaet."],
    confidence: { theme: 0.7, mainTension: 0.5, keyInsight: 0.5 }
  },
  sortItems: [{ label: "Feil", text: "Alle elever får bedre karakterer." }]
}, qualitySource);
assert.equal(finalized.analysisQuality.revision.attempts, 1);
assert.equal(finalized.qualityRevision.attempts, 1);
assert.ok(finalized.sortItems.every((item) => qualitySource.includes(item.text)), "visible evidence must be exact source text");
assert.ok(["improved", "needs_review"].includes(finalized.qualityGate.status));

const withheld = api.finalizeAnalysisQuality({ canonicalAnalysis: { theme: "Skole", keyInsight: "Et mulig funn." } }, "For kort.");
assert.equal(withheld.qualityGate.status, "needs_more_source");
assert.equal(withheld.qualityGate.suppressClaims, true);

const collapsedSubjects = api.collapseCanonicalSubjectMatches([
  { subject_id: "musikk", subject_label: "Musikkvitenskap", score: 35.5, matched_terms: ["kultur", "identitet"] },
  { subject_id: "litteratur", subject_label: "Litteratur", score: 80.5, matched_terms: ["representasjon", "roman", "sjanger"] },
  { subject_id: "litteratur", subject_label: "Litteratur", score: 67.9, matched_terms: ["fortolkning", "fortelling"] },
  { subject_id: "litteratur", subject_label: "Litteratur", score: 53.5, matched_terms: ["narrativ", "minne"] }
]);
assert.deepEqual(Array.from(collapsedSubjects, (item) => item.subject_id), ["litteratur"], "weak cross-subject noise must not outrank accumulated canonical support");
assert.match(collapsedSubjects[0].explanation, /representasjon|roman|sjanger/);
assert.ok(collapsedSubjects[0].evidence.length >= 3);

const closeCanonicalSubjects = api.collapseCanonicalSubjectMatches([
  { subject_id: "litteratur", subject_label: "Litteratur", score: 80.5, matched_terms: ["fortelling", "representasjon"] },
  { subject_id: "historie", subject_label: "Historie", score: 87.7, matched_terms: ["historie", "kontekst"] }
]);
assert.deepEqual(Array.from(closeCanonicalSubjects, (item) => item.subject_id), ["litteratur", "historie"], "the presentation layer must preserve the canonical engine's qualified subject order");

let mismatchArgs = null;
let exportEnabled = null;
const literarySubjects = [{ subject_id: "sub_litteratur", title: "Litteratur" }];
const deps = {
  enforceCanonicalSourceGrounding: (payload) => payload,
  getActiveAnalysisRun: () => ({ runId: "run_current" }),
  artifactMatchesActiveRun: () => true,
  analysisTopicMismatch: (...args) => { mismatchArgs = args; return true; },
  renderAnalysisDebugPanel: () => "",
  setExportButtonsEnabled: (value) => { exportEnabled = value; },
  escHtml: (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
  cleanArticleText: (value) => String(value || ""),
  detectTextType: () => "academic_article",
  saveAutoOutputAsAfterwork: () => ({ saved: false }),
  setStatusNote() {},
  refreshAhaExplorer() {},
  updateAnalysisRun() {},
  normalizeConceptKey: (value) => String(value || "").toLowerCase(),
  detectPublicAdministrationReformSignal: (value) => ({ strong: /nav-reform/i.test(String(value || "")) }),
  detectAutoAnalysisDomain: () => "literary_attachment",
  detectLiteraryAttachmentSignal: (value) => ({ strong: /litteratur/i.test(String(value || "")) }),
  filterConceptLabels: (values) => values,
  canonicalizeDisplayConcept: (value) => value,
  detectInstitutionalMediaHistorySignal: () => ({ strong: false }),
  parseLabeledInsightCards: () => ({}),
  getSongLyricChildCultureSubjectMatches: () => [],
  getLiterarySubjectMatches: () => literarySubjects,
  getLiteraryAttachmentLearningPath: () => ["Les teksten som litterær form"]
};

const view = api.create(deps);
assert.equal(Object.isFrozen(view), true, "auto-output view facade must be immutable");
assert.equal(view.safeMarkupText("<script>fare</script>\nvidere"), "&lt;script&gt;fare&lt;/script&gt; videre");
assert.match(view.buildHistoryGoSuggestion({}, "NAV-reform i offentlig forvaltning"), /Politikk & samfunn/);
const evidenceMarkup = view.buildClaimEvidenceMarkup({ analysisQuality: { claims: [{ kind: "interpretation", label: "Tema", text: "<script>tolkning</script>", evidenceText: "Kilde & belegg", uncertainty: "Foreløpig" }] } });
assert.match(evidenceMarkup, /Belegg, tolkning og usikkerhet/);
assert.doesNotMatch(evidenceMarkup, /<script>/);
assert.match(evidenceMarkup, /&lt;script&gt;/);

const contaminated = {
  reflection: "Sahel og politisk økologi",
  list: ["Litterær form", "Klima som konfliktforklaring i Mali"],
  path: ["Gammel sti"],
  subjectMatches: [{ subject_id: "sub_geografi" }],
  thoughts: { hovedspor: "Mali", lose_tanker: "Fortellerform", neste_steg: "Les romanen" }
};
const filtered = view.filterCrossDomainAutoPayload(contaminated, "Litterær tekst om tilknytning");
assert.notEqual(filtered, contaminated, "cross-domain filtering must not mutate the payload envelope");
assert.equal(filtered.reflection, "");
assert.deepEqual(Array.from(filtered.list), ["Litterær form"]);
assert.deepEqual(Array.from(filtered.path), ["Les teksten som litterær form"]);
assert.deepEqual(JSON.parse(JSON.stringify(filtered.subjectMatches)), literarySubjects);
assert.deepEqual(contaminated.path, ["Gammel sti"], "source payload must remain unchanged");

view.renderAutoOutputPayload({ runId: "run_current", reflection: "Analyse" });
assert.equal(mismatchArgs[2], "Aktiv kildetekst", "topic mismatch must receive the rendered source text");
assert.equal(exportEnabled, false, "mismatched output must fail closed");
assert.match(host.innerHTML, /matcher ikke aktiv tekst/);

deps.analysisTopicMismatch = () => false;
const blockedView = api.create(deps);
blockedView.renderAutoOutputPayload({
  runId: "run_current",
  reflection: "Denne påstanden skal ikke vises.",
  insightCards: ["Uverifisert innsikt"],
  analysisBundleV2: {
    status: "incomplete",
    quality: {
      reasons: ["core_analysis_readiness_blocked"],
      blocking_field_ids: ["overview.strongest_insight_blocked"]
    }
  }
});
assert.equal(exportEnabled, true, "blocked runs must remain exportable as diagnostic evidence");
assert.match(host.innerHTML, /AHA-analysen er blokkert/);
assert.match(host.innerHTML, /Ingen analysepåstander vises som kvalitetssikret/);
assert.doesNotMatch(host.innerHTML, /Uverifisert innsikt|Denne påstanden skal ikke vises/);

console.log("aha-chat-auto-output-view-boundary.test.cjs passed");

const assertArticleEvidence = [{
  kind: "interpretation", evidenceText:"Et bearbeidet kildepunkt", text:"En tolkning"
}];
assert.match(blockedView.buildClaimEvidenceMarkup({
  articleEvidenceDerived:true, analysisQuality:{claims:assertArticleEvidence}
}), /Bearbeidet kildegrunnlag \(ikke ordrett sitat\).*Et bearbeidet kildepunkt/);
assert.match(blockedView.buildClaimEvidenceMarkup({
  analysisQuality:{claims:assertArticleEvidence}
}), /«Et bearbeidet kildepunkt»/);

const clickSaves = [];
let clickRun = {runId:"click_a"};
const statusEl = {textContent:""};
const newButton = () => ({disabled:false,addEventListener(_name,action){this.onClick=action;}});
let button = newButton();
const oldQuery = host.querySelector;
host.querySelector = selector => selector === "#btn-save-afterwork" ? button : statusEl;
const clickView = api.create({...deps,getActiveAnalysisRun:()=>clickRun,
  artifactMatchesActiveRun:(p,r)=>p.runId===r.runId,
  saveAutoOutputAsAfterwork:(p,source)=>{clickSaves.push([p.runId,source]);return {saved:true};}
});
host.dataset.sourceText="Artikkel A";
clickView.renderAutoOutputPayload({runId:"click_a"});
const staleButton = button;
clickRun={runId:"click_b"};
host.dataset.sourceText="Artikkel B";
button=newButton();
clickView.renderAutoOutputPayload({runId:"click_b"});
staleButton.onClick();
assert.deepEqual(clickSaves,[],"a callback belonging to article A must not file it under article B");
button.onClick();
assert.deepEqual(clickSaves,[["click_b","Artikkel B"]]);
const previousUseOfB = button;
clickRun={runId:"click_b_again"};
button=newButton();
clickView.renderAutoOutputPayload({runId:"click_b_again"});
previousUseOfB.onClick();
assert.deepEqual(clickSaves,[["click_b","Artikkel B"]],"the same URL or input cannot authorize an old callback");
const currentButton = button;
host.dataset.sourceText="";
currentButton.onClick();
assert.deepEqual(clickSaves,[["click_b","Artikkel B"]],"an interim/blank source must not save afterwork");

host.querySelector=oldQuery;
host.dataset.sourceText="Aktiv kildetekst";

const originalSource = host.dataset.sourceText;
host.dataset.sourceText = "Målingen omfatter tre skoler. Utvalget var ikke tilfeldig.";
const exactParts = {runId:"run_current", canonicalAnalysis:{
  analysisEvidenceStatus:"extractive_only", sourceResearchBrief:{
    status:"source_bound_review", verifiedInterpretation:false,
    observation:{quote:"Målingen omfatter tre skoler."},
    limitation:{quote:"Utvalget var ikke tilfeldig."}
  }
}};
blockedView.renderAutoOutputPayload(exactParts);
assert.match(host.innerHTML,/«Målingen omfatter tre skoler\.»/);
blockedView.renderAutoOutputPayload({...exactParts,articleEvidenceDerived:true});
assert.match(host.innerHTML,/Bearbeidet kildegrunnlag \(ikke ordrette sitater\)/);
assert.match(host.innerHTML,/Målingen omfatter tre skoler/);
assert.doesNotMatch(host.innerHTML,/«Målingen omfatter tre skoler|hentet ordrett fra den aktive teksten/);
host.dataset.sourceText = "https://example.invalid/arkiv";
blockedView.renderAutoOutputPayload({...exactParts,articleEvidenceDerived:true});
assert.match(host.innerHTML,/Send lenken på nytt for å se de bearbeidede kildepunktene/);
assert.doesNotMatch(host.innerHTML,/«Målingen omfatter tre skoler|hentet ordrett fra den aktive teksten/);
host.dataset.sourceText = originalSource;

(async()=>{
  const run = {runId:"probe_article"};
  let bundleOptions, renderCalls = 0, generated=0, saves=0, latestPayload;
  const analysisText = "Målingen omfatter tre skoler. Utvalget var ikke tilfeldig.";
  const inputUrl = "https://example.invalid/synthetic";
  const articleCanonical = {analysisEvidenceStatus:"extractive_only",sourceResearchBrief:{
    status:"source_bound_review",verifiedInterpretation:false,
    observation:{quote:"Målingen omfatter tre skoler."},
    limitation:{quote:"Utvalget var ikke tilfeldig."}
  }};
  let viewRun=run;
  const evidenceView = api.create({...deps, getActiveAnalysisRun:()=>viewRun,
    analysisTopicMismatch:(p,r,text)=>p.articleEvidenceDerived===true && text!==analysisText
  });
  const no=()=>{};
  const rtDeps = {
    getActiveAnalysisRun:()=>run,sourceHash:()=>"test-source",
    buildAutoOutputs:(_source,_answer,options={})=>{generated++;return {articleAnalysis:options.articleAnalysis,sortItems:[]};},
    detectTextType:()=>"short_note",short:v=>v,buildAutoOutputFallbackPayload:()=>({}),
    getUrlDominanceInfo:v=>({isSourceAction:v.startsWith("https://")}),
    buildArticleSourceTextFromAnalysis:()=>analysisText,
    detectAutoAnalysisDomain:()=>"general",normalizeSubjectMatches:v=>v,subjectMatchesFromCalibration:()=>[],
    getLiterarySubjectMatches:()=>[],getLiteraryAttachmentLearningPath:()=>[],isSportsArticleAnalysis:()=>false,
    applyRuntimeKnowledgePolicy:v=>v,filterCrossDomainAutoPayload:v=>v,enforceCanonicalSourceGrounding:v=>v,
    buildCanonicalAnalysis:()=>({}),resolveCanonicalAnalysisWithOptionalPythonEngine:async()=>({analysis:articleCanonical,meta:{}}),
    isActiveAnalysisRun:r=>r===run,bindAnalysisArtifact:no,artifactMatchesActiveRun:()=>true,
    renderAutoOutputPayload:p=>{renderCalls++;latestPayload=p;evidenceView.renderAutoOutputPayload(p);},
    setExportButtonsEnabled:v=>{exportEnabled=v;},loadAutoOutputs:no,saveAutoOutputs:()=>{saves++;},
    setActiveAnalysisRun:no,updateAnalysisRun:no,takeKeywords:()=>[],refreshAhaExplorer:no,runtimeKnowledgePolicy:{},
    analysisBundleV2:{build:options=>{bundleOptions=options;return {validation:{valid:true}};}}
  };
  const rt = api.createRuntime(rtDeps);
  const url=inputUrl;
  context.AHALinkReader={getLatestArticleAnalysis:()=>({url:"https://example.invalid/stale",access_status:"full"})};
  await rt.renderAutoOutputs(url,"",{persist:false});
  await rt.renderAutoOutputs(url,"",{articleAnalysis:{url,access_status:"paywall"},persist:false});
  assert.equal(generated,0,"blocked text must not enter the analysis builder");
  assert.equal(renderCalls,0);
  await rt.renderAutoOutputs(url,"",{articleAnalysis:{url,access_status:"full"},persist:false});
  assert.equal(renderCalls,1);
  assert.equal(bundleOptions.acquisitionStatus,"derived_source_used");
  assert.equal(bundleOptions.sourceReferences[0].url,url);
  assert.equal(bundleOptions.payload.articleEvidenceDerived,true);
  assert.equal(host.dataset.sourceText,url,"the source identity remains the submitted URL");
  assert.match(host.innerHTML,/Bearbeidet kildegrunnlag \(ikke ordrette sitater\)/);
  assert.doesNotMatch(host.innerHTML,/«Målingen omfatter tre skoler|matcher ikke aktiv tekst/);
  assert.equal(saves,0,"processed article trace must remain transient with saving off");
  viewRun={runId:"new_run_same_url"};
  evidenceView.renderAutoOutputPayload(latestPayload);
  assert.doesNotMatch(host.innerHTML,/Målingen omfatter tre skoler/,"same URL is not proof that the analysis run is still active");
  viewRun=run;
  evidenceView.renderAutoOutputPayload(JSON.parse(JSON.stringify(latestPayload)));
  assert.doesNotMatch(host.innerHTML,/Målingen omfatter tre skoler/,"restoring a serialized copy must not recreate transient proof");
  host.dataset.sourceText="https://example.invalid/another-article";
  evidenceView.renderAutoOutputPayload(latestPayload);
  assert.doesNotMatch(host.innerHTML,/Målingen omfatter tre skoler/,"transient proof cannot be used after a source change");

  await rt.renderAutoOutputs(url,"",{articleAnalysis:{url,access_status:"full"},persist:true,mayPersist:()=>false});
  assert.equal(saves,0,"changing the saving toggle also prevents caching the readable link result");
  assert.match(host.innerHTML,/Bearbeidet kildegrunnlag/);
  await rt.renderAutoOutputs("Innhold brukeren limte inn", "", {persist:false});
  assert.equal(bundleOptions.acquisitionStatus,"full_text_used");
  assert.equal(bundleOptions.payload.articleEvidenceDerived,false);
  viewRun={runId:"wrong-for-renderer"};
  const closedView=api.create({...deps,getActiveAnalysisRun:()=>viewRun,
    artifactMatchesActiveRun:(p,r)=>p.runId===r.runId});
  const keepOff=api.createRuntime({...rtDeps,renderAutoOutputPayload:closedView.renderAutoOutputPayload});
  await keepOff.renderAutoOutputs("Dette er en separat kildetekst.", "", {persist:false});
  assert.equal(exportEnabled,false,"runtime cannot re-enable export which the renderer closed");

})().catch(err=>{console.error(err);process.exitCode=1;});

const qualityBlockedBundle={status:"invalid",quality:{reasons:["authoritative_semantic_synthesis_not_ready"]}};
const proofTrace={status:"blocked_source_validation",analysis_run_id:"run_current",source_validation_categories:["quote_mismatch"]};
blockedView.renderAutoOutputPayload({runId:"run_current",analysisBundleV2:qualityBlockedBundle,analysisRuntime:proofTrace});
assert.match(host.innerHTML,/sitatet ikke finnes ordrett.*Lim inn det nøyaktige utdraget/iu);
assert.doesNotMatch(host.innerHTML,/quote_mismatch|authoritative_semantic_synthesis_not_ready/);
blockedView.renderAutoOutputPayload({runId:"run_current",analysisBundleV2:qualityBlockedBundle,analysisRuntime:{...proofTrace,analysis_run_id:"previous-run"}});
assert.doesNotMatch(host.innerHTML,/sitatet ikke finnes ordrett/iu);
blockedView.renderAutoOutputPayload({runId:"run_current",analysisBundleV2:qualityBlockedBundle,analysisRuntime:{...proofTrace,source_validation_categories:["<script>ukjent</script>"]}});
assert.match(host.innerHTML,/forslaget besto ikke kildekontrollen/iu);
assert.doesNotMatch(host.innerHTML,/ukjent|<script>/iu);
blockedView.renderAutoOutputPayload({runId:"run_current",analysisBundleV2:{status:"partial",quality:{incomplete_field_ids:["insight"]}},analysisRuntime:proofTrace});
assert.match(host.innerHTML,/1 felt er holdt tilbake/iu);
assert.match(host.innerHTML,/Lim inn det nøyaktige utdraget/iu);
