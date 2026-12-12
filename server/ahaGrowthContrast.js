// Callers establish that both records use the same period and metric.
export function growthContrast(first, second, metric) {
  if (first.start <= 0 || second.start <= 0 || first.gain <= 0 || second.gain <= 0 ||
      first.gain === second.gain) return "";

  const [larger, smaller] = first.gain > second.gain ? [first, second] : [second, first];
  const percent = new Intl.NumberFormat("nb-NO", {maximumFractionDigits:1});
  const largerRate = larger.gain / larger.start;
  const smallerRate = smaller.gain / smaller.start;
  if (smallerRate <= largerRate) return "";
  const high = percent.format(smallerRate * 100);
  const low = percent.format(largerRate * 100);
  if (high === low || low === "0") return "";

  return `${larger.name} hadde størst økning i antall ${metric} (${larger.gain} mot ${smaller.gain}). ` +
    `${smaller.name} hadde størst prosentvis vekst (${high} % mot ${low} %), regnet fra et lavere utgangspunkt.`;
}

// Match a complete annual record. A later correction or qualification must
// never be discarded by extracting just one sentence from a longer source.
const annualRecord = /^(?<name>\p{Lu}[\p{L}-]{1,29}(?: [\p{L}-]{2,30}){0,3}) registrerte (?<start>[1-9]\d{0,8}) (?<metric>utlån|reparasjoner|besøk|bestillinger|påmeldinger) i (?<from>20\d{2}) og (?<end>[1-9]\d{0,8})(?: \k<metric>)? i (?<to>20\d{2})\.?$/u;

export function pairedGrowthCandidate(pair) {
  const quotes = [pair.note.trim(), pair.article.trim()];
  const [first, second] = quotes.map(quote=>annualRecord.exec(quote)?.groups);
  if (!first || !second || first.metric !== second.metric || first.from !== second.from ||
      first.to !== second.to || first.from >= first.to ||
      first.name.toLowerCase() === second.name.toLowerCase()) return null;

  const qualifier = /^(?:ifølge|bare|kun|også|ikke|kanskje|trolig|samlet|både|dersom|hvis|anslagsvis) /iu;
  if (qualifier.test(first.name) || qualifier.test(second.name)) return null;

  const records = [first, second].map(({name,start,end})=>({
    name, start:Number(start), gain:Number(end)-Number(start)
  }));
  const contrast = growthContrast(records[0], records[1], first.metric);
  if (!contrast) return null;
  return {
    type:"pattern",
    insight:contrast,
    abstraction:"Vekst i antall og i prosent kan gi ulik rangering.",
    why_it_matters:`Bruk antall for å sammenligne ekstra ${first.metric} fra ${first.from} til ${first.to}, og prosent for å sammenligne veksten fra hvert utgangspunkt.`,
    uncertainty:"Tallene for de to årene viser ikke om veksten vil fortsette.",
    causal_status:"not_causal", confidence:"medium",
    evidence:quotes.map(quote=>({quote,role:"supports"}))
  };
}
