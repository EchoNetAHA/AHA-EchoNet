import unittest
import discrimination as d

class ProbeTest(unittest.TestCase):
    def test_counterbalance_and_no_answer_label_in_prompt(self):
        cases, digest = d.load_cases()
        self.assertEqual(len(cases), 12)
        self.assertEqual(len(digest), 64)
        for case in cases:
            a, mapping_a = d.prompt(case, False)
            b, mapping_b = d.prompt(case, True)
            self.assertEqual(mapping_a["A"], mapping_b["B"])
            self.assertEqual(mapping_a["B"], mapping_b["A"])
            altered = dict(case, expected="irrelevant", focus="HIDDEN ANSWER")
            self.assertEqual(d.prompt(altered, False), (a,mapping_a))
            self.assertNotIn("HIDDEN ANSWER", str(b))
    def test_fixed_label_bias_is_not_stable_success(self):
        rows = [{"id": "x", "expected":"contribution","free_choice":"contribution","forced_choice":"contribution"},
                {"id": "x", "expected":"contribution","free_choice":"suppress","forced_choice":"suppress"}]
        r = d.summarize(rows)
        self.assertEqual(r["forced_choice"]["correct"],1)
        self.assertEqual(r["forced_choice"]["both_label_orders_correct"],0)
    def test_invalid_free_output_not_rescued(self):
        rows = [{"id":"x","expected":"suppress","free_choice":None,"forced_choice":"suppress"},
                {"id":"x","expected":"suppress","free_choice":None,"forced_choice":"suppress"}]
        r=d.summarize(rows)
        self.assertEqual(r["free_choice"]["valid"],0)
        self.assertEqual(r["forced_choice"]["both_label_orders_correct"],1)
        self.assertEqual(r["free_choice"]["both_label_orders_correct"],0)
if __name__ == "__main__":
    unittest.main()
