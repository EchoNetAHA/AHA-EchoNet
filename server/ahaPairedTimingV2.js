// Compare two dated local times, with one cited premise per source.
// This does not infer a date, time zone, opening interval or availability.
const venue = String.raw`(?<venue>[\p{L}][\p{L} -]{2,79}?)`;
const date = String.raw`(?<date>20\d{2}-\d{2}-\d{2})`;
const clock = String.raw`(?<clock>(?:[01]\d|2[0-3])[:.][0-5]\d)`;
const prefix = String.raw`(?:(?:rettelse|oppdatert|korrigering):\s*)?`;
const arrival = new RegExp(String.raw`^${prefix}leveringen\s+til\s+${venue}\s+(?:er\s+planlagt|er\s+satt\s+til|kommer)\s+(?:klokken|kl\.?)\s+${clock}\s+den\s+${date}$`,"iu");
const opening = new RegExp(String.raw`^${prefix}porten\s+til\s+${venue}\s+åpner\s+(?:klokken|kl\.?)\s+${clock}\s+den\s+${date}$`,"iu");
const relation = new RegExp(String.raw`^leveringen\s+til\s+${venue}\s+(?:er|kommer)\s+(?:(?<gap>0|[1-9]\d{0,3})\s+minutter?\s+(?<direction>før|etter(?:\s+at)?)|samtidig\s+som)\s+porten\s+åpner\s+den\s+${date}$`,"iu");
const lines = text => text.split(/(?<=[.!?])\s+(?=\p{L})|[\r\n]+/u)
  .map(line=>line.trim().replace(/\.$/u,""));
const normalizeVenue = value => value.normalize("NFC").trim().toLowerCase().replace(/\s+/gu," ");
function validDay(value) {
  const t = new Date(value+"T00:00:00Z");
  return !Number.isNaN(t.valueOf()) && t.toISOString().slice(0,10)===value;
}
function firstPartyTimes(text, type, place, day) {
  const rows = new Set();
  for (const line of lines(String(text ?? ""))) {
    const p = type.exec(line)?.groups;
    if (!p || p.date!==day || normalizeVenue(p.venue)!==place) continue;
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
    const stated = relation.exec(line)?.groups;
    if (!stated) continue;
    const place = normalizeVenue(stated.venue), day=stated.date;
    if (!validDay(day)) { errors.add("paired_timing_premises_not_cited"); continue; }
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
    const signed=stated.gap===undefined?0:Number(stated.gap)*(stated.direction.toLowerCase()==="før"?-1:1);
    if (stated.gap==="0" || !supported.every(([arrives,opens])=>arrives-opens===signed)) errors.add("paired_timing_difference_incorrect");
  }
  return [...errors];
}
