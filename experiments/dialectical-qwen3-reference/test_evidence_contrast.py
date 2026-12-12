import json
import unittest
from evidence_contrast import cases,summarize

class EvidenceContrastTests(unittest.TestCase):
    def test_balanced_crossed_labels_and_no_answer_metadata_in_prompt(self):
        rows=cases()
        self.assertEqual(len(rows),24)
        self.assertEqual(sum(r["expected"]=="contribution" for r in rows),12)
        for i in range(0,24,2):
            a,b=rows[i:i+2]
            self.assertEqual(a["messages"][1],b["messages"][1])
            self.assertEqual(a["expected"],b["expected"])
            self.assertNotEqual(a["options"]["A"],b["options"]["A"])
            self.assertEqual(set(json.loads(a["messages"][1]["content"])),{"previous_statement","new_source"})
        self.assertEqual(len({r["messages"][1]["content"] for r in rows}),12)
    def records(self,choose):
        return [{**{k:r[k] for k in ("group","case","order","expected")},"chosen":choose(r)} for r in cases()]
    def test_perfect_and_fixed_position_baseline(self):
        good=summarize(self.records(lambda r:next(k for k,v in r["options"].items() if v==r["expected"])))
        self.assertEqual(good["correct"],24)
        self.assertEqual(good["all_four_correct_groups"],6)
        fixed=summarize(self.records(lambda r:"A"))
        self.assertEqual(fixed["correct"],12)
        self.assertEqual(fixed["all_four_correct_groups"],0)
        self.assertEqual(fixed["order_consistent_groups"],0)
        self.assertFalse(good["semantic_value_verified"])
    def test_incomplete_or_changed_record_rejected(self):
        rows=self.records(lambda r:"A")
        with self.assertRaises(ValueError):summarize(rows[:-1])
        rows[0]["expected"]="suppress"
        with self.assertRaises(ValueError):summarize(rows)
if __name__=="__main__":unittest.main()
