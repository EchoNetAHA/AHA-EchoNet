import {blockMethods,countMethod} from "./ahaCountMethods.js";
import {isReportContext} from "./ahaReportContext.js";
import { scopedSentences, premiseRevisionLabel, comparablePremise, visibleAssertionFields } from "./ahaPairedClaimClausesV2.js";
import { reportedCountChange, comparisonClauses } from "./ahaInsightSynthesisContractV2.js";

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

// A numerical quote can omit a restriction on either side. Look through
// publication metadata, never through an intervening observation.
const restriction = /^(?:tallet|tallene|antallet|opptellingen|statistikken) (?:(?:gjelder|omfatter|inkluderer|dekker) (?:bare|kun|utelukkende)|er begrenset til(?: bare)?) (.+)$/u;
const frameScope = /^(?:utvalget besto(?:d)? av|i (?:tallene|opptellingen|statistikken) inngår (?:bare|kun|utelukkende)) (.+)$/u;
const incompleteFrame = /^(?:[\p{L}-]+(?: [\p{L}-]+){0,5}) (?:var ikke med i (?:tallene|opptellingen|statistikken)|inngår ikke i (?:tallene|opptellingen|statistikken)|ble ikke regnet med)$/u;
const unknownFrame = Symbol("unspecified population after exclusion");
function sampleScope(text) {
  return restriction.exec(text)?.[1] ??
    /^(?:bare|kun|utelukkende) (.+?) (?:ble telt|ble registrert|er med i tallene|inngår i tallene)$/u.exec(text)?.[1] ??
    frameScope.exec(text)?.[1] ??
    (incompleteFrame.test(text) ? unknownFrame : undefined);
}

// A plural qualification applies to the adjacent run of observations.
// A singular one cannot establish a common scope for the whole run.
function applyScopes(lines) {
  const scopes = new Map();
  for (let i=0;i<lines.length;i++) {
    const scope = sampleScope(lines[i]);
    if (!scope) continue;
    const shared = /^(?:tallene|statistikken|opptellingen|utvalget|i tallene|i opptellingen|i statistikken) /u.test(lines[i]);
    for (const step of [-1,1]) {
      let found = false;
      for (let k=i+step;k>=0 && k<lines.length;k+=step) {
        const text = lines[k];
        if (isReportContext(text) || countMethod(text)) continue;
        if (sampleScope(text)) {
          if (found) break;
          continue;
        }
        if (!reportedCount.test(periodLast(text)) && !countReference.test(text)) break;
        if (found && !shared) break;
        const conflict = scopes.has(k) && scopes.get(k)!==scope;
        scopes.set(k,conflict || scope === unknownFrame ? null : scope);
        found = true;
      }
    }
  }
  return scopes;
}

function countReadings(text) {
  const readings = [];
  const lines = scopedSentences(text).filter(line=>line.trim());
  const statements = lines.map(line=>comparablePremise(line.replace(premiseRevisionLabel,"")));
  const scopes = applyScopes(statements);
  const methods = blockMethods(statements,
    line=>reportedCount.test(periodLast(line)) || countReference.test(line),
    line=>isReportContext(line) || sampleScope(line));
  let previous = null;
  for (const [index,line] of lines.entries()) {
    const revision = premiseRevisionLabel.test(line);
    const normalized = statements[index];
    const scope = scopes.get(index);
    const method = methods.get(index);
    const match = reportedCount.exec(periodLast(normalized));
    if (match) {
      const [,actor,qualifier,value,measure,period] = match;
      const record = {key:[actor,measure,period].join("|"),qualifier,value,revision,scope,method};
      readings.push(record);
      previous = /\b(?:og|eller)\b/u.test(actor+" "+measure) ? null : {actor,measure,record};
      continue;
    }
    const reference = countReference.exec(normalized);
    if (previous && reference) {
      const [,period,qualifier,value] = reference;
      const {actor,measure,record} = previous;
      readings.push({key:[actor,measure,period].join("|"),qualifier,value,revision,method,anchor:record,
        scope:scope===undefined ? record.scope : scope});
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
function countInterval(sources,key,scope,lastYear) {
  let low = 0, high = Infinity, method;
  const citedBy = new Set();
  for (const {source,readings,cited} of sources) {
    for (const item of currentScopedReadings(readings,key)) {
      // A change mentioned next to the older number may apply to the newer one.
      const {signature,firstBreak} = item.method;
      if (firstBreak!==Infinity && firstBreak<=lastYear) return null;
      if (signature===null || (method!==undefined && method!==signature)) return null;
      method = signature;
      if (item.scope!==scope || (item.anchor && item.anchor.scope!==scope)) return null;
      if (item.qualifier && !["minst","høyst"].includes(item.qualifier)) return null;
      const value = Number(item.value);
      if (item.qualifier !== "høyst") low = Math.max(low,value);
      if (item.qualifier !== "minst") high = Math.min(high,value);
      if (cited.some(q=>q.key === key && q.value === item.value && q.qualifier === item.qualifier && q.scope===scope && q.method.signature===method)) citedBy.add(source);
      else return null;
    }
  }
  return low <= high && citedBy.size ? {low,high,citedBy,method} : null;
}

function readComparison(line) {
  const text = comparablePremise(line);
  const limited = /^(.+) \(kun ([\p{L} -]+)\)$/u.exec(text);
  const match = countComparison.exec(periodLast(limited?.[1] ?? text));
  if (!match) return reportedCountChange(line);
  const [,actor,direction,measure,left,right] = match;
  return {actor,direction,measure,left,right,scope:limited?.[2]};
}

// Limit segmentation to generated assertions containing a complete
// comparison. Preserve the original source sentences and evidence quotes.
function comparisonAssertions(field) {
  return scopedSentences(String(field ?? "")).flatMap(line=>{
    const parts = comparisonClauses(line);
    return parts.length > 1 && parts.some(readComparison) ? parts : [line];
  });
}

function provesComparison(sources,{actor,direction,measure,left,right,scope},requireAllSources=true) {
  const year = period=>Number(/(20\d{2})$/u.exec(period)?.[1] ?? Infinity);
  const lastYear = Math.max(year(left),year(right));
  const interval = period=>countInterval(sources,[actor,measure,period].join("|"),scope,lastYear);
  const a = interval(left), b = interval(right);
  if (left === right || !a || !b || a.method!==b.method) return false;
  if (requireAllSources && new Set([...a.citedBy,...b.citedBy]).size !== sources.length) return false;
  if (direction === "flere") return a.low > b.high;
  if (direction === "færre") return a.high < b.low;
  return a.low === a.high && b.low === b.high && a.low === b.low;
}

// A mixed summary is fully reviewable only if every clause is recognized.
function mixedComparisonSummary(parts) {
  return parts.some(readComparison) && parts.some(line=>assessments(line).length === 1) &&
    parts.every(line=>readComparison(line) || assessments(line).length === 1);
}

function assessmentSources(claim,sources) {
  const matches = new Set();
  for (const {source,readings,cited} of sources) {
    const current = currentScopedReadings(readings,claim.key);
    if (!current.length) continue;
    if (current.some(item=>item.judgment !== claim.judgment)) return null;
    if (cited.some(item=>item.key === claim.key && item.judgment === claim.judgment)) matches.add(source);
  }
  return matches;
}

function comparisonError(candidate,sourcesFor) {
  const parts = comparisonAssertions(candidate.insight).filter(line=>line.trim());
  const comparisons = parts.map(readComparison);
  const complete = comparisons.length > 0 && comparisons.every(Boolean);
  const other = visibleAssertionFields.filter(field=>field !== "insight")
    .flatMap(field=>comparisonAssertions(candidate[field])).map(readComparison).filter(Boolean);
  const claims = comparisons.filter(Boolean);
  if (!claims.length && !other.length) return;
  const sources = sourcesFor(countReadings);

  // A source may establish one leg of a trend by itself. Keep separate
  // checks for other fields and for summaries containing different claims.
  const mixed = mixedComparisonSummary(parts);
  const compound = (complete && comparisons.length > 1) || mixed;
  if (other.some(claim=>!provesComparison(sources,claim)) ||
      claims.some(claim=>!provesComparison(sources,claim,!compound))) {
    return "paired_count_comparison_not_supported";
  }
  if (mixed) {
    const opinions = parts.filter(line=>!readComparison(line)).flatMap(assessments);
    const support = opinions.map(claim=>assessmentSources(claim,sourcesFor(assessments)));
    if (support.some(matches=>!matches?.size)) return "paired_assessment_not_confirmed";
    if (sources.some(source=>claims.every(claim=>provesComparison([source],claim)) &&
        support.every(matches=>matches.has(source.source)))) {
      return "paired_count_comparison_redundant_source";
    }
  }
  if (complete && sources.some(source=>comparisons.every(claim=>provesComparison([source],claim)))) {
    return "paired_count_comparison_redundant_source";
  }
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

function supportsAgreement(readings,claim) {
  const [,group,time,relation,topic,otherRelation,otherTopic] = claim;
  const all = new Set(readings.map(item=>item.speaker));
  const speakers = group.includes(" og ") ? new Set(group.split(" og ")) : all;
  if ((group.includes(" og ") && speakers.size !== 2) || speakers.size < 2 || (group.endsWith(" tre") && speakers.size !== 3)) return false;
  if (otherRelation && (!topic || topic === otherTopic)) return false;
  const selected = readings.filter(item=>speakers.has(item.speaker));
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
  let readings = [];
  for (const line of scopedSentences(text).flatMap(assessmentClauses)) {
    if (!line.trim()) continue;
    const claim = agreementClaim.exec(comparablePremise(line));
    if (claim) {
      if (!supportsAgreement(readings,claim)) return true;
      continue;
    }
    const [record] = assessments(line);
    if (record) readings.push(record);
    else readings = [];
  }
  return false;
}

function unsupportedMixedSummary(text,counts,support,opinions,quotes,sourcesFor) {
  const independent = new Set();
  for (const count of counts) {
    const sources = support.get(count);
    if (sources.size === 1) independent.add([...sources][0]);
  }
  const sources = ["note","article"];
  for (const claim of opinions) {
    const matches = assessmentSources(claim,sourcesFor(assessments));
    if (!matches?.size) return true;
    if (matches.size === 1) independent.add([...matches][0]);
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

function unsupportedStatementStatus(assertions,sourcesFor) {
  const claims = assertions.flatMap(statusStatements);
  if (!claims.length) return false;
  const sources = sourcesFor(statusStatements);
  return claims.some(claim=>{
    if (!claim.attributed && !sources.some(({readings})=>readings.some(r=>r.assumed === claim.statement))) return false;
    return !sources.some(({readings,cited})=>
      cited.some(item=>item.statement === claim.statement) &&
      currentScopedReadings(readings,claim.key).some(item=>item.statement === claim.statement));
  });
}

function unsupportedReportedCount(candidate, quotes, sourcesFor, insight, opinions) {
  const claims = insight.concat(visibleAssertionFields.filter(field=>field !== "insight")
    .flatMap(field=>countReadings(String(candidate[field] ?? ""))));
  if (!claims.length) return false;
  const support = new Map(claims.map(claim=>[claim,new Set()]));
  for (const {source,cited,readings} of sourcesFor(countReadings)) {
    for (const claim of claims) {
      if (!cited.some(item=>item.key === claim.key)) continue;
      const relevant = currentScopedReadings(readings,claim.key);
      if (!relevant.length) continue;
      const supports = item=>item.scope!==null && item.scope===claim.scope && item.value === claim.value && (item.qualifier === claim.qualifier ||
        (/^(anslagsvis|omtrent|cirka|rundt)$/u.test(item.qualifier) && /^(anslagsvis|omtrent|cirka|rundt)$/u.test(claim.qualifier)));
      if (!relevant.every(supports) ||
          !cited.some(item=>item.key === claim.key && supports(item))) return true;
      support.get(claim).add(source);
    }
  }
  // A missing actor/measure/period match is just as significant as a
  // conflicting value. Topic overlap alone cannot substantiate a number.
  if (claims.some(claim=>support.get(claim).size === 0)) return true;

  if (insight.length && unsupportedMixedSummary(candidate.insight,insight,support,opinions,quotes,sourcesFor)) return true;
  for (const claim of claims) {
    if (!claim.anchor) continue;
    const first = support.get(claim.anchor), second = support.get(claim);
    if (!first.size || !second.size || new Set([...first,...second]).size !== 2) return true;
  }
  return false;
}

// A reported explanation belongs to its speaker. A derived comparison
// cannot turn that explanation into a finding of its own.
function explanationReadings(text) {
  const readings = [];
  for (const line of scopedSentences(text)) {
    const judgment = comparablePremise(line.replace(premiseRevisionLabel,""));
    const match = /^([\p{L}-]+(?: [\p{L}-]+){0,4}) (?:mener|vurderer|fastslår|konkluderer med) at (.+?) (?:kan |trolig |ikke |kan ikke )?skyldes .+$/u.exec(judgment);
    if (match) readings.push({key:match[1]+"|"+match[2],judgment,revision:premiseRevisionLabel.test(line)});
  }
  return readings;
}

function supportedExplanation(line,candidate,sourcesFor,comparisons,quotes) {
  const text = comparablePremise(line);
  if (!/\bskyldes\b/u.test(text)) return true;
  const direction = /(?:^| )økningen /u.test(text) ? "flere" :
    /(?:^| )nedgangen /u.test(text) ? "færre" : null;
  if (direction && comparisons.some(item=>item.direction !== direction)) return false;
  const [report] = explanationReadings(line);
  if (report) return Boolean(assessmentSources(report,sourcesFor(explanationReadings))?.size);

  // A hypothesis needs a separately cited factual premise. The stability
  // gate additionally checks withdrawals and scope in the full source.
  const hypothesis = /^(?:økningen|nedgangen) kan skyldes at ([^.!?;]+)$/u.exec(text);
  if (!hypothesis || candidate.causal_status !== "interpretive" ||
      !/(?:ikke|ukjent|uavklart|usikker|uviss)/iu.test(candidate.uncertainty)) return false;
  const premise = hypothesis[1];
  // An unqualified "økningen" needs a single referent.
  if (comparisons.length !== 1) return false;
  const {actor,left} = comparisons[0];
  if (!premise.startsWith(actor+" ") || !premise.endsWith(" i "+left)) return false;
  return !/\b(?:skyldes|kanskje|muligens|trolig|kan|kunne)\b/u.test(premise) &&
    [...quotes.note,...quotes.article].flatMap(scopedSentences).some(sentence=>
      comparablePremise(sentence.replace(premiseRevisionLabel,"")) === premise);
}

export function pairedStatementErrors(candidate, quotes, pair) {
  // Keep readings local to this candidate. Parse each quote separately so
  // adjacent excerpts cannot supply context for one another.
  const cache = new Map();
  function sourcesFor(read) {
    if (!cache.has(read)) {
      cache.set(read, ["note","article"].map(source=>({
        source, readings:read(pair[source]), cited:quotes[source].flatMap(read)
      })));
    }
    return cache.get(read);
  }

  const errors = [];
  const assertions = visibleAssertionFields.flatMap(field=>comparisonAssertions(candidate[field]));
  const summary = String(candidate.insight ?? "");
  const comparisons = assertions.map(readComparison).filter(Boolean);
  if (comparisons.length && assertions.some(line=>!supportedExplanation(line,candidate,sourcesFor,comparisons,quotes))) {
    errors.push("paired_explanation_not_supported");
  }
  const error = comparisonError(candidate,sourcesFor);
  if (error) errors.push(error);
  const counts = countReadings(summary);
  const parts = comparisonAssertions(summary).filter(line=>line.trim());
  const mixed = mixedComparisonSummary(parts);
  const opinions = mixed ? parts.filter(line=>!readComparison(line)).flatMap(assessments) : assessments(summary);
  // Secondary fields may explain a conclusion, but cannot introduce a new
  // attributed judgment without current, separately quoted evidence.
  const secondary = visibleAssertionFields.filter(field=>field !== "insight")
    .flatMap(field=>comparisonAssertions(candidate[field])).flatMap(assessments);
  if (secondary.some(claim=>!assessmentSources(claim,sourcesFor(assessments))?.size)) {
    errors.push("paired_assessment_not_confirmed");
  }
  if (opinions.length && unsupportedAgreement(summary)) errors.push("paired_agreement_not_supported");
  if (unsupportedStatementStatus(assertions,sourcesFor)) errors.push("paired_statement_status_not_supported");
  if (unsupportedReportedCount(candidate,quotes,sourcesFor,counts,opinions)) errors.push("paired_count_not_confirmed");
  if (!mixed && opinions.length && !counts.length &&
      unsupportedMixedSummary(summary,counts,new Map(),opinions,quotes,sourcesFor)) {
    errors.push("paired_assessment_not_confirmed");
  }
  return errors;
}
