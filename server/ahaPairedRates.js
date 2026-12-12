// Each complete record binds a total to its own denominator and scope.
const day = "mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag";
const month = "januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember";
const total = "(?<total>0|[1-9]\\d{0,6})";
const base = "(?<base>[1-9]\\d{0,6})";
const record = pattern => new RegExp("^"+pattern+"\\.?$", "iu");
const weekday = "(?<label>"+day+")";
const monthly = "i (?<label>"+month+")";
const library = "(?<scope>[a-zæøå-]+ bibliotek)";
const measures = [
  {
    unit:"gram per måltid", basis:"måltider", scale:1000, subject:"Matsvinnet i kantina", quantity:"kg",
    patterns:[
      record(`${weekday} kastet kantina ${total} (?:kilo|kg) mat etter å ha servert ${base} måltider`),
      record(`${weekday} serverte kantina ${base} måltider og kastet ${total} (?:kilo|kg) mat`)
    ]
  },
  {
    unit:"% i retur", share:true, basis:"utsendte pakker", scale:100, subject:"Antall returer i nettbutikken", quantity:"pakker",
    patterns:[
      record(`${monthly} returnerte kundene ${total} av de ${base} pakkene sendt fra nettbutikken`),
      record(`${monthly} kom ${total} av ${base} utsendte pakker fra nettbutikken i retur`)
    ]
  },
  {
    unit:"utlån per åpningsdag", basis:"åpningsdager", scale:1, subject:"Antall utlån", quantity:"bøker",
    patterns:[
      record(`${library} lånte ut ${total} bøker (?:fordelt )?på ${base} åpningsdager ${monthly}`),
      record(`${monthly} lånte ${library} ut ${total} bøker (?:fordelt )?på ${base} åpningsdager`)
    ]
  },
  {
    unit:"kWh per solpanel", basis:"solpaneler", scale:1, subject:"Produksjonen fra solpaneler", quantity:"kWh",
    patterns:[
      record(`på taket på (?<label>skolen|biblioteket|rådhuset) produserte ${base} (?:like )?solpaneler til sammen ${total} kWh i (?<scope>${month})`),
      record(`(?<label>skolen|biblioteket|rådhuset)s ${base} solpaneler produserte til sammen ${total} kWh (?:i|samme) (?<scope>${month})`)
    ]
  }
];

function parse(text, measure) {
  for (const pattern of measure.patterns) {
    const fields = pattern.exec(text)?.groups;
    if (!fields) continue;
    const count = Number(fields.total);
    const denominator = Number(fields.base);
    if (measure.share && count > denominator) return null;
    return {label:fields.label.toLowerCase(), scope:fields.scope,
      count, denominator, rate:count * measure.scale / denominator};
  }
  return null;
}

export function pairedRateCandidate(pair) {
  const quotes = [pair.note.trim(), pair.article.trim()];
  for (const measure of measures) {
    const [a,b] = quotes.map(text=>parse(text,measure));
    if (!a || !b || a.scope?.toLowerCase() !== b.scope?.toLowerCase() || a.label === b.label || a.count === b.count) continue;
    const [more,less] = a.count > b.count ? [a,b] : [b,a];
    const format = new Intl.NumberFormat("nb-NO",{maximumFractionDigits:2});
    const first = format.format(more.rate);
    const second = format.format(less.rate);
    if (first === second || (first === "0" && more.count) || (second === "0" && less.count)) continue;
    const direction = more.rate > less.rate ? "høyere" : "lavere";
    const average = measure.share ? "Returandelen" : "Gjennomsnittet";
    const subject = measure.subject + (a.scope ? " ("+a.scope+")" : "");
    return {
      type:"pattern", confidence:"medium", causal_status:"not_causal",
      insight:`${subject} var størst totalt for ${more.label} (${more.count} mot ${less.count} ${measure.quantity} for ${less.label}). ${average} var ${direction} for ${more.label} (${first} mot ${second} ${measure.unit}).`,
      abstraction:"Totalen og forholdstallet svarer på ulike spørsmål.",
      why_it_matters:`Grunnlaget for sammenligningen er ${more.denominator} ${measure.basis} for ${more.label} og ${less.denominator} for ${less.label}.`,
      uncertainty:"Beregningen gjelder de to oppgitte observasjonene.",
      evidence:quotes.map(quote=>({quote,role:"supports"}))
    };
  }
  return null;
}
