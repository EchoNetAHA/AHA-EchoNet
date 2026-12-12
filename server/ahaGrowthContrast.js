// Callers establish that both records use the same period and metric.
export function growthContrast(first, second, metric, {allowSameLeader = false} = {}) {
  if (first.start <= 0 || second.start <= 0 || first.gain <= 0 || second.gain <= 0 ||
      first.gain === second.gain) return "";

  const [larger, smaller] = first.gain > second.gain ? [first, second] : [second, first];
  const percent = new Intl.NumberFormat("nb-NO", {maximumFractionDigits:1});
  const largerRate = larger.gain / larger.start;
  const smallerRate = smaller.gain / smaller.start;
  if (!allowSameLeader && smallerRate <= largerRate) return "";
  const smallerPercent = percent.format(smallerRate * 100);
  const largerPercent = percent.format(largerRate * 100);
  if (smallerPercent === largerPercent || [smallerPercent, largerPercent].includes("0")) return "";
  if (largerRate > smallerRate) {
    return `${larger.name} hadde størst økning både i antall ${metric} (${larger.gain} mot ${smaller.gain} for ${smaller.name}) ` +
      `og i prosent (${largerPercent} % mot ${smallerPercent} %).`;
  }

  return `${larger.name} hadde størst økning i antall ${metric} (${larger.gain} mot ${smaller.gain}). ` +
    `${smaller.name} hadde størst prosentvis vekst (${smallerPercent} % mot ${largerPercent} %), regnet fra et lavere utgangspunkt.`;
}

// Match a complete annual record. A later correction or qualification must
// never be discarded by extracting just one sentence from a longer source.
const annualRecord = /^(?<name>\p{Lu}[\p{L}-]{1,29}(?: [\p{L}-]{2,30}){0,3}) registrerte (?<start>[1-9]\d{0,8}) (?<metric>utlån|reparasjoner|besøk|bestillinger|påmeldinger) i (?<from>20\d{2}) og (?<end>[1-9]\d{0,8})(?: \k<metric>)? i (?<to>20\d{2})\.?$/u;

const visitRecords = [
  /^I (?<from>20\d{2}) tok (?<name>\p{Lu}[\p{L}-]{1,29}(?: [\p{L}-]{2,30}){0,3}) imot (?<start>[1-9]\d{0,8}) besøk\. I (?<to>20\d{2}) var besøkstallet (?<end>[1-9]\d{0,8})\.?$/u,
  /^(?:Tilsvarende besøkstall|Besøkstallene) for (?<name>\p{Lu}[\p{L}-]{1,29}(?: [\p{L}-]{2,30}){0,3}) var (?<start>[1-9]\d{0,8}) i (?<from>20\d{2}) og (?<end>[1-9]\d{0,8}) i (?<to>20\d{2})\.?$/u
];

const nextYear = /^I (?<from>20\d{2}) fikk (?<name>\p{L}[\p{L}-]{1,29}(?: [\p{L}-]{2,30}){0,3}) (?<start>[1-9]\d{0,8}) (?<metric>påmeldinger|besøk)\. Året etter var tallet (?<end>[1-9]\d{0,8})\.?$/u;
const fromTo = /^(?<name>\p{Lu}[\p{L}-]{1,29}(?: [\p{L}-]{2,30}){0,3}) gikk fra (?<start>[1-9]\d{0,8}) (?<metric>påmeldinger|besøk) i (?<from>20\d{2}) til (?<end>[1-9]\d{0,8})(?: \k<metric>)? i (?<to>20\d{2})\.?$/u;

function readAnnualRecord(quote) {
  const annual = nextYear.exec(quote)?.groups;
  if (annual) return {...annual, to:String(Number(annual.from)+1),
    name:annual.name[0].toUpperCase()+annual.name.slice(1)};
  for (const pattern of visitRecords) {
    const match = pattern.exec(quote);
    if (match) return {...match.groups, metric:"besøk"};
  }
  return (annualRecord.exec(quote) ?? fromTo.exec(quote))?.groups;
}

export function pairedGrowthCandidate(pair) {
  const quotes = [pair.note.trim(), pair.article.trim()];
  const [first, second] = quotes.map(readAnnualRecord);
  if (!first || !second || first.metric !== second.metric || first.from !== second.from ||
      first.to !== second.to || first.from >= first.to ||
      first.name.toLowerCase() === second.name.toLowerCase()) return null;

  const qualifier = /^(?:ifølge|bare|kun|også|ikke|kanskje|trolig|samlet|både|dersom|hvis|anslagsvis) /iu;
  if (qualifier.test(first.name) || qualifier.test(second.name)) return null;

  const records = [first, second].map(({name,start,end})=>({
    name, start:Number(start), gain:Number(end)-Number(start)
  }));
  const contrast = growthContrast(records[0], records[1], first.metric, {allowSameLeader:["besøk","påmeldinger"].includes(first.metric)});
  if (!contrast) return null;
  return {
    type:"pattern",
    insight:contrast,
    abstraction:"Prosentvis vekst avhenger av hvor stort utgangspunktet var.",
    why_it_matters:`Bruk antall for å sammenligne ekstra ${first.metric} fra ${first.from} til ${first.to}, og prosent for å sammenligne veksten fra hvert utgangspunkt.`,
    uncertainty:"Tallene for de to årene viser ikke om veksten vil fortsette.",
    causal_status:"not_causal", confidence:"medium",
    evidence:quotes.map(quote=>({quote,role:"supports"}))
  };
}

// A model can still propose a strict winner when the automatic comparison
// abstains. Cross-multiply integer counts so rounded rates never decide ties.
export function unsupportedAnnualWinner(clauses, pair) {
  const [a,b] = [pair.note, pair.article].map(text=>readAnnualRecord(text.trim()));
  if (!a || !b || a.metric !== b.metric) return false;
  for (const [record, other] of [[a,b],[b,a]]) {
    const name = record.name.toLowerCase();
    const gain = BigInt(record.end) - BigInt(record.start);
    const rival = BigInt(other.end) - BigInt(other.start);
    for (const clause of clauses) {
      const text = clause.toLowerCase();
      const start = text.lastIndexOf(name + " hadde størst ");
      if (other.name.toLowerCase().endsWith(" " + name) && text.slice(0,start + name.length).endsWith(other.name.toLowerCase())) continue;
      if (start < 0 || (start && /\p{L}/u.test(text[start-1]))) continue;
      const comparison = text.slice(start + name.length);
      const absolute = comparison.startsWith(" hadde størst økning i antall " + record.metric);
      const relative = comparison.startsWith(" hadde størst prosentvis vekst");
      if (!absolute && !relative) continue;
      if (record.from !== other.from || record.to !== other.to || record.from >= record.to ||
          name === other.name.toLowerCase() || gain <= 0n) return true;
      if (absolute ? gain <= rival : gain * BigInt(other.start) <= rival * BigInt(record.start)) return true;
    }
  }
  return false;
}
