import { parseCardinal } from "./ahaProseCapacityPilot.js";
import { deriveReviewedThresholdDecision } from "./ahaReviewedThresholdDecision.js";
import { normalizePairedDirective, reviewablePairedClause, splitPairedContrasts } from "./ahaPairedClaimClausesV2.js";

// Compare two dated local times, with one cited premise per source.
// An omitted scope in a secondary statement may be resolved only from
// the exact, unique scope explicitly stated in its main statement.
const venue = String.raw`(?<venue>[\p{L}][\p{L} -]{2,79}?)`;
const monthNames = ["januar","februar","mars","april","mai","juni","juli","august","september","oktober","november","desember"];
const month = monthNames.join("|");
const date = String.raw`(?<date>20\d{2}-\d{2}-\d{2}|\d{1,2}\.\s+(?:${month})\s+20\d{2})`;
const dayMarker = String.raw`(?:den\s+)?${date}`;
const clockValue = String.raw`(?:[01]?\d|2[0-3])[:.][0-5]\d`;
const clock = `(?<clock>${clockValue})`;
// Recognize the relationship independently of the duration spelling. A
// recognized comparison with an unquantifiable gap must not pass unchecked.
const duration = String.raw`(?<gap>[^.!?\r\n]{1,100}?)`;
const order = String.raw`(?<direction>før|etter(?:\s+at)?)`;
const prefix = String.raw`(?:(?:rettelse|oppdatert|korrigering):\s*)?`;
const arrival = new RegExp(String.raw`^${prefix}leveringen\s+til\s+${venue}\s+(?:er\s+planlagt|er\s+satt\s+til|kommer)\s+(?:klokken|kl\.?)\s+${clock}\s+${dayMarker}$`,"iu");
const opening = new RegExp(String.raw`^${prefix}porten\s+til\s+${venue}\s+åpner\s+(?:klokken|kl\.?)\s+${clock}\s+${dayMarker}$`,"iu");
function relationPatterns(place, day) {
  return [
    new RegExp(String.raw`^leveringen${place}\s+(?:er|kommer)\s+(?:(?:${duration}\s+)?${order}|samtidig\s+som)\s+porten\s+åpner${day}$`,"iu"),
    new RegExp(String.raw`^porten${place}\s+åpner\s+(?:(?:${duration}\s+)?${order}\s+leveringen|samtidig\s+som\s+leveringen)${day}$`,"iu"),
  ];
}
const placeSuffix = String.raw`\s+til\s+${venue}`;
const daySuffix = String.raw`\s+${dayMarker}`;
const primaryRelations = relationPatterns(placeSuffix, daySuffix);
const secondaryRelations = relationPatterns(`(?:${placeSuffix})?`, `(?:${daySuffix})?`);
// Preserve a day ordinal (e.g., “15. desember 2026”) when finding sentence
// boundaries; still split a sentence ending in that year.
const sentenceBoundary = new RegExp(String.raw`(?<=[.!?])\s+(?!(?:${month})\s+20\d{2}\b)(?=\p{L})|[\r\n]+`,"iu");
const localDay = new RegExp(String.raw`^(\d{1,2})\.\s+(${month})\s+(20\d{2})$`,"iu");
const datesInText = new RegExp(date,"giu");
const lines = text => String(text ?? "").split(sentenceBoundary).map(line=>line.trim().replace(/\.$/u,""));
const normalizeVenue = value => value.normalize("NFC").trim().toLowerCase().replace(/\s+/gu," ");
function canonicalDay(value) {
  const local = localDay.exec(value);
  const iso = local
    ? `${local[3]}-${String(monthNames.indexOf(local[2].toLowerCase())+1).padStart(2,"0")}-${local[1].padStart(2,"0")}`
    : value;
  const t = new Date(iso+"T00:00:00Z");
  return !Number.isNaN(t.valueOf()) && t.toISOString().slice(0,10)===iso ? iso : null;
}
export function explicitIsoCalendarYears(text) {
  const dates = String(text ?? "").matchAll(/(?<![\p{L}\p{N}-])((?:19|20)\d{2}-\d{2}-\d{2})(?![\p{L}\p{N}-])/gu);
  return [...dates].filter(([, day]) => canonicalDay(day)).map(([, day]) => day.slice(0, 4));
}

const durationAliases = new Map([
  ["et kvarter", 15], ["ett kvarter", 15], ["en halvtime", 30], ["én halvtime", 30],
  ["tre kvarter", 45], ["halvannen time", 90],
]);
const quantity = String.raw`(?:en|én|ett|[1-9]\d{0,3}|0)`;
const minuteDuration = new RegExp(String.raw`^(${quantity}) minutter?$`, "u");
const hourDuration = new RegExp(String.raw`^(${quantity}) timer?(?: og (${quantity}) minutter?)?$`, "u");
const quantityValue = label => /^(?:en|én|ett)$/u.test(label) ? 1 : Number(label);
function gapMinutes(value) {
  if (value === undefined) return 0; // Explicitly simultaneous.
  const label = value.normalize("NFC").trim().toLowerCase().replace(/\s+/gu, " ");
  if (durationAliases.has(label)) return durationAliases.get(label);
  const minutes = minuteDuration.exec(label);
  if (minutes) return quantityValue(minutes[1]);
  const hours = hourDuration.exec(label);
  if (!hours) return null;
  const extra = hours[2] ? quantityValue(hours[2]) : 0;
  return extra < 60 ? 60 * quantityValue(hours[1]) + extra : null;
}
// Read source facts before classifying candidate prose. Keep role, place,
// calendar day and value together so independent citations cannot swap roles.
const laterOpening = new RegExp(String.raw`^(?:den dagen\s+)?(?:blir det\s+)?(?:likevel\s+)?ikke\s+åpnet\s+før\s+(?:(?:klokken|kl\.?)\s+)?${clock}$`, "iu");
function clockMinutes(input) {
  const [h,m]=input.split(/[:.]/u).map(Number);
  return h*60+m;
}

const deadlineLabel = String.raw`[\p{L}\p{N}][\p{L}\p{N}-]*(?: [\p{L}\p{N}][\p{L}\p{N}-]*){0,3}?`;
const deadlineDay = String.raw`(?:\s+${date})?`;
const appointmentAt = new RegExp(String.raw`^(?<person>${deadlineLabel}) til (?<event>${deadlineLabel})${deadlineDay} (?<mode>har bekreftet oppmøte|kan møte tidligst) klokken ${clock}\.`,"iu");
const deadlineRule = new RegExp(String.raw`^(?<event>${deadlineLabel})${deadlineDay} får (?<room>${deadlineLabel}) hvis (?<person>${deadlineLabel}) møter (?<operator>innen|før) klokken ${clock}\. Ellers brukes (?<fallback>${deadlineLabel})\.`,"iu");
const roomRecommendation = new RegExp(String.raw`^Bruk (?<room>${deadlineLabel}) til (?<event>${deadlineLabel})${deadlineDay}$`,"iu");
// Only a complete time comparison attached to a recognized room decision.
// The two clocks and arrival status are separate asserted facts.
const deadlinePremise = new RegExp(String.raw`^(?<person>${deadlineLabel}) (?<mode>har bekreftet(?: oppmøte)?|kan møte tidligst) klokken (?<arrival>${clockValue})(?: (?<relation>og rekker|og rekker ikke) fristen|, (?<order>etter) fristen) klokken (?<limit>${clockValue})$`,"iu");


const arrivalQuestion = new RegExp(String.raw`^Avklar om (?<person>${deadlineLabel}) kan bekrefte oppmøte(?: til (?<event>${deadlineLabel})${deadlineDay})? før fristen for (?<target>${deadlineLabel})\??$`,"iu");
function sameDeadlineRole(value,sourceRole) {
  const [answer,source]=[value,sourceRole].map(normalizeVenue);
  return answer===source || (/(?:leder|holder|vakt|vert)$/u.test(source) && answer===source+"en");
}

// Older phrasing can identify a booking rule without proving a calendar
// date. Detect it for abstention, not to derive a room recommendation.
const hourOrClock = String.raw`(?:${clockValue}|[01]?\d|2[0-3])`;
const undatedEarliest = new RegExp(String.raw`^(?<event>${deadlineLabel}) har avtalt med (?<person>${deadlineLabel}) at (?:hun|han|hen|vedkommende) kan komme tidligst klokken ${hourOrClock}\.`,"iu");
const undatedDeadline = new RegExp(String.raw`^(?<event>${deadlineLabel}) får (?<room>${deadlineLabel}) hvis (?<person>${deadlineLabel}) kommer (?:innen|før) klokken ${hourOrClock}\. Ellers brukes (?<fallback>${deadlineLabel})\.`,"iu");

// Reuse the local clock parser and threshold arithmetic. Do not interpret
// earliest-possible arrival as a commitment or a completed observation.
function deadlineContextStatements(text) {
  return text.trim().split(/(?<=\.)\s+(?=(?!(?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)\s+20\d{2}\b)\p{Lu})|[\r\n]+/u).filter(Boolean);
}
function contextIsOutsideDeadline(source,quote,scope) {
  // Only remove a unique whole premise; all remaining text must be
  // recognized and unambiguously about a different dated scope.
  const index=source.indexOf(quote);
  if (index<0 || source.indexOf(quote,index+1)!==-1 ||
      (index>0&&!/\.\s+$/u.test(source.slice(0,index))) ||
      (index+quote.length<source.length&&!/\s/u.test(source[index+quote.length]))) return false;
  const leftovers=[source.slice(0,index),source.slice(index+quote.length)];
  return leftovers.every(part=>{
    const lines=deadlineContextStatements(part);
    for (let i=0;i<lines.length;i++) {
      const line=lines[i].replace(/^(?:rettelse|oppdatert|korrigering):\s*/iu,"");
      const meet=appointmentAt.exec(line);
      const two=lines[i+1] ? line+" "+lines[i+1] : line;
      const rule=deadlineRule.exec(two);
      const parsed=meet?.[0]===line ? meet.groups : rule?.[0]===two ? rule.groups : null;
      if (!parsed?.date || !canonicalDay(parsed.date)) return false;
      if (rule?.groups===parsed && lines[i+1]) i++;
      if (canonicalDay(parsed.date)===canonicalDay(scope.date) &&
          normalizeVenue(parsed.event)===normalizeVenue(scope.event) &&
          (sameDeadlineRole(parsed.person,scope.person)||sameDeadlineRole(scope.person,parsed.person))) return false;
    }
    return true;
  });
}
function isolateDeadlinePremise(source,support,pattern) {
  const full=pattern.exec(source);
  const candidates=(support??[]).map(quote=>quote.trim()).filter(quote=>{
    const parsed=pattern.exec(quote);
    return parsed?.[0]===quote && parsed.groups.date &&
      contextIsOutsideDeadline(source,quote,parsed.groups);
  });
  const unique=[...new Set(candidates)];
  if (unique.length===1) return {text:unique[0],match:pattern.exec(unique[0])};
  // Existing unresolved/uncited paths keep the conservative outcome.
  return {text:source,match:full};
}

// Explain a conflict only from complete, positively stated typed facts
// at the same dated scope. This does not change the acceptance decision.
function hasDeadlineValueConflict(sources,support,claim) {
  const day=claim.date&&canonicalDay(claim.date);
  if (!day) return false;
  const read=(statement,pattern)=>{
    const parsed=pattern.exec(statement);
    return parsed?.[0]===statement ? parsed.groups : null;
  };
  const applies=f=>f?.date && canonicalDay(f.date)===day && normalizeVenue(f.event)===normalizeVenue(claim.event);
  const proofs=Object.values(support).flat();
  const rules=proofs.map(q=>read(q.trim(),deadlineRule)).filter(f=>applies(f) &&
    [f.room,f.fallback].some(r=>normalizeVenue(r)===normalizeVenue(claim.room)));
  const roleMatches=(a,b)=>sameDeadlineRole(a,b)||sameDeadlineRole(b,a);
  const appointments=proofs.map(q=>read(q.trim(),appointmentAt)).filter(f=>applies(f) &&
    rules.some(rule=>roleMatches(f.person,rule.person)) && normalizeVenue(f.mode)==="har bekreftet oppmøte");
  if (!rules.length || !appointments.length) return false;
  return Object.values(sources).some(source=>{
    const clauses=deadlineContextStatements(source);
    return clauses.some((clause,i)=>{
      const line=clause.replace(/^(?:rettelse|oppdatert|korrigering):\s*/iu,"");
      const meet=read(line,appointmentAt);
      if (applies(meet) && normalizeVenue(meet.mode)==="har bekreftet oppmøte" &&
          appointments.some(p=>roleMatches(p.person,meet.person)&&p.clock!==meet.clock)) return true;
      const rule=read(line+" "+(clauses[i+1]??""),deadlineRule);
      return applies(rule)&&rules.some(p=>roleMatches(p.person,rule.person) &&
        (p.clock!==rule.clock || normalizeVenue(p.operator)!==normalizeVenue(rule.operator)));
    });
  });
}

export function pairedDeadlineReview(candidate,sources,support) {
  const errors = new Set(), anchors = new Set();
  const review = {errors,anchors};
  const {text:note,match:appointment}=isolateDeadlinePremise(sources.note.trim(),support.note,appointmentAt);
  const {text:article,match:policy}=isolateDeadlinePremise(sources.article.trim(),support.article,deadlineRule);
  const statements=["insight","abstraction","why_it_matters","uncertainty"].flatMap(field=>lines(candidate[field]));
  const read = pattern => statements.map(line=>pattern.exec(line)?.groups).filter(Boolean);
  const claims=statements.map(line=>roomRecommendation.exec(normalizePairedDirective(line))?.groups).filter(Boolean);
  const questions=read(arrivalQuestion);
  if (!claims.length && !questions.length) return review;
  const finish=()=>{
    if (errors.has("paired_deadline_decision_needs_review") &&
        claims.some(claim=>hasDeadlineValueConflict(sources,support,claim))) errors.add("paired_deadline_values_conflict");
    return review;
  };
  if (!appointment || !policy) {
    // A matching dated policy/appointment identifies a decision that
    // still needs both sides. A missing or negated commitment is not
    // an invitation to bypass review with a different instruction verb.
    const partialScope = [appointment?.groups, policy?.groups].filter(Boolean);
    if (claims.some(claim=>partialScope.some(p=>normalizeVenue(p.event)===normalizeVenue(claim.event))) ||
        (claims.length && undatedEarliest.test(note) && undatedDeadline.test(article))) {
      errors.add("paired_deadline_decision_needs_review");
    }
    return finish();
  }
  const meet=appointment.groups, rule=policy.groups;
  const norm=normalizeVenue;
  const day=meet.date && canonicalDay(meet.date);
  const sameScope=day && rule.date && day===canonicalDay(rule.date) && norm(meet.event)===norm(rule.event) &&
    norm(meet.person)===norm(rule.person) && norm(rule.room)!==norm(rule.fallback);
  const noteQuote=support.note.find(quote=>quote.trim()===note);
  const policyQuote=support.article.find(quote=>quote.trim()===article);
  const cited=appointment[0]===note && policy[0]===article && noteQuote && policyQuote;
  const head=sameScope && cited ? `Omfang: ${meet.event} ${meet.person} ${day}\nStørrelse: Oppmøtetid` : null;
  const comparison=head ? deriveReviewedThresholdDecision({
    note:`${head}\nMålt: ${clockMinutes(meet.clock)} minutter`,
    article:`${head}\nGrense: ${norm(rule.operator)==="innen" ? "<=" : "<"} ${clockMinutes(rule.clock)} minutter`
  }) : null;
  if (comparison?.status==="derived") {
    const currentArrival=clockMinutes(meet.clock), currentLimit=clockMinutes(rule.clock);
    const earliestOnly=norm(meet.mode)==="kan møte tidligst";
    for (const premise of read(deadlinePremise)) {
      const earliestClaim=norm(premise.mode)==="kan møte tidligst";
      const relation=premise.relation && norm(premise.relation);
      if (norm(premise.person)!==norm(meet.person) || earliestOnly!==earliestClaim ||
          clockMinutes(premise.arrival)!==currentArrival || clockMinutes(premise.limit)!==currentLimit ||
          (premise.order && currentArrival<=currentLimit) ||
          (relation==="og rekker" && (earliestClaim || !comparison.claim.met)) ||
          (relation==="og rekker ikke" && comparison.claim.met)) {
        errors.add("paired_deadline_decision_premise_incorrect");
      }
    }
  }
  for (const claim of claims) {
    if (comparison?.status!=="derived" || norm(claim.event)!==norm(meet.event) ||
        (claim.date && canonicalDay(claim.date)!==day)) {
      errors.add("paired_deadline_decision_needs_review");
      continue;
    }
    if (comparison.claim.met && norm(meet.mode)==="kan møte tidligst") {
      errors.add("paired_deadline_decision_arrival_not_confirmed");
      continue;
    }
    const expected=comparison.claim.met ? rule.room : rule.fallback;
    if (norm(claim.room)!==norm(expected)) errors.add("paired_deadline_decision_wrong_room");
  }
  for (const question of questions) {
    // In natural Norwegian this construction can name either the room
    // whose cutoff applies or the event. Both must resolve to this rule.
    const named=norm(question.target);
    const targetMatches=named===norm(rule.room) ||
      (!question.event && named===norm(meet.event) && named!==norm(rule.fallback));
    if (comparison?.status!=="derived" || !sameDeadlineRole(question.person,meet.person) ||
        !targetMatches ||
        (question.event && norm(question.event)!==norm(meet.event)) ||
        (question.date && canonicalDay(question.date)!==day)) {
      errors.add("paired_deadline_question_scope");
    }
  }
  const headline=lines(candidate.insight).filter(Boolean);
  // Only a complete, validated clarification can supply nonlexical anchors.
  // Do not allow this proof to support trailing claims or other booking advice.
  if (!errors.size && !claims.length && comparison?.status==="derived" &&
      norm(meet.mode)==="kan møte tidligst" && comparison.claim.met &&
      headline.length===1 && arrivalQuestion.test(headline[0])) {
    anchors.add(noteQuote);
    anchors.add(policyQuote);
  }
  return finish();
}

function timingFacts(text) {
  const facts = [];
  for (const paragraph of String(text ?? "").split(/\r?\n[\t ]*\r?\n/u)) {
    let priorOpening = null;
    for (const line of lines(paragraph)) {
      const threshold = priorOpening && laterOpening.exec(line)?.groups?.clock;
      if (threshold) facts.push({...priorOpening, role:"opening_not_before", minutes:clockMinutes(threshold)});
      priorOpening = null;
      for (const [role, pattern] of [["arrival", arrival], ["opening", opening]]) {
        const p = pattern.exec(line)?.groups;
        if (!p) continue;
        const day = canonicalDay(p.date);
        if (!day) continue;
        const fact={role, place:normalizeVenue(p.venue), day, minutes:clockMinutes(p.clock)};
        facts.push(fact);
        if (role === "opening") priorOpening=fact;
      }
    }
  }
  return facts;
}

const sources = ["note", "article"];
const timingRoles = ["arrival", "opening"];
const roleOrders = [sources, [...sources].reverse()];
const sourceReadings = (records, role, place, day) => new Set(records.filter(fact=>
  fact.role===role && fact.place===place && fact.day===day).map(fact=>fact.minutes));

function comparableTimingPlaces(facts) {
  const places = new Set();
  for (const [arrivals, openings] of roleOrders) {
    for (const a of facts[arrivals]) {
      if (a.role === "arrival" && facts[openings].some(o=>o.role==="opening" && o.place===a.place)) places.add(a.place);
    }
  }
  return places;
}

const phrase = v => " "+normalizeVenue(v).replace(/[^\p{L}\p{N} -]/gu," ")+" ";
const mentionsVenue = (text, place) => phrase(text).includes(" "+place+" ");
const daysIn = text => new Set([...text.matchAll(datesInText)].map(match=>canonicalDay(match[0])).filter(Boolean));

function scopedSecondaryTiming(stated, mainInsight, full) {
  const places = comparableTimingPlaces(full);
  const related = [...places].filter(place => mentionsVenue(mainInsight,place));
  // Do not infer an unnamed venue from a pair with multiple plans; don't
  // combine the venue of one sentence with a date from another topic.
  const place = stated.venue ? normalizeVenue(stated.venue) : places.size===1 && related.length===1 ? related[0] : null;
  if (!place || !places.has(place)) return null;
  const mainDays=daysIn(mainInsight);
  const day = stated.date ? canonicalDay(stated.date) : mainDays.size===1 ? [...mainDays][0] : null;
  if (!day || !lines(mainInsight).some(line=>mentionsVenue(line,place) && daysIn(line).has(day))) return null;
  return {place,day};
}

function uncheckedTimingComparison(line, places, previous) {
  if (!places.size || !line) return false;
  const arrives = /(?<!\p{L})(?:levering(?:en)?|varebil(?:en)?|sjåfør(?:en)?)(?!\p{L})/iu.test(line);
  const gate = /(?<!\p{L})(?:port(?:en|ens)?|portåpning(?:en)?)(?!\p{L})/iu.test(line);
  const relative = /(?<!\p{L})(?:før|etter|samtidig|i forveien|i forkant av)(?!\p{L})/iu.test(line)
    || /\b(?:ventet|måtte vente)\b/iu.test(line);
  if (!arrives || !gate || !relative || ![...line.matchAll(datesInText)].length) return false;
  const present = [...places].filter(place=>mentionsVenue(line,place));
  if (present.length) return true;
  // A single local place referenced in the immediately preceding sentence
  // may be the topic; it is not enough to approve any precise arithmetic.
  return [...places].filter(place=>mentionsVenue(previous,place)).length === 1;
}

// A check of the receiving plan is not an assertion that delivery has an
// effect. Separate this specific imperative from its complete timing premise,
// retaining both. The endpoint still checks the new wording, both exact
// cited times, and contradictions in the complete sources before showing it.
export function separateReceivingAdvice(synthesis) {
  if (synthesis?.candidates?.length !== 1) return null;
  const [candidate] = synthesis.candidates;
  if (candidate.causal_status !== "not_causal") return null;
  const proposed = lines(candidate.insight).filter(Boolean);
  if (proposed.length !== 1) return null;
  const match = /^(?<advice>(?:sjekk|avklar) mottak(?:et)?) fordi (?<premise>.+)$/iu.exec(proposed[0]);
  const parts = match?.groups;
  if (!parts || !primaryRelations.some(pattern=>pattern.test(parts.premise))) return null;
  const premise = parts.premise.charAt(0).toLocaleUpperCase("nb-NO")+parts.premise.slice(1);
  return {...synthesis,candidates:[{...candidate,insight:`${parts.advice}. ${premise}.`}]};
}

export function pairedTimingErrors(insight, quotesBySource, sourcePair, mainInsight = null) {
  const full = Object.fromEntries(sources.map(side=>[side,timingFacts(sourcePair[side])]));
  const cited = Object.fromEntries(sources.map(side=>[side,(quotesBySource[side]??[]).flatMap(timingFacts)]));
  const places = comparableTimingPlaces(full);
  const errors = new Set();
  let previous="";
  for (const line of lines(insight).flatMap(splitPairedContrasts)) {
    const clause=reviewablePairedClause(line);
    const [relation,reverseRelation] = mainInsight===null ? primaryRelations : secondaryRelations;
    const forward=clause ? relation.exec(clause)?.groups : null;
    const stated=forward ?? (clause ? reverseRelation.exec(clause)?.groups : null);
    if (!stated) {
      if (uncheckedTimingComparison(clause, places, previous)
          || (clause && clause!==line && uncheckedTimingComparison(line, places, previous))) errors.add("paired_timing_premises_not_cited");
      previous=line;
      continue;
    }
    previous=line;
    const scope = stated.venue && stated.date
      ? {place:normalizeVenue(stated.venue),day:canonicalDay(stated.date)}
      : scopedSecondaryTiming(stated, mainInsight ?? "", full);
    const gap=gapMinutes(stated.gap);
    if (!scope?.day || gap === null) { errors.add("paired_timing_premises_not_cited"); continue; }
    const {place,day}=scope;
    const supported=[];
    for (const pair of roleOrders) {
      const readings=pair.map((side,i)=>sourceReadings(cited[side],timingRoles[i],place,day));
      if (readings.some(times=>times.size!==1)) continue;
      // Other positively stated times for the same dated premise in
      // either full source make it ambiguous, even outside both quotes.
      const times=readings.map(set=>[...set][0]);
      if (timingRoles.some((role,i)=>sources.some(side=>
        [...sourceReadings(full[side],role,place,day)].some(other=>other!==times[i])))) continue;
      if (sources.some(side=>[...sourceReadings(full[side],"opening_not_before",place,day)].some(bound=>bound>times[1]))) continue;
      supported.push(times);
    }
    if (!supported.length) { errors.add("paired_timing_premises_not_cited"); continue; }
    const direction = (stated.direction?.toLowerCase()==="før" ? -1 : 1) * (forward ? 1 : -1);
    const supportedRelation = ([arrives,opens]) => {
      const actual = arrives-opens;
      // A bare "before/after" says nothing about the size of the gap.
      if (stated.direction && stated.gap===undefined) return Math.sign(actual)===direction;
      return (stated.gap===undefined || gap!==0) && actual===gap*direction;
    };
    if (!supported.every(supportedRelation)) errors.add("paired_timing_difference_incorrect");
  }
  return [...errors];
}

// A reported closed interval is a state, not evidence of a later opening.
// For explicit recurring delivery claims, bind the observed frequency and
// the observed gate state to independent quotes at the same cutoff/week.
const frequencyNumber = "(?:[1-9]\\d{0,3}|en|én|ett|to|tre|fire|fem|seks|sju|syv|åtte|ni|ti)";
const beforeHour = "(?:klokken\\s+|kl\\.\\s*)?(?:[01]?\\d|2[0-3]|ett|en|én|to|tre|fire|fem|seks|sju|syv|åtte|ni|ti|elleve|tolv)(?::[0-5]\\d)?";
const weekWord = "(?:første|andre|tredje|fjerde|femte|sjette|sjuende|åttende|niende|tiende|samme)";
const weeklyDelivery = new RegExp(`^(?<count>${frequencyNumber}) av (?<total>${frequencyNumber}) leveranser til (?<site>[\\p{L} -]+?) kom før (?<hour>${beforeHour}) den (?<week>${weekWord}) uken$`,"iu");
const observedGate = new RegExp(`^i den (?<week>${weekWord}) uken var (?<gate>[\\p{L}-]*porten) (?<negated>ikke )?(?<state>stengt|åpen) før (?<hour>${beforeHour})$`,"iu");
const claimedGate = new RegExp(`^(?:når )?(?:(?<count>${frequencyNumber}) av (?<total>${frequencyNumber}) leveranser(?: til (?<site>[\\p{L} -]+?))?|(?<most>de fleste leveransene)) (?:kom|kommer) (?:før (?<hour>${beforeHour})|i tidsrommet),? (?:da|mens|og) (?<gate>[\\p{L}-]*porten) (?:da )?(?:var|er) (?<negated>ikke )?(?<state>stengt|åpen)(?:[,;].*)?$`,"iu");
const claimedOpening = /\bleverans(?:er|ene)\b[^.!?]*\bkom før (?:[\p{L}-]*porten) åpnet\b/iu;
const norwegianNumbers = new Map(["ett","to","tre","fire","fem","seks","sju","åtte","ni","ti","elleve","tolv"].map((n,i)=>[n,i+1]));
function observedCount(word) {
  const value=word.toLowerCase();
  return Number(value)||norwegianNumbers.get(value)||({en:1,én:1,syv:7})[value]||null;
}
function observedHour(hour) {
  const value=hour.toLowerCase().replace(/^(?:klokken|kl\.)\s*/u,"");
  return value.includes(":") ? clockMinutes(value) : observedCount(value)*60;
}
const explicitWeekInClause = new RegExp(`\\bden (${weekWord}) uken\\b`,"giu");
function deliveryPremises(text,pattern,resolveLocalWeek=false) {
  let previousWeek=null;
  return lines(text).flatMap(line=>{
    const surface=line.replace(/^(?:rettelse|oppdatert|korrigering):\s*/iu,"");
    const f=pattern.exec(surface)?.groups;
    const week=f?.week?.toLowerCase();
    const actualWeek=resolveLocalWeek&&week==="samme"&&previousWeek ? previousWeek : week;
    if (resolveLocalWeek) {
      const weeks=new Set([...surface.matchAll(explicitWeekInClause)].map(m=>m[1].toLowerCase()).filter(w=>w!=="samme"));
      if (weeks.size) previousWeek=weeks.size===1 ? [...weeks][0] : "ukjent";
    }
    return f ? [{...f,surface,hour:f.hour ? observedHour(f.hour) : null,week:actualWeek,
      gate:f.gate?.toLowerCase(),state:f.state?.toLowerCase(),site:f.site&&normalizeVenue(f.site),
      count:f.count&&observedCount(f.count),total:f.total&&observedCount(f.total)}] : [];
  });
}
function normalizedGateForSite(site) {
  return ({skolen:"skoleporten",barnehagen:"barnehageporten",fabrikken:"fabrikkporten"})[site];
}
export function pairedDeliveryObservationReview(candidate,sourcePair,exactQuotes) {
  const error="paired_delivery_gate_observation_not_supported";
  const reject=()=>({errors:[error],anchors:new Set()});
  const review={errors:[],anchors:new Set()};
  const statements=["insight","abstraction","why_it_matters","uncertainty"].flatMap(field=>lines(candidate[field]));
  const openingInferred=statements.some(statement=>claimedOpening.test(statement));
  const claims=statements.flatMap(statement=>deliveryPremises(statement,claimedGate));
  if (!claims.length && !openingInferred) return review;
  const full=Object.fromEntries(sources.map(side=>[side,{
    delivery:deliveryPremises(sourcePair[side],weeklyDelivery),gate:deliveryPremises(sourcePair[side],observedGate,true)
  }]));
  const cited=Object.fromEntries(sources.map(side=>[side,{
    delivery:(exactQuotes[side]??[]).flatMap(quote=>deliveryPremises(quote,weeklyDelivery).map(f=>({...f,quote}))),
    gate:(exactQuotes[side]??[]).flatMap(quote=>deliveryPremises(quote,observedGate).map(f=>({...f,quote})))
  }]));
  const compatibleWeek=(a,b)=>a!=="samme" && (b===a||b==="samme");
  if (openingInferred && sources.some(side=>full[side].gate.length)) return reject();
  for (const claim of claims) {
    const matchesDelivery=d=>normalizedGateForSite(d.site)===claim.gate && (!claim.site||claim.site===d.site)
      && (claim.hour===null||claim.hour===d.hour);
    const scopes=new Set(sources.flatMap(side=>full[side].delivery.filter(matchesDelivery).map(d=>`${d.week}:${d.hour}`)));
    if (scopes.size !== 1) return reject();
    const supported=roleOrders.some(([deliverySide,gateSide])=>cited[deliverySide].delivery.some(d=>{
      if (d.week==="samme"||!matchesDelivery(d)||d.count>d.total) return false;
      if (claim.most ? d.count*2<=d.total : (d.count!==claim.count||d.total!==claim.total)) return false;
      if (sources.some(side=>full[side].delivery.some(other=>other.site===d.site&&compatibleWeek(d.week,other.week)
          && other.hour===d.hour&&(other.count!==d.count||other.total!==d.total)))) return false;
      const matchingGate=g=>g.gate===claim.gate&&g.hour===d.hour&&compatibleWeek(d.week,g.week);
      const gate=cited[gateSide].gate.find(g=>{
        const occurrences=full[gateSide].gate.filter(f=>f.surface===g.surface);
        return !g.negated&&!claim.negated&&g.state===claim.state&&occurrences.length&&occurrences.every(matchingGate);
      });
      if (!gate || sources.some(side=>full[side].gate.some(g=>matchingGate(g)&&(g.negated||g.state!==claim.state)))) return false;
      review.anchors.add(d.quote);
      review.anchors.add(gate.quote);
      return true;
    }));
    if (!supported) return reject();
  }
  return review;
}

// A measured locked interval isn't an observed opening time. Bind weekly
// parcel observations to the same building, named door and cutoff.
const calendarWeek=String.raw`uke (?<week>[1-9]|[1-4]\d|5[0-3])`;
const entrance=String.raw`(?<door>sidedøren|bakdøren|hoveddøren|inngangsdøren)`;
const entranceSite=String.raw`(?<site>[\p{L}][\p{L} -]{2,79}?)`;
const parcelFrequency=String.raw`(?<count>${frequencyNumber}) av (?<total>${frequencyNumber}) pakker`;
const deliveryCutoff=String.raw`før (?<cutoff>${beforeHour})`;
const parcelsAtSite=new RegExp(String.raw`^I ${calendarWeek} ble ${parcelFrequency} levert ${deliveryCutoff} ved ${entranceSite}$`,"iu");
const entranceInterval=new RegExp(String.raw`^I ${calendarWeek} var ${entrance} til ${entranceSite} (?<state>låst|stengt|ulåst|åpen) (?<extent>fram til|frem til|fra) (?<time>${beforeHour})$`,"iu");
const entranceOpened=new RegExp(String.raw`^I ${calendarWeek} ble ${entrance} til ${entranceSite} (?:først )?åpnet (?<time>${beforeHour})$`,"iu");
const claimedEntranceBeat=new RegExp(String.raw`^${parcelFrequency} kom ${deliveryCutoff} i ${calendarWeek} selv om ${entrance} på ${entranceSite} (?:(?:først )?ble åpnet (?<opening>${beforeHour})|var (?<state>låst|stengt|ulåst|åpen) (?<extent>fram til|frem til|fra) (?<time>${beforeHour}))$`,"iu");
function entranceState(state) {
  return /^(?:låst|stengt)$/iu.test(state) ? "closed" : "open";
}
const entranceExtent=extent=>normalizeVenue(extent)==="fra" ? "from" : "until";
export function datedEntranceObservation(candidate,sourcePair,exactQuotes) {
  const errors=new Set(), anchors=new Set();
  const all=Object.fromEntries(sources.map(side=>[side,lines(sourcePair[side])]));
  const bind=(side,regex)=>all[side].flatMap(line=>{
    const row=regex.exec(line)?.groups;
    if (!row) return [];
    return [{...row,quote:(exactQuotes[side]??[]).find(raw=>lines(raw).includes(line))}];
  });
  const pairs=roleOrders.flatMap(([parcelSide,doorSide])=>bind(parcelSide,parcelsAtSite).map(report=>({
    report,intervals:bind(doorSide,entranceInterval),openings:bind(doorSide,entranceOpened)
  })));
  if (!pairs.length) return {errors,anchors};
  for (const field of ["insight","abstraction","why_it_matters","uncertainty"]) {
    for (const sentence of lines(candidate[field])) {
      const claim=claimedEntranceBeat.exec(sentence)?.groups;
      if (!claim) continue;
      const clock=observedHour(claim.cutoff);
      const count=observedCount(claim.count), total=observedCount(claim.total);
      const solutions=[];
      for (const {report,intervals,openings} of pairs) {
        const site=normalizeVenue(report.site);
        const assertedSite=normalizeVenue(claim.site);
        const sameSite=assertedSite===site ||
          (assertedSite==="skolen" && site.endsWith(" skole") && new Set(pairs.map(p=>normalizeVenue(p.report.site))).size===1);
        if (!report.quote || !sameSite || report.week!==claim.week ||
            clock!==observedHour(report.cutoff) || count!==observedCount(report.count) ||
            total!==observedCount(report.total) || !count || count>total) continue;
        const applicable=(rows)=>rows.filter(f=>normalizeVenue(f.site)===site &&
          f.week===claim.week && normalizeVenue(f.door)===normalizeVenue(claim.door));
        const alternatives=applicable(claim.opening ? openings : intervals);
        const requested=observedHour(claim.opening??claim.time);
        const agree=f=>observedHour(f.time)===requested && (claim.opening ||
          (entranceState(f.state)===entranceState(claim.state)&&entranceExtent(f.extent)===entranceExtent(claim.extent)));
        if (requested!==clock || !alternatives.length || !alternatives.every(agree)) continue;
        const supported=alternatives.find(f=>f.quote);
        if (supported) solutions.push([report.quote,supported.quote]);
      }
      if (!solutions.length) errors.add("paired_delivery_gate_observation_not_supported");
      else if (field==="insight") for (const quote of solutions[0]) anchors.add(quote);
    }
  }
  return {errors,anchors};
}

const travelDay = "(?<day>mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag)";
const atTime = String.raw`(?:klokken|kl\.) (?<time>${clockValue})`;
const eventName = "(?<event>teaterforestillingen|konserten|forestillingen)";
const destination = "(?<place>kaia|stasjonen|bussterminalen)";
const service = "(?<mode>ferge|tog|buss)";
const exactSchedule = pattern => new RegExp("^"+pattern+"\\.$","iu");
const ending = [
  exactSchedule(`(?:koret|laget|gruppen|orkesteret) er ferdig med (?<event>øvelsen|treningen|møtet) ${atTime} ${travelDay}`),
  exactSchedule(`${eventName} slutter ${travelDay} ${atTime}`),
  exactSchedule(`${eventName} er (?:ferdig|over) ${atTime} ${travelDay}`),
  exactSchedule(`på ${travelDay} er ${eventName} (?:over|ferdig) ${atTime}`)
];
const walkTime = [
  exactSchedule("det tar minst (?<duration>.+?) til (?<stop>bussen|toget|fergen)"),
  exactSchedule(`det tar minst (?<duration>.+?) å gå fra (?<origin>teatret|konsertlokalet) til ${destination}`),
  exactSchedule(`fra (?<origin>teatret|konsertlokalet) til ${destination} er det minst (?<duration>.+?) gange`),
  exactSchedule(`regn med minst (?<duration>.+?) til fots derfra til ${destination}`)
];
const departures = [
  exactSchedule(`siste ${service} går ${atTime} ${travelDay}`),
  exactSchedule(`${travelDay} går siste ${service} fra ${destination} ${atTime}`),
  exactSchedule(`${travelDay}ens siste ${service} går fra ${destination} ${atTime}`),
  exactSchedule(`siste ${service} fra ${destination} på ${travelDay} har avgang ${atTime}`)
];

function scheduleFieldsFor(patterns, text) {
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match) return match.groups;
  }
  return null;
}

function travelMargin(note, article) {
  const parts = note.toLowerCase().split(/(?<=\.)\s+(?=det tar|fra |regn med)/u);
  if (parts.length !== 2) return null;
  const show = scheduleFieldsFor(ending,parts[0]);
  const walk = scheduleFieldsFor(walkTime,parts[1]);
  const departure = scheduleFieldsFor(departures,article.toLowerCase());
  if (!show || !walk || !departure || show.day !== departure.day || walk.place !== departure.place) return null;
  if (walk.stop && ({bussen:"buss",toget:"tog",fergen:"ferge"})[walk.stop] !== departure.mode) return null;
  const venue = show.event === "konserten" ? "konsertlokalet" : /^(teaterforestillingen|forestillingen)$/.test(show.event) ? "teatret" : null;
  if (walk.origin && walk.origin !== venue) return null;
  const duration = gapMinutes(walk.duration.replace(/minutters$/u,"minutter"));
  if (!duration) return null;
  const earliest = clockMinutes(show.time) + duration;
  if (earliest >= 1440) return null;
  const arrival = Math.floor(earliest/60)+"."+String(earliest%60).padStart(2,"0");
  const margin = clockMinutes(departure.time)-earliest;
  const minutes = Math.abs(margin) === 1 ? "1 minutt" : Math.abs(margin)+" minutter";
  const last = "siste "+departure.mode;
  let timing = `akkurat når ${last} går`;
  if (margin < 0) timing = `${minutes} etter at ${last} har gått`;
  if (margin > 0) timing = `i beste fall ${minutes} før ${last} går`;
  const location = walk.stop ? "ved "+walk.stop : "på "+walk.place;
  return {
    insight:`Etter ${show.event} ${show.day} er du tidligst ${location} klokken ${arrival}, ${timing}.`,
    why_it_matters:margin < 0 ? `Planlegg en annen hjemreise hvis du vil bli til ${show.event} er ferdig.` :
      `Sjekk oppmøtefristen ${location} før du velger hjemreise.`,
    uncertainty:"Tiden til avgangsstedet er en nedre grense. Ombordstigning kan stenge før avgang."
  };
}

const shiftHour = "([01]?\\d|2[0-3])";
const people = "([1-9]\\d{0,3}|[a-zæøåé]+)";
const staffingNeed = new RegExp(String.raw`^På dugnaden trengs ${people} frivillige samtidig mellom klokken ${shiftHour} og ${shiftHour}\.$`, "iu");
const roster = new RegExp(String.raw`^${people} frivillige er satt opp fra ${shiftHour} til ${shiftHour}\. ${people} andre (?:møter klokken ${shiftHour}|jobber fra ${shiftHour} til ${shiftHour})\.$`, "iu");

const dutyPlace = "([a-zæøå-]+)";
const dutyRole = "(verter|vakter|frivillige)";
const venueNeed = exactSchedule(`vi trenger ${people} ${dutyRole} i ${dutyPlace} hele tidsrommet ${shiftHour}[–-]${shiftHour}`);
const venuePlan = exactSchedule(String.raw`${people} ${dutyRole} (?:står|jobber) i ${dutyPlace} fra ${shiftHour} til ${shiftHour}\. de øvrige ${people} jobber der fra ${shiftHour} til ${shiftHour}`);

function shiftCoverage(note, article) {
  const demand = venueNeed.exec(note.toLowerCase());
  const shifts = venuePlan.exec(article.toLowerCase());
  if (demand && shifts && demand[2] === shifts[2] && demand[3] === shifts[3]) {
    return coverage({count:demand[1], start:demand[4], end:demand[5], place:`I ${demand[3]}`, role:demand[2]},
      [[shifts[1],shifts[4],shifts[5]], [shifts[6],shifts[7],shifts[8]]]);
  }
  const need = staffingNeed.exec(note);
  const plan = roster.exec(article);
  if (!need || !plan) return null;
  if (plan[5] && Number(plan[5]) < Number(need[3])) return null;
  return coverage({count:need[1], start:need[2], end:need[3], place:"På dugnaden", role:"frivillige"},
    [[plan[1],plan[2],plan[3]], [plan[4],plan[6] ?? plan[5],plan[7] ?? 24]]);
}

function coverage(demand, groups) {
  const {place,role} = demand;
  const required = parseCardinal(demand.count.toLowerCase());
  const start = Number(demand.start), end = Number(demand.end);
  const shifts = groups.map(([count,from,until])=>({
    size:parseCardinal(count.toLowerCase()), from:Number(from), until:Number(until)
  }));
  if (!required || start >= end || shifts.some(s=>!s.size || s.from >= s.until)) return null;
  let minimum = Infinity;
  for (let hour = start; hour < end; hour++) {
    let active = 0;
    for (const shift of shifts) {
      if (shift.from <= hour && hour < shift.until) active += shift.size;
    }
    minimum = Math.min(minimum,active);
  }
  const shortage = required-minimum;
  const conclusion = shortage > 0 ? `På det meste mangler det ${shortage} ${shortage===1?"person":"personer"}.` :
    "Vaktplanen dekker behovet hele perioden.";
  return {
    insight:`${place} trengs ${required} ${role} samtidig mellom klokken ${start} og ${end}. Laveste planlagte bemanning er ${minimum}. ${conclusion}`,
    why_it_matters:"Sjekk antallet på vakt i hver time før du fordeler oppgavene.",
    uncertainty:"Vaktplanen viser planlagt bemanning. Faktisk oppmøte kan variere."
  };
}

const checkInLimit = exactSchedule(`innsjekk til (?:turen|reisen|arrangementet) stenger ${atTime}[.] fra (?<stop>holdeplassen|stasjonen|kaia) tar det minst (?<duration>[a-zæøåé0-9 ]{1,45}) å gå`);
const checkInArrival = exactSchedule(`(?<vehicle>bussen|toget|fergen) kommer til (?<stop>holdeplassen|stasjonen|kaia) ${atTime}(?:[.] gruppen reiser (?:uten|med) bagasje)?`);

function checkInMargin(note,article) {
  const limit = checkInLimit.exec(note.toLowerCase())?.groups;
  const arrival = checkInArrival.exec(article.toLowerCase())?.groups;
  if (!limit || !arrival || limit.stop !== arrival.stop) return null;
  const minutes = /^([a-zæøåé]+) minutter?$/u.exec(limit.duration);
  const walk = minutes ? parseCardinal(minutes[1]) : gapMinutes(limit.duration);
  const earliest = clockMinutes(arrival.time)+walk;
  if (!walk || earliest >= 1440) return null;
  const margin = clockMinutes(limit.time)-earliest;
  const amount = Math.abs(margin) === 1 ? "1 minutt" : Math.abs(margin)+" minutter";
  const timing = margin < 0 ? amount+" etter at innsjekk stenger" :
    margin > 0 ? "i beste fall "+amount+" før innsjekk stenger" : "akkurat når innsjekk stenger";
  const time = Math.floor(earliest/60)+"."+String(earliest%60).padStart(2,"0");
  return {
    insight:`Fra ${arrival.stop} er gruppen tidligst ved innsjekk klokken ${time}, ${timing}.`,
    why_it_matters:`Regn med minst ${limit.duration} til fots etter at ${arrival.vehicle} kommer.`,
    uncertainty:"Beregningen forutsetter samme dag og direkte gange. Turen kan ta lengre tid."
  };
}

export function pairedScheduleCandidate({note,article}) {
  const quotes = [note.trim(),article.trim()];
  for (const compare of [travelMargin,checkInMargin,shiftCoverage]) {
    const result = compare(...quotes) ?? compare(quotes[1],quotes[0]);
    if (result) return {
      ...result, type:"pattern", confidence:"medium", causal_status:"not_causal",
      abstraction:"Tidspunktene avgjør om planen går opp.",
      evidence:quotes.map(quote=>({quote,role:"supports"}))
    };
  }
  return null;
}

// If the provider takes over after an incompatible pair, verify that a
// definite conclusion still has a matching schedule in the two sources.
export function schedulePremiseMissing(clauses, pair) {
  const sources = [pair.note.trim(),pair.article.trim()];
  for (const [a,b] of [sources,[sources[1],sources[0]]]) {
    if (scheduleFieldsFor(departures,b.toLowerCase()) &&
        /(?:teaterforestillingen|konserten|forestillingen|øvelsen|treningen|møtet)/iu.test(a) &&
        clauses.some(text=>/\b(?:rekker|mister|for sent til|tidligst på)\b/iu.test(text)) &&
        !travelMargin(a,b)) return true;
    if ((venueNeed.test(a) || staffingNeed.test(a)) &&
        clauses.some(text=>/\b(?:mangler|dekker behovet|nok på vakt)\b/iu.test(text)) &&
        !shiftCoverage(a,b)) return true;
  }
  return false;
}
