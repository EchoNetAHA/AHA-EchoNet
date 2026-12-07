// Limited offline question-to-data route, not an LLM or open-ended search.
// Unsupported terms, qualifiers and a missing scope never fall back to a
// default series. No question text is forwarded to an external service.
import {compareSsb13929Annual} from "./ahaSsb13929AnnualPilot.js";

const planIdentity=Object.freeze({source:"SSB",tableId:"13929",seriesCode:"ForbElBolig"});
const YEAR=String.raw`((?:19|20|21)\d{2})`;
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
const household=["per husholdning","per norsk husholdning"];
const homes=["i boliger og fritidsboliger","i boliger og hytter",
  "inkludert fritidsboliger","inkludert hytter","med fritidsboliger","med hytter",
  "(inkludert fritidsboliger)","(inkludert hytter)"];
const territory=[""," i norge"];
const knownScopes=new Map();
for (const place of territory) {
  const national = place ? [] : ["country"];
  knownScopes.set(place.trim(),["household","holiday_homes",...national]);
  for (const h of household) {
    const region = h==="per norsk husholdning" ? [] : national;
    knownScopes.set(h+place,["holiday_homes",...region]);
    for (const home of homes) {
      knownScopes.set(h+" "+home+place,region);
      knownScopes.set(home+" "+h+place,region);
    }
  }
  for (const home of homes) knownScopes.set(home+place,["household",...national]);
}

function scopeNeeds(subject) {
  const prefix=subjectLead.exec(subject);
  if (!prefix) return null;
  return knownScopes.get(subject.slice(prefix[0].length))??null;
}
const undecided=(reason,missing)=>({status:"needs_review",reason,...(missing?{missing}:{})});

export function planStatbankAnnualQuestion(question) {
  if (typeof question!=="string"||question.length>280 || /[\r\n\p{Cf}]/u.test(question)) return undecided("unsupported_question");
  const text=question.trim().normalize("NFC").toLocaleLowerCase("nb-NO")
    .replace(/[ \t\u00a0\u202f]+/gu," ").replace(/[?.!]$/u,"").trim();
  const match=complete.map(rx=>rx.exec(text)).find(Boolean);
  if (!match) {
    for (const form of noYears) {
      const subject=form.exec(text)?.[1];
      const missing=subject&&scopeNeeds(subject);
      if (missing) return undecided("missing_scope",["annual_years",...missing]);
    }
    return undecided("unsupported_question");
  }
  const [,subject,a,b]=match;
  const missing=scopeNeeds(subject);
  if (missing===null) return undecided("unsupported_scope");
  if (missing.length) return undecided("missing_scope",missing);
  const fromYear=Number(a),toYear=Number(b);
  if (fromYear>=toYear) return undecided("invalid_annual_period");
  return {status:"routed",...planIdentity,fromYear,toYear};
}

function reviewMessage(result) {
  if (result.reason==="missing_scope") {
    const missing=new Set(result.missing);
    const questions=[];
    if (missing.has("annual_years")) questions.push("Hvilke to kalenderår vil du sammenligne?");
    if (missing.has("household")&&missing.has("holiday_homes")) {
      questions.push("Mener du per husholdning, og skal fritidsboliger være med?");
    } else if (missing.has("household")) {
      questions.push("Mener du per husholdning eller per person?");
    } else if (missing.has("holiday_homes")) {
      questions.push("Skal fritidsboliger være med?");
    }
    if (missing.has("country")) questions.push("Mener du tall for hele Norge?");
    return questions.join(" ");
  }
  if (result.reason==="invalid_annual_period") return "Oppgi to ulike kalenderår, med det tidligste først.";
  if (result.reason==="year_not_available") return "Ett av de valgte årene mangler i dette uttrekket.";
  if (["unsupported_scope","unsupported_question"].includes(result.reason)) {
    return "Jeg kan foreløpig bare sammenligne strømforbruk per husholdning i Norge, inkludert fritidsboliger, mellom to oppgitte kalenderår.";
  }
  return "Tall eller definisjoner i kilden må sjekkes før jeg kan sammenligne dem.";
}

export function answerStatbankAnnualQuestion(question,snapshot) {
  const plan=planStatbankAnnualQuestion(question);
  const result=plan.status==="routed" ? compareSsb13929Annual(snapshot,plan) : plan;
  return result.status==="derived" ? result : {...result,message:reviewMessage(result)};
}
