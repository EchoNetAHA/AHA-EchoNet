import { deriveReviewedThresholdDecision } from "./ahaReviewedThresholdDecision.js";

// Bounded Norwegian prose adapter. Retain the whole cited statements and
// compare the dimensions only for the same named transport task.
const label = String.raw`[\p{L}\p{N}][\p{L}\p{N}-]*(?: [\p{L}\p{N}][\p{L}\p{N}-]*){0,3}?`;
const amount = String.raw`(?:0|[1-9]\d{0,8})(?:,\d{1,3})?`;
const pattern = source => new RegExp(source,"iu");
const widthDemand = pattern(`^(?<item>${label}) til (?<event>${label}) er (?<width>${amount}) cm bred(?:t)?\\.`);
const widthRule = pattern(`^(?<door>${label}) til (?<event>${label}) tar gjenstander opptil (?<limit>${amount}) cm brede\\.(?: Brede gjenstander skal via (?<fallback>${label})\\.)?`);
const routeClaim = pattern(`^Bruk (?<door>${label}) til (?<item>${label}) på (?<event>${label})\\.?$`);
const normalize = text => text.normalize("NFC").replace(/\s+/gu," ").trim().toLocaleLowerCase("nb-NO");
const same = (a,b) => normalize(a) === normalize(b);
const fullMatch = (re,text) => {
  const match=re.exec(text);
  return match?.[0] === text ? match.groups : null;
};
const matchQuote = (quotes, text) => quotes?.some(quote=>quote.trim()===text);

export function validatePairedWidthAssertions(candidate,sources,support) {
  const errors = new Set();
  const note=sources.note.trim().normalize("NFC");
  const article=sources.article.trim().normalize("NFC");
  // Bound the check to a source pair that actually discusses width.
  // A nearby correction can identify the subject but never clear the full source.
  if (!widthDemand.test(note) || !widthRule.test(article)) return errors;
  const demand=fullMatch(widthDemand,note);
  const rule=fullMatch(widthRule,article);
  const claims=["insight","abstraction","why_it_matters","uncertainty"].flatMap(field =>
    String(candidate[field]??"").split(/(?<=[.!?])\s+|[\r\n]+/u)
      .map(line=>routeClaim.exec(line.trim())?.groups).filter(Boolean)
  );
  if (!claims.length) return errors;
  const cited=demand && rule && same(demand.event,rule.event) &&
    matchQuote(support.note,sources.note.trim()) && matchQuote(support.article,sources.article.trim());
  const scope = cited ? `Rute for ${demand.item} til ${demand.event} ved ${rule.door}` : "";
  const header = `Omfang: ${scope}\nStørrelse: Bredde`;
  const decision = cited ? deriveReviewedThresholdDecision({
    note:`${header}\nMålt: ${demand.width} cm`,
    article:`${header}\nGrense: <= ${rule.limit} cm`
  }) : null;
  for(const claim of claims) {
    if (decision?.status!=="derived" || !same(claim.item,demand.item) || !same(claim.event,demand.event)) {
      errors.add("paired_width_decision_needs_review");
      continue;
    }
    const expected=decision.claim.met ? rule.door : rule.fallback;
    const known=same(claim.door,rule.door) || (rule.fallback && same(claim.door,rule.fallback));
    if (!known || !expected) errors.add("paired_width_decision_needs_review");
    else if (!same(claim.door,expected)) errors.add("paired_width_decision_wrong_route");
  }
  return errors;
}
