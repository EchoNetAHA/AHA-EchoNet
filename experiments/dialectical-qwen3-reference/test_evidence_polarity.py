import unittest
from evidence_contrast import cases,summarize
from evidence_polarity import polarity_cases,polarity_summary,order_analysis

class PolarityTests(unittest.TestCase):
    def test_fixed_position_bias_and_recovered_relative_signal(self):
        rows=[]
        for c in cases():
            m=4 if c["case"]=="positive" else -2
            diff=-10+(m if c["order"]==0 else -m)
            rows.append({**{k:c[k] for k in ("group","case","order","expected")},"chosen":"B","logit_a":diff,"logit_b":0})
        r=summarize(rows)
        self.assertEqual(r["correct"],12)
        analysis=order_analysis(r)
        self.assertEqual(analysis["choices"],{"B":24})
        self.assertEqual(analysis["zero_threshold_correct"],12)
        self.assertEqual(analysis["within_group_rank_correct"],6)
        self.assertTrue(analysis["posthoc"])
    def test_polarity_balanced_and_baselines(self):
        cs=list(polarity_cases())
        self.assertEqual(len(cs),24)
        self.assertEqual(sum(c["expected"]=="Ja" for c in cs),12)
        for a,b in zip(cs[::2],cs[1::2]):
            self.assertEqual(a["messages"][1],b["messages"][1])
            self.assertNotEqual(a["expected"],b["expected"])
        rows=[{**{k:c[k] for k in ("group","case","polarity","expected")},"ja_score":-1,"nei_score":-2} for c in cs]
        r=polarity_summary(rows)
        self.assertEqual(r["correct"],12)
        self.assertEqual(r["all_four_correct_groups"],0)
        self.assertEqual(r["paired_question_consistency"],0)
        for row in rows:
            row["ja_score"]=-1 if row["expected"]=="Ja" else -2
            row["nei_score"]=-2 if row["expected"]=="Ja" else -1
        r=polarity_summary(rows)
        self.assertEqual(r["correct"],24)
        self.assertEqual(r["all_four_correct_groups"],6)
        self.assertEqual(r["paired_question_consistency"],12)
        self.assertFalse(r["semantic_value_verified"])
        with self.assertRaises(ValueError):polarity_summary(rows[:-1])
if __name__=="__main__":unittest.main()
