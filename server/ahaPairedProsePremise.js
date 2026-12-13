import {isReportContext} from "./ahaReportContext.js";
// Bind the institution, time and subject before interpreting a paraphrase.
// Never join arbitrary fragments across excerpts or skip a trailing correction.
const name = String.raw`(?!(?:Ikke|Bare|Kun|Kanskje|Trolig|Ifølge|Også|Muligens|Verken|Både) )\p{Lu}[\p{L}-]{1,35}(?: \p{Lu}[\p{L}-]{1,35}){0,2}`;
const month = "(?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)(?: 20\\d{2})?";
const patterns = (...forms)=>forms.map(form=>new RegExp("^"+form+"\\.?$","u"));
function read(forms,text) {
  for (const form of forms) {
    const match = form.exec(text);
    if (match) return match.groups ?? {};
  }
}
const place = "(?<site>"+name+" (?:bibliotek|museum|butikk|filial|kontor))";
const earlier = "(?<from>"+month+")", later = "(?<to>"+month+")";
const metric = "(?<metric>besøk|utlån|kjøp|bestillinger)";
const person = "(?<people>besøkende|lånere|kunder)";
const peopleFor = new Map([["besøk","besøkende"],["utlån","lånere"],["kjøp","kunder"],["bestillinger","kunder"]]);
const counts = patterns(
  "I "+later+" registrerte "+place+" flere "+metric+" enn i "+earlier,
  place+" registrerte flere "+metric+" i "+later+" enn i "+earlier
);
const manager = "(?<speaker>Ledelsen|Styret|Direktøren) ved "+place;
const readings = patterns(
  manager+" tolker veksten i "+metric+" fra "+earlier+" til "+later+" som et tegn på flere "+person,
  manager+" mener at flere "+metric+" i "+later+" enn i "+earlier+" viser at det var flere "+person
);

function volume(first,second) {
  const data = paragraph(first,counts,[repeatRule]) ?? paragraph(first,countLead,[comparison,repeatRule]);
  if (!data || data.from===data.to) return null;
  const view = read(readings,second) ?? paragraph(second,comment,[interpretation],[meeting]);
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
const invitations = patterns("I "+later+" spurte "+school+" (?:bare|kun) "+group+" om "+topic);
const surveys = patterns(school+" undersøkte synet på "+topic+" i "+later,
  "I "+later+" undersøkte "+school+" synet på "+topic);
const generalization = patterns(
  "(?<speaker>Rektor|Elevrådet|Ledelsen) ved "+school+" mener at undersøkelsen i "+later+" viser hva alle elevene mener om "+topic
);
function population(first,second) {
  const data = read(invitations,first) ?? paragraph(first,surveys,[respondents],[presentation,surveyDetail]) ??
    paragraph(first,surveyLead,[subject,respondents],[presentation,surveyDetail]);
  if (!data) return null;
  const view = read(generalization,second) ?? paragraph(second,surveyComment,[surveyClaim],[meeting]);
  if (view?.attribution && view.attribution!==view.speaker.toLowerCase()) return null;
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

// Every sentence must fill a single role or describe a known presentation
// detail. Never discard an unrecognized sentence, even after the conclusion.
const presentation = /^(?:Rapporten ble publisert på nett|Tallene ble presentert i en tabell|Resultatene ble lagt fram på møtet|Rapporten ble sendt ut digitalt)$/u;
const surveyDetail = /^(?:Skjemaet ble sendt ut digitalt|Det var frivillig å delta|Svarene ble samlet inn anonymt)$/u;
const meeting = /^(?:Møtet ble holdt digitalt|Møtet var åpent for publikum)$/u;

function paragraph(text,open,roles,details=[presentation]) {
  if (/\.\.|[!?]/u.test(text)) return null;
  const [lead,...lines] = text.replace(/\.$/u,"").split(/\. /u);
  const data = read(open,lead);
  if (!data || !lines.length) return null;
  const pending = new Set(roles);
  for (const line of lines) {
    if (!line || line.includes(".")) return null;
    if (details.some(pattern=>pattern.test(line))) continue;
    const role = roles.find(forms=>forms.some(pattern=>pattern.test(line)));
    if (!role || !pending.delete(role)) return null;
    for (const [key,value] of Object.entries(read(role,line))) {
      if (data[key]!==undefined && data[key]!==value) return null;
      data[key] = value;
    }
  }
  return pending.size ? null : data;
}

const countLead = patterns(place+" sammenlignet "+later+" med "+earlier);
const comparison = patterns("Det var flere "+metric+" i "+later+" enn i "+earlier);
const repeatRule = patterns("(?:Samme person|Hver person) kunne (?:telles|bli telt|registreres) flere ganger");
const comment = patterns(manager+" kommenterte veksten i "+metric+" fra "+earlier+" til "+later);
const interpretation = patterns("(?<speaker>Ledelsen|Styret|Direktøren) tolker den som et tegn på flere "+person);
const surveyLead = patterns(school+" gjennomførte en undersøkelse i "+later,
  "I "+later+" gjennomførte "+school+" en undersøkelse");
const subject = patterns("Temaet var "+topic,"Undersøkelsen handlet om "+topic);
const respondents = patterns("Bare "+group+" svarte","Svarene kom utelukkende fra "+group);
const surveyComment = patterns("(?<speaker>Rektor|Elevrådet|Ledelsen) ved "+school+" kommenterte undersøkelsen i "+later);
const surveyClaim = patterns("Ifølge (?<attribution>rektor|elevrådet|ledelsen) viser den hva alle elevene mener om "+topic);

export function prosePremise(first,second) {
  if (first.length>420 || second.length>420) return null;
  const normalize = text=>text.replace(/\s+/gu," ").trim();
  const a = normalize(first), b = normalize(second);
  return volume(a,b) ?? population(a,b);
}

// Only omit complete administrative sentences. Everything else, including
// revisions, must survive the same full-statement parser as short inputs.
const publication = /^(?:Tabellen står på side [1-9]\d{0,3} i rapporten|Vedlegget inneholder en oversikt over kapitlene|Rapporten finnes på bokmål og nynorsk|Dokumentet kan lastes ned som PDF|Referatet ble publisert på kommunens nettsider|Neste møte er planlagt til (?:høsten|våren)|Sakslisten ble sendt ut før møtet|Presentasjonen ble gjort tilgjengelig i etterkant)$/u;

function locate(text) {
  const spans = [], seen = new Set();
  let start = 0;
  for (const separator of [...text.matchAll(/(?<=\.)\s+/gu),{index:text.length,0:""}]) {
    const end = separator.index;
    const sentence = text.slice(start,end).replace(/\s+/gu," ");
    const body = sentence.replace(/\.$/u,"");
    const context = isReportContext(body) || [publication,presentation,meeting,surveyDetail].some(re=>re.test(body));
    if (context) {
      if (seen.has(body)) return null;
      seen.add(body);
      // A new referent between a speaker and "den" is ambiguous.
      if (spans.length && !meeting.test(body) &&
          (read(comment,spans[0].sentence) || read(surveyComment,spans[0].sentence))) return null;
    } else {
      if (end-start>420 || spans.length>=3) return null;
      spans.push({start,end,sentence});
    }
    start = end+separator[0].length;
  }
  if (!spans.length) return null;
  const excerpt = items=>text.slice(items[0].start,items.at(-1).end);
  const options = [[excerpt(spans)]];
  for (let i=1;i<spans.length;i++) {
    options.push([excerpt(spans.slice(0,i)),excerpt(spans.slice(i))]);
  }
  const quotes = options.filter(parts=>parts.every(q=>q.length<=420))
    .sort((a,b)=>a.length-b.length || a.join("").length-b.join("").length)[0];
  if (!quotes) return null;
  return {quotes,normalized:spans.map(s=>s.sentence).join(" ")};
}

export function longProsePremise(sources) {
  if (sources.every(text=>text.length<=420) &&
      !sources.some(text=>text.split(/(?<=\.)\s+/u).some(line=>isReportContext(line) && !presentation.test(line.replace(/\.$/u,""))))) return null;
  const [a,b] = sources.map(locate);
  if (!a || !b || a.quotes.length+b.quotes.length>3) return null;
  const result = prosePremise(a.normalized,b.normalized) ?? prosePremise(b.normalized,a.normalized);
  if (!result) return null;
  return {result,quotes:[...a.quotes,...b.quotes]};
}
