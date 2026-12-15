# 5.26 experimental integration contract
Status: research-only. The current experiments are separate readouts over pinned frozen Qwen3, not a single deployed trained model.

Pipeline target: source identity and exact spans -> relevance -> causal status -> individual hypothesis support -> all-component synthesis verification -> independent reviewer.
A missing, invalid or unresolved stage must block a factual synthesized assertion; an unresolved stage may produce a question for review. No absence of support is interpreted automatically as refutation. Scores are not calibrated probabilities. A perfect permutation check is a structural property, not evidence of factual correctness.

The first integrated building block is the shared hypothesis scorer in factorized_explanations.py. It combines two independently evaluated support scores into four hypotheses outcomes. The experiment compares a joint classifier, a symmetrized joint classifier and the shared scorer on identical frozen-model partitions. No previous held-out case is used in fitting. The new synthetic cases are not independent.

The existing AHA semantic and insight quality gates remain authoritative only within their existing shadow-review contracts. This change does not modify browser code, production writes, routing, training consent or independent evaluation status. Later integration must validate each stage on the same held-out real-world task and independently reviewed sources before considering release.
