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
