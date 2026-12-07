# AHA public result boundary – synthetic rehearsal V1

Status: design and test-only release boundary. No live votes or public results. P08 and the other Privacy Core release gates remain open.

## Default-deny publication

The ballot database and public presentation must be separate. The public reader cannot query counts, markers, proofs, account identifiers, participation times, operation histories, subgroups or denominators. It reads only a separately reviewed, immutable publication artifact. Start with no public numeric release; a generic "result not published" state must not distinguish a small group, zero support, pending review or failure. Proposal dates/status that are independently public may be shown, but no status that depends on private turnout.

For an eventual numeric release, evaluate a fixed release schedule, one final artifact after closure as the initial candidate, no on-demand recomputation, no subgroup filters, no numeric preview, no competing totals, and no data-dependent release timing. A threshold alone is not anonymity: crossing it leaks information. Rounding alone is not anonymity either: crossing a rounding boundary leaks information. Correlated proposals, repeated releases and known other participants can expose choices. Do not rely on a minimum group size to eliminate these risks.

Evaluate established statistical disclosure control and reviewed differential privacy mechanisms with an independent specialist. Specify the neighboring-dataset model (individual rather than merely ballot where feasible), bounded contributions over multiple proposals, cumulative privacy loss, parameters, utility, and publication/withdrawal handling. Do not choose epsilon, count thresholds, rounding or noise parameters without analysis. No custom noise generator is implemented. Exact tally auditability and public privacy are distinct requirements.

## Test scope

The synthetic Node fixture exercises a deliberately nonnumeric public response and an immutable store of explicitly synthetic, preapproved display labels. A private fixture count is NEVER an input to the public reader. No application API, runtime storage, real publication, authenticated approval system or differential privacy guarantee is implemented. The allowlist is fixed for the experiment. In production, approval and publication must be independently enforced at a trusted boundary and the artifact must be authenticated and immutable, not trusted because the client says it is approved.

The test deliberately reproduces only elementary disclosure-risk examples using invented counts (threshold, rounding, differencing). They are not evidence that a proposed numeric release is safe. The safe default remains no quantitative result until P08 and independent review are passed.

References:
- NIST SP 800-226, Guidelines for Evaluating Differential Privacy Guarantees (2025): https://csrc.nist.gov/pubs/sp/800/226/final
- Office for National Statistics, Comparison of post-tabular statistical disclosure control methods (2024): https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/methodologies/comparisonofposttabularstatisticaldisclosurecontrolmethods
