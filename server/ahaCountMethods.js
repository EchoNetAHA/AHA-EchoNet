// Independent dimensions: matching equipment alone does not establish
// matching units, inclusion rules or treatment of repeated visits.
const rules = [
  ["unit:person",/^(?:hver person ble (?:bare )?telt (?:én|en) gang|tallene gjelder unike besøkende|kun unike personer ble talt med)$/u],
  ["unit:entry",/^(?:hver (?:inngang|passering) ble telt|tallene gjelder alle passeringer)$/u],
  ["collection:manual",/^(?:tellingen var manuell|(?:besøkene|inngangene|passeringene) ble telt manuelt|tallene ble registrert manuelt)$/u],
  ["collection:auto",/^(?:tellingen var automatisk|(?:besøkene|inngangene|passeringene) ble telt automatisk|tallene ble registrert automatisk)$/u],
  ["repeat:possible",/^(?:samme|hver) person kunne (?:telles|bli telt|registreres) flere ganger$/u]
];
const inclusion = /^(gjenbesøk|avbestillinger|fornyelser|returer|nettbestillinger) (?:ble|var) (tatt med|inkludert|utelatt|holdt utenfor)$/u;
const datedBreak = /^(?:i|fra|fra og med) (20\d{2}) (?:ble (?:målemetoden|tellemetoden|registreringspraksisen|definisjonen av [\p{L}-]+) (?:endret|lagt om)|ble (?:også|bare|kun) [\p{L}-]+ (?:telt|registrert|inkludert)|gikk vi over til (?:automatisk|manuell) telling)$/u;
const change = /^(?:(?:i|fra|fra og med) (?:20\d\d|[a-zæøå]+(?: 20\d\d)?) )?(?:(?:målemetoden|tellemetoden|registreringspraksisen|definisjonen av [\p{L}-]+) (?:ble|er|har blitt) (?:endret|lagt om)|tallene er ikke (?:direkte )?sammenlignbare|ble (?:også|bare|kun) [\p{L}-]+ (?:telt|registrert|inkludert)|gikk vi over til (?:automatisk|manuell) telling)$/u;
export function countMethod(text) {
  if (datedBreak.test(text) || change.test(text)) return "break";
  const match = inclusion.exec(text);
  if (match) return match[1]+":"+(/^(tatt med|inkludert)$/u.test(match[2]) ? "in" : "out");
  return rules.find(([,pattern])=>pattern.test(text))?.[0];
}

// Use the complete contiguous observation block, not a clipped quote.
// A conflict in any dimension makes the block unsuitable for trends.
export function blockMethods(lines,isRecord,isContext) {
  const result = new Map();
  let positions=[], dimensions=new Map(), conflict=false, firstBreak=Infinity;
  function flush() {
    const signature = conflict ? null : [...dimensions.values()].sort().join("|");
    for (const i of positions) result.set(i,{signature,firstBreak});
    firstBreak=Infinity;
    positions=[]; dimensions=new Map(); conflict=false;
  }
  for (const [i,text] of lines.entries()) {
    const method = countMethod(text);
    const dated = datedBreak.exec(text);
    if (dated) {
      firstBreak = Math.min(firstBreak,Number(dated[1]));
    } else if (method) {
      const key = method.split(":")[0];
      if (method==="break" || (dimensions.has(key) && dimensions.get(key)!==method)) conflict=true;
      dimensions.set(key,method);
    } else if (isRecord(text)) positions.push(i);
    else if (!isContext(text)) flush();
  }
  flush();
  return result;
}

// A pair of complete annual records can itself establish a difference
// in units. Keep the distinction even if the two numbers happen to agree.
const visit = /^(\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)? (?:museum|bibliotek|bad|filial)) registrerte (0|[1-9]\d{0,8}) besøk i (20\d{2})$/u;
function visitRecord(text) {
  const lines = text.trim().replace(/\.$/u,"").split(/\.\s+/u);
  if (lines.length!==2) return null;
  for (const [number,method] of [lines,[...lines].reverse()]) {
    const match = visit.exec(number);
    const unit = countMethod(method.toLowerCase());
    if (match && ["unit:entry","unit:person"].includes(unit)) {
      return {site:match[1],count:match[2],period:match[3],unit};
    }
  }
  return null;
}

export function visitUnitContrast(pair) {
  const quotes = [pair.note.trim(),pair.article.trim()];
  const records = quotes.map(visitRecord);
  const people = records.find(r=>r?.unit==="unit:person");
  const entries = records.find(r=>r?.unit==="unit:entry");
  if (!people || !entries || people.site!==entries.site || people.period===entries.period) return null;
  return {
    type:"pattern",confidence:"medium",causal_status:"not_causal",
    insight:`Ved ${people.site} gjelder besøkstallet for ${people.period} unike personer (${people.count}), mens tallet for ${entries.period} gjelder passeringer (${entries.count}). Samme person kan stå for flere passeringer.`,
    abstraction:"Besøkstallene bygger på ulike telleenheter.",
    why_it_matters:"Sammenlign antall unike personer i begge år for å undersøke endringen i publikum.",
    uncertainty:"Tallene alene viser ikke hvordan antall unike besøkende endret seg.",
    evidence:quotes.map(quote=>({quote,role:"supports"}))
  };
}
