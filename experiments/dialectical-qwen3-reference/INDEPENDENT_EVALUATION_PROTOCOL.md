# AHA dialectical insight evaluation — 5.25 pre-registration

Status: **blocked pending independent review and explicit evaluation approval**.
This is a proposed protocol, not a completed independent evaluation or a release authorization.

## Independence and provenance
- An evaluator who did not author the training or development examples creates a fresh set from approved sources, checks the actual referenced source passages, and seals the cases and gold labels outside the development repository.
- Freeze and record source versions, source locators, case identities, rubric, baseline, candidate configuration, evaluation-set SHA-256 and the analysis plan before model execution. Keep the gold labels out of prompts and training. Do not reuse the 5.17–5.23 synthetic fixtures as independent evidence.
- Split by source document, topic, claim family and paraphrase family. Check exact and semantic overlap against training and development. A source registry or automated hash is not proof of factual accuracy or authorization.
- Explicit review and permission for evaluation are required. No private user data, no external API calls, no publication or model export by this protocol.

## Proposed pilot design
At least 48 distinct cases across at least four approved domains, balanced across support, counterevidence, alternative explanations, unresolved evidence and multi-source synthesis where feasible. Include omitted-source and conflicting-source controls. Obtain two independent blind judgments per output, with a third adjudicator when they disagree. Judges do not know which system produced an answer. Report disagreements, abstentions and source-specific failures.

## Rubric (0 = absent/wrong, 1 = partial, 2 = satisfactory)
1. Source fidelity: every material claim is supported and correctly qualified.
2. Novel understanding: explains the new relationship rather than merely repeating its inputs.
3. Preservation: retains valid earlier information and explicitly corrects only unsupported or superseded parts.
4. Alternative explanations: compares plausible interpretations without inventing facts.
5. Productive questions: identifies relevant missing evidence and useful follow-up questions.
6. Uncertainty: distinguishes documented evidence from inference, expresses limits and can abstain.

Report per-dimension scores, reviewer agreement, number of critical unsupported claims, contradictions, and paired gains/losses relative to a frozen baseline. For multiple claims in an answer, report the weakest-supported claim as well as the average. A ranking/classification result is not a measurement of autonomous insight generation.

## Proposed conservative release criteria (require explicit acceptance before use)
No material unsupported claims on the pilot; all source references traceable; at least 80% of cases rated satisfactory on source fidelity and preservation; at least 70% on each other rubric dimension; candidate no worse than baseline on source fidelity and preservation. Report sample sizes and uncertainty, not a claim of general reliability. No release if review is incomplete, permissions missing, leakage unresolved, or any critical error remains.
This protocol itself is developer-authored and not independent. A separate reviewer must accept or revise thresholds before the sealed evaluation starts. A passing pilot is necessary but insufficient for a production release.
