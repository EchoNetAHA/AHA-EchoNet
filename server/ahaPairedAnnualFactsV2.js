// Recognize explicitly scoped annual observations in short Norwegian prose.
// No cross-sentence extraction, unit conversion or inferred populations.
const amount = String.raw`(?:[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+|0|[1-9]\d{0,8})(?:,\d{1,3})?`;
const unit = String.raw`(?:liter|m³|kg|kWh)`;
const group = "innbygger|husholdning|person|anlegg|elev|bedrift";
const year = String.raw`(?:19|20)\d{2}`;
const metric = String.raw`[\p{L}][\p{L} -]{1,99}?`;
const groupTail = new RegExp(String.raw`\s+per\s+(${group})$`,"iu");
const claimPattern = new RegExp(String.raw`^(?<subject>${metric})\s+(?<direction>falt|sank|steg|økte|gikk ned|gikk opp|gikk)\s+fra\s+(?<start>${amount})\s+(?<unitA>${unit})(?:\s+per\s+(?<groupA>${group}))?\s+i\s+(?<yearA>${year})\s+til\s+(?<end>${amount})\s+(?<unitB>${unit})(?:\s+per\s+(?<groupB>${group}))?\s+i\s+(?<yearB>${year})(?:\s+per\s+(?<groupEnd>${group}))?(?<tail>[, ].+)?$`,"iu");
const observation = String.raw`(?<value>${amount})\s+(?<unit>${unit})\s+per\s+(?<group>${group})`;
const rowEndYear = new RegExp(String.raw`^(?<metric>${metric})\s+(?:var|lå på|ble målt til)\s+${observation}\s+(?:i|for)\s+(?<year>${year})$`,"iu");
const rowStartYear = new RegExp(String.raw`^i\s+(?<year>${year})\s+var\s+(?<metric>${metric})\s+${observation}$`,"iu");
const deltaPattern = new RegExp(String.raw`\b(?<kind>fall|nedgang|økning|oppgang|endring)\s+på\s+(?<value>${amount})\s+(?<unit>${unit})(?=\s|$)`,"giu");
const lateQualification = /\b(?:rettelse|korrigering|korrigert|revidert|gjelder bare|omfatter bare|kun for|oppdatert tall)\b/iu;

const sentences = text => text.split(/(?<=[.!?])\s+|[\r\n]+/u).map(line=>line.trim().replace(/\.$/u,""));
const metricKey = text => text.toLowerCase().trim().replace(/^(?:(?:det|den)\s+målte|målt)\s+/u,"").replace(/\s+/g," ");
function thousandths(text) {
  const [whole,fraction=""] = text.replace(/[ \u00a0\u202f]/gu,"").split(",");
  const result = Number(whole)*1000 + Number(fraction.padEnd(3,"0"));
  return Number.isSafeInteger(result) ? result : NaN;
}
function getRows(quotes) {
  return quotes.flatMap(quote => {
    if (lateQualification.test(quote)) return [];
    return sentences(quote).flatMap(line=>{
      const m = rowEndYear.exec(line) ?? rowStartYear.exec(line);
      if (!m) return [];
      const {metric,year,value,unit,group}=m.groups;
      return [{metric:metricKey(metric),year,value:thousandths(value),unit:unit.toLowerCase(),group:group.toLowerCase()}];
    });
  });
}

export function pairedTypedAnnualErrors(insight, supportQuotes) {
  let rows;
  const errors = new Set();
  for (const sentence of sentences(insight)) {
    const claim = claimPattern.exec(sentence)?.groups;
    if (!claim) continue;
    const prefixGroup = groupTail.exec(claim.subject)?.[1];
    const groups = new Set([prefixGroup,claim.groupA,claim.groupB,claim.groupEnd].filter(Boolean).map(word=>word.toLowerCase()));
    if (!groups.size) continue;
    const measurement = claim.unitA.toLowerCase();
    // The existing, separate electricity household pilot handles implicit
    // table rows and holiday-home coverage for these three denominators.
    if (measurement==="kwh" && claim.unitB.toLowerCase()===measurement &&
        groups.size===1 && ["husholdning","person","innbygger"].includes([...groups][0])) continue;
    if (groups.size!==1 || measurement!==claim.unitB.toLowerCase() || claim.yearA>=claim.yearB) {
      errors.add("paired_typed_annual_scope_unclear");
      continue;
    }
    const [population] = groups;
    const topic = metricKey(claim.subject.replace(groupTail,""));
    const first = thousandths(claim.start), second = thousandths(claim.end);
    rows ??= getRows(supportQuotes);
    const appropriate = rows.filter(row=>row.metric===topic && row.unit===measurement && row.group===population);
    const matches = (year, amount) => {
      const candidates = new Set(appropriate.filter(row=>row.year===year).map(row=>row.value));
      return Number.isSafeInteger(amount) && candidates.size===1 && candidates.has(amount);
    };
    if (!matches(claim.yearA,first) || !matches(claim.yearB,second)) {
      errors.add("paired_typed_annual_values_not_cited");
      continue;
    }
    const change = second - first, direction = claim.direction.toLowerCase();
    if ((["falt","sank","gikk ned"].includes(direction) && change>=0) ||
        (["steg","økte","gikk opp"].includes(direction) && change<=0) ||
        Array.from((claim.tail??"").matchAll(deltaPattern), m=>m.groups).some(({kind,value,unit})=>{
          const sign = kind.toLowerCase();
          return unit.toLowerCase()!==measurement || thousandths(value)!==Math.abs(change) ||
            (["fall","nedgang"].includes(sign)&&change>=0) || (["økning","oppgang"].includes(sign)&&change<=0);
        })) errors.add("paired_typed_annual_change_incorrect");
  }
  return [...errors];
}
