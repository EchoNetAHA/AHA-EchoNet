# Frozen answer segment audit: diagnostic decision

Run 49167151769, revision db17ff5cf115e3bd3dacd01e0dd5c043014d5ae3.
64/64 isolated tests, six HTTP requests, six completed responses.

| Case | Prior span audit | Segment audit |
|---|---|---|
| P01 | Invalid mapping | Accepted, 12/12 units |
| P02 | Accepted | Accepted, 13/13 units |
| P04 | Invalid mapping | Accepted, 12/12 units |
| P08 | Unknown excerpt | Semantic rejection, 11 reviewed units |
| P09 | Accepted | Missing segment evidence |
| P13 | Accepted | Missing segment evidence |

The new representation removed the earlier three invalid text/reference
failures, but introduced two missing-evidence blockages. Three of six accepted
in both versions; the accepted cases changed. Acceptance is not proof of quality.

## Known defects: inspect exact segment, not global answer status

- P13 S7: raw reviewer labels the unsupported numerical inequality
  "mindre enn en direkte 1:1 oversettelse av GW kapasitet til GWh energi"
  supported. The answer was blocked for missing evidence in a different segment.
  This is not detection of the dimensional error. Raw mapping is diagnostic only;
  the structural gate did not accept the entire mapping.
- P08 S6: reviewer labels attribution to both sources supported, although its
  own reason mentions only source A. The answer was blocked because a different
  segment about individual differences was marked uncertain. This is not
  detection of the source attribution defect.
- P02: still omits the useful comparison of relative changes.
- P09: plausible explicitly qualified planning hypothesis was blocked in part
  because a statement was considered supported without any linked evidence.

Both known defects remain unflagged in the raw review. Do not promote this
architecture or interpret fewer format failures as increased understanding.

## Decision

Retain all frozen model outputs and comparison scripts. Pause further paid
prompt-tuning runs on the same six cases. The next research increment should
test separately checkable numerical derivations and source-attribution
constraints, with explicit unknown outcomes. General dimensional/arithmetic
validation may be useful; do not add an answer-specific regex for P13 or P08.
New evaluations must include legitimate comparisons, incomplete data, valid
qualitative hypotheses, and controls for over-rejection. Existing AHA production
routes remain untouched. Independent blind review remains outstanding.
