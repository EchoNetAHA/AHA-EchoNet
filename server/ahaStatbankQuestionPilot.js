// Limited offline question-to-data route, not an LLM or open-ended search.
// Unsupported terms, qualifiers and a missing scope never fall back to a
// default series. No question text is forwarded to an external service.
import {compareSsb13929Annual} from "./ahaSsb13929AnnualPilot.js";
import {compareSsb06669Gap} from "./ahaSsb06669GapPilot.js";

const planIdentity=Object.freeze({source:"SSB",tableId:"13929"});
const YEAR=String.raw`((?:19|20|21)\d{2})`;
// Require the comparison, transport mode, coverage and the two regions.
const busTravel="(?:antall )?bussreiser per innbygger på fylkeskommunale (?:buss)?ruter";
const boardings="(?:antall )?påstigninger per innbygger på fylkeskommunale bussruter";
const busMetric=`(?:${busTravel}|${boardings})`;
const busGap=new RegExp(
  `^(?:hvordan|hvor mye) endret forskjellen (?:i ${busMetric} mellom oslo og finnmark|mellom oslo og finnmark i ${busMetric}) seg fra ${YEAR} til ${YEAR}$`,"u");
const leadingYears=new RegExp(`^fra ${YEAR} til ${YEAR}, (.+)$`,"u");
const endings=[
  ` fra ${YEAR} til ${YEAR}`,
  ` mellom ${YEAR} og ${YEAR}`,
  ` i ${YEAR} og ${YEAR}`,
  ` ${YEAR}[-–]${YEAR}`
];
const heading=[
  String.raw`(?:hvordan|hvor mye) endret (.+) seg`,
  String.raw`(?:sammenlign|vis endringen i|hva var endringen i) (.+)`,
  String.raw`(?:steg|falt|økte|sank) (.+?)`,
  String.raw`(?:hvor mye) (?:steg|falt|økte|sank) (.+)`,
];
// "Steg det i 2024 og 2025?" can mean two independent annual increases.
const complete=heading.flatMap((start,i)=>endings.filter((_,n)=>n!==2||i===1)
  .map(end=>new RegExp(`^${start}${end}$`,"u")));
const noYears=heading.map(start=>new RegExp(`^${start}$`,"u"));
const subjectLead=/^(?:det )?(?:gjennomsnittlig(?:e)? )?(?:strømforbruk(?:et)?|elektrisitetsforbruk(?:et)?)(?: |$)/u;
const denominators=[
  ["per husholdning","ForbElBolig",false],
  ["per norsk husholdning","ForbElBolig",true],
  ["per person","ForbElPers",false],
  ["per innbygger","ForbElPers",false],
];
const homes=["i boliger og fritidsboliger","i boliger og hytter",
  "inkludert fritidsboliger","inkludert hytter","med fritidsboliger","med hytter",
  "(inkludert fritidsboliger)","(inkludert hytter)"];
const territory=[""," i norge"];
const knownScopes=new Map();
for (const place of territory) {
  const national = place ? [] : ["country"];
  knownScopes.set(place.trim(),{missing:["denominator","holiday_homes",...national]});
  for (const [phrase,seriesCode,implicitCountry] of denominators) {
    const region=implicitCountry ? [] : national;
    knownScopes.set(phrase+place,{missing:["holiday_homes",...region]});
    for (const home of homes) {
      knownScopes.set(phrase+" "+home+place,{seriesCode,missing:region});
      knownScopes.set(home+" "+phrase+place,{seriesCode,missing:region});
      if (place) knownScopes.set(phrase+place+" "+home,{seriesCode,missing:region});
      if (home.startsWith("inkludert ")) {
        knownScopes.set(phrase+place+", "+home+",",{seriesCode,missing:region});
      }
    }
  }
  for (const home of homes) knownScopes.set(home+place,{missing:["denominator",...national]});
}

function scopePlan(subject) {
  const prefix=subjectLead.exec(subject);
  if (!prefix) return null;
  return knownScopes.get(subject.slice(prefix[0].length))??null;
}
const undecided=(reason,missing)=>({status:"needs_review",reason,...(missing?{missing}:{})});

export function planStatbankAnnualQuestion(question) {
  if (typeof question!=="string"||question.length>280 || /[\r\n\p{Cf}]/u.test(question)) return undecided("unsupported_question");
  let text=question.trim().normalize("NFC").toLocaleLowerCase("nb-NO")
    .replace(/[ \t\u00a0\u202f]+/gu," ").replace(/[?.!]$/u,"").trim();
  const nationalPrefix=text.startsWith("i norge, ");
  if (nationalPrefix) text=text.slice("i norge, ".length);
  const front=leadingYears.exec(text);
  if (front) {
    // Move a single explicit range. Do not drop another period in the body.
    if (/\d/u.test(front[3])) return undecided("unsupported_question");
    text=`${front[3]} fra ${front[1]} til ${front[2]}`;
  }
  const bus=nationalPrefix ? null : busGap.exec(text);
  if (bus) {
    const fromYear=Number(bus[1]),toYear=Number(bus[2]);
    if (fromYear>=toYear) return undecided("invalid_annual_period");
    return {status:"routed",source:"SSB",tableId:"06669",seriesCode:"ReiserInnb",fromYear,toYear};
  }
  const match=complete.map(rx=>rx.exec(text)).find(Boolean);
  if (!match) {
    for (const form of noYears) {
      const subject=form.exec(text)?.[1];
      const scope=subject&&scopePlan(subject);
      if (scope) return undecided("missing_scope",["annual_years",...scope.missing.filter(key=>key!=="country"||!nationalPrefix)]);
    }
    return undecided("unsupported_question");
  }
  const [,subject,a,b]=match;
  const scope=scopePlan(subject);
  if (!scope) return undecided("unsupported_scope");
  const {seriesCode}=scope;
  const missing=scope.missing.filter(key=>key!=="country"||!nationalPrefix);
  if (missing.length) return undecided("missing_scope",missing);
  const fromYear=Number(a),toYear=Number(b);
  if (fromYear>=toYear) return undecided("invalid_annual_period");
  return {status:"routed",...planIdentity,seriesCode,fromYear,toYear};
}

function reviewMessage(result) {
  if (result.reason==="missing_scope") {
    const missing=new Set(result.missing);
    const questions=[];
    if (missing.has("annual_years")) questions.push("Hvilke to kalenderår vil du sammenligne?");
    if (missing.has("denominator")) {
      questions.push("Mener du per husholdning eller per person?");
    }
    if (missing.has("holiday_homes")) {
      questions.push("Skal fritidsboliger være med?");
    }
    if (missing.has("country")) questions.push("Mener du tall for hele Norge?");
    return questions.join(" ");
  }
  if (result.reason==="invalid_annual_period") return "Oppgi to ulike kalenderår, med det tidligste først.";
  if (result.reason==="year_not_available") return "Ett av de valgte årene mangler i dette uttrekket.";
  if (["unsupported_scope","unsupported_question"].includes(result.reason)) {
    return "Piloten støtter strøm i Norge med fritidsboliger og forskjellen i fylkeskommunale busspåstigninger per innbygger mellom Oslo og Finnmark. Oppgi hva og hvilke kalenderår du vil sammenligne.";
  }
  return "Tall eller definisjoner i kilden må sjekkes før jeg kan sammenligne dem.";
}

export function answerStatbankAnnualQuestion(question,snapshot) {
  const plan=planStatbankAnnualQuestion(question);
  const result=plan.status!=="routed" ? plan :
    plan.tableId==="06669" ? compareSsb06669Gap(snapshot,plan) : compareSsb13929Annual(snapshot,plan);
  return result.status==="derived" ? result : {...result,message:reviewMessage(result)};
}
