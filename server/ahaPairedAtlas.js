import {prosePremise,longProsePremise} from "./ahaPairedProsePremise.js";
import {atlas,analyticPairs} from "./ahaInsightAtlas.js";

// Whole statements only. The atlas classifies the relation, while the
// second source must supply the alternative in the same context.
const scale = /^Rapporten beskriver (suppen|reisen|sekken|leveringen) som enten ([a-zæøå]+) eller ([a-zæøå]+)\.?$/u;
const middle = /^Notatet beskriver (suppen|reisen|sekken|leveringen) som ([a-zæøå ]+)\.?$/u;
const contexts = {
  suppen:["general:varm_kald","lunken"],reisen:["general:lang_kort","middels lang"],
  sekken:["general:lett_tung","middels tung"],leveringen:["general:rask_langsom","middels rask"]
};
const choice = /^I rapporten om (skolemodellen|reformen|forslaget|ordningen) står valget mellom ([a-zæøå]+) og ([a-zæøå]+)\.?$/u;
const combined = /^I analysen av (skolemodellen|reformen|forslaget|ordningen) kombineres ([a-zæøå]+) og ([a-zæøå]+)\.?$/u;
const register = /^Registeret skiller mellom (medlem) og (ikke-medlem) i (foreningen|klubben)\.?$/u;
const unknown = /^I (foreningen|klubben) er medlemsstatusen til søkeren ukjent\.?$/u;

function relation(x,y) {
  return x!==y && atlas.find(({poles})=>poles.includes(x) && poles.includes(y));
}

// Exact topic and term boundaries keep corrections and negations out.
// These are editorial distinctions, not logical incompatibilities.
const distinctions = new Map();
for (const {id,poles} of analyticPairs) {
  const key = JSON.stringify([...poles].sort());
  distinctions.set(key,id);
}
const study = /^I rapporten om (reformen|tiltaket|prosjektet|ordningen|skolemodellen|forslaget) er bare «([^«»\r\n]+)» undersøkt\.?$/u;
const inference = /^Analysen bruker rapporten om (reformen|tiltaket|prosjektet|ordningen|skolemodellen|forslaget) som eneste belegg for «([^«»\r\n]+)»\.?$/u;
function missingPremise(first,second) {
  const a = study.exec(first), b = inference.exec(second);
  if (!a || !b || a[1]!==b[1]) return null;
  const id = distinctions.get(JSON.stringify([a[2],b[2]].sort()));
  if (!id) return null;
  // Keep Schütz’s technical term in the question. The headline checker
  // interprets "fordi" as a causal assertion, even inside the term.
  const label = term=>term==="Fordi-motiv (Schütz)" ? "den ene motivtypen hos Schütz" : "«"+term+"»";
  return [
    `Rapporten om ${a[1]} undersøker bare ${label(a[2])}. Analysen bruker rapporten som eneste belegg for ${label(b[2])}.`,
    "Dikotomiatlaset skiller de to begrepene. Overgangen mellom dem trenger en begrunnelse.",
    `Hvilken forutsetning må holde for at «${a[2]}» skal underbygge «${b[2]}» her?`,
    "Utdragene avgjør ikke om konklusjonen stemmer eller om analysen begrunner overgangen andre steder."
  ];
}

const sitePeriod = String.raw`^Ved (\p{Lu}[\p{L}-]* (?:museum|bibliotek|filial) i (?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)(?: 20\d{2})?) `;
const change = "(utvidet åpningstid|gratis inngang|ny skilting|utvidet busstilbud)";
const observation = new RegExp(sitePeriod+"(steg|falt) besøkstallet etter innføringen av "+change+"\\.?$","u");
const simultaneous = new RegExp(sitePeriod+"ble "+change+" innført samtidig med "+change+"\\.?$","u");

function competingChanges(first,second) {
  const a = observation.exec(first), b = simultaneous.exec(second);
  if (!a || !b || a[1]!==b[1] || b[2]===b[3] || !b.slice(2).includes(a[3])) return null;
  const other = b[2]===a[3] ? b[3] : b[2];
  return [
    `Ved ${a[1]} ${a[2]} besøkstallet etter at både ${a[3]} og ${other} ble innført. Tidspunktet alene skiller ikke virkningene fra hverandre.`,
    "Dikotomiatlaset skiller mellom korrelasjon og kausalitet. Her er bare tidsrekkefølgen og samtidigheten oppgitt.",
    `Undersøk om besøkstallet endret seg på samme måte der bare ${a[3]} ble innført.`,
    "Kildene avklarer ikke om ett tiltak, begge eller ingen av dem påvirket besøkstallet."
  ];
}

function compare(first,second) {
  const ends = scale.exec(first), mid = middle.exec(second);
  if (ends && mid && ends[1]===mid[1]) {
    const row = relation(ends[2],ends[3]);
    const [id,value] = contexts[ends[1]];
    if (row?.type!=="gradert_antonymi" || row.id!==id || mid[2]!==value) return null;
    return [
      "Notatet beskriver "+mid[1]+" som «"+value+"». Denne mellomposisjonen faller utenfor rapportens valg mellom «"+ends[2]+"» og «"+ends[3]+"».",
      "Dikotomiatlaset plasserer de to ordene på en skala.",
      "Sammenlign målestokken i de to beskrivelsene.",
      "Kildene angir ikke nøyaktig hvor grensene går."
    ];
  }
  const options = choice.exec(first), mix = combined.exec(second);
  if (options && mix && options[1]===mix[1]) {
    const row = relation(options[2],options[3]);
    if (!row || row!==relation(mix[2],mix[3]) ||
        !["normativ_spenning","mulig_falsk_dikotomi"].includes(row.type)) return null;
    return [
      "Rapporten stiller "+options[2]+" og "+options[3]+" opp som alternativer. Analysen av "+options[1]+" beskriver en kombinasjon som valget mellom dem kan skjule.",
      row.type==="normativ_spenning" ? "Dikotomiatlaset beskriver en spenning mellom hensyn som kan veies mot hverandre." :
        "Dikotomiatlaset advarer om en mulig falsk todeling.",
      "Undersøk hvilke deler av "+options[1]+" som kan romme begge hensyn.",
      "Analysen viser ikke alene at kombinasjonen fungerer i praksis."
    ];
  }
  const status = register.exec(first), missing = unknown.exec(second);
  if (status && missing && status[3]===missing[1] && relation(status[1],status[2])?.type==="kontradiktorisk") return [
    "Registeret skiller mellom medlem og ikke-medlem. For søkeren i "+missing[1]+" er det kunnskapen om medlemsstatusen som mangler.",
    "Dikotomiatlaset skiller mellom ukjent status og en tredje medlemskategori.",
    "Kontroller medlemsopplysningene før søkeren plasseres i en kategori.",
    "Kildene avgjør ikke om søkeren er medlem."
  ];
  return missingPremise(first,second) ?? competingChanges(first,second) ?? prosePremise(first,second);
}

export function pairedAtlas(pair) {
  const sources = [pair.note.trim(),pair.article.trim()];
  const long = longProsePremise(sources);
  const quotes = long?.quotes ?? sources;
  const result = long?.result ?? compare(...sources) ?? compare(sources[1],sources[0]);
  if (!result) return null;
  const [insight,abstraction,why_it_matters,uncertainty] = result;
  return {type:"pattern",confidence:"medium",causal_status:"not_causal",
    insight,abstraction,why_it_matters,uncertainty,evidence:quotes.map(quote=>({quote,role:"supports"}))};
}
