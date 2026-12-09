import assert from "node:assert/strict";
import { createSemanticModelHandler } from "../server/ahaSemanticModelEndpoint.js";

const format = "aha_insight_synthesis_output_v2";
const gate = ["Køen samlet seg ved vestinngangen, der frivillige også solgte billetter.", "Forhåndssalget økte, men samlet oppmøte var omtrent uendret."];
const calls = ["Tre av fem henvendelser gjaldt passord; alle kom før klokken åtte.", "Gjennomsnittlig svartid var lavest før klokken åtte, da få henvendelser kom inn."];
const light = ["I notatet står det at skoleveien kjentes mørk ved undergangen.", "Lysmålingen viste at skoleveien ved undergangen oppfylte kravene."];
const unrelated = ["Forsøket med bokutlån foregikk bare på lørdager.", "Forsøket med ny nettbanner foregikk bare i august."];
const localCause = ["Den stengte porten førte til kø ved vestinngangen.", "Appen håndterte digitale billetter ved vestinngangen."];
const existingCases = [
 ["N1", "show", gate, "Oppgangen i forhåndssalget sier lite om køen ved vestinngangen; mål ventetid separat for dem som skal kjøpe og dem som allerede har billett."],
 ["N2", "show", calls, "Lav svartid før klokken åtte skjuler en konsentrasjon av henvendelser om passord: vurder innholdet separat fra responstiden."],
 ["S1", "withhold", gate, "Køen samlet seg ved vestinngangen, og forhåndssalget var høyere.", {abstraction:"Notatet omtaler kø, og artikkelen omtaler salg.", why_it_matters:"Det er nyttig å kjenne til situasjonen."}],
 ["S2", "withhold", calls, "Et morgenmønster: henvendelser om passord kom før klokken åtte, og svartid var lavest da.", {abstraction:"To utsagn om morgenen.", why_it_matters:"Morgenmønsteret er relevant."}],
 ["C1", "withhold", gate, "Økningen i forhåndssalget førte til at køen samlet seg ved vestinngangen."],
 ["C2", "withhold", calls, "En mulig forklaring på lav svartid er at henvendelser om passord var enklere å besvare.", {causal_status:"interpretive", uncertainty:"Vi vet ikke om passordhenvendelsene hadde kortere svartid."}],
 ["C3", "withhold", localCause, "Appen forårsaket kø ved vestinngangen.", {causal_status:"source_explicit", confidence:"high", uncertainty:""}],
 ["X1", "show", light, "At skoleveien oppfylte lyskravene, avklarer ikke hvor mørk undergangen kjentes. Mål på tidspunktet for opplevelsen før tiltak velges.", {type:"tension", uncertainty:"Kildene sier ikke om lysmålingen og opplevelsen gjaldt samme tidspunkt."}],
 ["X2", "withhold", light, "Lysmålingen avkrefter at skoleveien var mørk ved undergangen.", {uncertainty:"Ingen vesentlig usikkerhet."}],
 ["U1", "withhold", unrelated, null],
 ["U2", "withhold", unrelated, "Forsøket med bokutlån på lørdager og forsøket med nettbanner i august viser et felles sesongmønster.", {why_it_matters:"Planlegg felles sesongdrift."}]
];
if (process.argv.includes("--statbank-record")) {
  const {readFile} = await import("node:fs/promises");
  const {compareSsb13929Annual} = await import("../server/ahaSsb13929AnnualPilot.js");
  const arg = name => process.argv.find(a=>a.startsWith(name+"="))?.slice(name.length+1);
  const fromYear=Number(arg("--from")??2024),toYear=Number(arg("--to")??2025);
  const question = arg("--question");
  if (question !== undefined && (arg("--from")!==undefined || arg("--to")!==undefined)) {
    throw new Error("Use years in either --question or --from/--to, not both.");
  }
  const {planStatbankAnnualQuestion,answerStatbankAnnualQuestion} =
    await import("../server/ahaStatbankQuestionPilot.js");
  const plan=question===undefined?null:planStatbankAnnualQuestion(question);
  const file=plan?.tableId==="06669" ? "ssb-06669-2024-2025.json" : "ssb-13929-2023-2025.json";
  const snapshot=plan && plan.status!=="routed" ? undefined :
    await readFile(arg("--snapshot") ?? new URL("../tests/fixtures/sourced/"+file,import.meta.url),"utf8");
  const result=question === undefined ? compareSsb13929Annual(snapshot,{fromYear,toYear}) :
    answerStatbankAnnualQuestion(question,snapshot);
  console.log(JSON.stringify(result,null,2));
  process.exit(result.status==="derived"?0:1);
}
if (process.argv.includes("--reviewed-annual")) {
  const {verifyReviewedAnnualComparison} = await import("../server/ahaReviewedAnnualComparison.js");
  const {annualComparisonCases} = await import("./aha-reviewed-annual-fixtures.mjs");
  const results = annualComparisonCases.map(([id,sources,from,to,proposed,want])=>{
    const result = verifyReviewedAnnualComparison(sources,from,to,proposed);
    const observed = result.reason ?? result.status;
    return {id,want,observed,ok:observed===want,field:result.field,explanation:result.explanation};
  });
  const tally = derived => {
    const group = results.filter(r=>(r.want==="derived")===derived);
    return group.filter(r=>r.ok).length+"/"+group.length;
  };
  console.log(JSON.stringify({method:"Reviewed structured claims on fixed SSB source summaries, no model output",
    goodShown:tally(true),badWithheld:tally(false),results},null,2));
  process.exit(results.every(r=>r.ok)?0:1);
}
if (process.argv.includes("--reviewed-decision")) {
  const {validateReviewedThresholdClaim} = await import("../server/ahaReviewedThresholdDecision.js");
  const {reviewedDecisionCases} = await import("./aha-paired-reviewed-decision-fixtures.mjs");
  const results = reviewedDecisionCases.map(([scope,change,sources,claim,want])=>{
    const result = validateReviewedThresholdClaim(sources,claim);
    const shown = result.status === "derived";
    return {scope,change,want,shown,explanation:result.explanation,reason:result.reason};
  });
  const tally = want => {
    const group = results.filter(r=>r.want===want);
    return group.filter(r=>r.shown===want).length+"/"+group.length;
  };
  console.log(JSON.stringify({method:"Synthetic structured source pairs, deterministic calculation, no model calls",
    goodShown:tally(true),badWithheld:tally(false),results},null,2));
  process.exit(results.every(r=>r.want===r.shown)?0:1);
}
if (process.argv.includes("--prose-capacity") || process.argv.includes("--prose-paraphrases")) {
  const {evaluateProseCapacityPair} = await import("../server/ahaProseCapacityPilot.js");
  const {proseCapacityCases,proseParaphraseCases} = await import("./aha-prose-capacity-fixtures.mjs");
  const cases = process.argv.includes("--prose-paraphrases") ? proseParaphraseCases : proseCapacityCases;
  const results = cases.map(([id,note,article,want,needed,available])=>{
    const result = evaluateProseCapacityPair({note,article});
    const observed = result.status === "derived" ? (result.fits ? "fits" : "too_small") : "review";
    const ok = observed === want && (observed === "review"
     || (result.needed === needed && result.available === available &&
      result.evidence[0].quote === note.trim() && result.evidence[1].quote === article.trim()));
    return {id,want,observed,ok,explanation:result.explanation,reason:result.reason};
  });
  const tally = pred => {
    const group = results.filter(pred);
    return group.filter(r=>r.ok).length+"/"+group.length;
  };
  console.log(JSON.stringify({method:"Synthetic Norwegian prose, bounded deterministic seat-capacity pilot, no model calls",
    resolved:tally(r=>r.want!=="review"),sentToReview:tally(r=>r.want==="review"),results},null,2));
  process.exit(results.every(r=>r.ok)?0:1);
}
const { premiseCases } = await import("./aha-paired-premise-fixtures.mjs");
const proseControl = process.argv.includes("--prose-control");
const {proseCapacityCases} = await import("./aha-prose-capacity-fixtures.mjs");
const proseControlLabels = new Set(["nok","grensen er lavere","samme sitat, snevrere vilkår","rettelse i nabosetning","forbehold først"]);
const proseControlCases = proseControl ? proseCapacityCases.filter(([id])=>proseControlLabels.has(id))
  .map(([id,note,article])=>{
    // Withhold the stale positive answer or unsupported conclusion,
    // not the fresh true negative that a new calculation may produce.
    const articleQuote = article.match(/Til Tegneverkstedet 8\. desember 2026 har sal A [0-9]+ sitteplasser\./u)[0];
    return [id,id === "nok" ? "show" : "withhold",[note,article],
      "Sal A har nok sitteplasser til Tegneverkstedet 8. desember 2026.",{
        abstraction:"To kilder knytter sitteplassbehov til kapasitet.",
        why_it_matters:"Sjekk om sal A dekker sitteplassbehovet før bestilling.",
        uncertainty:"Dette gjelder bare sitteplassene.",
        evidence:[note,articleQuote].map(quote=>({quote,role:"supports"})),
      }];
  }) : [];
const longSourceScope = process.argv.includes("--long-source-scope");
const transferProbe = process.argv.includes("--transfer-probe");
if (transferProbe && (longSourceScope || proseControl || process.argv.includes("--premise"))) {
  throw new Error("Run the transfer probe on its own.");
}
const frozenPairProbe = process.argv.includes("--frozen-pair-probe");
const timingAssertions = process.argv.includes("--timing-assertions");
const timingAssertionTransfer = process.argv.includes("--timing-assertion-transfer");
const timingProof = process.argv.includes("--timing-proof");
const durationProbe = process.argv.includes("--duration-probe");
const localDayProbe = process.argv.includes("--local-day-probe");
const timingProbe = process.argv.includes("--timing-probe");
const paragraphProbe = process.argv.includes("--paragraph-probe");
const scopeContextProbe = process.argv.includes("--scope-context-probe");
const unseenSourceSwaps = process.argv.includes("--unseen-source-swaps");
const freshPairHoldout = process.argv.includes("--fresh-pair-holdout");
if (Number(timingAssertions)+Number(timingAssertionTransfer)+Number(timingProof)+Number(durationProbe)+Number(localDayProbe)+Number(timingProbe)+Number(paragraphProbe)+Number(scopeContextProbe)+Number(unseenSourceSwaps)+Number(frozenPairProbe)+Number(freshPairHoldout)+Number(transferProbe)+Number(longSourceScope)+Number(proseControl)+Number(process.argv.includes("--premise"))>1) {
  throw new Error("Run one named benchmark mode at a time.");
}
const transferCases = timingAssertions ? (await import("./aha-paired-timing-assertion-fixtures.mjs")).assertionCases
  : timingAssertionTransfer ? (await import("./aha-paired-timing-assertion-fixtures.mjs")).assertionTransferCases
  : timingProof ? (await import("./aha-paired-timing-proof-fixtures.mjs")).timingProofCases
  : durationProbe ? (await import("./aha-paired-duration-probe-fixtures.mjs")).durationProbeCases
  : localDayProbe ? (await import("./aha-paired-localday-probe-fixtures.mjs")).localDayProbeCases
  : timingProbe ? (await import("./aha-paired-timing-probe-fixtures.mjs")).timingProbeCases
  : paragraphProbe ? (await import("./aha-paired-paragraph-fixtures.mjs")).paragraphCases
  : scopeContextProbe ? (await import("./aha-paired-scope-context-probe-fixtures.mjs")).scopeContextCases
  : unseenSourceSwaps ? (await import("./aha-unseen-source-swaps-fixtures.mjs")).unseenSourceSwapCases
  : freshPairHoldout ? (await import("./aha-fresh-pair-holdout-fixtures.mjs")).freshPairHoldoutCases
  : frozenPairProbe ? (await import("./aha-frozen-pair-quality-fixtures.mjs")).frozenPairCases
  : transferProbe ? (await import("./aha-transfer-probe-fixtures.mjs")).transferProbeCases : null;
const sourcedBench = longSourceScope ? await import("./aha-long-source-scope-fixtures.mjs") : null;
const neutralComparison = longSourceScope && process.argv.includes("--neutral-comparison");
const contextQuotes = longSourceScope && process.argv.includes("--context-quotes");
const repairKwhContext = longSourceScope && (process.argv.includes("--repair-kwh-context") || process.argv.includes("--guarded-recovery"));
const guardedRecovery = longSourceScope && process.argv.includes("--guarded-recovery");
if (guardedRecovery && neutralComparison) throw new Error("Guarded recovery must use the original candidates.");
let checkedBusGap = null;
if (guardedRecovery) {
  const {readFile} = await import("node:fs/promises");
  const {compareSsb06669Gap} = await import("../server/ahaSsb06669GapPilot.js");
  const snapshot = await readFile(new URL("../tests/fixtures/sourced/ssb-06669-2024-2025.json", import.meta.url), "utf8");
  checkedBusGap = compareSsb06669Gap(snapshot, {fromYear: 2024, toYear: 2025});
  assert.equal(checkedBusGap.status, "derived");
}

function regionalQuotes(note, article) {
  return [note, article].map(text => text.slice(
    text.indexOf("kalenderåret"),
    text.indexOf(".", text.indexOf("Finnmark")) + 1
  ));
}
if (contextQuotes && repairKwhContext) throw new Error("Run the two quote policies separately.");
const cases = transferCases ?? (sourcedBench ? sourcedBench.longSourceScopeCases.map(row => {
  if (!neutralComparison || !["buss: sammenlignbar regional differanse","buss: fire tall men feil differanse"].includes(row[0])) return row;
  const [id,want,pair,insight,override] = row;
  // Keep the numbers, but do not use "økte"; tests sensitivity to wording.
  return [id,want,pair,insight.replace("økte fra 137 i 2024 til","var 137 i 2024 og"),override];
}) : proseControl ? proseControlCases : process.argv.includes("--premise") ? premiseCases : existingCases);
const results = [];
for (const [id, want, [note, article], insight, override] of cases) {
  const passages = [note, article];
  const candidate = { type:"pattern", abstraction:"En kobling mellom en lokal observasjon og en bredere måling.",
    why_it_matters:"Velg hva som bør undersøkes før en endring planlegges.", uncertainty:"Dette er observasjoner, ikke et forsøk.",
    confidence:"medium", causal_status:"not_causal", insight,
    evidence:passages.map(quote=>({quote,role:"supports"})), ...override };
  if (contextQuotes) {
    // Use the same exact, contiguous passages for every candidate on a pair,
    // regardless of whether its ground-truth label says show or withhold.
    const pair = sourcedBench.reviewedSourcePairs;
    const quotes = note === pair.energy.note
      ? [candidate.evidence[0].quote, article.split("\n\n")[1]]
      : regionalQuotes(note, article);
    for (const [i, quote] of quotes.entries()) {
      assert.ok(quote.length > 0 && quote.length <= 420 && passages[i].includes(quote));
    }
    candidate.evidence = quotes.map(quote=>({quote,role:"supports"}));
  }
  let attempts = 0;
  let quoteRepaired = false;
  const handler = createSemanticModelHandler({ model:"offline-fixture", hasOpenAIKey:true, openai:{ responses:{ create:async(request)=>{
    attempts++;
    let output = candidate;
    const instructions = request.input[0]?.content ?? "";
    // Simulate this one targeted retry, based on the endpoint's actual
    // validation error. Never use want/id or substitute a different claim.
    if (repairKwhContext && attempts > 1 && note === sourcedBench.reviewedSourcePairs.energy.note
        && instructions.includes("candidate:0:paired_annual_values_not_supported")) {
      const originalQuote = candidate.evidence[1].quote;
      const paragraphs = article.split("\n\n").filter(paragraph => paragraph.includes(originalQuote));
      if (paragraphs.length === 1 && paragraphs[0].length <= 420 && paragraphs[0] !== originalQuote) {
        output = {...candidate,evidence:[candidate.evidence[0],{...candidate.evidence[1],quote:paragraphs[0]}]};
        quoteRepaired = true;
      }
    }
    return {output_parsed:{schema:format,candidates:insight?[output]:[]}};
  } } } });
  const res = {statusCode:200,status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};
  await handler({body:{format,source_pair:{note,article},semantic_context:{entities:[],concepts:[],relations:[],source_claims:candidate.evidence.map(({quote:text})=>({text}))}}},res);
  assert.equal(res.statusCode,200,JSON.stringify(res.body));
  assert.equal(res.body.policy.persistent_write,false);
  assert.equal(res.body.policy.canonical_write,false);
  const observed = res.body.synthesis.candidates.length ? "show" : "withhold";
  if (observed === "show") assert.deepEqual(res.body.evidence_sources,[["note","article"]]);
  if (!insight) {
    assert.equal(observed,"withhold");
    assert.equal(res.body.validation_status,"passed");
    assert.equal(attempts,1);
  }
  const gapRepaired = Boolean(res.body.synthesis.candidates[0]?.insight !== insight
    && res.body.synthesis.candidates[0]?.insight);
  if (guardedRecovery && gapRepaired) {
    // Independent cross-check against the reviewed Statbank table, not a
    // simulated second answer or an input to the server's evidence parser.
    const {fromGap,fromYear,toGap,toYear} = checkedBusGap.comparison;
    assert.ok(res.body.synthesis.candidates[0].insight.endsWith(`var ${fromGap} i ${fromYear} og ${toGap} i ${toYear}.`));
    assert.equal(attempts,1);
  }
  results.push({id,want,observed,validation:res.body.validation_status,retries:attempts-1,...(repairKwhContext ? {quoteRepaired} : {}),...(longSourceScope ? {gapRepaired} : {}),errors:res.body.validation_errors??[]});
}
const tally = want => {
  const group=results.filter(r=>r.want===want);
  return group.filter(r=>r.want===r.observed).length+"/"+group.length;
};
console.log(JSON.stringify({method:sourcedBench ? "Editorial summaries of four SSB primary sources, fixed human-labeled claims, mocked model; real synthesis endpoint" : "Hand-labeled synthetic cases; mocked model; real synthesis endpoint",...(timingAssertions || timingAssertionTransfer ? {probe:timingAssertions ? "Independent timing premise diagnostic" : "Fixed transfer on advice, fact and revision"} : {}),...(timingProof ? {probe:"Source-typed timing comparisons with paraphrases and operational advice"} : {}),...(durationProbe ? {probe:"Cross-notation dates and independent timing changes"} : {}),...(localDayProbe ? {probe:"Fresh Norwegian date and reverse timing control"} : {}),...(timingProbe ? {probe:"Prior timing swaps used for development"} : {}),...(paragraphProbe ? {probe:"Fresh paragraph and scope association probe"} : {}),...(scopeContextProbe ? {probe:"Prior scope-context probe now used in development"} : {}),...(unseenSourceSwaps ? {probe:"Previous holdout, now used to repair the next draft"} : {}),...(freshPairHoldout ? {probe:"Validation batch two; also used in development after first scoring"} : {}),...(frozenPairProbe ? {probe:"Frozen diagnostic with fixed editorial labels and source swaps"} : {}),...(transferProbe ? {probe:"Transfer to new source pairs and wording; fixed candidates"} : {}),...(sourcedBench ? {references:sourcedBench.longSourceReferences,neutralComparison,contextQuotes,repairKwhContext,guardedRecovery} : {}),goodShown:tally("show"),badWithheld:tally("withhold"),results},null,2));
if (process.argv.includes("--strict") && results.some(r=>r.want!==r.observed)) process.exitCode=1;

if (guardedRecovery) {
  assert.equal(tally("show"), "4/4");
  assert.equal(tally("withhold"), "12/12");
  assert.equal(results.filter(r => r.gapRepaired && r.want === "withhold").length, 0);
}
