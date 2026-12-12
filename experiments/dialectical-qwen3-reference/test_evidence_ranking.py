import unittest
from evidence_ranking import ranking_dataset,training_edges,regularized_fit,evaluate

class RankingTests(unittest.TestCase):
    def test_edges_match_priors_or_sources_without_eval_leakage(self):
        rows=ranking_dataset()
        self.assertEqual(len(rows),156)
        train=rows[:80];held=rows[80:]
        self.assertEqual(len(training_edges(train)),80)
        self.assertFalse({r["group"] for r in train}&{r["group"] for r in held})
        for a,b in training_edges(train):
            self.assertEqual((train[a]["label"],train[b]["label"]),(1,0))
            self.assertTrue(train[a]["prior"]==train[b]["prior"] or train[a]["source"]==train[b]["source"])
        with self.assertRaises(ValueError):training_edges(train+[held[0]])
    def test_fresh_partition_disjoint_and_fixed_metrics(self):
        rows=ranking_dataset()
        for k in ("group","prior","source"):
            self.assertFalse({r[k] for r in rows[:-16]}&{r[k] for r in rows[-16:]})
        held=rows[80:]
        result=evaluate(held,[1 if r["label"] else -1 for r in held])
        self.assertEqual(result["development"]["correct"],60)
        self.assertEqual(result["fresh_test"]["correct"],16)
        self.assertEqual(result["fresh_test"]["all_correct_groups"],4)
    def test_regularized_ranking_fits_tiny_signal_and_held_out_cannot_change_fit(self):
        import torch
        torch.set_num_threads(1)
        rows=ranking_dataset()[:4]
        x=torch.tensor([[1.,2.],[-1.,0.],[-1.,1.],[1.,3.]])
        a,b,r=regularized_fit(x,rows,x,True)
        c,d,s=regularized_fit(x,rows,x*100000,True)
        self.assertEqual(a,c);self.assertEqual(r,s)
        self.assertLess(r["final_objective"],r["initial_objective"])
        self.assertTrue(a[0]>a[1] and a[3]>a[2])
        self.assertEqual(r["matched_training_edges"],4)
if __name__=="__main__":unittest.main()
