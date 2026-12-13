// Bind the institution, time and subject before interpreting a paraphrase.
// Never join arbitrary fragments across excerpts or skip a trailing correction.
const name = String.raw`(?!(?:Ikke|Bare|Kun|Kanskje|Trolig|Ifølge|Også|Muligens|Verken|Både) )\p{Lu}[\p{L}-]{1,35}(?: \p{Lu}[\p{L}-]{1,35}){0,2}`;
const month = "(?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)(?: 20\\d{2})?";
const patterns = (...forms)=>forms.map(form=>new RegExp("^"+form+"\\.?$","u"));
function read(forms,text) {
  for (const form of forms) {
    const match = form.exec(text);
    if (match) return match.groups;
  }
}
const place = "(?<site>"+name+" (?:bibliotek|museum|butikk|filial|kontor))";
const earlier = "(?<from>"+month+")", later = "(?<to>"+month+")";
const metric = "(?<metric>besøk|utlån|kjøp|bestillinger)";
const person = "(?<people>besøkende|lånere|kunder)";
const peopleFor = new Map([["besøk","besøkende"],["utlån","lånere"],["kjøp","kunder"],["bestillinger","kunder"]]);
const repeats = "\\. (?:Samme person|Hver person) kunne (?:telles|bli telt|registreres) flere ganger";
const counts = patterns(
  "I "+later+" registrerte "+place+" flere "+metric+" enn i "+earlier+repeats,
  place+" registrerte flere "+metric+" i "+later+" enn i "+earlier+repeats
);
const manager = "(?<speaker>Ledelsen|Styret|Direktøren) ved "+place;
const readings = patterns(
  manager+" tolker veksten i "+metric+" fra "+earlier+" til "+later+" som et tegn på flere "+person,
  manager+" mener at flere "+metric+" i "+later+" enn i "+earlier+" viser at det var flere "+person
);

function volume(first,second) {
  const data = read(counts,first);
  if (!data || data.from===data.to) return null;
  const view = read(readings,second);
  if (!view || peopleFor.get(data.metric)!==view.people ||
      ["site","from","to","metric"].some(key=>data[key]!==view[key])) return null;
  return [
    `${view.speaker} ved ${data.site} tolker flere ${data.metric} i ${data.to} enn i ${data.from} som tegn på flere ${view.people}. Samme person kunne telles flere ganger.`,
    `Flere ${data.metric} kan også bety at de samme personene sto for mer aktivitet.`,
    `Sammenlign antall ulike personer i ${data.from} og ${data.to} før du vurderer om det ble flere ${view.people}.`,
    "Kildene avklarer ikke hvor ofte hver person ble telt i de to periodene."
  ];
}

const school = "(?<site>"+name+" skole)";
const topic = "(?<topic>skolematen|skoleveien|leksehjelpen|skolemiljøet|friminuttene|undervisningen)";
const group = "(?<group>elever på (?:siste|første) trinn|elever i elevrådet)";
// Each alternative gets its own regexp so group names remain unique.
const sample = patterns(
  "I "+later+" spurte "+school+" (?:bare|kun) "+group+" om "+topic,
  ...[school+" undersøkte synet på "+topic+" i "+later,
      "I "+later+" undersøkte "+school+" synet på "+topic]
    .flatMap(prefix=>["Bare "+group+" svarte","Svarene kom utelukkende fra "+group].map(line=>prefix+"\\. "+line))
);
const generalization = patterns(
  "(?<speaker>Rektor|Elevrådet|Ledelsen) ved "+school+" mener at undersøkelsen i "+later+" viser hva alle elevene mener om "+topic
);
function population(first,second) {
  const data = read(sample,first);
  if (!data) return null;
  const view = read(generalization,second);
  if (!view || ["site","to","topic"].some(key=>data[key]!==view[key])) return null;
  const limitation = first.includes(" spurte ") ? "Bare "+data.group+" ble spurt." : "Bare "+data.group+" svarte.";
  const others = data.group.endsWith("elevrådet") ? "elever utenfor elevrådet" : "elever på andre trinn";
  return [
    `${view.speaker} ved ${data.site} bruker undersøkelsen i ${data.to} om ${data.topic} til å uttale seg om alle elevene. ${limitation}`,
    "Slutningen forutsetter at den undersøkte gruppen kan representere hele elevgruppen i denne saken.",
    `Undersøk om ${others} har samme syn på ${data.topic}.`,
    "Det er uavklart om synspunktene varierer mellom gruppene."
  ];
}

export function prosePremise(first,second) {
  const normalize = text=>text.replace(/\s+/gu," ").trim();
  const a = normalize(first), b = normalize(second);
  return volume(a,b) ?? population(a,b);
}
