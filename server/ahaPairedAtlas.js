import {atlas} from "./ahaInsightAtlas.js";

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
  return null;
}

export function pairedAtlas(pair) {
  const quotes = [pair.note.trim(),pair.article.trim()];
  const result = compare(...quotes) ?? compare(quotes[1],quotes[0]);
  if (!result) return null;
  const [insight,abstraction,why_it_matters,uncertainty] = result;
  return {type:"pattern",confidence:"medium",causal_status:"not_causal",
    insight,abstraction,why_it_matters,uncertainty,evidence:quotes.map(quote=>({quote,role:"supports"}))};
}
