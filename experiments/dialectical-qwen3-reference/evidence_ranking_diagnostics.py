"""Post-hoc diagnostics for the synthetic 5.17 ranking experiment.
No fitting, threshold selection, model calls or production writes.
Run: python evidence_ranking_diagnostics.py evidence-ranking.json diagnostics.json
Self-test: python evidence_ranking_diagnostics.py --self-test
"""
import json
import math
import sys
import unittest
from collections import defaultdict
from pathlib import Path

ARMS = ("original", "regularized_pointwise", "regularized_pairwise")


def validate_rows(rows):
    out = {}
    for r in rows:
        k = (r["group"], r["case"])
        s, y = r["score"], r["label"]
        if k in out or y not in (0, 1) or not math.isfinite(s):
            raise ValueError("Invalid or duplicate case")
        pred = int(s > 0) if s != 0 else None
        if r["prediction"] != pred or r["correct"] != (pred == y):
            raise ValueError("Inconsistent prediction receipt")
        out[k] = r
    return out


def summarize(rows):
    groups = defaultdict(dict)
    for r in rows:
        groups[r["group"]][r["case"]] = r
    out = dict(cases=len(rows), correct=sum(r["correct"] for r in rows),
               false_positive=sum(r["prediction"] == 1 and r["label"] == 0 for r in rows),
               false_negative=sum(r["prediction"] == 0 and r["label"] == 1 for r in rows),
               ties=sum(r["prediction"] is None for r in rows),
               all_correct_groups=sum(all(r["correct"] for r in g.values()) for g in groups.values()),
               groups=len(groups), crossed_groups=0, crossed_all_ranked=0,
               same_prior_wins=0, same_source_wins=0, same_prior_ties=0,
               same_source_ties=0, positive_interaction_groups=0)
    details = []
    for name, g in groups.items():
        d = dict(group=name, correct=sum(r["correct"] for r in g.values()), cases=len(g),
                 errors=[dict(case=k, label=r["label"], prediction=r["prediction"], score=r["score"])
                         for k, r in g.items() if not r["correct"]])
        if set(g) == {"00", "01", "10", "11"} and all(
                r["label"] == int(k[0] == k[1]) for k, r in g.items()):
            s = {k: r["score"] for k, r in g.items()}
            p = [s["00"] - s["01"], s["11"] - s["10"]]
            q = [s["00"] - s["10"], s["11"] - s["01"]]
            interaction = s["00"] + s["11"] - s["01"] - s["10"]
            if not all(math.isfinite(v) for v in p + q + [interaction]):
                raise ValueError("Nonfinite contrast")
            out["crossed_groups"] += 1
            out["same_prior_wins"] += sum(v > 0 for v in p)
            out["same_source_wins"] += sum(v > 0 for v in q)
            out["same_prior_ties"] += sum(v == 0 for v in p)
            out["same_source_ties"] += sum(v == 0 for v in q)
            out["crossed_all_ranked"] += int(all(v > 0 for v in p + q))
            out["positive_interaction_groups"] += int(interaction > 0)
            d.update(same_prior_margins=p, same_source_margins=q, interaction=interaction)
        details.append(d)
    out["group_details"] = details
    return out


def compare(baseline, candidate):
    a, b = validate_rows(baseline), validate_rows(candidate)
    if list(a) != list(b) or any(a[k]["label"] != b[k]["label"] for k in a):
        raise ValueError("Evaluation identities or labels changed")
    gains = [list(k) for k in a if not a[k]["correct"] and b[k]["correct"]]
    losses = [list(k) for k in a if a[k]["correct"] and not b[k]["correct"]]
    return dict(gains=gains, losses=losses, net=len(gains)-len(losses),
                preserved_correct=sum(a[k]["correct"] and b[k]["correct"] for k in a),
                persistent_errors=sum(not a[k]["correct"] and not b[k]["correct"] for k in a))


def analyze(report):
    if (report["format"] != "aha-evidence-ranking-report-v1" or
            report["mode"] != "synthetic" or report["base_model_trained"] is not False or
            report["train_examples"] != 80 or report["held_out_examples"] != 76 or
            set(report["arms"]) != set(ARMS)):
        raise ValueError("Unexpected experiment receipt")
    parts = {}
    for arm in ARMS:
        d = report["arms"][arm]["development"]["rows"]
        f = report["arms"][arm]["fresh_test"]["rows"]
        if len(d) != 60 or len(f) != 16:
            raise ValueError("Unexpected split size")
        validate_rows(d + f)
        if {r["group"] for r in d[:44]} & {r["group"] for r in d[44:]} or {r["group"] for r in d} & {r["group"] for r in f}:
            raise ValueError("Evaluation group crosses split")
        parts[arm] = dict(previous_44=d[:44], diversity_16=d[44:], ranking_fresh_16=f)
    results = {}
    for arm in ARMS:
        results[arm] = {}
        for split, rows in parts[arm].items():
            results[arm][split] = dict(metrics=summarize(rows),
                                        versus_original=compare(parts["original"][split], rows))
    return dict(format="aha-evidence-ranking-diagnostics-v1", mode="synthetic",
                model_revision=report["model_revision"],
                fresh_fixture_sha256=report["fresh_fixture_sha256"],
                training_fixture_sha256=report["training_fixture_sha256"],
                posthoc=True, independent_quality_verified=False, results=results)


def example(scores):
    return [dict(group="g", case=k, label=y, score=s,
                 prediction=int(s > 0) if s else None,
                 correct=(s > 0 and y == 1) or (s < 0 and y == 0))
            for k, y, s in zip(("00", "01", "10", "11"), (1, 0, 0, 1), scores)]


class DiagnosticsTests(unittest.TestCase):
    def test_perfect_matching(self):
        r = summarize(example([2, -1, -2, 1]))
        self.assertEqual((r["correct"], r["crossed_all_ranked"], r["same_prior_wins"], r["same_source_wins"]), (4, 1, 2, 2))

    def test_additive_source_bias(self):
        r = summarize(example([1, -1, 1, -1]))
        self.assertEqual((r["correct"], r["positive_interaction_groups"], r["same_source_ties"]), (2, 0, 2))

    def test_ties_and_regression(self):
        a, b = example([2, -1, 1, 1]), example([0, -1, -1, 1])
        r = compare(a, b)
        self.assertEqual((r["net"], len(r["gains"]), len(r["losses"]), r["preserved_correct"]), (0, 1, 1, 2))
        self.assertEqual(summarize(b)["ties"], 1)

    def test_reject_mismatched_cases(self):
        a = example([1, -1, -1, 1])
        b = [dict(r) for r in a]
        b[0]["group"] = "changed"
        with self.assertRaises(ValueError):
            compare(a, b)

    def test_reject_inconsistent_receipt(self):
        a = example([1, -1, -1, 1])
        a[0]["correct"] = False
        with self.assertRaises(ValueError):
            validate_rows(a)


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv) == 3:
        report = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
        result = analyze(report)
        with Path(sys.argv[2]).open("x", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
    else:
        raise SystemExit(__doc__)
