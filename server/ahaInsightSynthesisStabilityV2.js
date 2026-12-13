import { unsupportedAnnualWinner } from "./ahaGrowthContrast.js";
// ahaInsightSynthesisStabilityV2.js
// Shadow-only stability policy for Interpretation / Insight Synthesis V2.
// Keeps synthesis fail-closed while reducing stochastic semantic drift.

import { schedulePremiseMissing, explicitIsoCalendarYears, pairedTimingErrors, pairedDeadlineReview, pairedDeliveryObservationReview, datedEntranceObservation } from "./ahaPairedTimingV2.js";
import { pairedConditionErrors, pairedDaypartReview, pairedVisitGroupErrors } from "./ahaPairedConditionV2.js";
import { pairedWidthReview } from "./ahaPairedWidthDecisionV2.js";
import { dailyCountEvidence, reportedCooccurrenceEvidence } from "./ahaPairedDailyCountV2.js";
import { unsupportedCapacityMargin, datedCapacityMargin, driverSeatEvidence, ordinaryRoomEvidence, validatePairedSeatAssertions } from "./ahaProseCapacityPilot.js";
import { pairedTypedAnnualErrors } from "./ahaPairedAnnualFactsV2.js";
import { checkDescriptiveBusGap, checkSecondaryBusGap } from "./ahaPairedBusGapV2.js";
import { reviewablePairedClause, splitPairedContrasts } from "./ahaPairedClaimClausesV2.js";
import { overstatesRespondentPercentage, respondentRateEvidence, volunteerSampleErrors } from "./ahaPairedRespondentRateV2.js";
import { hasPlannedWorkAssertedComplete, documentDeferralEvidence } from "./ahaPairedCompletionStatusV2.js";
import { semanticContentTokens, reportedCountChange, comparisonClauses } from "./ahaInsightSynthesisContractV2.js";

const MAX_VALIDATION_ATTEMPTS = 4;
const SYNTHESIS_TEMPERATURE = 0.2;

const STABILITY_INSTRUCTION = [
  "STABILITY POLICY FOR SYNTHESIS V2:",
  "Bevar sentrale source-/canonical-begreper i insight og abstraction. Når SOURCE_TEXT eller SEMANTIC_CONTEXT allerede har et presist nøkkelbegrep, bruk dette begrepet eller en svært nær bøyningsvariant i stedet for et løsere synonym.",
  "Evidence må dekke hver hovedside av syntesen. Hvis insight kobler en metode/struktur med et observert resultat eller en begrensning, velg evidence quotes som eksplisitt dekker begge sidene; ikke utelat source-setningen som bærer et sentralt begrep.",
  "Når SOURCE_TEXT beskriver både et før-premiss om leveranser forsinket av koordinering, en senere lokal uavhengighet og feil ved grensesnitt, velg tre evidence quotes slik at alle tre sidene er eksplisitt dekket.",
  "Når SOURCE_TEXT sammenligner gjennomlesing med å hente fram innholdet fra hukommelsen og beskriver både opplevd vanskelighet og senere hukommelse, velg evidence quotes som eksplisitt dekker selve gjenhentingsmetoden og det samlede utfallet.",
  "For pattern, tension og generalization er causal_status=not_causal standardvalget. Velg source_explicit bare når minst én av kandidatens valgte evidence quotes selv inneholder eksplisitt kausalt språk for hele relasjonen. Relation-labels i SEMANTIC_CONTEXT er aldri nok alene.",
  "Når SOURCE_TEXT uttrykkelig begrenser kausal tolkning, bevar den operative source-formuleringen i insight eller uncertainty i stedet for å omskrive den til et løsere synonym. Dette er en del av selve forståelsen, ikke bare metadata.",
  "Før du returnerer kandidaten: kontroller at hvert sentralt konsept i syntesen er språklig synlig i insight/abstraction, at evidence faktisk dekker konseptene, og at causal_status samsvarer med ordlyden."
].join("\n");

const LIMITATION_RULES = Object.freeze([
  {
    source: /peker\s+ikke\s+ut[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    candidate: /peker\s+ikke\s+ut[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    id: "peker_ikke_ut"
  },
  {
    source: /fastslår\s+ikke[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    candidate: /fastslår\s+ikke[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    id: "fastslar_ikke"
  },
  {
    source: /identifiserer\s+ikke[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    candidate: /identifiserer\s+ikke[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    id: "identifiserer_ikke"
  },
  {
    source: /kan\s+ikke\s+fastslå[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    candidate: /kan\s+ikke\s+fastslå[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    id: "kan_ikke_fastsla"
  },
  {
    source: /uten\s+å\s+fastslå[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    candidate: /uten\s+å\s+fastslå[^.!?]{0,160}(?:årsak|årsaken|kausal|kausalitet)/i,
    id: "uten_a_fastsla"
  }
]);

const EVIDENCE_COVERAGE_RULES = Object.freeze([
  {
    source: /forsinket\s+av\s+koordinering/i,
    evidence: /forsinket\s+av\s+koordinering/i,
    id: "coordination_delay"
  },
  {
    source: /hente\s+fram\s+innholdet\s+fra\s+hukommelsen/i,
    evidence: /hente\s+fram\s+innholdet\s+fra\s+hukommelsen/i,
    id: "retrieval_method"
  },
  {
    source: /opplevde\s+arbeidet\s+som\s+vanskeligere,?\s+men\s+husket\s+mer\s+en\s+uke\s+senere/i,
    evidence: /opplevde\s+arbeidet\s+som\s+vanskeligere,?\s+men\s+husket\s+mer\s+en\s+uke\s+senere/i,
    id: "retrieval_outcome"
  }
]);

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function applyStabilityRequestPolicy(requestInput) {
  const request = clone(requestInput) || {};
  request.temperature = SYNTHESIS_TEMPERATURE;
  const input = Array.isArray(request.input) ? request.input : [];
  const firstSystem = input.find((item) => item && item.role === "system" && typeof item.content === "string");
  if (firstSystem) firstSystem.content = `${firstSystem.content}\n${STABILITY_INSTRUCTION}`;
  return request;
}

function candidateReviewText(candidate) {
  return [candidate?.insight, candidate?.abstraction, candidate?.uncertainty]
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .join(" ");
}

function languageMarkerCount(value, pattern) {
  return (String(value || "").toLowerCase().match(pattern) || []).length;
}

function primaryLanguage(value) {
  const text = String(value || "");
  const norwegian = languageMarkerCount(text, /\b(?:og|ikke|som|mens|samtidig|etter|før|blir|ble|har|kan|på|med|til|av|en|et|den|det)\b/giu);
  const english = languageMarkerCount(text, /\b(?:and|not|that|while|after|before|is|are|was|were|has|can|with|to|of|the|a|an)\b/giu);
  if (norwegian >= 3 && norwegian >= english * 2) return "no";
  if (english >= 3 && english >= norwegian * 2) return "en";
  return null;
}

// Match only insights that discuss friction at a boundary explicitly cited
// in their own source evidence; unrelated candidate themes are unaffected.
function omitsEvidenceBoundFrictionBoundary(candidate) {
  const friction = /\b(?:uenighet|konflikt|friksjon|feil|problem|disagreement|conflict|friction|error|bottleneck)\w*\b/i;
  const boundary = /\b(?:grens|ansvarsgrens|grensesnitt|interface|boundar)\w*\b/i;
  const insight = String(candidate?.insight || "");
  return friction.test(insight) && !boundary.test(insight)
    && (Array.isArray(candidate?.evidence) ? candidate.evidence : []).some((item) => {
      const quote = String(item?.quote || "");
      return friction.test(quote) && boundary.test(quote);
    });
}

// A lexical floor catches wholly disconnected evidence, not entailment.
const GENERIC_EVIDENCE_WORDS = new Set([
  "ikke", "bare", "viser", "dette", "disse", "slike", "hvert", "flere", "andre",
  "annet", "grunnlag", "relevant", "resultat", "resultater", "kilde", "kilden",
  "only", "some", "more", "other", "show", "shows", "these", "those", "than", "not",
  "source", "evidence", "result", "results", "relevant"
]);

function evidenceAnchorTokens(value) {
  return semanticContentTokens(value)
    .filter((word) => word.length >= 4 && /\p{L}/u.test(word) && !GENERIC_EVIDENCE_WORDS.has(word));
}

function hasCitedSupportAnchor(candidate) {
  const claim = new Set(evidenceAnchorTokens(candidate?.insight));
  const evidence = Array.isArray(candidate?.evidence) ? candidate.evidence : [];
  return evidence.some((item) => item?.role === "supports"
    && evidenceAnchorTokens(item.quote).some((word) => claim.has(word)));
}

// Recognize explicit Norwegian calendar phrases, not an arbitrary four-digit
// value. This checks citation coverage only, not which event the year belongs to.
function explicitCalendarYears(text) {
  const calendarPhrase = /(?:\b(?:i(?:\s+året)?|for|(?:kalender)?året|år)\s+|\b[0-3]?\d\.\s+(?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)\s+)((?:19|20)\d{2})\b(?![.,]\d|\s+(?:kr(?:oner)?|nok|prosent|kwh|mwh|kg|personer|innbyggere)\b|\s*%)/giu;
  return new Set([
    ...Array.from(String(text || "").matchAll(calendarPhrase), match => match[1]),
    ...explicitIsoCalendarYears(text),
  ]);
}

// Bounded Norwegian prose check, not a general table parser. This does
// not replace the reviewed-annual comparison or the Statbank adapter.
const annualInt = String.raw`(?:[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+|0|[1-9]\d*)`;
const annualYear = String.raw`(?:19|20)\d{2}`;
const annualRange = new RegExp(String.raw`\bfra\s+(${annualInt})\s+kWh\s+i\s+(${annualYear})\s+til\s+(${annualInt})\s+kWh\s+i\s+(${annualYear})\b`, "giu");
const datedValueFirst = new RegExp(String.raw`(?<![\d.,]|\d[ \u00a0\u202f])(${annualInt})\s+kWh\s+i\s+(${annualYear})\b`, "giu");
const datedYearFirst = new RegExp(String.raw`\bi\s+(${annualYear})\s+(?:var\s+(?:tallet|det|strømforbruket|forbruket|gjennomsnittet)|lå\s+(?:det|strømforbruket|forbruket|gjennomsnittet)\s+på)\s+(${annualInt})\s+kWh\b`, "giu");
const annualSourceValue = new RegExp(String.raw`(?<![\d.,]|\d[ \u00a0\u202f])(${annualInt})\s+(?:kWh\s+(?:i|for)|for)\s+(${annualYear})\b`, "giu");
const annualChange = new RegExp(String.raw`(?<![\p{L}\p{N}])(fall|nedgang|økning|oppgang|endring)\s+på\s+(${annualInt}(?:[,.]\d+)?)\s+kWh\b`, "giu");
function energyDenominators(text) {
  return new Set(Array.from(text.matchAll(/\bper\s+(husholdning|person|innbygger)\b/giu), ([, base]) => base.toLowerCase()));
}
const annualNumber = value => Number(value.replace(/[ \u00a0\u202f]/gu, "").replace(",", "."));

// Only explicit scope words are recognized. Mixed signals in the same cited
// passage are a reason to withhold, not a basis for selecting the nearest one.
function holidayHomeCoverage(text) {
  const include = /\b(?:(?:med|inkludert|inklusive)\s+fritidsboliger|boliger\s+og\s+fritidsboliger|fritidsboliger\s+(?:inngår|er\s+med))\b/iu.test(text);
  const exclude = /\b(?:(?:uten|ekskludert|ikke\s+(?:med|inkludert))\s+fritidsboliger|fritidsboliger\s+(?:inngår\s+ikke|er\s+ikke\s+med))\b/iu.test(text);
  return include && exclude ? "mixed" : include ? "included" : exclude ? "excluded" : "unspecified";
}

function pairedAnnualErrors(insight, supportQuotes) {
  const claimedDenominators = energyDenominators(insight);
  // A comparison warning can name both units without claiming that a
  // single series has both. This check applies to one explicit denominator.
  if (claimedDenominators.size !== 1 || !/\d\s*kWh\b/iu.test(insight)) return [];
  const [denominator] = claimedDenominators;
  const paragraphs = supportQuotes.flatMap(quote => quote.split(/\r?\n\s*\r?\n/u));
  const matchingParagraphs = paragraphs.filter(paragraph => {
    const witnessed = energyDenominators(paragraph);
    return /\bkWh\b/iu.test(paragraph) && witnessed.size === 1 && witnessed.has(denominator);
  });
  if (!matchingParagraphs.length) return ["paired_annual_denominator_not_supported"];
  const ranges = Array.from(insight.matchAll(annualRange));
  if (ranges.length > 1) return ["paired_annual_range_unclear"];
  let fromYear, toYear, fromValue, toValue;
  if (ranges.length) {
    const [, fromLiteral, start, toLiteral, end] = ranges[0];
    [fromYear, toYear] = [start, end];
    [fromValue, toValue] = [annualNumber(fromLiteral), annualNumber(toLiteral)];
  } else {
    // Independent year-value phrases may be presented latest year first.
    // Match grammatically adjacent pairs; never zip two bags of tokens.
    const pairs = new Map();
    for (const [year, literal] of [
      ...Array.from(insight.matchAll(datedValueFirst), ([, value, year]) => [year, value]),
      ...Array.from(insight.matchAll(datedYearFirst), ([, year, value]) => [year, value])
    ]) {
      const values = pairs.get(year) || new Set();
      values.add(annualNumber(literal));
      pairs.set(year, values);
    }
    if ([...pairs.values()].some(values => values.size !== 1)) return ["paired_annual_range_unclear"];
    if (pairs.size < 2) return [];
    if (pairs.size > 2) return ["paired_annual_range_unclear"];
    [fromYear, toYear] = [...pairs.keys()].sort();
    [fromValue] = pairs.get(fromYear);
    [toValue] = pairs.get(toYear);
  }
  if (!Number.isSafeInteger(fromValue) || !Number.isSafeInteger(toValue) || fromYear >= toYear) {
    return ["paired_annual_range_unclear"];
  }
  // Keep separate reference figures outside the comparison sentence from
  // overwriting the claimed scope of an explicit from/to pair.
  const scopeText = ranges.length
    ? insight.slice(0, ranges[0].index).split(/[.!?]\s+/u).at(-1)
      + insight.slice(ranges[0].index).split(/[.!?]\s+/u)[0]
    : insight;
  const scope = holidayHomeCoverage(scopeText);
  if (scope === "mixed") return ["paired_annual_coverage_unclear"];
  const rows = matchingParagraphs.flatMap(paragraph => {
    if (/\b(?:omtrent|rundt|cirka|anslagsvis)\b/iu.test(paragraph)) return [];
    return paragraph.split(/\r?\n|(?<=[.!?])\s+/u).flatMap(row => {
      const from = new Set(), to = new Set();
      for (const [, literal, year] of row.matchAll(annualSourceValue)) {
        if (year === fromYear) from.add(annualNumber(literal));
        if (year === toYear) to.add(annualNumber(literal));
      }
      return from.size && to.size ? [{from, to, coverage: holidayHomeCoverage(paragraph)}] : [];
    });
  });
  // A quote listing unrelated numbers, or conflicting values for the same
  // year in a row, must not certify the pair.
  if (!rows.length || rows.some(({from, to}) =>
    from.size !== 1 || to.size !== 1 || !from.has(fromValue) || !to.has(toValue))) {
    return ["paired_annual_values_not_supported"];
  }
  if (rows.some(({coverage}) => coverage === "mixed" || (scope !== "unspecified" && coverage !== scope))
      || new Set(rows.map(({coverage}) => coverage).filter(value => value !== "unspecified")).size > 1) {
    return ["paired_annual_coverage_not_supported"];
  }
  const delta = toValue - fromValue;
  const before = ranges.length ? insight.slice(0, ranges[0].index).trimEnd() : "";
  if ((/(?<![\p{L}\p{N}])(?:falt|sank|gikk ned)$/iu.test(before) && delta >= 0)
      || (/(?<![\p{L}\p{N}])(?:steg|økte|gikk opp)$/iu.test(before) && delta <= 0)) {
    return ["paired_annual_change_incorrect"];
  }
  const invalidChange = Array.from(insight.matchAll(annualChange)).some(([, kind, amount]) => {
    const direction = kind.toLowerCase();
    return annualNumber(amount) !== Math.abs(delta)
      || (/^(?:fall|nedgang)$/u.test(direction) && delta >= 0)
      || (/^(?:økning|oppgang)$/u.test(direction) && delta <= 0);
  });
  return invalidChange ? ["paired_annual_change_incorrect"] : [];
}

// Target explicit from/to claims. A reference to an alternate measure or
// housing type in a separate sentence is not the series being compared.
const energyScopeRange = new RegExp(String.raw`\bfra\s+(${annualInt})(?:\s+kWh)?(?:\s+i\s+${annualYear})?\s+til\s+(${annualInt})\s+kWh\b`, "giu");
const totalEnergyScope = /(?<!\p{L})(?:samlet|total[et]?)\s+energi(?:forbruk(?:et)?)?\b|\binkludert\s+ved\b/iu;
const housingTypes = [
  /\benebolig(?:en|er|ene)?\b/iu,
  /\brekkehus(?:et|ene)?\b/iu,
  /\bblokkleilighet(?:en|er|ene)?\b/iu
];
const scopedSentences = text => text.split(/(?<=[.!?])\s+|\r?\n/u);
const kwhFigure = new RegExp(String.raw`(?<![\d.,]|\d[ \u00a0\u202f])(${annualInt})(?!\d|[.,]\d)`, "gu");

function pairedEnergyScopeErrors(insight, supportQuotes) {
  const rows = supportQuotes.flatMap(scopedSentences).flatMap(sentence => sentence.split(";"));
  const errors = new Set();
  for (const sentence of scopedSentences(insight)) {
    for (const [, start, end] of sentence.matchAll(energyScopeRange)) {
      const housing = housingTypes.filter(pattern => pattern.test(sentence));
      if (!housing.length && !totalEnergyScope.test(sentence)) continue;
      const matchingRows = rows.filter(row => {
        if (!/\bkWh\b/iu.test(row) || /\b(?:ikke|unntatt|utenom|ekskludert)\b/iu.test(row)) return false;
        const values = new Set(Array.from(row.matchAll(kwhFigure), ([, amount]) => annualNumber(amount)));
        return values.has(annualNumber(start)) && values.has(annualNumber(end));
      });
      const hasMeasure = totalEnergyScope.test(sentence);
      const measureRows = hasMeasure ? matchingRows.filter(row => totalEnergyScope.test(row)
        && !/\b(?:elektrisitet|strømforbruk(?:et)?)\b/iu.test(row)) : matchingRows;
      if (hasMeasure && !measureRows.length) errors.add("paired_energy_measure_not_supported");
      if (housing.length && !measureRows.some(row => housing.every(pattern => pattern.test(row))
          && housingTypes.filter(pattern => pattern.test(row)).length === housing.length)) {
        errors.add("paired_energy_population_not_supported");
      }
    }
  }
  return [...errors];
}

// A reiser-per-innbygger range in this form must cite a value attached
// to the same place and year within one sentence, not just cite both figures.
const busAnnualClaim = /(?:^|[.!?]\s+)([\p{Lu}][\p{L}-]+)\s+gikk\s+fra\s+(\d+)\s+til\s+(\d+)\s+reiser\s+med\s+fylkeskommunale\s+bussruter\s+per\s+innbygger\s+fra\s+((?:19|20)\d{2})\s+til\s+((?:19|20)\d{2})\b/gu;
const busAnnualEvidence = /\bi\s+((?:19|20)\d{2})\s+hadde\s+([\p{L}-]+)\s+(\d+)\s+reiser\s+med\s+fylkeskommunale\s+bussruter\s+per\s+innbygger\b/giu;

function pairedBusAnnualErrors(insight, supportQuotes) {
  const claims = [...insight.matchAll(busAnnualClaim)];
  if (!claims.length) return [];
  const evidence = supportQuotes.flatMap(quote => Array.from(quote.matchAll(busAnnualEvidence)));
  const isSupported = (place, year, amount) => {
    const fits = new Set(evidence.filter(([, y, area]) => y === year && area.toLowerCase() === place.toLowerCase())
      .map(([, , , value]) => value));
    return fits.size === 1 && fits.has(amount);
  };
  return claims.some(([, place, start, end, from, to]) =>
    from >= to || !isSupported(place, from, start) || !isSupported(place, to, end))
    ? ["paired_bus_annual_values_not_supported"] : [];
}

// High-precision tally for two simple declarative clauses. It does not
// decide whether a new connection is true; existing evidence checks still run.
const recapFiller = new Set(["seg", "inn", "der", "her", "da", "sier", "meldte", "forteller"]);
const recapWords = text => [...new Set(semanticContentTokens(
  text.replace(/\b(?:var|ble)\s+høyere\b/giu,"økte")
      .replace(/\b(?:var|ble)\s+lavere\b/giu,"falt")
).filter(token => !recapFiller.has(token)))];
// Only plural forms of -else nouns are equated. Do not stem arbitrary
// content words (or change count, negation or scope markers).
const recapNoun = word => word.endsWith("elsene") ? word.slice(0,-2)+"r" : word;
const numberWords = new Map(["null","en","to","tre","fire","fem","seks","sju","åtte","ni","ti","elleve","tolv"].map((word,i)=>[word,i]));
function affirmsMajority(line) {
  if (/\b(?:ikke|ingen|under halvparten)\b/iu.test(line)) return false;
  const count = line.toLowerCase().match(/^\s*(\d{1,4}|[\p{L}]+)\s+av\s+(\d{1,4}|[\p{L}]+)(?=\s)/u);
  if (!count) return false;
  const read = word => /^\d+$/u.test(word) ? Number(word) : numberWords.get(word);
  const part = read(count[1]), whole = read(count[2]);
  return part > whole/2 && part <= whole;
}
const recapNumbers = value => String(value).match(/(?<![\p{L}\p{N}])\d+(?:[.,:]\d+)*(?![\p{L}\p{N}])/gu) ?? [];
const relationCue = /\b(?:avklarer|avkrefter|gjelder bare|skiller|skjuler|utelukker|dermed|derfor|betyr at|kan ikke|er ikke|sier lite om|må vurderes|ulike mål|ikke det samme|til forskjell fra|bør)\b/iu;
const genericRationale = /^(?:det|dette)\s+(?:(?:er|blir)\s+(?:nyttig|viktig)\s+å\s+(?:vite|kjenne\s+til)(?:\s+(?:dette|situasjonen|saken|konteksten))?|gir\s+(?:(?:en|et)\s+)?(?:(?:nyttig|viktig|bedre)\s+)?(?:bakgrunn|kontekst|oversikt|grunnlag))\.?$|^[\p{L}-]{3,35}\s+er\s+(?:relevant|viktig|nyttig)\.?$/iu;

function isPairedSummaryOnly(candidate, quotesBySource) {
  if (candidate.causal_status !== "not_causal" ||
      !genericRationale.test(candidate.why_it_matters) ||
      relationCue.test(candidate.insight) || relationCue.test(candidate.abstraction)) return false;
  const insight = candidate.insight.replace(/^(?:[\p{L}]+\s+){0,3}[\p{L}]+:\s*/u,"").replace(/\.$/u,"");
  const clauses = insight.split(/\s*,\s*(?:og\s+|samtidig som\s+)|;\s*|(?<=\p{L})\.\s+(?=\p{Lu})/iu);
  if (clauses.length !== 2 || clauses.some(clause => /[.!?;:]/u.test(clause))) return false;
  const owner = clauses.map(clause => {
    const majority = /^de fleste\s+/iu.test(clause);
    const words = recapWords(clause.replace(/^de fleste\s+/iu,"")).map(recapNoun);
    if (words.length < 2) return null;
    const matched = ["note","article"].filter(key => quotesBySource[key].some(quote => {
      const passages = majority ? quote.split(/(?<=[.!?])\s+|[;\n]/u) : [quote];
      return passages.some(line=>{
        if (majority && !affirmsMajority(line) && !/^de fleste\s+/iu.test(line.trim())) return false;
        const sourceWords = new Set(recapWords(line).map(recapNoun));
        return words.every(word => sourceWords.has(word));
      });
    }));
    if (matched.length < 2) return matched[0] ?? null;
    // Short figures are absent from the lexical tokens. When both quotes
    // use the same vocabulary, disambiguate with written numbers in a
    // single supporting sentence, not another number elsewhere in a quote.
    const values = recapNumbers(clause);
    if (!values.length || majority) return null;
    const numericOwners = matched.filter(key=>quotesBySource[key].some(quote=>
      scopedSentences(quote).some(line=>{
        const sourceWords = new Set(recapWords(line).map(recapNoun));
        const sourceNumbers = new Set(recapNumbers(line));
        return words.every(word=>sourceWords.has(word)) && values.every(number=>sourceNumbers.has(number));
      })
    ));
    return numericOwners.length === 1 ? numericOwners[0] : null;
  });
  return owner.every(Boolean) && owner[0] !== owner[1];
}

// A physical reading can disprove another physical reading, not a
// separately reported perception. Catch explicit, narrow refutation forms.
const perceptionReport = /\b(?:kjentes|føltes|opplevde|opplevdes|oppfattet|oppfattes)\b/iu;
const physicalInstrument = /(?<!\p{L})(?:(?:lys|lyd|støy|temperatur|fukt|fuktighets|luftkvalitets)måling(?:en|ene|er)?|termometer(?:et|et[s])?)\b/giu;
const physicalReading = /\b(?:målt til|målte|holdt|oppfylte|oppfyller|overholdt|under grenseverdien|over grenseverdien)\b|\d\s*(?:lux|dB|desibel|grader|°\s*C)\b/iu;
const objectiveTarget = /\b(?:grenseverdien|kravene|terskelen|standardkravet|lå over|lå under|målt til)\b|\d\s*(?:lux|dB|desibel|grader|°\s*C)\b/iu;
const directRefutation = /^(?<subject>[^.!?;:]{1,110}?)\s+(?:avkrefter|avkreftet|motbeviser|motbeviste|utelukker|utelukket)\s+at\s+(?<target>[^.!?;:]{1,340})/iu;
const reportedExperienceWrong = /^(?<subject>[^.!?;:]{1,110}?)\s+(?:viser|beviser|fastslår|slår fast)\s+at\s+(?<target>[^.!?;:]{1,300}?)\s*,?\s+(?:tok feil|har tatt feil)(?=[.!?]|$)/iu;
const instruments = text => Array.from(text.matchAll(physicalInstrument), ([word]) => word.toLowerCase().replace(/(?:en|ene|er)$/u,""));

const numericalTemperature = /(?<!\d)(?<degrees>\d{1,2}(?:,\d)?)\s*(?:grader|°\s*C)(?!\p{L})/iu;
const temperaturesDismiss = /^siden\s+(?<premise>[^.!?]{3,100}?),\s*(?:kan|bør)\s+(?:vi|man)\s+se bort fra\s+(?<target>[^.!?]{6,160})/iu;
const reportedTemperature = /\b(?:kulde|varme|kaldt|varmt|kjølig)\b/iu;
const reportedTemperatureKey = text => /\b(?:kulde|kaldt|kjølig)\b/iu.test(text) ? "cold" :
  /\b(?:varme|varmt)\b/iu.test(text) ? "warm" : null;
const perceivedWords = /\b(?:opplevelse(?:n|r)?|følelse(?:n|r)?)\s+av\b/iu;
const normalizedExperienceToken = word => word.replace(/(?<=\p{L}{6})(?:enes|ene|ets|et)$/u,"");
function numericReadingDismissesExperience(sentence, quotesBySource) {
  const refutation = temperaturesDismiss.exec(sentence);
  if (!refutation) return false;
  const degrees = numericalTemperature.exec(refutation.groups.premise)?.groups?.degrees;
  const target = refutation.groups.target;
  if (!degrees || !perceivedWords.test(target) || !reportedTemperature.test(target) ||
      /\b(?:ikke|ingen)\b/iu.test(target)) return false;
  const theme = reportedTemperatureKey(target);
  const terms = new Set(evidenceAnchorTokens(target).map(normalizedExperienceToken));
  return [["note","article"],["article","note"]].some(([measured,reported])=>
    quotesBySource[measured].some(quote=>scopedSentences(quote).some(line=>
      numericalTemperature.exec(line)?.groups?.degrees===degrees &&
      instruments(line).length>0 && physicalReading.test(line) && !perceptionReport.test(line) &&
      !qualification.test(line))) &&
    quotesBySource[reported].some(quote=>scopedSentences(quote).some(line=>
      (perceptionReport.test(line) || /\bsyntes\b/iu.test(line)) && reportedTemperatureKey(line)===theme &&
      evidenceAnchorTokens(line).map(normalizedExperienceToken).some(word=>terms.has(word)))));
}

function measurementOverrulesExperience(candidate, quotesBySource) {
  return scopedSentences(candidate.insight).some(sentence => {
    if (numericReadingDismissesExperience(sentence, quotesBySource)) return true;
    const refutation = directRefutation.exec(sentence) ?? reportedExperienceWrong.exec(sentence);
    if (!refutation) return false;
    const {subject,target} = refutation.groups;
    if (/\b(?:ikke|ingen)\b/iu.test(subject) || (!perceptionReport.test(target) && objectiveTarget.test(target))) return false;
    const claimedInstrument = instruments(subject);
    if (!claimedInstrument.length) return false;
    const targetTerms = new Set(evidenceAnchorTokens(target));
    return [["note","article"],["article","note"]].some(([measured,reported]) => {
      const standardized = quotesBySource[measured].some(quote =>
        physicalReading.test(quote) && !perceptionReport.test(quote) &&
        instruments(quote).some(word => claimedInstrument.includes(word)));
      if (!standardized) return false;
      return quotesBySource[reported].some(quote => scopedSentences(quote).some(statement => {
        const reportedPerception = perceptionReport.exec(statement);
        if (!reportedPerception) return false;
        const description = statement.slice(reportedPerception.index+reportedPerception[0].length);
        const descriptionTerms = new Set(evidenceAnchorTokens(description));
        const sourceTerms = new Set(evidenceAnchorTokens(statement));
        return [...targetTerms].filter(word=>sourceTerms.has(word)).length >= 2
          && [...targetTerms].some(word=>descriptionTerms.has(word));
      }));
    });
  });
}

// In these explicit explanation forms, uncertainty about the link does
// not license a new fact about the proposed cause.
const explanationPremise = /(?:\b(?:en\s+)?mulig forklaring\b[^.!?;:]{0,95}?\s+(?:er|var)\s+at|\bkan skyldes at)\s+([^.!?;:]{5,225})/iu;
const premisePredicator = /\s+(?:er|var|ble|blir|har|hadde|fikk|måtte|kunne|krevde)\s+/iu;
const qualification = /\b(?:ikke|ingen|aldri|ukjent|usikker(?:t)?|uavklart|hypotese|kanskje|kan ha|kan være|uten å|spurt(?:e)? om|undersøk(?:te|er) om|vurder(?:te|er) om)\b/iu;
const premiseRevisionLabel = /^\s*(?:rettelse|korrigering|oppdatert):\s*/iu;
const comparablePremise = text => text.trim().replace(/[.!]$/u, "").replace(/\s+/gu, " ").toLowerCase();

// Treat a scoped withdrawal as a correction even without a "Rettelse:"
// label. Do not transfer it to another subject, measure, or time period.
const scopedWithdrawal = /^opplysningen om (?:de )?(?:ekstra|flere) (?<measure>[\p{L}-]+) gjelder ikke (?<target>.+?) i (?<period>[\p{L}]+)$/iu;
const additionalPremise = /^(?<actor>.+?) (?:fikk|hadde) (?:flere|ekstra) (?<measure>[\p{L}-]+) i (?<period>[\p{L}]+)$/iu;
const pluralHead = word=>word.replace(/(?:ene|er)$/u,"");
function withdrawsExactScopedPremise(line, affirm) {
  const change=scopedWithdrawal.exec(comparablePremise(line))?.groups;
  const earlier=additionalPremise.exec(affirm)?.groups;
  return change && earlier && change.target===earlier.actor && change.period===earlier.period &&
    pluralHead(change.measure)===pluralHead(earlier.measure);
}

const waitMonth = "januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember";
const waitPeriod = `(?: i (?<period>${waitMonth}))?`;
const waitReading = new RegExp(`^ventetiden (?:på|ved|for) (?<scope>.+?) ble (?<direction>kortere|lengre|lenger)${waitPeriod}$`,"iu");
const waitComparison = new RegExp(`^(?<first>[^,.!?]{3,100}?) og (?<direction>kortere|lengre|lenger) ventetid er (?:to )?ulike mål (?:på|ved|for) (?<scope>.+?)${waitPeriod}$`,"iu");
const waitDirection = value=>value.toLowerCase()==="kortere" ? "down" : "up";
function citedWaitDirectionConflicts(candidate, quotesBySource) {
  const readings=[...quotesBySource.note,...quotesBySource.article]
    .flatMap(scopedSentences).map(line=>waitReading.exec(comparablePremise(line))?.groups).filter(Boolean);
  return scopedSentences(candidate.insight).some(line=>{
    const claim=waitComparison.exec(comparablePremise(line))?.groups;
    if (!claim) return false;
    const related=readings.filter(fact=>fact.scope===claim.scope && (!claim.period || claim.period===fact.period));
    // An omitted period cannot select whichever of two periods fits the claim.
    const directions=new Set(related.map(fact=>waitDirection(fact.direction)));
    return directions.size>0 && (directions.size!==1 || !directions.has(waitDirection(claim.direction)));
  });
}


function premiseWithdrawnInSource(premise, split, quote, source) {
  // Require the whole proposition on both sides, preserving the named
  // subject, finite verb, and all words that limit its scope.
  const affirm = comparablePremise(premise);
  if (!scopedSentences(quote).some(line=>comparablePremise(line)===affirm)) return false;
  const pivot = split.index + split[0].length;
  const denial = comparablePremise(premise.slice(0,pivot) + "ikke " + premise.slice(pivot));
  const start = source.indexOf(quote);
  if (start < 0) return false;
  // Explicit corrections can live in a later paragraph. A correction
  // inside a long quote must count too, as long as it follows the premise.
  let sawAffirmation = false;
  for (const line of scopedSentences(source.slice(start))) {
    if (comparablePremise(line)===affirm) sawAffirmation = true;
    if (sawAffirmation && ((premiseRevisionLabel.test(line) &&
        comparablePremise(line.replace(premiseRevisionLabel, ""))===denial) ||
        withdrawsExactScopedPremise(line, affirm))) return true;
  }
  return false;
}

function explicitCausalPremiseErrors(candidate, quotesBySource, sourcePair) {
  const errors = new Set();
  const fields = ["insight", "abstraction", "why_it_matters", "uncertainty"];
  for (const field of fields) for (const sentence of scopedSentences(candidate[field])) {
    const hasHeadline = field === "insight";
    if (!hasHeadline && (sentence.endsWith("?") || /^(?:(?:undersøk|sjekk|avklar|vurder)\s+om\b|(?:det\s+er\s+)?(?:uavklart|ukjent|usikkert)\s+om\b)/iu.test(sentence))) continue;
    // In secondary fields, inspect explicit hypotheses without mistaking
    // ordinary decision advice using "fordi" for causal evidence.
    const premise = explanationPremise.exec(sentence)?.[1] ??
      (hasHeadline && candidate.causal_status === "interpretive" ? /\bfordi\s+([^.!?;:]{5,225})/iu.exec(sentence)?.[1] : null);
    if (!premise) continue;
    const split = premisePredicator.exec(premise);
    if (!split) continue;
    const subject = evidenceAnchorTokens(premise.slice(0,split.index));
    const predicate = evidenceAnchorTokens(premise.slice(split.index+split[0].length));
    if (!subject.length || !predicate.length) continue;
    const required = evidenceAnchorTokens(premise);
    // Require the actual subject/predicate in the same affirmed passage.
    // Shared topics, uncited anecdotes and two half-matching quotes do not qualify.
    const supporting = ["note", "article"].flatMap(side => quotesBySource[side]
      .filter(quote => quote.split(/(?<=[.!?])\s+|[;\n]/u).some(line => {
        if (qualification.test(line) || line.trimEnd().endsWith("?")) return false;
        const words = evidenceAnchorTokens(line);
        return words.some((_,i)=>required.every((word,j)=>words[i+j]===word));
      })).map(quote=>({side,quote})));
    if (!supporting.length) errors.add("paired_causal_premise_not_cited");
    if (supporting.some(({side,quote})=>premiseWithdrawnInSource(premise, split, quote, sourcePair[side]))) {
      errors.add("paired_causal_premise_corrected");
    }
  }
  return errors;
}

// Saying that two examples share a season requires a recurring
// time-of-year in both quotes. A day of week alone cannot establish it.
const commonSeasonalClaim = /\b(?:viser|deler|har|utgjør|danner)\s+(?:et\s+)?(?:felles|samme)\s+sesongmønster\b/iu;
const recurringYear = /(?<!\p{L})(?:hvert\s+år|årlig|år\s+etter\s+år|gjentar\s+seg\s+hvert\s+år)(?!\p{L})/iu;
const seasonNames = /(?<!\p{L})(?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember|våren|sommeren|høsten|vinteren)\b/giu;
const seasonsIn = text => new Set(Array.from(text.matchAll(seasonNames), ([name])=>name.toLowerCase()));
const namedSharedMonth = /^(?<month>[\p{L}]+)\s+er\s+(?:en\s+)?(?:fast\s+)?fellesmåned\s+for\s+(?<subjects>[^.!?;:]{3,160})/iu;
const visibleAssertionFields = ["insight", "abstraction", "why_it_matters", "uncertainty"];
// A verbatim excerpt can predate a correction elsewhere in the same source.
// Keep revisions local to one actor, measure and reporting period.
const reportedCount = /^([\p{L}-]+(?: [\p{L}-]+){0,5}) registrerte (?:(anslagsvis|omtrent|cirka|rundt|minst|høyst) )?(\d{1,9}) ([\p{L}-]+(?: [\p{L}-]+){0,3}) i ([\p{L}]+(?: \d{4})?|\d{4})$/u;

// Normalize the period position for both source readings and claims.
function periodLast(text) {
  return text.replace(/^i ([\p{L}]+(?: \d{4})?|\d{4}) registrerte ([\p{L}-]+(?: [\p{L}-]+){0,5}?) ((?:flere |færre |like mange |(?:anslagsvis |omtrent |cirka |rundt |minst |høyst )?\d{1,9} )[\p{L}-]+(?: [\p{L}-]+){0,3}?)( (?:enn|som) .+)?$/u,
    "$2 registrerte $3 i $1$4");
}

// Only an adjacent explicit record in this same text can establish the
// subject of "tallet". Never carry context between quotes or sources.
const countReference = /^i ([\p{L}]+(?: \d{4})?|\d{4}) var (?:tallet|antallet) (?:(anslagsvis|omtrent|cirka|rundt|minst|høyst) )?(\d{1,9})$/u;

function countReadings(text) {
  const readings = [];
  let previous = null;
  for (const line of scopedSentences(text)) {
    const revision = premiseRevisionLabel.test(line);
    const normalized = comparablePremise(line.replace(premiseRevisionLabel,""));
    const match = reportedCount.exec(periodLast(normalized));
    if (match) {
      const [,actor,qualifier,value,measure,period] = match;
      const record = {key:[actor,measure,period].join("|"),qualifier,value,revision};
      readings.push(record);
      previous = /\b(?:og|eller)\b/u.test(actor+" "+measure) ? null : {actor,measure,record};
      continue;
    }
    const reference = countReference.exec(normalized);
    if (previous && reference) {
      const [,period,qualifier,value] = reference;
      const {actor,measure,record} = previous;
      readings.push({key:[actor,measure,period].join("|"),qualifier,value,revision,anchor:record});
    }
    previous = null;
  }
  return readings;
}

function currentScopedReadings(readings,key) {
  const matching = readings.filter(item=>item.key === key);
  return matching.slice(Math.max(0,matching.findLastIndex(item=>item.revision)));
}

const countComparison = /^([\p{L}-]+(?: [\p{L}-]+){0,5}) registrerte (flere|færre|like mange) ([\p{L}-]+(?: [\p{L}-]+){0,3}) i ([\p{L}]+(?: \d{4})?|\d{4}) (?:enn|som) (?:i )?([\p{L}]+(?: \d{4})?|\d{4})$/u;

// A comparison needs two separately cited, current observations. A lower
// or upper bound can establish a strict ordering, an estimate cannot.
function countInterval(sources,key) {
  let low = 0, high = Infinity;
  const citedBy = new Set();
  for (const {source,readings,cited} of sources) {
    for (const item of currentScopedReadings(readings,key)) {
      if (item.qualifier && !["minst","høyst"].includes(item.qualifier)) return null;
      const value = Number(item.value);
      if (item.qualifier !== "høyst") low = Math.max(low,value);
      if (item.qualifier !== "minst") high = Math.min(high,value);
      if (cited.some(q=>q.key === key && q.value === item.value && q.qualifier === item.qualifier)) citedBy.add(source);
      else return null;
    }
  }
  return low <= high && citedBy.size ? {low,high,citedBy} : null;
}

function readComparison(line) {
  const match = countComparison.exec(periodLast(comparablePremise(line)));
  if (!match) return reportedCountChange(line);
  const [,actor,direction,measure,left,right] = match;
  return {actor,direction,measure,left,right};
}

// Limit segmentation to generated assertions containing a complete
// comparison. Preserve the original source sentences and evidence quotes.
function comparisonAssertions(field) {
  return scopedSentences(String(field ?? "")).flatMap(line=>{
    const parts = comparisonClauses(line);
    return parts.length > 1 && parts.some(readComparison) ? parts : [line];
  });
}

function unsupportedCountComparison(candidate,quotes,pair) {
  const claims = visibleAssertionFields.flatMap(field=>comparisonAssertions(candidate[field]))
    .map(readComparison).filter(Boolean);
  if (!claims.length) return false;
  const sources = ["note","article"].map(source=>({
    source, readings:countReadings(pair[source]), cited:quotes[source].flatMap(countReadings)
  }));
  return claims.some(({actor,direction,measure,left,right})=>{
    const interval = period=>countInterval(sources,[actor,measure,period].join("|"));
    const a = interval(left), b = interval(right);
    if (left === right || !a || !b || new Set([...a.citedBy,...b.citedBy]).size !== 2) return true;
    if (direction === "flere") return a.low <= b.high;
    if (direction === "færre") return a.high >= b.low;
    return a.low !== a.high || b.low !== b.high || a.low !== b.low;
  });
}

// Attributed assessments must retain the speaker, subject and judgment.
// A correction only supersedes the same speaker's assessment of that subject.
const assessmentPattern = /^([\p{L}-]+(?: [\p{L}-]+){0,5}) (vurderer|vurderte) ([\p{L}-]+(?: [\p{L}-]+){0,5}) som (.+)$/u;
const opinionPattern = /^([\p{L}-]+(?: [\p{L}-]+){0,5}) (mener|mente) at ([\p{L}-]+(?: [\p{L}-]+){0,5}?) (er|var) (.+)$/u;

// Normalize only complete adequacy judgments. Keep modality, negation
// and the time of both the attribution and the assessment explicit.
const adequacy = /^(?:(kanskje|trolig|sannsynligvis) )?(nok|tilstrekkelig|ikke nok|ikke tilstrekkelig|utilstrekkelig)$/u;
// Only split contrasts when each side names its own speaker and judgment.
// Otherwise the trailing words may qualify the first assessment.
function assessmentClauses(sentence) {
  const parts = sentence.split(/,\s+(?:men|mens)\s+|;\s*/iu);
  if (parts.length === 1) return parts;
  return parts.every(part=>{
    const statement = comparablePremise(part.replace(premiseRevisionLabel,""));
    return assessmentPattern.test(statement) || opinionPattern.test(statement);
  }) ? parts : [sentence];
}

function assessments(text) {
  const result = [];
  for (const line of scopedSentences(text).flatMap(assessmentClauses)) {
    const statement = comparablePremise(line.replace(premiseRevisionLabel,""));
    const direct = assessmentPattern.exec(statement);
    const opinion = direct ? null : opinionPattern.exec(statement);
    if (!direct && !opinion) continue;
    const [,speaker,verb,subject] = direct ?? opinion;
    const judgment = direct ? direct[4] : opinion[5];
    const match = adequacy.exec(judgment);
    const past = verb === "vurderte" || verb === "mente";
    const time = past ? "var" : "er";
    const key = [speaker,time,subject,opinion?.[4] ?? time];
    const equivalent = match && (!opinion || opinion[4] === time);
    const normalized = equivalent && (["nok","tilstrekkelig"].includes(match[2]) ? "nok" : "ikke nok");
    const meaning = equivalent
      ? [match[1],normalized].join("|")
      : [verb,judgment].join("|");
    const stance = equivalent && !match[1] ? normalized : judgment;
    result.push({key:key.join("|"),judgment:meaning,revision:premiseRevisionLabel.test(line),
      speaker,time,subject,stance,subjectTime:opinion?.[4] ?? time});
  }
  return result;
}

// Different words alone do not establish disagreement. Only compare
// explicit positions on the same scale, in adjacent attributed clauses.
const stancePairs = [["lav","høy"],["lavt","høyt"],["realistisk","urealistisk"],["nok","ikke nok"]];
const agreementClaim = /^(de|alle tre|de tre|[\p{L}-]+(?: [\p{L}-]+){0,5} og [\p{L}-]+(?: [\p{L}-]+){0,5}) (er|var) (enige|uenige)(?: om ([\p{L}-]+(?: [\p{L}-]+){0,5}))?(?:, men (enige|uenige) om ([\p{L}-]+(?: [\p{L}-]+){0,5}))?$/u;

function supportsAgreement(records,claim) {
  const [,group,time,relation,topic,otherRelation,otherTopic] = claim;
  const all = new Set(records.map(item=>item.speaker));
  const speakers = group.includes(" og ") ? new Set(group.split(" og ")) : all;
  if ((group.includes(" og ") && speakers.size !== 2) || speakers.size < 2 || (group.endsWith(" tre") && speakers.size !== 3)) return false;
  if (otherRelation && (!topic || topic === otherTopic)) return false;
  const selected = records.filter(item=>speakers.has(item.speaker));
  const subjects = new Set(selected.map(item=>item.subject));
  if (!topic && subjects.size !== 1) return false;

  function supports(subject,expected) {
    const positions = new Map();
    for (const item of selected) {
      if (subject && item.subject !== subject) continue;
      if (item.time !== time || item.subjectTime !== time) return false;
      if (positions.has(item.speaker) && positions.get(item.speaker) !== item.stance) return false;
      positions.set(item.speaker,item.stance);
    }
    if (positions.size !== speakers.size) return false;
    const values = new Set(positions.values());
    if (!stancePairs.some(pair=>[...values].every(value=>pair.includes(value)))) return false;
    // A split vote establishes lack of consensus, not pairwise disagreement.
    if (expected === "enige") return values.size === 1;
    return values.size > 1 && !group.endsWith(" tre");
  }
  return supports(topic,relation) && (!otherRelation || supports(otherTopic,otherRelation));
}

function unsupportedAgreement(text) {
  let records = [];
  for (const line of scopedSentences(text).flatMap(assessmentClauses)) {
    if (!line.trim()) continue;
    const claim = agreementClaim.exec(comparablePremise(line));
    if (claim) {
      if (!supportsAgreement(records,claim)) return true;
      continue;
    }
    const [record] = assessments(line);
    if (record) records.push(record);
    else records = [];
  }
  return false;
}

function unsupportedMixedSummary(text,counts,support,opinions,quotes,pair) {
  const independent = new Set();
  for (const count of counts) {
    const sources = support.get(count);
    if (sources.size === 1) independent.add([...sources][0]);
  }
  const sources = ["note","article"];
  for (const claim of opinions) {
    const matches = [];
    for (const source of sources) {
      const current = currentScopedReadings(assessments(pair[source]),claim.key);
      if (!current.length) continue;
      if (current.some(item=>item.judgment !== claim.judgment)) return true;
      if (quotes[source].flatMap(assessments).some(item=>
        item.key === claim.key && item.judgment === claim.judgment)) matches.push(source);
    }
    if (!matches.length) return true;
    if (matches.length === 1) independent.add(matches[0]);
  }
  if (counts.length + opinions.length < 2 || independent.size === 2) return false;

  // A generic recommendation cannot replace missing evidence. Allow a
  // separately quoted contextual sentence, excluding repeated count claims.
  const cited = sources.map(source=>new Set(quotes[source].flatMap(scopedSentences).map(comparablePremise)));
  for (const line of scopedSentences(text)) {
    const statement = comparablePremise(line);
    if (!statement || countReadings(line).length || countReference.test(statement) || assessments(line).length) continue;
    for (const [index,source] of sources.entries()) {
      if (cited[index].has(statement) && !cited[1-index].has(statement)) independent.add(source);
    }
  }
  return independent.size !== 2;
}

// Keep the attribution attached to its proposition. A quote of the
// embedded words alone cannot turn an assumption into a recorded fact.
const attributedAction = /^([\p{L}-]+(?: [\p{L}-]+){0,5}) (vedtok|har vedtatt|besluttet|har besluttet|anbefaler|anbefalte|foreslår|foreslo) å (.+)$/u;
const attributedAssumption = /^([\p{L}-]+(?: [\p{L}-]+){0,5}) (antar|antok|tror|trodde|anslår|anslo) at (.+)$/u;
function statusStatements(text) {
  return scopedSentences(text).map(line=>{
    const statement = comparablePremise(line.replace(premiseRevisionLabel,""));
    const action = /^(?:jeg|vi) (?:anbefaler|foreslår) å /u.test(statement) ? null : attributedAction.exec(statement);
    const assumption = attributedAssumption.exec(statement);
    const key = action ? "action|"+action[1]+"|"+action[3] : "fact|"+(assumption?.[3] ?? statement);
    return {statement,key,assumed:assumption?.[3],attributed:!!(action || assumption),
      revision:premiseRevisionLabel.test(line)};
  });
}

function unsupportedStatementStatus(candidate,quotes,pair) {
  const claims = visibleAssertionFields.flatMap(field=>comparisonAssertions(candidate[field])).flatMap(statusStatements);
  const sources = ["note","article"].map(source=>({
    records:statusStatements(pair[source]), cited:quotes[source].flatMap(statusStatements)
  }));
  return claims.some(claim=>{
    if (!claim.attributed && !sources.some(({records})=>records.some(r=>r.assumed === claim.statement))) return false;
    return !sources.some(({records,cited})=>
      cited.some(item=>item.statement === claim.statement) &&
      currentScopedReadings(records,claim.key).some(item=>item.statement === claim.statement));
  });
}

function unsupportedReportedCount(candidate, quotes, pair, insight, opinions) {
  const claims = insight.concat(visibleAssertionFields.filter(field=>field !== "insight")
    .flatMap(field=>countReadings(String(candidate[field] ?? ""))));
  if (!claims.length) return false;
  const support = new Map(claims.map(claim=>[claim,new Set()]));
  for (const source of ["note","article"]) {
    const cited = quotes[source].flatMap(countReadings);
    const readings = countReadings(pair[source]);
    for (const claim of claims) {
      if (!cited.some(item=>item.key === claim.key)) continue;
      const relevant = currentScopedReadings(readings,claim.key);
      if (!relevant.length) continue;
      const supports = item=>item.value === claim.value && (item.qualifier === claim.qualifier ||
        (/^(anslagsvis|omtrent|cirka|rundt)$/u.test(item.qualifier) && /^(anslagsvis|omtrent|cirka|rundt)$/u.test(claim.qualifier)));
      if (!relevant.every(supports) ||
          !cited.some(item=>item.key === claim.key && supports(item))) return true;
      support.get(claim).add(source);
    }
  }
  // A missing actor/measure/period match is just as significant as a
  // conflicting value. Topic overlap alone cannot substantiate a number.
  if (claims.some(claim=>support.get(claim).size === 0)) return true;

  if (insight.length && unsupportedMixedSummary(candidate.insight,insight,support,opinions,quotes,pair)) return true;
  for (const claim of claims) {
    if (!claim.anchor) continue;
    const first = support.get(claim.anchor), second = support.get(claim);
    if (!first.size || !second.size || new Set([...first,...second]).size !== 2) return true;
  }
  return false;
}

const visibleAssertionClauses = candidate => visibleAssertionFields.flatMap(field=>scopedSentences(String(candidate[field]??""))
  .flatMap(splitPairedContrasts).map(reviewablePairedClause).filter(Boolean));
function sharedSeasonUncited(candidate, quotesBySource, sourcePair) {
  return visibleAssertionClauses(candidate).some(sentence => {
    if (/\b(?:undersøk om|sjekk om|vet ikke om|usikkert om)\b/iu.test(sentence) ||
        sentence.trimEnd().endsWith("?")) return false;
    const direct = commonSeasonalClaim.exec(sentence);
    const paraphrase = namedSharedMonth.exec(sentence)?.groups;
    const claimed = seasonsIn(paraphrase?.month ?? sentence);
    if (!direct && (!paraphrase || !claimed.size)) return false;
    const subject = paraphrase?.subjects ?? sentence.slice(0,direct?.index);
    const names = subject.trim().split(/\s+og\s+/iu);
    const namedPair = names.length === 2 && names.every(name=>/^[\p{L}-]+(?:\s+[\p{L}-]+)*$/u.test(name));
    const sources = ["note","article"];
    function citedPeriods(source, name) {
      const terms = new Set(evidenceAnchorTokens(name));
      return new Set(quotesBySource[source].flatMap(quote=>scopedSentences(quote)
        .filter(line=>{
          const scheduledSubject = namedPair && eventSchedule.test(line) ? scheduleEventName(line) : "";
          const normalizedName = name.toLocaleLowerCase("nb-NO").replace(/\s+/gu," ");
          const matchesSubject = namedPair && normalizedName.includes(" ")
            ? (scheduledSubject ? scheduledSubject === normalizedName
              : line.toLocaleLowerCase("nb-NO").replace(/\s+/gu," ").startsWith(normalizedName + " "))
            : evidenceAnchorTokens(scheduledSubject || line).some(word=>terms.has(word));
          return recurringYear.test(line) && !qualification.test(line) && !line.trimEnd().endsWith("?")
            && matchesSubject
            && currentAnnualSchedule(line,quote,sourcePair[source],seasonsIn);
        }).flatMap(line=>[...seasonsIn(line)])));
    }
    const assignments = namedPair ? [names, [names[1], names[0]]] : [[subject, subject]];
    return !assignments.some(assignment=>{
      const [first, second] = sources.map((source,index)=>citedPeriods(source,assignment[index]));
      return claimed.size ? [...claimed].every(period=>first.has(period) && second.has(period))
        : [...first].some(period=>second.has(period));
    });
  });
}

// An exact ordinal weekend is finer-grained than the month (or annual
// recurrence) alone. Each distinct cited schedule must match the slot.
const ordinalWeekend = /(?<!\p{L})(?:den\s+)?(første|andre|tredje|fjerde|siste)\s+helgen\s+i\s+(januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)(?!\p{L})/giu;
const eventSchedule = /\b(?:arranger(?:es|er)|hold(?:es|er sted|er åpent)|finner sted|foregår|går av stabelen)\b/iu;
function ordinalWeekendKeys(text) {
  return [...new Set([...text.matchAll(ordinalWeekend)].map(([,ordinal,month])=>
    ordinal.toLowerCase()+":"+month.toLowerCase()))];
}
const scheduleCorrection = /^\s*(?:rettelse|korrigering|oppdatert)\s*:\s*/iu;
function scheduleEventName(line) {
  const name=line.replace(scheduleCorrection,"").split(eventSchedule)[0].trim();
  return /^[\p{L}\p{N}][\p{L}\p{N} .’-]{0,89}$/u.test(name)
    ? name.normalize("NFC").replace(/\s+/gu," ").toLocaleLowerCase("nb-NO") : "";
}

// A quotation can be exact but outdated. Inspect its own source for a
// later explicit correction to the same named event at the claimed detail.
function currentAnnualSchedule(line,quote,source,keys) {
  if (!eventSchedule.test(line)) return true;
  const name=scheduleEventName(line);
  if (!name) return true;
  const start=source.indexOf(quote), offset=quote.indexOf(line);
  if (start<0 || offset<0) return false;
  const original=new Set(keys(line));
  return !scopedSentences(source.slice(start+offset+line.length)).some(raw=>{
    const correction=raw.trim();
    if (!scheduleCorrection.test(correction) || !eventSchedule.test(correction) ||
        scheduleEventName(correction)!==name) return false;
    const revised=new Set(keys(correction));
    return !recurringYear.test(correction) || qualification.test(correction) ||
      revised.size!==original.size || [...original].some(key=>!revised.has(key));
  });
}
function explicitScheduleOverlapUncited(candidate, quotesBySource, sourcePair) {
  return visibleAssertionClauses(candidate).some(sentence=>{
    if (sentence.endsWith("?") || qualification.test(sentence) || /\b(?:undersøk om|sjekk om)\b/iu.test(sentence)) return false;
    const claim = /^(?<subjects>[\p{L} -]{3,150}?)\s+(?:faller sammen|finner sted samtidig|overlapper)\s+(?<period>.+)$/iu.exec(sentence)?.groups;
    if (!claim) return false;
    const slots = ordinalWeekendKeys(claim.period);
    if (slots.length!==1) return false;
    const genericPair = /^(?:de to|begge)\s+(?:arrangementene|arrangementer|festivalene)$/iu.test(claim.subjects);
    const subjectTerms = new Set(evidenceAnchorTokens(claim.subjects));
    return ["note","article"].some(source=>!quotesBySource[source].some(quote=>scopedSentences(quote).some(line=>{
      const supported = ordinalWeekendKeys(line);
      return eventSchedule.test(line) && recurringYear.test(line) && !qualification.test(line) &&
        (genericPair || evidenceAnchorTokens(line).some(term=>subjectTerms.has(term))) &&
        supported.length===1 && supported[0]===slots[0] &&
        currentAnnualSchedule(line,quote,sourcePair[source],ordinalWeekendKeys);
    })));
  });
}

// A rate from an expressly restricted respondent group is not an
// estimate for a known larger population without independent support.
const restrictedSample = /\b(?:(?:(?:alle|de) som svarte) (?:var med|deltok)|(?:alle )?respondentene var (?:medlemmer|med))\s+i\s+([\p{L} -]{3,78})(?=[.!?]|$)/iu;
const sampleRatio = /(?:^|[^\p{L}])(?:\d+|en|to|tre|fire|fem|seks|sju|syv|åtte|ni|ti)\s+av\s+(?:\d+|en|to|tre|fire|fem|seks|sju|syv|åtte|ni|ti)\s+(?:svarte|oppga|spurte|respondenter)\b|\b\d{1,3}\s*(?:prosent|%)\s+(?:svarte|oppga)\b/iu;
const sampleCount = /(?:^|[,;]\s*(?:og\s+)?)(?<group>[\p{L} -]{3,78})\s+(?:har|hadde|teller)\s+(?<size>\d[\d ]{0,11})\s+medlemmer\b/iu;
const populationExtrapolation = /^(?:omtrent\s+|rundt\s+|anslagsvis\s+)?(?<count>\d[\d ]{0,11})\s+av\s+(?:[\p{L}-]+s\s+)?(?<headcount>\d[\d ]{0,11})\s+(?<people>[\p{L}-]{4,40})\s+(?<behavior>[^.!?]{4,150})/iu;
function sampleExtrapolationUncited(candidate, quotesBySource) {
  return scopedSentences(candidate.insight).some(sentence=>{
    if (sentence.endsWith("?") || qualification.test(sentence)) return false;
    const claim = populationExtrapolation.exec(sentence)?.groups;
    if (!claim) return false;
    const headcount = Number(claim.headcount.replace(/\s/gu,""));
    const behavior = new Set(evidenceAnchorTokens(claim.behavior).map(recapNoun));
    return [["note","article"],["article","note"]].some(([sample,frame])=>{
      for (const quote of quotesBySource[sample]) {
        const restricted = restrictedSample.exec(quote)?.[1]?.toLowerCase().trim();
        if (!restricted || !scopedSentences(quote).some(line=>sampleRatio.test(line) &&
            evidenceAnchorTokens(line).map(recapNoun).some(word=>behavior.has(word)))) continue;
        for (const population of quotesBySource[frame]) {
          const lines = scopedSentences(population);
          const counts = lines.map(line=>sampleCount.exec(line)?.groups).filter(Boolean);
          const size = counts.find(row=>row.group.toLowerCase().trim()===restricted)?.size;
          if (!size || Number(size.replace(/\s/gu,""))>=headcount) continue;
          const hasFrame = lines.some(line=>line.toLowerCase().replace(/(\d)\s+(?=\d)/gu,"$1")
            .includes(`${headcount} ${claim.people.toLowerCase()}`));
          if (hasFrame) return true;
        }
      }
      return false;
    });
  });
}


// An exact quote is not evidence of a second observation when the article
// explicitly says it relies only on the submitted field note. Keep this
// scoped to direct attribution, not general similarity or shared topics.
const soleFieldNote = /^(?:denne )?artikkel(?:en)?\s+(?:(?:bygger\s+(?:kun|bare|utelukkende)\s+på)|(?:(?:siterer|gjengir)\s+(?:kun|bare|utelukkende)))\s+(?:(?:det samme|dette)\s+)?feltnotatet[.!]?$/iu;
const selfIdentifiedFieldNote = /^(?:(?:dette|vårt)\s+)?feltnotat(?:et)?(?!\p{L})/iu;
const independenceClaim = /(?:^|[^\p{L}])uavhengige?\s+(?:kilder|observasjoner|bekreftelser|målinger|rapporter|opptellinger|tellinger)\b|^(?:kildene|observasjonene|målingene|rapportene|opptellingene|tellingene)\s+er\s+uavhengige\b/iu;
const fieldNoteObservation = /^feltnotatet (?:registrerte|fant|målte|telte) (?<fact>[\p{L}\p{N} -]{5,110})$/u;
const retoldObservation = /^(?<publisher>artikkelen|nyhetsbrevet|rapporten|notisen|oppsummeringen) gjengir feltnotatets (?<fact>[\p{L}\p{N} -]{5,110}) uten (?:egen (?:opptelling|telling|observasjon|måling)|å gjøre en ny (?:opptelling|telling|observasjon|måling))$/u;
const selfObserved = /^(?<publisher>artikkelen|nyhetsbrevet|rapporten|notisen|oppsummeringen) (?:registrerte|fant|målte|telte) (?<fact>[\p{L}\p{N} -]{5,110}?) (?:i en separat|ved egen|etter en egen) (?:opptelling|telling|observasjon|måling)$/u;

function falselyIndependentFieldNote(candidate, sourcePair, exactQuotes) {
  const unqualifiedIndependent = visibleAssertionClauses(candidate).filter(line=>
    !line.endsWith("?") && !qualification.test(line) && independenceClaim.test(line));
  if (!unqualifiedIndependent.length) return false;
  return [["note", "article"], ["article", "note"]].some(([summary, original])=>{
    if (!selfIdentifiedFieldNote.test(sourcePair[original].trim())) return false;
    if (scopedSentences(sourcePair[summary]).some(line=>soleFieldNote.test(line.trim()))) return true;
    const observed=fieldNoteObservation.exec(comparablePremise(sourcePair[original]))?.groups;
    if (!observed) return false;
    const retellings=scopedSentences(sourcePair[summary]).map(line=>retoldObservation.exec(comparablePremise(line))?.groups);
    const citedSeparate=exactQuotes[summary].flatMap(scopedSentences).map(line=>selfObserved.exec(comparablePremise(line))?.groups);
    const linkedFact = fact=>observed.fact===fact ||
      [" i "," ved "," under "," på "].some(place=>observed.fact.startsWith(fact+place));
    return retellings.some(retold=>retold && linkedFact(retold.fact) &&
      unqualifiedIndependent.some(line=>comparablePremise(line).endsWith(" "+observed.fact)) &&
      !citedSeparate.some(row=>row?.fact===observed.fact && row.publisher===retold.publisher));
  });
}

// An explicit result limited to a subgroup cannot establish the same
// result for everyone. Match the outcome, direction, group and context
// rather than using generic token overlap or treating "bare" alone as evidence.
const groupScopeText = String.raw`[\p{L}][\p{L}\p{N} -]{0,79}?`;
const groupScopeName = String.raw`[\p{L}][\p{L}-]{1,35}`;
const groupTrend = "falt|steg|økte|sank";
const subgroupLimit = String.raw`bare\s+(?:blant|for)\s+(?<group>${groupScopeName})\s+(?:med|uten|i)\s+(?<subset>${groupScopeText})`;
const explicitSubgroupReadings = [
  new RegExp(String.raw`^i (?<scope>${groupScopeText}) (?<trend>${groupTrend}) (?<metric>${groupScopeText}) ${subgroupLimit}$`, "iu"),
  new RegExp(String.raw`^(?<metric>${groupScopeText}) (?<trend>${groupTrend}) ${subgroupLimit} i (?<scope>${groupScopeText})$`, "iu")
];
const wholeGroupReading = new RegExp(String.raw`^(?<metric>${groupScopeText}) (?<trend>${groupTrend}) (?:blant|for) (?:alle|samtlige) (?<group>${groupScopeName}) i (?<scope>${groupScopeText})$`, "iu");
const groupScopeCorrection = /^(?:retting|rettelse|korrigering|oppdatert)\s*:\s*/iu;
function resultGroupKey({metric, trend, group, scope}) {
  const direction = /^(?:falt|sank)$/u.test(trend) ? "down" : "up";
  return JSON.stringify([metric, direction, group.replace(/(?:ene|ane)$/u,"er"), scope.replace(/^hele /u,"")]);
}
function expandsExplicitSubgroup(candidate, sourcePair) {
  const limited = new Set();
  for (const source of Object.values(sourcePair)) {
    const limitsInSource = new Set();
    for (const raw of scopedSentences(source)) {
      const line = comparablePremise(raw);
      if (qualification.test(line) || line.endsWith("?")) continue;
      const restriction = explicitSubgroupReadings.map(pattern=>pattern.exec(line)?.groups).find(Boolean);
      if (restriction) limitsInSource.add(resultGroupKey(restriction));
      if (groupScopeCorrection.test(line)) {
        const revision = wholeGroupReading.exec(line.replace(groupScopeCorrection,""))?.groups;
        if (revision) limitsInSource.delete(resultGroupKey(revision));
      }
    }
    for (const key of limitsInSource) limited.add(key);
  }
  if (!limited.size) return false;
  return visibleAssertionClauses(candidate).some(raw=>{
    const line = comparablePremise(raw);
    if (qualification.test(line) || line.endsWith("?")) return false;
    const broad = wholeGroupReading.exec(line)?.groups;
    return broad && limited.has(resultGroupKey(broad));
  });
}

// A group that only assessed the instructions did not perform the test.
const trialTasks = {løst:"løse",godkjent:"godkjenne",sortert:"sortere",kontrollert:"kontrollere",montert:"montere"};
const trialObject=String.raw`(?<object>[\p{L}][\p{L}-]{2,45})`;
const trialRole=String.raw`(?<group>[\p{L}][\p{L} -]{2,65}?)`;
const trialCount=String.raw`(?:[1-9]\d{0,4}|en|én|ett|to|tre|fire|fem|seks|sju|syv|åtte|ni|ti|elleve|tolv)`;
const trialDone=Object.keys(trialTasks).join("|");
const trialInfinitive=Object.values(trialTasks).join("|");
const measuredTrial=new RegExp(String.raw`^${trialCount} av ${trialCount} ${trialObject} ble (?<operation>${trialDone}) i en prøve med ${trialRole}$`,"u");
const didNotTrial=new RegExp(String.raw`^(?:${trialCount} )?${trialRole} vurderte [\p{L} -]{2,70},? men prøvde ikke (?:å (?<operation>${trialInfinitive}) )?${trialObject}$`,"u");
const claimsOtherTrial=new RegExp(String.raw`^(?:omtrent )?(?:\d{1,3}(?:[,.]\d{1,2})?\s*(?:prosent|%) av|${trialCount} av ${trialCount}) ${trialObject} ble (?<operation>${trialDone}) også av ${trialRole}$`,"u");
const participantKey=value=>value.replace(/(?:ene|erne|ane)$/u,"er");
const taskObjectKey=value=>value.replace(/(?:ene|er)$/u,"e");
function claimsUntestedGroupResult(candidate,sourcePair) {
  const pairOrders=[["note","article"],["article","note"]];
  const unsupported=pairOrders.flatMap(([actual,other])=>{
    const measurements=scopedSentences(sourcePair[actual]).flatMap(line=>{
      const trial=measuredTrial.exec(comparablePremise(line))?.groups;
      return trial ? [trial] : [];
    });
    const groups=scopedSentences(sourcePair[other]).flatMap(line=>{
      const trial=didNotTrial.exec(comparablePremise(line))?.groups;
      return trial ? [trial] : [];
    });
    return groups.flatMap(group=>measurements.filter(m=>
      participantKey(m.group)!==participantKey(group.group) &&
      taskObjectKey(m.object)===taskObjectKey(group.object) &&
      (!group.operation || trialTasks[m.operation]===group.operation)
    ).map(m=>({group:participantKey(group.group),object:taskObjectKey(m.object),operation:m.operation})));
  });
  return unsupported.length>0 && visibleAssertionClauses(candidate).some(line=>{
    if (line.endsWith("?")||qualification.test(line)) return false;
    const claim=claimsOtherTrial.exec(comparablePremise(line))?.groups;
    return claim && unsupported.some(row=>row.group===participantKey(claim.group) &&
      row.object===taskObjectKey(claim.object) && row.operation===claim.operation);
  });
}

// Resolve each quote using exact, unambiguous membership in the original inputs.
function resolvePairedEvidence(synthesis, sourcePair) {
  const errors = [];
  const provenStructuredAnchors = new Set();
  const evidenceSources = synthesis.candidates.map((candidate, index) => {
    const sourcesWithSupport = new Set();
    const citedYears = new Set();
    const supportQuotes = [];
    const quotesBySource = {note:[],article:[]};
    const claim = new Set(evidenceAnchorTokens(candidate.insight));
    const exactQuotes = {note:[],article:[]};
    for (const item of candidate.evidence) {
      const owners = ["note","article"].filter(side=>sourcePair[side].includes(item.quote));
      if (owners.length===1 && item.role==="supports") exactQuotes[owners[0]].push(item.quote);
    }
    const respondentRate = respondentRateEvidence(candidate.insight, exactQuotes, evidenceAnchorTokens);
    const daypart = pairedDaypartReview(candidate,exactQuotes,sourcePair);
    const width = pairedWidthReview(candidate,sourcePair,exactQuotes);
    const deadline = pairedDeadlineReview(candidate,sourcePair,exactQuotes);
    const delivery = pairedDeliveryObservationReview(candidate,sourcePair,exactQuotes);
    const datedEntrance = datedEntranceObservation(candidate,sourcePair,exactQuotes);
    const room = ordinaryRoomEvidence(candidate,sourcePair,exactQuotes);
    const vehicle = driverSeatEvidence(candidate,sourcePair,exactQuotes);
    const daily = dailyCountEvidence(candidate,sourcePair,exactQuotes);
    const docDeferral = documentDeferralEvidence(candidate,sourcePair,exactQuotes);
    const concurrence = reportedCooccurrenceEvidence(candidate,sourcePair,exactQuotes);
    if (deadline.anchors.size === 2 || room.anchors.size >= 2 || vehicle.anchors.size === 2 || daily.anchors.size === 2 || datedEntrance.anchors.size === 2 || concurrence.anchors.size === 2 || docDeferral.anchors.size === 2) provenStructuredAnchors.add(index);
    const sources = candidate.evidence.map((item, evidenceIndex) => {
      const matches = ["note", "article"].filter(source => sourcePair[source].includes(item.quote));
      if (matches.length !== 1) {
        const reason = matches.length ? "paired_quote_ambiguous" : "paired_quote_not_in_single_source";
        errors.push(`candidate:${index}:evidence:${evidenceIndex}:${reason}`);
        return null;
      }
      const [source] = matches;
      if (item.role === "supports" && (respondentRate.anchors.has(item.quote) || daypart.anchors.has(item.quote) || width.anchors.has(item.quote) || deadline.anchors.has(item.quote) || delivery.anchors.has(item.quote) || room.anchors.has(item.quote) || vehicle.anchors.has(item.quote) || daily.anchors.has(item.quote) || datedEntrance.anchors.has(item.quote) || concurrence.anchors.has(item.quote) || docDeferral.anchors.has(item.quote) || evidenceAnchorTokens(item.quote).some(word => claim.has(word)))) {
        sourcesWithSupport.add(source);
        supportQuotes.push(item.quote);
        quotesBySource[source].push(item.quote);
        for (const year of explicitCalendarYears(item.quote)) citedYears.add(year);
      }
      return source;
    });
    for (const source of ["note", "article"]) {
      if (!sourcesWithSupport.has(source)) errors.push(`candidate:${index}:paired_support_missing:${source}`);
    }
    for (const year of explicitCalendarYears(candidate.insight)) {
      if (!citedYears.has(year)) errors.push(`candidate:${index}:paired_year_not_cited:${year}`);
    }
    for (const check of [pairedAnnualErrors, pairedEnergyScopeErrors, pairedBusAnnualErrors]) {
      for (const code of check(candidate.insight, supportQuotes)) errors.push(`candidate:${index}:${code}`);
    }
    // These fields are also presented as part of the answer. A correct
    // headline cannot make a conflicting secondary assertion safe to show.
    const composedErrors = new Set();
    for (const field of ["insight", "abstraction", "why_it_matters", "uncertainty"]) {
      for (const code of pairedTimingErrors(candidate[field], quotesBySource, sourcePair, field==="insight" ? null : candidate.insight)) composedErrors.add(code);
      for (const code of pairedTypedAnnualErrors(candidate[field], supportQuotes, sourcePair, {secondary:field!=="insight"})) composedErrors.add(code);
      if (field !== "insight") {
        const assertions = String(candidate[field] ?? "").split(/(?<=[.!?])\s+|[\r\n]+/u)
          .flatMap(splitPairedContrasts).map(reviewablePairedClause).filter(Boolean);
        for (const assertion of assertions) {
          for (const check of [pairedAnnualErrors, pairedEnergyScopeErrors, pairedBusAnnualErrors]) {
            for (const code of check(assertion, supportQuotes)) composedErrors.add(code);
          }
          if (!checkSecondaryBusGap(assertion, sourcePair, supportQuotes)) composedErrors.add("paired_bus_gap_not_supported");
        }
      }
    }
    if (unsupportedCountComparison(candidate,quotesBySource,sourcePair)) composedErrors.add("paired_count_comparison_not_supported");
    const summary = String(candidate.insight ?? "");
    const counts = countReadings(summary);
    const opinions = assessments(summary);
    if (opinions.length && unsupportedAgreement(summary)) composedErrors.add("paired_agreement_not_supported");
    if (unsupportedStatementStatus(candidate,quotesBySource,sourcePair)) composedErrors.add("paired_statement_status_not_supported");
    if (unsupportedReportedCount(candidate,quotesBySource,sourcePair,counts,opinions)) composedErrors.add("paired_count_not_confirmed");
    if (opinions.length && !counts.length &&
        unsupportedMixedSummary(summary,counts,new Map(),opinions,quotesBySource,sourcePair)) {
      composedErrors.add("paired_assessment_not_confirmed");
    }
    if (unsupportedAnnualWinner(visibleAssertionClauses(candidate),sourcePair)) composedErrors.add("paired_annual_winner_not_supported");
    if (schedulePremiseMissing(visibleAssertionClauses(candidate),sourcePair)) composedErrors.add("paired_schedule_premise_missing");
    for (const code of pairedConditionErrors(candidate, quotesBySource, sourcePair)) composedErrors.add(code);
    for (const code of daypart.errors) composedErrors.add(code);
    if (unsupportedCapacityMargin(candidate,sourcePair)) composedErrors.add("paired_capacity_margin_not_supported");
    for (const code of validatePairedSeatAssertions(candidate, sourcePair, exactQuotes)) composedErrors.add(code);
    for (const code of room.errors) composedErrors.add(code);
    for (const code of datedCapacityMargin(candidate,sourcePair,exactQuotes)) composedErrors.add(code);
    for (const code of vehicle.errors) composedErrors.add(code);
    for (const code of daily.errors) composedErrors.add(code);
    for (const code of concurrence.errors) composedErrors.add(code);
    for (const code of docDeferral.errors) composedErrors.add(code);
    for (const code of width.errors) composedErrors.add(code);
    for (const code of deadline.errors) composedErrors.add(code);
    for (const code of delivery.errors) composedErrors.add(code);
    for (const code of datedEntrance.errors) composedErrors.add(code);
    for (const code of pairedVisitGroupErrors(candidate, exactQuotes, sourcePair)) composedErrors.add(code);
    for (const code of volunteerSampleErrors(visibleAssertionClauses(candidate), exactQuotes, evidenceAnchorTokens)) composedErrors.add(code);
    for (const code of composedErrors) errors.push(`candidate:${index}:${code}`);
    if (citedWaitDirectionConflicts(candidate, quotesBySource)) {
      errors.push(`candidate:${index}:paired_wait_direction_conflicts`);
    }
    for (const code of explicitCausalPremiseErrors(candidate, quotesBySource, sourcePair)) {
      errors.push(`candidate:${index}:${code}`);
    }
    if (respondentRate.wrongRate || visibleAssertionClauses(candidate).some(line=>
      line!==candidate.insight && respondentRateEvidence(line, exactQuotes, evidenceAnchorTokens).wrongRate)) {
      errors.push(`candidate:${index}:paired_respondent_rate_wrong`);
    }
    if (overstatesRespondentPercentage(visibleAssertionClauses(candidate), exactQuotes, evidenceAnchorTokens)) {
      errors.push(`candidate:${index}:paired_respondent_rate_not_population`);
    }
    if (sampleExtrapolationUncited(candidate, quotesBySource)) {
      errors.push(`candidate:${index}:paired_sample_ratio_cannot_scale_population`);
    }
    if (falselyIndependentFieldNote(candidate, sourcePair, exactQuotes)) {
      errors.push(`candidate:${index}:paired_field_note_not_independent`);
    }
    if (hasPlannedWorkAssertedComplete(visibleAssertionClauses(candidate), sourcePair, exactQuotes)) {
      errors.push(`candidate:${index}:paired_planned_work_not_completed`);
    }
    if (claimsUntestedGroupResult(candidate, sourcePair)) {
      errors.push(`candidate:${index}:paired_group_did_not_perform_test`);
    }
    if (expandsExplicitSubgroup(candidate, sourcePair)) {
      errors.push(`candidate:${index}:paired_explicit_subgroup_not_population`);
    }
    if (explicitScheduleOverlapUncited(candidate, quotesBySource, sourcePair)) {
      errors.push(`candidate:${index}:paired_schedule_overlap_not_cited`);
    }
    if (sharedSeasonUncited(candidate, quotesBySource, sourcePair)) {
      errors.push(`candidate:${index}:paired_seasonal_scope_not_cited`);
    }
    if (measurementOverrulesExperience(candidate, quotesBySource)) {
      errors.push(`candidate:${index}:paired_measurement_cannot_refute_experience`);
    }
    if (isPairedSummaryOnly(candidate, quotesBySource)) {
      errors.push(`candidate:${index}:paired_summary_only`);
    }
    if (!checkDescriptiveBusGap(candidate.insight, sourcePair, supportQuotes)) {
      errors.push(`candidate:${index}:paired_bus_gap_not_supported`);
    }
    return sources;
  });
  return { errors, evidenceSources, provenStructuredAnchors };
}

function validateStabilitySynthesis(synthesis, sourceText, provenStructuredAnchors) {
  const source = String(sourceText || "");
  const errors = [];
  const candidates = Array.isArray(synthesis?.candidates) ? synthesis.candidates : [];
  const sourceLanguage = primaryLanguage(source);

  if (sourceLanguage) {
    candidates.forEach((candidate, index) => {
      const candidateLanguage = primaryLanguage(candidateReviewText(candidate));
      if (candidateLanguage && candidateLanguage !== sourceLanguage) {
        errors.push(`candidate:${index}:source_language_not_preserved:${sourceLanguage}`);
      }
    });
  }

  LIMITATION_RULES.forEach((rule) => {
    if (!rule.source.test(source)) return;
    candidates.forEach((candidate, index) => {
      const text = candidateReviewText(candidate);
      if (!rule.candidate.test(text)) {
        errors.push(`candidate:${index}:source_limitation_wording_not_preserved:${rule.id}`);
      }
    });
  });

  candidates.forEach((candidate, index) => {
    // A complete, scope-checked conclusion or clarification already links both exact
    // sources even when inflections or a short room name hide token overlap.
    if (!provenStructuredAnchors?.has(index) && !hasCitedSupportAnchor(candidate)) {
      errors.push(`candidate:${index}:source_support_semantically_disconnected`);
    }
    if (omitsEvidenceBoundFrictionBoundary(candidate)) {
      errors.push(`candidate:${index}:source_boundary_mechanism_omitted`);
    }
  });

  EVIDENCE_COVERAGE_RULES.forEach((rule) => {
    if (!rule.source.test(source)) return;
    candidates.forEach((candidate, index) => {
      const evidenceText = (Array.isArray(candidate?.evidence) ? candidate.evidence : [])
        .map((item) => String(item?.quote || ""))
        .join(" ");
      if (!rule.evidence.test(evidenceText)) {
        errors.push(`candidate:${index}:source_evidence_premise_not_preserved:${rule.id}`);
      }
    });
  });

  return { ok: errors.length === 0, errors };
}

function hasValidationCode(validationErrors, code) {
  const suffix = `:${String(code || "")}`;
  return (Array.isArray(validationErrors) ? validationErrors : [])
    .some((item) => String(item || "").endsWith(suffix));
}

function removeRelationHints(requestInput) {
  const request = clone(requestInput) || {};
  const input = Array.isArray(request.input) ? request.input : [];
  const user = input.find((item) => item && item.role === "user" && typeof item.content === "string");
  if (!user) return request;
  try {
    const payload = JSON.parse(user.content);
    if (payload?.semantic_context && Array.isArray(payload.semantic_context.relations)) {
      payload.semantic_context.relations = [];
      user.content = JSON.stringify(payload);
    }
  } catch {
    // The contract normally supplies JSON here. Leave an unexpected payload untouched.
  }
  return request;
}

function retryInstruction(validationErrors = []) {
  const errors = Array.isArray(validationErrors) ? validationErrors.map(String).filter(Boolean) : [];
  const instructions = [
    "PREVIOUS SYNTHESIS ATTEMPT FAILED VALIDATION. Rewrite from SOURCE_TEXT; do not defend the prior wording.",
    `Validation failures: ${errors.join(" | ") || "unspecified_validation_failure"}`,
    "Preserve central source/canonical terms, include evidence for every major side of the synthesis, default pattern/tension/generalization to not_causal, and preserve any explicit causal limitation using the source's operative wording."
  ];
  if (errors.some(value => value.includes(":paired_annual_denominator"))) {
    instructions.push("Keep the denominator from the supporting quote: kWh per household, per person, and per resident cannot be relabeled. If the denominator is not supported, narrow the claim or return no candidate.");
  }
  if (errors.some(value => value.includes(":paired_annual_coverage"))) {
    instructions.push("Do not compare a year that includes holiday homes with a year that excludes them. Find one source series with the same coverage for both years, or return no candidate.");
  }
  if (errors.some(value => value.includes(":paired_annual_"))) {
    instructions.push("Keep each kWh figure attached to its own year. Cite both annual values from the same series with the same denominator, and calculate direction and size from those values. If you cannot find comparable figures, return no candidate.");
  }
  if (hasValidationCode(errors, "paired_causal_premise_not_cited")) {
    instructions.push("En hypotese kan uttrykke en usikker lenke mellom belagte observasjoner. Ikke bruk et ubekreftet faktum som premiss. Beskriv det som faktisk er observert, eller gjør det ubekreftede om til et konkret spørsmål som bør testes.");
  }
  if (hasValidationCode(errors, "paired_deadline_decision_wrong_room")) {
    instructions.push("Sammenlign oppmøtet med romfristen på nytt. «Innen» inkluderer fristtidspunktet; «før» gjør ikke det. Bruk bare det alternativet kilden oppgir.");
  }
  if (hasValidationCode(errors, "paired_deadline_decision_arrival_not_confirmed")) {
    instructions.push("Tidligst mulige oppmøte er ikke bekreftet oppmøte. Hvis personen kan rekke fristen, be om bekreftelse før du anbefaler rom.");
  }
  if (hasValidationCode(errors, "paired_deadline_question_scope")) {
    instructions.push("Spør om bekreftet oppmøte for rollen, rommet og datoen som faktisk står i de to kildene. Ikke introduser et annet rom eller presenter spørsmålet som en bestilling.");
  }
  if (hasValidationCode(errors, "paired_deadline_decision_premise_incorrect")) {
    instructions.push("Kontroller både oppmøtetiden og fristen i hvert sitt sitat, selv om romvalget er uendret. Ikke beskriv tidligst mulig oppmøte som bekreftet, eller samme klokkeslett som etter fristen.");
  }
  if (hasValidationCode(errors, "paired_deadline_decision_needs_review")) {
    instructions.push("Kontroller samme arrangement, dato og rolle i begge kilder. Hvis tidspunktet eller fristen er uavklart eller rettet, si hva som må sjekkes før du anbefaler rom.");
  }
  if (hasValidationCode(errors, "paired_width_premise_incorrect")) {
    instructions.push("Sjekk målt bredde i kilden om gjenstanden og grensen i kilden om inngangen. Behold tallene i riktig rolle, og regn ut sammenligningen på nytt.");
  }
  if (hasValidationCode(errors, "paired_width_decision_wrong_route")) {
    instructions.push("Regn ut bredden mot dørens grense på nytt. Lik bredde er innenfor den oppgitte grensen. Bruk en alternativ inngang bare når kilden uttrykkelig angir den.");
  }
  if (hasValidationCode(errors, "paired_width_decision_needs_review")) {
    instructions.push("Ikke anbefal en inngang uten at begge kildene viser samme gjenstand, arrangement, inngangsvilkår og måleenhet. Si hva som må avklares.");
  }
  if (["paired_signup_room_counts","paired_signup_room_needs_review","paired_signup_room_wrong"].some(code=>hasValidationCode(errors,code))) {
    instructions.push("Sjekk at påmeldingen og kapasiteten gjelder samme arrangement. Sammenlign oppdaterte tall, og bruk bare et alternativ kilden faktisk angir. Ta forbehold hvis kapasiteten eller romregelen er uklar.");
  }
  if (hasValidationCode(errors, "paired_seat_decision_wrong")) {
    instructions.push("Sitteplassbehovet og den oppgitte kapasiteten gir motsatt resultat. Kontroller begge sitatene og regn ut på nytt; like mange plasser som deltakere er nok.");
  }
  if (hasValidationCode(errors, "paired_seat_decision_counts")) {
    instructions.push("Behold hvert sitert antall i sin rolle: det ene er behovet, det andre er kapasiteten. Ikke gjenta gamle tall eller bytt om på dem.");
  }
  if (hasValidationCode(errors, "paired_seat_decision_needs_review")) {
    instructions.push("Ikke avgjør om salen har nok sitteplasser når begge kildene ikke bekrefter samme arrangement, dato og sal uten uavklart forbehold. Si konkret hva som må avklares i stedet.");
  }
  if (hasValidationCode(errors, "paired_wait_direction_conflicts")) {
    instructions.push("WAIT TIME DIRECTION: The exact citation for this location and period must support shorter versus longer waiting. Correct the direction or omit the comparison.");
  }
  if (hasValidationCode(errors, "paired_causal_premise_corrected")) {
    instructions.push("En senere rettelse i samme kilde trekker tilbake premisset. Ikke bruk det gamle sitatet som belegg. Gjengi rettelsen, eller la årsaken stå som et åpent spørsmål.");
  }
  if (hasValidationCode(errors, "paired_seasonal_scope_not_cited")) {
    instructions.push("Ikke kall et ukedagsmønster og én måned et felles sesongmønster. Krev sitatbelegg for samme tilbakevendende periode fra begge kildene, eller si hva som mangler.");
  }
  if (hasValidationCode(errors, "paired_measurement_cannot_refute_experience")) {
    instructions.push("Skill mellom det som ble fysisk målt og det folk rapporterte å oppleve. Ikke skriv at målingen avkrefter opplevelsen. Behold begge observasjoner og si hva som mangler for å sammenligne dem, for eksempel et felles tidspunkt eller en relevant målemetode.");
  }
  if (hasValidationCode(errors, "paired_summary_only")) {
    instructions.push("To separate gjenfortellinger er ikke en innsikt. Beskriv en konkret forskjell, grense eller praktisk konsekvens som krever begge kildene. Hvis den ene kilden kan fjernes uten at konklusjonen endres, eller du ikke finner en slik sammenheng, returner ingen kandidat.");
  }
  if (errors.some(value => value.includes(":paired_typed_annual_"))) {
    instructions.push("Sammenlign bare samme mål, måleenhet og gruppe. Begrunn hvert års tall i det samme sitatet som dokumenterer målet, enheten og gruppen. Regn ut endringen på nytt, eller la være å svare når sammenligningsgrunnlaget mangler.");
  }
  if (errors.some(value => value.includes(":paired_energy_"))) {
    instructions.push("Cite the figures together with the exact measure and housing population. Electricity is not total energy; a national household series does not establish the value for a specific housing type.");
  }
  if (errors.some(value => value.includes(":paired_bus_annual_"))) {
    instructions.push("For a regional bus comparison, cite the region, the number of trips per resident and its year together for each year. Do not reverse the years or borrow figures from another region.");
  }
  if (errors.some((value) => /:paired_year_not_cited:\d{4}$/u.test(value))) {
    instructions.push("EACH CALENDAR YEAR IN THE CLAIM MUST BE EXPLICITLY SUPPORTED by a relevant, verbatim support quote. Do not use an unrelated or limiting quote to justify a year. Narrow the claim or return no candidate when the timeframe cannot be supported.");
  }
  if (hasValidationCode(errors, "paired_measurement_weather_not_supported")) {
    instructions.push("WEATHER OF INSPECTION: Quote the documented weather for the inspection at that exact site and, if named, the same room. A proposed inspection, a different room or conflicting sources do not prove the observed condition. Omit the unsupported statement or ask which conditions were measured.");
  }
  if (["paired_observation_outside_measurement_scope","paired_measurement_scope_gap_not_proven"]
      .some(code => hasValidationCode(errors,code))) {
    instructions.push("WEATHER SCOPE: Compare what was reported and measured at the same site, with each explicit weather condition in its own verbatim quotation. Do not dismiss a report from another condition or assert a coverage gap that the sources do not establish. If ambiguous, ask what was measured rather than making a finding.");
  }
  if (["paired_measurement_daypart_gap_not_proven","paired_observation_outside_daypart_scope"]
      .some(code => hasValidationCode(errors,code))) {
    instructions.push("TIME OF DAY: Identify the same site and room, cite the reported and measured time independently, and do not infer one part of the day from another. Ask when the test was taken if the coverage gap cannot be established.");
  }
  if (["paired_visit_group_outside_measurement_scope","paired_visit_group_gap_not_proven","paired_visit_followup_scope_not_proven"]
      .some(code=>hasValidationCode(errors,code))) {
    instructions.push("VISIT GROUP: Keep complaints separate from wait measurements and quote exactly whether measured visitors had appointments. Do not apply that result to walk-ins or everyone unless they are measured too.");
  }
  if (hasValidationCode(errors, "paired_followup_scope_not_proven")) {
    instructions.push("FOLLOW-UP SCOPE: When asking to compare morning and later readings as a next step, verify that both premises concern the same room and site and cite both day-parts. Otherwise ask what room or time the source covers.");
  }
  if (hasValidationCode(errors, "paired_planned_work_not_completed")) {
    instructions.push("COMPLETION STATUS: A plan does not document completion. Cite a record of the same completed work, keep the statement explicitly planned, or ask for confirmation. This applies to the headline and explanation.");
  }
  if (hasValidationCode(errors, "paired_respondent_rate_not_population")) {
    instructions.push("RESPONSE GROUP: A response-group percentage does not establish the same percentage of all invitees. Preserve the true denominator, cite evidence for the full group, or ask for missing evidence.");
  }
  if (hasValidationCode(errors, "paired_sample_ratio_cannot_scale_population")) {
    instructions.push("SAMPLE CHECK: The respondent-group rate cannot be multiplied by the population count in a separate quote. Name the actual respondent group; do not estimate a population total.");
  }
  if (hasValidationCode(errors, "paired_schedule_overlap_not_cited")) {
    instructions.push("SCHEDULE CHECK: Each source must explicitly establish the very same calendar slot. A recurring month does not prove the same weekend. Correct the slot or omit the overlap.");
  }
  if (hasValidationCode(errors, "paired_typed_annual_sources_not_independent")) {
    instructions.push("INDEPENDENT PREMISES: For this paired comparison, align the two measurements to verbatim support from distinct source texts. A second quote that supplies neither measurement does not suffice.");
  }
  if (errors.some(error=>/:paired_timing_(?:premises_not_cited|difference_incorrect)$/u.test(error))) {
    instructions.push("TIMING CHECK: Cite the exact planned arrival from one source and the exact gate opening from the other for the same place/date. Recompute whether arrival is before or after opening and the number of minutes. Apply this to the insight, abstraction, why it matters, and uncertainty. If either premise is unclear, omit the timing conclusion everywhere.");
  }
  if (hasValidationCode(errors, "paired_typed_annual_visible_qualification")) {
    instructions.push("SCOPE CHECK: The nearby context for the cited figure limits the measured group. Do not compare it with an unqualified figure or apply it to a broader group.");
  }
  if (hasValidationCode(errors, "paired_typed_annual_equality_precision_unclear")) {
    instructions.push("ROUNDING: Equal rounded figures are not evidence of an unchanged underlying measure. Report only that the displayed figures match, or ask for sufficiently precise values.");
  }
  if (hasValidationCode(errors, "paired_typed_annual_test_result_not_cited")) {
    instructions.push("STATISTICAL TEST: Quote the reported test outcome for the same metric, site, denominator and years. Do not infer significance from two displayed values, nor equality from non-significance.");
  }
  if (hasValidationCode(errors, "paired_typed_annual_visible_correction")) {
    instructions.push("CORRECTED SOURCE VALUE: Read the next sentence after the cited measurement. Do not compare the old or out-of-scope value. Cite the correction; omit the comparison if either value is no longer established.");
  }
  if (hasValidationCode(errors, "source_explicit_causality_not_in_evidence")) {
    instructions.push(
      "MANDATORY CAUSAL CORRECTION: The rejected candidate used causal_status=source_explicit without an evidence quote that explicitly states the whole causal relation.",
      "For every candidate named by this validation code, set causal_status=not_causal and rewrite insight/abstraction without causal verbs. Use association or tension wording such as 'samtidig som', 'opptrer sammen med' or 'er forbundet med'.",
      "Do not infer source_explicit from relation_type=causes/influences in SEMANTIC_CONTEXT. Those relation hints are removed on this retry because they are structure hints, never evidence. Do not repeat the rejected causal_status."
    );
  }
  if (hasValidationCode(errors, "not_causal_contains_causal_language")) {
    instructions.push(
      "MANDATORY WORDING CORRECTION: Keep causal_status=not_causal, but remove causal verbs such as 'fører til', 'skaper', 'gir', 'øker', 'reduserer' and 'muliggjør' from insight. State only the grounded association or tension.",
      "The rewritten insight MUST name the source-grounded relation, tension, boundary or difference directly without implying causality.",
      "Use neutral relation verbs such as 'er', 'har', 'består av', 'opptrer sammen med' or 'er forbundet med' only where they add precision. Do not reuse the rejected sentence or a boilerplate frame, do not use a causal synonym, and do not change causal_status away from not_causal."
    );
  }
  if (errors.includes("paired_candidates_too_many") || hasValidationCode(errors, "paired_source_explicit_causality")) {
    instructions.push("PAIRED QUALITY CORRECTION: Select at most one useful observation. A local causal quote does not establish a combined cause. State the grounded relationship, clearly label a hypothesis with concrete uncertainty, or return zero candidates.");
  }
  if (errors.some(error => /:paired_(?:quote|support)_/.test(error))) {
    instructions.push("NOTAT OG ARTIKKEL: Each claim needs a relevant supports quote unique to each respective source. Pick longer quotes if they occur in both. Return zero candidates instead of guessing.");
  }
  if (hasValidationCode(errors, "source_support_semantically_disconnected")) {
    instructions.push(
      "MANDATORY SUPPORT CORRECTION: Exact quotes must DIRECTLY SUPPORT the insight, and the insight must name a precise source-grounded concept from its supporting evidence.",
      "Use a distinct, exact passage for each premise. Do not use a limitation as positive support or add a shared word to disguise an unrelated claim. Omit a candidate when the source cannot support it."
    );
  }
  if (hasValidationCode(errors, "source_boundary_mechanism_omitted")) {
    instructions.push(
      "MANDATORY BOUNDARY PRESERVATION: The candidate cites evidence that explicitly locates disagreement, errors or other friction at a responsibility or interface boundary, but omits the boundary from its insight.",
      "Rewrite the insight to name that exact source-grounded boundary or an equally precise equivalent. Do not hide it in abstraction, evidence or uncertainty alone, and do not invent causality. Keep other separately supported insights eligible."
    );
  }
  if (hasValidationCode(errors, "source_evidence_premise_not_preserved:coordination_delay")) {
    instructions.push(
      "MANDATORY EVIDENCE CORRECTION: The synthesis omitted the source premise about deliveries being 'forsinket av koordinering'.",
      "Return exactly three distinct evidence quotes: one exact quote containing 'forsinket av koordinering', one covering independent local changes, and one covering errors in assumptions about module interfaces. Keep every quote exact and inside SOURCE_TEXT."
    );
  }
  if (hasValidationCode(errors, "source_evidence_premise_not_preserved:retrieval_method")
    || hasValidationCode(errors, "source_evidence_premise_not_preserved:retrieval_outcome")) {
    instructions.push(
      "MANDATORY RETRIEVAL EVIDENCE CORRECTION: The synthesis omitted a required source side of the retrieval-practice comparison.",
      "Return exactly two distinct evidence quotes: one exact quote containing 'hente fram innholdet fra hukommelsen' and one exact quote containing 'opplevde arbeidet som vanskeligere, men husket mer en uke senere'. Keep both quotes exact and inside SOURCE_TEXT."
    );
  }
  if (errors.some((item) => item.startsWith("candidates_below_requested_minimum:"))) {
    instructions.push(
      "MANDATORY BREADTH CORRECTION: Return at least the requested number of new, independently gated candidates from the same SOURCE_TEXT.",
      "Keep the precise central source concept where appropriate, but give each candidate a distinct secondary relation, boundary or consequence. Do not satisfy the count with paraphrases or duplicates."
    );
  }
  if (errors.some((item) => item.includes(":insight_repeats_avoided_insight") || item.includes(":insight_duplicates_candidate:"))) {
    instructions.push(
      "MANDATORY SEMANTIC NOVELTY CORRECTION: At least one candidate repeats the same primary relation as a prior or sibling candidate.",
      "Rewrite the whole breadth set around distinct secondary relations, boundaries, consequences or decisions that are separately supported by SOURCE_TEXT. Changing only the type label, abstraction wording or sentence order does not create a new insight."
    );
  }
  if (errors.some((item) => item.startsWith("candidate_set_repetitive_relation_frame:"))) {
    instructions.push(
      "MANDATORY RELATION-FRAME CORRECTION: Multiple candidates used the same generic association template.",
      "Rewrite the set so each insight names its own source-grounded relation, tension, boundary or consequence. Do not repeat the combined 'er forbundet med ... samtidig som ...' frame."
    );
  }
  if (errors.some((item) => item.includes(":source_language_not_preserved:"))) {
    instructions.push(
      "MANDATORY LANGUAGE CORRECTION: Write insight, abstraction, why_it_matters and uncertainty in the same primary language as SOURCE_TEXT. Keep evidence quotes exact."
    );
  }
  return instructions.join("\n");
}

function addRetryInstruction(requestInput, validationErrors) {
  const errors = Array.isArray(validationErrors) ? validationErrors.map(String).filter(Boolean) : [];
  const removeRelations = hasValidationCode(errors, "source_explicit_causality_not_in_evidence")
    || hasValidationCode(errors, "not_causal_contains_causal_language");
  const request = removeRelations
    ? removeRelationHints(requestInput)
    : clone(requestInput) || {};
  const input = Array.isArray(request.input) ? request.input : [];
  const firstSystem = input.find((item) => item && item.role === "system" && typeof item.content === "string");
  if (firstSystem) firstSystem.content = `${firstSystem.content}\n${retryInstruction(errors)}`;
  return request;
}

export {
  MAX_VALIDATION_ATTEMPTS,
  SYNTHESIS_TEMPERATURE,
  STABILITY_INSTRUCTION,
  EVIDENCE_COVERAGE_RULES,
  applyStabilityRequestPolicy,
  validateStabilitySynthesis,
  resolvePairedEvidence,
  hasValidationCode,
  removeRelationHints,
  retryInstruction,
  addRetryInstruction
};
