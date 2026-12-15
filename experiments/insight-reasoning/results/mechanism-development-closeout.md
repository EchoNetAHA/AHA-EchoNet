# Development experiment closeout — mechanism discovery

The following run IDs record the paid development series; counts are attempted
model requests, not billing records. The original budget was 18 requests.

| Run | Cases attempted | Requests | Complete pairs | Observed failure |
|---|---|---:|---:|---|
| 49228042816 | D01 | 3 | 0 | Rejection reason not retained |
| 49228502180 | D01 | 2 | 0 | unanchored_concept |
| 49229579978 | D01 | 3 | 1 | None; span IDs introduced |
| 49231069806 | D03 | 3 | 0 | invalid_mechanism_candidate |
| 49240926536 | D05, D06 | 5 | 0 | invalid_concept_role_mapping; invalid_discovered_relation |
| Total | 4 distinct cases | 16 | 1 | |

D02 and D04 were not attempted. D01 has a completed paired answer, not an
independently approved insight. The prior AI-assisted review is in
mechanism-d01-span-review.md. No claim of comparative superiority is justified.
The last run reports 332 offline tests: 330 passed, 2 skipped, none failed.

## Repair decision

Do not relax evidence checks to manufacture successful trials. Retain the
strict comparison path and add an opt-in quarantine path that validates each
concept, relation and mechanism independently with the existing validators.
All conflicting identities and duplicate mappings are excluded. A relation
cannot survive if its endpoint was rejected. Source spans still resolve only
to supplied exact text. Dimensional conflicts cannot enter the recovered
relation graph.

Partial output is explicitly incomplete research. Preserve a draft and valid
fragments for diagnosis, but do not provide it as a completed answer pair.
If every proposed concept fails validation, stop; do not label a failed
proposal a legitimate empty discovery. Genuine empty outputs are allowed.

## Remaining work

The new recovery mode is not the default runner mode and has not been tested
against a real provider. It does not establish semantic relevance, causal
truth or useful novelty. A future trial needs a separately authorized budget
and a review design that accounts for incomplete cases rather than excluding
them from comparative conclusions. Do not consume the last two requests on
another incomplete three-stage attempt. No production promotion.
