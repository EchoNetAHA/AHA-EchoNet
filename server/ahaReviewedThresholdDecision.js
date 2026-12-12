// Offline only. Accepts two explicit, complete source records; no extraction
// from prose. Each comparison has a separately named scope and quantity.
const identity = String.raw`([\p{L}\p{N}][\p{L}\p{N} ._–-]{0,79})`;
const amount = String.raw`(0|[1-9]\d{0,8})(?:,(\d{1,3}))?`;
const unit = "(personer|minutter|cm|kg|kWh)";
const measurement = new RegExp(`^Omfang: ${identity}\nStørrelse: ${identity}\nMålt: ${amount} ${unit}$`, "u");
const rule = new RegExp(`^Omfang: ${identity}\nStørrelse: ${identity}\nGrense: (<=|<|>=|>) ${amount} ${unit}$`, "u");
const relations = { "<=":(m,b)=>m<=b, "<":(m,b)=>m<b, ">=":(m,b)=>m>=b, ">":(m,b)=>m>b };
const symbols = { "<=":"≤", "<":"<", ">=":"≥", ">":">" };

const read = (text, pattern) => {
  if (typeof text !== "string" || text.length > 250) return null;
  const normalized = text.replace(/\r\n/g, "\n").trim().normalize("NFC");
  const fields = pattern.exec(normalized);
  // JS $ can also match immediately before a line terminator.
  return fields?.[0] === normalized ? fields : null;
};
const asThousandths = (integer, decimals) => Number(integer)*1000 + Number((decimals ?? "").padEnd(3,"0"));
const numberLabel = (whole, decimals) => whole + (decimals ? `,${decimals}` : "");
const abstain = reason => ({ status:"needs_review", reason });

export function deriveReviewedThresholdDecision({ note, article } = {}) {
  const m = read(note, measurement);
  const b = read(article, rule);
  if (!m || !b) return abstain("missing_or_unrecognized_premise");
  const [,scope,quantity,actual,actualDecimals,actualUnit] = m;
  const [,ruleScope,ruleQuantity,operator,limit,limitDecimals,limitUnit] = b;
  if (scope !== ruleScope || quantity !== ruleQuantity) return abstain("scope_or_quantity_mismatch");
  if (actualUnit !== limitUnit) return abstain("unit_mismatch");
  if ([actualUnit,limitUnit].includes("personer") && (actualDecimals || limitDecimals)) {
    return abstain("fractional_person_count");
  }

  const met = relations[operator](asThousandths(actual, actualDecimals), asThousandths(limit, limitDecimals));
  const claim = {
    scope, quantity, unit:actualUnit, operator,
    measured:asThousandths(actual, actualDecimals),
    threshold:asThousandths(limit, limitDecimals),
    met
  };
  const explanation = `${scope}: ${quantity}, ${numberLabel(actual,actualDecimals)} ${actualUnit}. Kravet er ${symbols[operator]} ${numberLabel(limit,limitDecimals)} ${limitUnit}. Vilkåret er ${met ? "oppfylt" : "ikke oppfylt"}.`;
  return { status:"derived", claim, explanation, evidence:[{ source:"note", quote:note }, { source:"article", quote:article }] };
}

// Optional check for a complete previously produced claim. Never coerce
// values or return the candidate's prose as a verified decision.
export function validateReviewedThresholdClaim(sources, claim) {
  const derived = deriveReviewedThresholdDecision(sources);
  if (derived.status !== "derived") return derived;
  const keys = Object.keys(derived.claim);
  if (!claim || typeof claim !== "object" || Object.keys(claim).length !== keys.length
      || !keys.every(key => Object.hasOwn(claim,key) && claim[key] === derived.claim[key])) {
    return abstain("claim_not_equal_to_derived_decision");
  }
  return derived;
}
