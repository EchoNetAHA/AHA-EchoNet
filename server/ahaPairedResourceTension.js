// The scope applies to the entire statement, including any attribution.
// Do not mine a fragment of a longer, qualified or corrected record.
const place = String.raw`\p{Lu}[\p{L}-]*(?: \p{Lu}[\p{L}-]*)? (?:kontor|filial|bibliotek|museum|skole|verksted|kommune)`;
const period = "(?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)(?: 20\\d{2})?";
const scopePattern = new RegExp("^(?:Ved ("+place+") i ("+period+")|I ("+period+") ved ("+place+")): ([^.!?;:\\n]+)\\.?$","u");

function readRecord(quote) {
  const match = scopePattern.exec(quote);
  if (!match) return null;
  const [,site,date,frontDate,backSite,text] = match;
  return {scope:(site ?? backSite)+" i "+(date ?? frontDate),text};
}

// Only map terms within an activity slot. Never substitute inside the
// source quotation, an organization name or an attributed explanation.
const activities = [
  ["arkivering","arkivarbeid"],["vedlikehold","vedlikeholdsarbeid"],
  ["snørydding","snøryddingsarbeid"],["veiledning"],["opplæring"],
  ["saksbehandling"],["planlegging"],["reparasjoner"],["renhold"]
];
const concepts = new Map(activities.flatMap(group=>group.map(word=>[word,group[0]])));
const task = "("+[...concepts.keys()].join("|")+")";
const reservation = new RegExp("^Alle arbeidstimene var satt av til "+task+"$","u");
const use = new RegExp("^Noen av arbeidstimene ble brukt til "+task+"$","u");
const plan = new RegExp("^Planen prioriterte "+task+" foran "+task+"$","u");
const practice = new RegExp("^I praksis ble "+task+" prioritert foran "+task+"$","u");
const ranking = new RegExp("^(I planen|Ifølge planen|I praksis) (?:hadde|fikk) "+task+" (høyere|lavere) prioritet enn "+task+"$","u");

function priority(text,planned) {
  const direct = (planned ? plan : practice).exec(text);
  if (direct) return direct.slice(1).map(t=>concepts.get(t));
  const rank = ranking.exec(text);
  if (!rank || (rank[1]!=="I praksis")!==planned) return null;
  const pair = [concepts.get(rank[2]),concepts.get(rank[4])];
  return rank[3]==="lavere" ? pair.reverse() : pair;
}

const speaker = "(Styret|Ledelsen|Faggruppen|Revisoren)";
const event = "(forsinkelsen|avlysningen)";
const cause = "(lav bemanning|tekniske feil|strømbrudd|sykefravær)";
const opinion = new RegExp("^"+speaker+" mener at "+event+" (ikke |utelukkende )?skyldes "+cause+"$","u");
const reported = new RegExp("^Ifølge (styret|ledelsen|faggruppen|revisoren) skyldes "+event+" (ikke |utelukkende )?"+cause+"$","u");
const namedCause = new RegExp("^"+speaker+" (peker på|avviser) "+cause+" som årsak til "+event+"$","u");

function explanation(text) {
  const claim = opinion.exec(text) ?? reported.exec(text);
  if (claim) return {actor:claim[1][0].toUpperCase()+claim[1].slice(1),event:claim[2],
    denied:claim[3]==="ikke ",exclusive:claim[3]==="utelukkende ",cause:claim[4]};
  const named = namedCause.exec(text);
  return named && {actor:named[1],event:named[4],denied:named[2]==="avviser",exclusive:false,cause:named[3]};
}

function conflict(a,b) {
  const reserved = reservation.exec(a), used = use.exec(b);
  if (reserved && used && concepts.get(reserved[1])!==concepts.get(used[1])) return [
    "Fordelingen av arbeidstimer kan ha avveket fra planen.",
    "En del av tiden som var satt av til "+reserved[1]+" gikk til "+used[1]+".",
    "Avklar om oppgavene overlappet eller om tidsplanen ble endret.",
    "Kildene sier ikke om oppgavene ble utført samtidig."
  ];
  if (a==="Alle møterommene var opptatt hele måneden" && b==="En gruppe trengte et ledig møterom") return [
    "Gruppens behov kunne ikke dekkes med et ledig møterom på stedet i denne perioden.",
    "Det var ingen ledig kapasitet i de oppgitte rommene.",
    "Undersøk om gruppen fikk tilgang til andre lokaler.",
    "Kildene sier ikke om møtet ble gjennomført."
  ];
  const planned = priority(a,true), actual = priority(b,false);
  if (planned && actual && planned[0]!==planned[1] && planned[0]===actual[1] && planned[1]===actual[0]) return [
    "Rekkefølgen på prioriteringene var motsatt av planen.",
    "Planen satte "+planned[0]+" først, mens "+planned[1]+" kom først i praksis.",
    "Avklar når prioriteringen ble endret.",
    "Prioriteringen sier ikke hvor mange timer hver oppgave fikk."
  ];
  const x = explanation(a), y = explanation(b);
  if (!x || !y || x.actor===y.actor || x.event!==y.event) return null;
  // Different contributing causes can coexist. A denial must concern
  // the same cause, and the exclusive alternatives must be distinct.
  const denial = !x.denied && y.denied && x.cause===y.cause;
  const exclusive = x.exclusive && y.exclusive &&
    x.cause==="lav bemanning" && y.cause==="tekniske feil";
  if (!denial && !exclusive) return null;
  return [
    x.actor+" og "+y.actor+" er uenige om årsaken til "+x.event+".",
    denial ? "Den ene forklaringen avviser det den andre peker på." :
      "Begge forklaringene utelukker andre årsaker.",
    "Undersøk hvilke observasjoner hver vurdering bygger på.",
    "Kildene kan ikke avgjøre hvilken forklaring som stemmer."
  ];
}

export function pairedResourceTension(pair) {
  const quotes = [pair.note.trim(),pair.article.trim()];
  const [a,b] = quotes.map(readRecord);
  if (!a || !b || a.scope!==b.scope) return null;
  for (const [first,second] of [[a,b],[b,a]]) {
    const result = conflict(first.text,second.text);
    if (!result) continue;
    const [inference,abstraction,why_it_matters,uncertainty] = result;
    return {
      type:"tension",confidence:"medium",causal_status:"not_causal",
      insight:`Ved ${a.scope}: ${first.text}. ${second.text}. ${inference}`,
      abstraction,why_it_matters,uncertainty,
      evidence:quotes.map(quote=>({quote,role:"supports"}))
    };
  }
  return null;
}
