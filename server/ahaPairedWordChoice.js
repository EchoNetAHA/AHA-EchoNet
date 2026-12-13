import {wordRelations,topicVariants} from "./ahaInsightWordRelations.js";

// No transitive closure. Two terms sharing an anchor may differ in meaning.
const pairs = new Map(wordRelations.map(row=>[row.words.join("|"),row]));
const topics = new Map(topicVariants);
const use = /^I (essayet|kronikken|romanen|artikkelen|anmeldelsen|rapporten|notatet|analysen) (?:brukes|bruker forfatteren) «([\p{L} -]+)» om ([\p{L} -]+)\.?$/u;

const common = new Set("hovedmotivet samfunnsbildet argumentet forslaget metoden resultatet reaksjonen fortelleren hovedpersonen situasjonen framstillingen beslutningen".split(" "));
function topic(word) {
  return common.has(word) ? word : topics.get(word);
}

export function pairedWordChoice(pair) {
  const quotes = [pair.note.trim(),pair.article.trim()];
  const [x,y] = quotes.map(q=>use.exec(q));
  if (!x || !y || x[1]===y[1]) return null;
  const subject = topic(x[3]);
  if (!subject || subject!==topic(y[3])) return null;
  for (const [a,b] of [[x,y],[y,x]]) {
    const row = pairs.get(a[2]+"|"+b[2]);
    if (!row) continue;
    const description = row.relation==="kontrast" ? "en kontrast" : "nærsynonymer";
    return {
      type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight:`Om ${subject} bruker ${a[1]} «${a[2]}» og ${b[1]} «${b[2]}». Språkbiblioteket beskriver ordparet som ${description}.`,
      abstraction:`Språkbibliotekets merknad til «${b[2]}» i denne sammenligningen: ${row.nuance}`,
      why_it_matters:"Les ordene i sammenheng for å vurdere hvordan de preger framstillingen.",
      uncertainty:"Ordvalget alene avgjør ikke om tekstene sikter til samme konkrete forhold eller om forfatterne er enige.",
      evidence:quotes.map(quote=>({quote,role:"supports"}))
    };
  }
  return null;
}
