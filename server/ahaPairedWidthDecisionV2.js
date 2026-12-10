import { deriveReviewedThresholdDecision, validateReviewedThresholdClaim } from "./ahaReviewedThresholdDecision.js";

import { normalizePairedDirective } from "./ahaPairedClaimClausesV2.js";

// Bounded Norwegian prose adapter. Retain the whole cited statements and
// compare the dimensions only for the same named transport task.
const label = String.raw`[\p{L}\p{N}][\p{L}\p{N}-]*(?: [\p{L}\p{N}][\p{L}\p{N}-]*){0,3}?`;
const amount = String.raw`(?:0|[1-9]\d{0,8})(?:,\d{1,3})?`;
const pattern = source => new RegExp(source,"iu");
const widthDemand = pattern(`^(?<item>${label}) til (?<event>${label}) er (?<width>${amount}) cm bred(?:t)?\\.`);
const widthRule = pattern(`^(?<door>${label}) til (?<event>${label}) tar gjenstander opptil (?<limit>${amount}) cm brede\\.(?: (?:Brede|Større) gjenstander skal via (?<fallback>${label})\\.)?`);
const routeClaim = pattern(`^Bruk (?<door>${label}) til (?<item>${label}) på (?<event>${label})\\.?$`);
const routeByEvent = pattern(`^Bruk (?<door>${label}) til (?<event>${label})\\.?$`);
const widthFitClaim = pattern(`^(?<item>${label}) på (?<width>${amount}) cm er innenfor (?:bredden|grensen) på (?<limit>${amount}) cm\\.?$`);
const widthOverClaim = pattern(`^(?<item>${label}) på (?<width>${amount}) cm er bredere enn (?<doorGenitive>${label}) (?<limit>${amount}) cm\\.?$`);
const normalize = text => text.normalize("NFC").replace(/\s+/gu," ").trim().toLocaleLowerCase("nb-NO");
const same = (a,b) => normalize(a) === normalize(b);
const fullMatch = (re,text) => {
  const match=re.exec(text);
  return match?.[0] === text ? match.groups : null;
};
const matchQuote = (quotes, text) => quotes?.find(quote=>quote.trim()===text);

export function pairedWidthReview(candidate,sources,support) {
  const errors = new Set(), anchors = new Set();
  const review = {errors,anchors};
  const roles = [["note","article"],["article","note"]].filter(([actual,limit])=>
    widthDemand.test(sources[actual].trim().normalize("NFC")) &&
    widthRule.test(sources[limit].trim().normalize("NFC")));
  // Trigger only on this recognized two-source measurement/rule shape.
  if (roles.length !== 1) return review;
  const [actualSource, limitSource] = roles[0];
  const actualText = sources[actualSource].trim();
  const limitText = sources[limitSource].trim();
  const demand = fullMatch(widthDemand,actualText.normalize("NFC"));
  const rule = fullMatch(widthRule,limitText.normalize("NFC"));
  const routes = [], premises = [];
  for (const field of ["insight","abstraction","why_it_matters","uncertainty"]) {
    const lines = String(candidate[field]??"").split(/(?<=[.!?])\s+|[\r\n]+/u).map(line=>line.trim());
    const parsed = lines.map(line=>{
      const fit = widthFitClaim.exec(line)?.groups;
      const over = widthOverClaim.exec(line)?.groups;
      return fit ? {...fit,met:true} : over ? {...over,met:false} : null;
    });
    premises.push(...parsed.filter(Boolean));
    lines.forEach((line,index)=>{
      const directive = normalizePairedDirective(line);
      const explicit = routeClaim.exec(directive)?.groups;
      const short = parsed[index+1] ? routeByEvent.exec(directive)?.groups : null;
      if (explicit || short) routes.push(explicit ?? {...short,item:parsed[index+1].item});
    });
  }
  if (!routes.length && !premises.length) return review;
  const actualQuote = matchQuote(support[actualSource],actualText);
  const limitQuote = matchQuote(support[limitSource],limitText);
  const cited = demand && rule && same(demand.event,rule.event) && actualQuote && limitQuote;
  const scope = cited ? `Rute for ${demand.item} til ${demand.event} ved ${rule.door}` : "";
  const header = `Omfang: ${scope}\nStørrelse: Bredde`;
  const pair = cited ? {
    note:`${header}\nMålt: ${demand.width} cm`,
    article:`${header}\nGrense: <= ${rule.limit} cm`
  } : null;
  const decision = pair ? deriveReviewedThresholdDecision(pair) : null;
  if (decision?.status !== "derived") {
    errors.add("paired_width_decision_needs_review");
    return review;
  }
  for (const premise of premises) {
    if (!same(premise.item,demand.item) ||
        (premise.doorGenitive && !same(premise.doorGenitive,`${rule.door}s`))) {
      errors.add("paired_width_decision_needs_review");
      continue;
    }
    // Compare a typed claim to the citation-derived claim. The object width
    // and the entrance limit have different roles even if both are in cm.
    const proposed = deriveReviewedThresholdDecision({
      note:`${header}\nMålt: ${premise.width} cm`,
      article:`${header}\nGrense: <= ${premise.limit} cm`
    });
    if (proposed.status !== "derived" ||
        validateReviewedThresholdClaim(pair,{...proposed.claim,met:premise.met}).status !== "derived") {
      errors.add("paired_width_premise_incorrect");
    }
  }
  for (const claim of routes) {
    if (!same(claim.item,demand.item) || !same(claim.event,demand.event)) {
      errors.add("paired_width_decision_needs_review");
      continue;
    }
    const expected=decision.claim.met ? rule.door : rule.fallback;
    const known=same(claim.door,rule.door) || (rule.fallback && same(claim.door,rule.fallback));
    if (!known || !expected) errors.add("paired_width_decision_needs_review");
    else if (!same(claim.door,expected)) errors.add("paired_width_decision_wrong_route");
  }
  // A complete headline whose relationship has just been derived does not
  // need to repeat the wording "tar gjenstander opptil" from the source.
  // Admit only the two exact validated quotes, not other source fragments.
  const headline = String(candidate.insight??"").trim();
  if (!errors.size && (fullMatch(widthFitClaim,headline) || fullMatch(widthOverClaim,headline))) {
    anchors.add(actualQuote);
    anchors.add(limitQuote);
  }
  return review;
}
