import {extractRateFact, compareRateFacts} from "./ahaRateFacts.js";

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
    kind:"pass", share:true, scale:100, basis:"deltakere", quantity:"deltakere", unit:"%",
    subject:"Antallet som besto", average:"Andelen som besto",
    patterns:[
      record(`i (?<label>vår|høst|sommer|vinter) besto ${total} av ${base} deltakere (?<scope>kurset|prøven|eksamen)(?:[.] kursleder ønsker flere (?:øvinger|oppgaver|samlinger))?`)
    ]
  },
  {
    unit:"kWh per kvadratmeter", basis:"kvadratmeter", scale:1, subject:"Strømforbruket", quantity:"kWh",
    patterns:[
      record(`i (?<scope>${month}) brukte (?<label>hus [a-zæøå]|bygg [a-zæøå]) ${total} kWh på ${base} (?:kvadratmeter|m²)`),
      record(`(?<label>hus [a-zæøå]|bygg [a-zæøå]) brukte ${total} kWh på ${base} (?:kvadratmeter|m²) i (?<scope>${month})`)
    ]
  },
  {
    kind:"return", unit:"% i retur", share:true, basis:"utsendte kolli", scale:100,
    subject:"Antall kolli i retur", quantity:"kolli",
    patterns:[
      record(`${monthly} sendte vi ut ${base} kolli\\. Av disse fikk vi ${total} i retur`),
      record(`${monthly} ble ${total} av ${base} utsendte kolli sendt tilbake`)
    ]
  },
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
      ,record(`${monthly} var ${library} åpent i ${base} dager og lånte ut ${total} bøker`)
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

export function pairedRateCandidate(pair) {
  const facts = [pair.note,pair.article].map(text=>extractRateFact(text.trim(),measures));
  const comparison = compareRateFacts(...facts);
  if (!comparison) return annualRateCandidate(pair);
  if (comparison.more.measure.basis === "kvadratmeter") {
    for (const fact of facts) fact.label = fact.label.replace(/.$/u, letter=>letter.toUpperCase());
  }
  const {more,less,first,second,direction} = comparison;
  const {measure,scope} = more;
  const average = measure.average ?? (measure.share ? "Returandelen" : "Gjennomsnittet");
  const subject = measure.subject + (scope ? " ("+scope+")" : "");
  const totals = measure.kind && !measure.share
    ? `${more.label} ${measure.kind} ${more.count} ${measure.quantity} mot ${less.count} for ${less.label}.`
    : `${subject} var størst totalt for ${more.label} (${more.count} mot ${less.count} ${measure.quantity} for ${less.label}).`;
  return {
    type:"pattern", confidence:"medium", causal_status:"not_causal",
    insight:measure.kind === "pass"
      ? `I ${more.label} besto ${more.count} deltakere ${scope}, mot ${less.count} i ${less.label}. ` +
        `${average} var ${direction} i ${more.label} (${first} % mot ${second} %).`
      : `${totals} ${average} var ${direction} for ${more.label} (${first} mot ${second} ${measure.unit}).`,
    abstraction:"Totalen og forholdstallet svarer på ulike spørsmål.",
    why_it_matters:`Grunnlaget for sammenligningen er ${more.denominator} ${measure.basis} for ${more.label} og ${less.denominator} for ${less.label}.`,
    uncertainty:"Beregningen gjelder de to oppgitte observasjonene.",
    evidence:facts.map(({quote})=>({quote,role:"supports"}))
  };
}

// Accept only complete records. Each source must supply exactly one row
// or one column of the same two-year table, with no inferred missing cells.
const site = String.raw`(?<site>\p{Lu}[\p{L}-]{1,29}(?: [\p{L}-]{2,30}){0,2} (?:bibliotek|filial|museum|kontor))`;
const activity = String.raw` registrerte (?<a>[1-9]\d{0,6}) (?<metric>besøk|utlån|bestillinger)`;
const years = String.raw` i (?<from>20\d{2}) og (?<b>[1-9]\d{0,6})`;
const until = String.raw` i (?<to>20\d{2})\.?$`;
const annualTotal = new RegExp("^"+site+activity+years+String.raw`(?: \k<metric>)?`+until,"u");
const annualDays = new RegExp("^"+site+String.raw` hadde (?<a>[1-9]\d{0,2}) åpningsdager`+years+"(?: åpningsdager)?"+until,"u");
const annualRow = new RegExp("^"+site+activity+String.raw` på (?<days>[1-9]\d{0,2}) åpningsdager i (?<year>20\d{2})\.?$`,"u");

function annualRows(quotes) {
  const rows = quotes.map(q=>annualRow.exec(q)?.groups);
  if (rows.every(Boolean)) return rows.sort((a,b)=>a.year-b.year);
  const totals = quotes.map(q=>annualTotal.exec(q)?.groups).find(Boolean);
  const days = quotes.map(q=>annualDays.exec(q)?.groups).find(Boolean);
  if (!totals || !days || totals.site !== days.site || totals.from !== days.from ||
      totals.to !== days.to || totals.from >= totals.to) return null;
  return ["a","b"].map(key=>({site:totals.site,metric:totals.metric,a:totals[key],
    days:days[key],year:key==="a" ? totals.from : totals.to}));
}

function annualRateCandidate(pair) {
  const quotes = [pair.note.trim(),pair.article.trim()];
  const rows = annualRows(quotes);
  if (!rows) return null;
  const [first,last] = rows;
  const {site,metric} = first;
  if (site !== last.site || metric !== last.metric || first.year === last.year ||
      /^(?:ifølge|bare|kun|også|totalt|omtrent|rundt|hverken|verken|ikke|trolig|samlet|både|dersom|hvis|anslagsvis|kanskje) /iu.test(site) ||
      rows.some(r=>Number(r.days) > (Number(r.year)%4===0 ? 366 : 365))) return null;
  const [a,b] = rows.map(r=>Number(r.a));
  const [x,y] = rows.map(r=>Number(r.days));
  // Seven-digit counts and calendar days keep cross products exact.
  const delta = b*x-a*y;
  if (!delta || Math.sign(delta) === Math.sign(b-a)) return null;
  const format = new Intl.NumberFormat("nb-NO",{maximumFractionDigits:2});
  const before = format.format(a/x), after = format.format(b/y);
  if (before === after || before === "0" || after === "0") return null;
  const total = a===b ? `${site} hadde ${a} ${metric} i både ${first.year} og ${last.year}.` :
    `${site} hadde ${a} ${metric} i ${first.year} og ${b} i ${last.year}.`;
  const threshold = Math.ceil(a*y/x);
  return {
    type:"pattern", confidence:"medium", causal_status:"not_causal",
    insight:`${total} Snittet ${delta>0 ? "steg" : "falt"} fra ${before} til ${after} ${metric} per åpningsdag.`,
    abstraction:`Antallet åpningsdager gikk fra ${x} til ${y}. Årssummen alene skjuler endringen per åpningsdag.`,
    why_it_matters:`Med ${y} åpningsdager i ${last.year} måtte ${site} ha minst ${threshold} ${metric} for å nå snittet fra ${first.year}.`,
    uncertainty:"Tallene viser ikke hvorfor snittet endret seg eller hvordan aktiviteten var fordelt mellom dagene.",
    evidence:quotes.map(quote=>({quote,role:"supports"}))
  };
}
