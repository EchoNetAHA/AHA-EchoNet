// Only a matching exception can challenge a universal statement. Preserve
// who claims what, even when both statements are professional opinions.
const claim = /^(?:(Målet var at|(?:Faggruppen|Ledelsen|Styret|Revisoren) mener at) )?([Aa]lle|[Ee]nkelte|[Nn]oen) ((søknader|henvendelser|oppdrag) ved \p{Lu}[\p{L}-]*(?: \p{Lu}[\p{L}-]*)? (?:kontor|filial|bibliotek|museum|skole) i (?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)(?: 20\d{2})?) (skulle bli|ble) (behandlet|besvart|fullført) (innen|etter) fristen\.?$/u;
const actions = {søknader:"behandlet",henvendelser:"besvart",oppdrag:"fullført"};

function readClaim(quote) {
  const match = claim.exec(quote);
  if (!match) return null;
  const [,intro,quantity,scope,noun,tense,verb,time] = match;
  const goal = intro === "Målet var at";
  const universal = quantity.toLowerCase()==="alle";
  if (actions[noun]!==verb || goal !== (tense==="skulle bli") ||
      universal !== (time==="innen") || (goal && !universal)) return null;
  return {goal,universal,scope,verb,speaker:goal ? null : intro?.split(" ")[0]};
}

export function pairedDeadlineTension(pair) {
  const quotes = [pair.note.trim(),pair.article.trim()];
  const claims = quotes.map(readClaim);
  const all = claims.find(c=>c?.universal);
  const late = claims.find(c=>c && !c.universal);
  if (!all || !late || all.scope!==late.scope || all.verb!==late.verb ||
      (!all.goal && (!all.speaker || all.speaker===late.speaker))) return null;

  const target = all.goal
    ? `Målet var at alle ${all.scope} skulle bli ${all.verb} innen fristen.`
    : `${all.speaker} mener at alle ${all.scope} ble ${all.verb} innen fristen.`;
  const exception = late.speaker
    ? `${late.speaker} mener at enkelte ble ${late.verb} etter fristen.`
    : `Enkelte ble ${late.verb} etter fristen.`;
  const inference = all.goal
    ? (late.speaker ? "Hvis vurderingen stemmer, ble målet ikke nådd fullt ut." : "Dermed ble ikke målet nådd fullt ut.")
    : (late.speaker ? "Vurderingene er uforenlige." : "Opplysningen om unntak strider mot vurderingen.");
  return {
    type:"tension", confidence:"medium", causal_status:"not_causal",
    insight:[target,exception,inference].join(" "),
    abstraction:"Ett unntak er nok til å avkrefte at alle sakene var ferdige innen fristen.",
    why_it_matters:"Kontroller hvilke saker som passerte fristen før resultatet oppsummeres.",
    uncertainty:late.speaker
      ? "Kildene kan ikke avgjøre om fristen faktisk ble overskredet."
      : "Kildene sier ikke hvor stort omfanget var eller hva som lå bak forsinkelsen.",
    evidence:quotes.map(quote=>({quote,role:"supports"}))
  };
}
