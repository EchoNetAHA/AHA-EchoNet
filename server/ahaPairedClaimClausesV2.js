// A reason supplied after a recommendation is still a factual premise.
const advisoryLead = /^(?:avklar|avtal|sjekk|bekreft|undersøk)\b/iu;
const advisoryReason = /(?<!\p{L})(?:siden|ettersom|fordi|gitt at)(?!\p{L})\s+/iu;
const openEvidenceQuestion = /^(?:kildene|kilden|notatet|artikkelen)\s+(?:sier\s+ikke|viser\s+ikke|oppgir\s+ikke)\s+om\s+/iu;
export function reviewablePairedClause(line) {
  if (!advisoryLead.test(line) && !openEvidenceQuestion.test(line)) return line;
  const reason = advisoryReason.exec(line);
  // An open question without a stated reason does not assert a finding.
  return reason ? line.slice(reason.index+reason[0].length) : null;
}

// A separate assertion may follow an otherwise open question.
export const splitPairedContrasts = sentence => sentence
  .split(/;\s*|,\s+men\s+/iu).map(part=>part.trim());

// Map complete directive leads to one review form. Keep open questions,
// conditional advice and negative constructions outside this mapping.
export function normalizePairedDirective(line) {
  const direct = /^(?:bruk|velg|bestill|reserver|sett av|jeg ville valgt) (.+)$/iu.exec(line);
  if (direct) return `Bruk ${direct[1]}`;
  const passive = /^(?<target>[\p{L}\p{N}][\p{L}\p{N} -]{0,39}) bør brukes til (?<scope>.+)$/iu.exec(line);
  return passive ? `Bruk ${passive.groups.target} til ${passive.groups.scope}` : line;
}

export const scopedSentences = text => text.split(/(?<=[.!?])\s+|\r?\n/u);
export const premiseRevisionLabel = /^\s*(?:rettelse|korrigering|oppdatert):\s*/iu;
export const comparablePremise = text => text.trim().replace(/[.!]$/u, "").replace(/\s+/gu, " ").toLowerCase();
export const visibleAssertionFields = ["insight", "abstraction", "why_it_matters", "uncertainty"];
