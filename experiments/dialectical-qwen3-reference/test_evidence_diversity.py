import unittest
from evidence_diversity import dataset,split_scores
from evidence_interaction import partitions

class DiversityTests(unittest.TestCase):
    def test_fixed_nested_training_and_disjoint_evaluation(self):
        rows=dataset()
        self.assertEqual(len(rows),140)
        self.assertEqual(rows[:32],partitions()[:32])
        self.assertEqual(rows[80:124],partitions()[32:])
        self.assertEqual(len({r["group"] for r in rows[:80]}),20)
        self.assertEqual(len({r["group"] for r in rows[124:]}),4)
        for key in ("group","prior","source"):
            self.assertFalse({r[key] for r in rows[:80]}&{r[key] for r in rows[80:]})
        for key in ("prior","source"):
            for part in (rows[:80],rows[124:]):
                for value in {r[key] for r in part}:
                    self.assertEqual(sorted(r["label"] for r in part if r[key]==value),[0,1])
    def test_same_held_out_denominator_and_no_reclassification(self):
        held=dataset()[80:]
        perfect=split_scores(held,[1 if r["label"] else -1 for r in held])
        self.assertEqual(perfect["prior_development"]["correct"],44)
        self.assertEqual(perfect["fresh_test"]["correct"],16)
        fixed=split_scores(held,[1]*60)
        self.assertEqual(fixed["fresh_test"]["correct"],8)
        self.assertEqual(fixed["fresh_test"]["all_correct_groups"],0)
        with self.assertRaises(ValueError):split_scores(held,[1]*59)
if __name__=="__main__":unittest.main()
