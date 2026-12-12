import {parseCardinal} from "./ahaProseCapacityPilot.js";

// Only consume complete assertions. Keep source wording separate from
// normalized quantities so the resulting evidence remains verbatim.
const cardinal = String.raw`(?:[1-9]\d{0,6}|[a-zæøåé]+)`;
const interval = new RegExp(String.raw`^(?<amount>${cardinal}) (?<basis>timer?|dag(?:er)?|uker?|åpningsdag(?:er)?)$`,"u");
const shift = new RegExp(String.raw`^en (?<amount>[a-zæøåé]+)timersøkt$`,"u");
const production = /^(?<entity>\p{Lu}[\p{L}-]*(?: [\p{L}-]+){0,3}) (?<action>leverte|produserte|registrerte|behandlet|pakket|solgte) (?<count>0|[1-9]\d{0,6}) (?<quantity>[a-zæøå-]+) (?:fordelt på|på|i løpet av) (?<duration>[^.!?]+)$/u;
const basisNames = new Map([["timer","time"],["dager","dag"],["uker","uke"],["åpningsdager","åpningsdag"]]);

function outputFact(text) {
  const fields = production.exec(text)?.groups;
  if (!fields || /^(?:bare|kun|ikke|trolig|ifølge|omtrent|hvis|anslagsvis) /iu.test(fields.entity)) return null;
  const duration = interval.exec(fields.duration)?.groups ?? shift.exec(fields.duration)?.groups;
  if (!duration) return null;
  const denominator = parseCardinal(duration.amount);
  if (!denominator) return null;
  const basis = duration.basis ?? "timer";
  const unit = basisNames.get(basis) ?? basis;
  const plural = unit === "time" || unit === "uke" ? unit+"r" : unit+"er";
  return {
    label:fields.entity, count:Number(fields.count), denominator,
    measure:{
      kind:fields.action, quantity:fields.quantity, basis:plural,
      unit:fields.quantity+" per "+unit, scale:1, subject:"Antall "+fields.quantity
    }
  };
}

export function extractRateFact(quote, measures) {
  const text = quote.replace(/\s+/gu," ").trim();
  for (const measure of measures) {
    for (const pattern of measure.patterns) {
      const fields = pattern.exec(text)?.groups;
      if (!fields) continue;
      const count = Number(fields.total);
      const denominator = Number(fields.base);
      if (measure.share && count > denominator) return null;
      return {quote,measure,label:fields.label.toLowerCase(),scope:fields.scope,count,denominator};
    }
  }
  const fact = outputFact(text.replace(/\.$/u,""));
  return fact && {...fact,quote};
}

export function compareRateFacts(a,b) {
  if (!a || !b || a.label.toLowerCase() === b.label.toLowerCase() ||
      a.scope?.toLowerCase() !== b.scope?.toLowerCase()) return null;
  const dimensions = ["kind","quantity","basis","unit","scale"];
  if (dimensions.some(key=>a.measure[key] !== b.measure[key])) return null;
  if (a.count === b.count) return null;
  const [more,less] = a.count > b.count ? [a,b] : [b,a];
  // Counts and denominators are capped at seven digits. Cross products
  // remain exact integers even for rates that round to the same value.
  const difference = more.count * less.denominator - less.count * more.denominator;
  if (!difference) return null;
  const format = new Intl.NumberFormat("nb-NO",{maximumFractionDigits:2});
  const rate = fact=>format.format(fact.count * fact.measure.scale / fact.denominator);
  const first = rate(more), second = rate(less);
  if (first === second || (first === "0" && more.count) || (second === "0" && less.count)) return null;
  return {more,less,first,second,direction:difference > 0 ? "høyere" : "lavere"};
}
