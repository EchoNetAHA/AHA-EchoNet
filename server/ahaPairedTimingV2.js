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
function firstPartyTimes(text, type, place, day) {
  const rows = new Set();
  for (const line of lines(String(text ?? ""))) {
    const p = type.exec(line)?.groups;
    if (!p || canonicalDay(p.date)!==day || normalizeVenue(p.venue)!==place) continue;
    const [h,m]=p.clock.split(/[:.]/u).map(Number);
    rows.add(h*60+m);
  }
  return rows;
}
function mergeTimes(quotes,type,place,day) {
  return new Set(quotes.flatMap(quote=>[...firstPartyTimes(quote,type,place,day)]));
}

export function pairedTimingErrors(insight, quotesBySource, sourcePair) {
  const errors = new Set();
  for (const line of lines(insight)) {
    const forward = relation.exec(line)?.groups;
    const stated = forward ?? reverseRelation.exec(line)?.groups;
    if (!stated) continue;
    const place = normalizeVenue(stated.venue), day=canonicalDay(stated.date);
    const gap=gapMinutes(stated.gap);
    if (!day || gap === null) { errors.add("paired_timing_premises_not_cited"); continue; }
    const kinds=[arrival,opening];
    const pairs=[["note","article"],["article","note"]];
    const supported=[];
    for (const pair of pairs) {
      const readings=pair.map((side,i)=>mergeTimes(quotesBySource[side]??[],kinds[i],place,day));
      if (readings.some(times=>times.size!==1)) continue;
      // Other positively stated times for the same dated premise in
      // either full source make it ambiguous, even outside both quotes.
      const times=readings.map(set=>[...set][0]);
      if (kinds.some((kind,i)=>["note","article"].some(side=>
        [...firstPartyTimes(sourcePair[side],kind,place,day)].some(other=>other!==times[i])))) continue;
      supported.push(times);
    }
    if (!supported.length) { errors.add("paired_timing_premises_not_cited"); continue; }
    const signed=gap*(stated.direction?.toLowerCase()==="før"?-1:1)*(forward?1:-1);
    if ((stated.gap!==undefined && gap===0) || !supported.every(([arrives,opens])=>arrives-opens===signed)) errors.add("paired_timing_difference_incorrect");
  }
  return [...errors];
}
