// The scope applies to the entire statement, including any attribution.
// Do not mine a fragment of a longer, qualified or corrected record.
const record = /^Ved (\p{Lu}[\p{L}-]*(?: \p{Lu}[\p{L}-]*)? (?:kontor|filial|bibliotek|museum|skole) i (?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)(?: 20\d{2})?): ([^.!?;:\n]+)\.?$/u;
const task = "(veiledning|arkivering|opplæring|vedlikehold|saksbehandling)";
const reservation = new RegExp("^Alle arbeidstimene var satt av til "+task+"$","u");
const use = new RegExp("^Noen av arbeidstimene ble brukt til "+task+"$","u");
const plan = new RegExp("^Planen prioriterte "+task+" foran "+task+"$","u");
const practice = new RegExp("^I praksis ble "+task+" prioritert foran "+task+"$","u");
const explanation = /^(Styret|Ledelsen|Faggruppen|Revisoren) mener at (forsinkelsen|avlysningen) (ikke |utelukkende )?skyldes (lav bemanning|tekniske feil|strømbrudd|sykefravær)$/u;

function conflict(a,b) {
  const reserved = reservation.exec(a), used = use.exec(b);
  if (reserved && used && reserved[1]!==used[1]) return [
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
  const planned = plan.exec(a), actual = practice.exec(b);
  if (planned && actual && planned[1]!==planned[2] && planned[1]===actual[2] && planned[2]===actual[1]) return [
    "Rekkefølgen på prioriteringene var motsatt av planen.",
    "Planen satte "+planned[1]+" først, mens "+planned[2]+" kom først i praksis.",
    "Avklar når prioriteringen ble endret.",
    "Prioriteringen sier ikke hvor mange timer hver oppgave fikk."
  ];
  const x = explanation.exec(a), y = explanation.exec(b);
  if (!x || !y || x[1]===y[1] || x[2]!==y[2]) return null;
  // Different contributing causes can coexist. A denial must concern
  // the same cause, and the exclusive alternatives must be distinct.
  const denial = x[3]!=="ikke " && y[3]==="ikke " && x[4]===y[4];
  const exclusive = x[3]==="utelukkende " && y[3]==="utelukkende " &&
    x[4]==="lav bemanning" && y[4]==="tekniske feil";
  if (!denial && !exclusive) return null;
  return [
    x[1]+" og "+y[1]+" er uenige om årsaken til "+x[2]+".",
    denial ? "Den ene forklaringen avviser det den andre peker på." :
      "Begge forklaringene utelukker andre årsaker.",
    "Undersøk hvilke observasjoner hver vurdering bygger på.",
    "Kildene kan ikke avgjøre hvilken forklaring som stemmer."
  ];
}

export function pairedResourceTension(pair) {
  const quotes = [pair.note.trim(),pair.article.trim()];
  const [a,b] = quotes.map(q=>record.exec(q));
  if (!a || !b || a[1]!==b[1]) return null;
  for (const [first,second] of [[a,b],[b,a]]) {
    const result = conflict(first[2],second[2]);
    if (!result) continue;
    const [inference,abstraction,why_it_matters,uncertainty] = result;
    return {
      type:"tension",confidence:"medium",causal_status:"not_causal",
      insight:`Ved ${a[1]}: ${first[2]}. ${second[2]}. ${inference}`,
      abstraction,why_it_matters,uncertainty,
      evidence:quotes.map(quote=>({quote,role:"supports"}))
    };
  }
  return null;
}
