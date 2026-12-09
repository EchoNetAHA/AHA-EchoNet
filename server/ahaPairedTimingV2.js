// Compare two dated local times, with one cited premise per source.
// This does not infer a date, time zone, opening interval or availability.
const venue = String.raw`(?<venue>[\p{L}][\p{L} -]{2,79}?)`;
const monthNames = ["januar","februar","mars","april","mai","juni","juli","august","september","oktober","november","desember"];
const month = monthNames.join("|");
const date = String.raw`(?<date>20\d{2}-\d{2}-\d{2}|\d{1,2}\.\s+(?:${month})\s+20\d{2})`;
const dayMarker = String.raw`(?:den\s+)?${date}`;
const clock = String.raw`(?<clock>(?:[01]?\d|2[0-3])[:.][0-5]\d)`;
// Recognize the relationship independently of the duration spelling. A
// recognized comparison with an unquantifiable gap must not pass unchecked.
const duration = String.raw`(?<gap>[^.!?\r\n]{1,100}?)`;
const order = String.raw`(?<direction>før|etter(?:\s+at)?)`;
const prefix = String.raw`(?:(?:rettelse|oppdatert|korrigering):\s*)?`;
const arrival = new RegExp(String.raw`^${prefix}leveringen\s+til\s+${venue}\s+(?:er\s+planlagt|er\s+satt\s+til|kommer)\s+(?:klokken|kl\.?)\s+${clock}\s+${dayMarker}$`,"iu");
const opening = new RegExp(String.raw`^${prefix}porten\s+til\s+${venue}\s+åpner\s+(?:klokken|kl\.?)\s+${clock}\s+${dayMarker}$`,"iu");
const relation = new RegExp(String.raw`^leveringen\s+til\s+${venue}\s+(?:er|kommer)\s+(?:${duration}\s+${order}|samtidig\s+som)\s+porten\s+åpner\s+${dayMarker}$`,"iu");
const reverseRelation = new RegExp(String.raw`^porten\s+til\s+${venue}\s+åpner\s+(?:${duration}\s+${order}\s+leveringen|samtidig\s+som\s+leveringen)\s+${dayMarker}$`,"iu");
// Preserve a day ordinal (e.g., “15. desember 2026”) when finding sentence
// boundaries; still split a sentence ending in that year.
const sentenceBoundary = new RegExp(String.raw`(?<=[.!?])\s+(?!(?:${month})\s+20\d{2}\b)(?=\p{L})|[\r\n]+`,"iu");
const localDay = new RegExp(String.raw`^(\d{1,2})\.\s+(${month})\s+(20\d{2})$`,"iu");
const datesInText = new RegExp(date,"giu");
const lines = text => text.split(sentenceBoundary).map(line=>line.trim().replace(/\.$/u,""));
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

// A reason supplied after a recommendation is still a factual premise.
const advisoryLead = /^(?:avklar|avtal|sjekk|bekreft|undersøk)\b/iu;
const advisoryReason = /(?<!\p{L})(?:siden|ettersom|fordi|gitt at)(?!\p{L})\s+/iu;
function reviewableClause(line) {
  if (!advisoryLead.test(line)) return line;
  const reason = advisoryReason.exec(line);
  // An open question without a stated reason resolves no chronology.
  return reason ? line.slice(reason.index+reason[0].length) : null;
}

function uncheckedTimingComparison(line, places, previous) {
  if (!places.size || !line) return false;
  const arrives = /(?<!\p{L})(?:levering(?:en)?|varebil(?:en)?|sjåfør(?:en)?)(?!\p{L})/iu.test(line);
  const gate = /(?<!\p{L})(?:port(?:en|ens)?|portåpning(?:en)?)(?!\p{L})/iu.test(line);
  const relative = /(?<!\p{L})(?:før|etter|samtidig|i forveien|i forkant av)(?!\p{L})/iu.test(line)
    || /\b(?:ventet|måtte vente)\b/iu.test(line);
  if (!arrives || !gate || !relative || ![...line.matchAll(datesInText)].length) return false;
  const phrase = v => " "+normalizeVenue(v).replace(/[^\p{L}\p{N} -]/gu," ")+" ";
  const present = [...places].filter(place=>phrase(line).includes(" "+place+" "));
  if (present.length) return true;
  // A single local place referenced in the immediately preceding sentence
  // may be the topic; it is not enough to approve any precise arithmetic.
  return [...places].filter(place=>phrase(previous).includes(" "+place+" ")).length === 1;
}

export function pairedTimingErrors(insight, quotesBySource, sourcePair) {
  const full = Object.fromEntries(sources.map(side=>[side,timingFacts(sourcePair[side])]));
  const cited = Object.fromEntries(sources.map(side=>[side,(quotesBySource[side]??[]).flatMap(timingFacts)]));
  const places = comparableTimingPlaces(full);
  const errors = new Set();
  let previous="";
  for (const line of lines(insight)) {
    const clause=reviewableClause(line);
    const forward=clause ? relation.exec(clause)?.groups : null;
    const stated=forward ?? (clause ? reverseRelation.exec(clause)?.groups : null);
    if (!stated) {
      if (uncheckedTimingComparison(clause, places, previous)
          || (clause && clause!==line && uncheckedTimingComparison(line, places, previous))) errors.add("paired_timing_premises_not_cited");
      previous=line;
      continue;
    }
    previous=line;
    const place = normalizeVenue(stated.venue), day=canonicalDay(stated.date);
    const gap=gapMinutes(stated.gap);
    if (!day || gap === null) { errors.add("paired_timing_premises_not_cited"); continue; }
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
    const signed=gap*(stated.direction?.toLowerCase()==="før"?-1:1)*(forward?1:-1);
    if ((stated.gap!==undefined && gap===0) || !supported.every(([arrives,opens])=>arrives-opens===signed)) errors.add("paired_timing_difference_incorrect");
  }
  return [...errors];
}
