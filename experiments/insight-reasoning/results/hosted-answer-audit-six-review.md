# Answer-first audit: six-case diagnostic

Run 49162931529: 53/53 isolated tests, five ordinary CI checks passed.
Six archived baseline answers were audited with six HTTP requests.
Three accepted, three blocked; all six model reviewers returned accept.

| Case | Result | Diagnostic |
|---|---|---|
| P01 | invalid_claim_mapping | Reviewer copied source sentences instead of literal answer spans. |
| P02 | candidate | Relevant distinction, but the 2.45% vs 1.2% change is still missing. |
| P04 | invalid_claim_mapping | Reviewer substituted source sentences and paraphrased answer spans. |
| P08 | unknown_excerpt | Reviewer referenced whole source IDs A/B instead of listed excerpts. |
| P09 | candidate | Useful qualitative hypothesis preserved. |
| P13 | candidate | False acceptance: the answer claims generated GWh must be less than installed GW numerically. Energy = power × time; there is no such universal inequality. |

This result does not support production use. Exact text matching prevents some
reference mistakes but cannot prove that the reviewer evaluates every material
claim. The next isolated variant must map immutable answer-segment IDs to
existing evidence IDs, require a disposition for every segment and preserve
unsupported material as rejected, not silently drop it. A numerical assertion
needs actual dimensional justification. Model-generated ratings alone do not
establish such justification. No new paid calls are required to test the
structural change against archived failures and synthetic regressions.

The prior archive and audit contract remain frozen for comparison.
