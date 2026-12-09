// Bounded descriptive comparison, using two explicit yearly statements.
// This is not a general prose extractor or a claim about official provenance.
const place = String.raw`[\p{Lu}][\p{L}-]{1,45}`;
const year = String.raw`(?:19|20)\d{2}`;
const number = String.raw`(?:0|[1-9]\d{0,3})`;
const route = "reiser med fylkeskommunale bussruter per innbygger";
const claimStart = String.raw`^[Ff]orskjellen mellom (?<left>${place}) og (?<right>${place}) i ${route} `;
const claimYears = String.raw`(?<start>${number}) i (?<from>${year})`;
const claimEnd = String.raw`(?<end>${number}) i (?<to>${year})\.$`;
const directionalClaim = new RegExp(claimStart + "økte fra " + claimYears + " til " + claimEnd, "u");
const descriptiveClaim = new RegExp(claimStart + "var " + claimYears + " og " + claimEnd, "u");
const plainYear = new RegExp(String.raw`(?:^|(?<=[.!?])\s+)(I (?<year>${year}) var det (?<a>${number}) ${route} i (?<left>${place}) og (?<b>${number}) i (?<right>${place})\.)`, "gu");
const heading = new RegExp(String.raw`^SSB, nasjonal oversikt for (kalenderåret (?<year>${year})\.)`, "u");
const regional = [
  new RegExp(String.raw`(?:^|\n\s*\n)Regionalt eksempel i statistikken: (?<left>${place}) lå på «(?<a>${number}) ganger med fylkeskommunale bussruter» per innbygger; (?<right>${place}) lå på (?<b>${number}) slike bussreiser per innbygger\.`, "gu"),
  new RegExp(String.raw`(?:^|\n\s*\n)I den regionale delen er (?<left>${place}) oppgitt til «(?<a>${number}) ganger med fylkeskommunale bussruter» per innbygger og (?<right>${place}) til (?<b>${number}) slike bussreiser per innbygger\.`, "gu")
];
const correction = /\b(?:rettelse|korrigering|korrigert|revidert|revisjon|erstatter|feilaktig|anslagsvis|foreløpig(?:e)?|avgrenset til)\b/iu;

function readYear(text, {left,right}) {
  if (typeof text !== "string" || correction.test(text)) return null;
  const direct = Array.from(text.matchAll(plainYear), m => ({...m.groups,quote:m[1]}));
  const label = heading.exec(text);
  for (const pattern of regional) for (const m of text.matchAll(pattern)) {
    if (!label) return null;
    direct.push({...m.groups,year:label.groups.year,quote:text.slice(label[0].length-label[1].length,m.index+m[0].length)});
  }
  if (direct.length !== 1) return null;
  const [row] = direct;
  if (row.left !== left || row.right !== right || row.quote.length > 420 || Number(row.a) < Number(row.b)) return null;
  return {...row,gap:Number(row.a)-Number(row.b)};
}

function verifiedRows(match, sourcePair) {
  const {left,right,start,from,end,to} = match.groups;
  if (left === right || from >= to) return null;
  const rows = ["note","article"].map(source => ({source,row:readYear(sourcePair[source],{left,right})}));
  if (rows.some(({row})=>!row)) return null;
  for (const [y, claimed] of [[from,start],[to,end]]) {
    const record = rows.filter(({row})=>row.year === y);
    if (record.length !== 1 || record[0].row.gap !== Number(claimed)) return null;
  }
  return rows;
}

export function checkDescriptiveBusGap(insight, sourcePair, supportQuotes) {
  const match = descriptiveClaim.exec(insight);
  if (!match) return true;
  const rows = verifiedRows(match,sourcePair);
  return Boolean(rows?.every(({row}) => supportQuotes.some(quote => quote.includes(row.quote))));
}

export function checkSecondaryBusGap(assertion, sourcePair, supportQuotes) {
  const sentence = assertion.endsWith(".") ? assertion : assertion + ".";
  const directional = directionalClaim.exec(sentence);
  if (!directional) return checkDescriptiveBusGap(sentence, sourcePair, supportQuotes);
  if (Number(directional.groups.end) <= Number(directional.groups.start)) return false;
  const rows = verifiedRows(directional, sourcePair);
  return Boolean(rows?.every(({row}) => supportQuotes.some(quote => quote.includes(row.quote))));
}

export function repairDirectionalBusGap(payload, sourcePair) {
  if (payload?.candidates?.length !== 1 || !Array.isArray(payload.candidates)) return null;
  const [candidate] = payload.candidates;
  if (typeof candidate?.insight !== "string" || candidate.causal_status !== "not_causal" ||
      !Array.isArray(candidate.evidence) || candidate.evidence.length !== 2) return null;
  const match = directionalClaim.exec(candidate.insight);
  if (!match || Number(match.groups.end) <= Number(match.groups.start)) return null;
  const rows = verifiedRows(match,sourcePair);
  if (!rows) return null;

  const seen = new Set();
  const evidence = [];
  for (const item of candidate.evidence) {
    if (item?.role !== "supports" || typeof item.quote !== "string" || !item.quote) return null;
    const keys = ["note","article"].filter(key => sourcePair[key].includes(item.quote));
    if (keys.length !== 1 || seen.has(keys[0])) return null;
    const [key] = keys;
    const {row} = rows.find(({source}) => source === key);
    if (!row.quote.includes(item.quote) || sourcePair[key].indexOf(item.quote) !== sourcePair[key].lastIndexOf(item.quote)) return null;
    seen.add(key);
    evidence.push({...item,quote:row.quote});
  }
  const {start,from,end,to} = match.groups;
  const insight = candidate.insight.replace(`økte fra ${start} i ${from} til ${end} i ${to}`,`var ${start} i ${from} og ${end} i ${to}`);
  return {...payload,candidates:[{...candidate,insight,evidence}]};
}
