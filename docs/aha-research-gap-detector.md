# Research gap detector V1

detectResearchGaps(items,asOf) reads normalized explicit quality requirements, not free text. Items: {claim,scope,question,products,rules}; rules: {id,kind,policyRef,observed,...}. asOf is an explicit valid ISO date. Each observed object carries snapshotRef; null means no inspection data. Rule types:

- source-evidence: minimum distinct verified reference IDs; observed {verifiedRefs,complete}. A count of references is not independent corroboration.
- coverage and cross-domain-link: required IDs; observed {present,complete}. Incomplete inventories cannot establish absence.
- question: observed state answered/unanswered/partial/unassessed.
- consistency: observed state consistent/conflicting/unassessed and evidenceRefs; conflict requires at least two distinct refs. This is a supplied conflict finding, not automatic semantic contradiction detection.
- freshness: reviewDue; observed state reviewed/not-reviewed/unassessed, reviewedOn when reviewed. Overdue review is not proof of false knowledge.
- insight-review: observed state approved/pending/rejected/unassessed.

Each check returns satisfied, gap or unknown; unknown metadata alone never generates a research task. A claim/scope with confirmed gaps yields one stable SHA-256 gap ID, grouping reasons. No guessed requirements, dates or facts. Caller supplies authoritative snapshots, policy refs and review states; their truth is not authenticated here. Items must use consistent claim IDs and scopes across products. No automatic merging of different product inventories.

stageResearchGaps(register,items,asOf,approvedIds) re-runs detection and calls registerGap only for explicit approved IDs. No approval means no writes. Unknown IDs reject the request; existing identical records are idempotent. Different question or products for the same identity may conflict with the existing register, requiring reconciliation. Individual registrations are not an atomic batch. Reasons and inspection snapshots remain in returned scan, not yet persistent gap metadata; callers must retain the scan separately. A registered gap is not automatically resolved when a later scan is satisfied.

This server-side research component is separate from the manual, local-only Knowledge Pipeline and does not change it (docs/AHA_KNOWLEDGE_PIPELINE_BOUNDARY.md). Existing AHA subject overlays are not authoritative Fagverk inventories (docs/AHA_FAGVERK_GROUNDING_CONTRACT.md and data/subjects/subjects_index.json); no gaps are inferred from their omissions. Product-specific adapters using canonical snapshots, real source retrieval, authenticated approval, UI and deployment remain future work. No History Go or other product writes.
