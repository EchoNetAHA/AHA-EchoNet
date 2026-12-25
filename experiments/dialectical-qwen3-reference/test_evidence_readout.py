import unittest
import json
from evidence_readout import examples,material,metrics,ARMS

class ReadoutTests(unittest.TestCase):
    def test_group_disjoint_balanced_crossed_training_and_test(self):
        rows=examples()
        self.assertEqual(len(rows),60)
        train,test,transfer=rows[:32],rows[32:48],rows[48:]
        self.assertEqual(len({r["group"] for r in train}),8)
        self.assertEqual(len({r["group"] for r in test}),4)
        self.assertFalse({r["group"] for r in train}&{r["group"] for r in test})
        for arm in ("prior_only","source_only"):
            for partition in (train,test):
                buckets={}
                for r in partition:
                    buckets.setdefault(material(r,arm),[]).append(r["label"])
                self.assertTrue(all(sorted(labels)==[0,1] for labels in buckets.values()))
        for arm in ARMS:
            self.assertFalse({material(r,arm) for r in train}&{material(r,arm) for r in test+transfer})
    def test_no_label_metadata_enters_inputs(self):
        r=examples()[0]
        for arm,keys in [("pair",{"previous_statement","new_source"}),("prior_only",{"previous_statement"}),("source_only",{"new_source"})]:
            self.assertEqual(set(json.loads(material(r,arm))),keys)
        with self.assertRaises(ValueError):material(r,"unknown")
    def test_correctness_and_tie_accounting(self):
        rows=examples()[32:48]
        good=metrics(rows,[1 if r["label"] else -1 for r in rows])
        self.assertEqual(good["correct"],16);self.assertEqual(good["all_correct_groups"],4)
        fixed=metrics(rows,[1]*16)
        self.assertEqual(fixed["correct"],8);self.assertEqual(fixed["all_correct_groups"],0)
        tied=metrics(rows,[0]*16)
        self.assertEqual(tied["correct"],0);self.assertEqual(tied["ties"],16)
        with self.assertRaises(ValueError):metrics(rows,[float("nan")]*16)
    def test_linear_readout_actual_fit_on_tiny_signal(self):
        import importlib.util
        if importlib.util.find_spec("torch") is None:
            self.skipTest("Run after installing CPU runtime")
        import torch
        from evidence_readout import fit
        torch.set_num_threads(1)
        x=torch.tensor([[-2.],[-1.],[1.],[2.]])
        a,b,receipt=fit(x,torch.tensor([0.,0.,1.,1.]),torch.tensor([[-3.],[3.]]))
        self.assertLess(b[0],0);self.assertGreater(b[1],0)
        self.assertLess(receipt["final_loss"],receipt["initial_loss"])
        self.assertEqual(receipt["trainable_parameters"],2)
if __name__=="__main__":unittest.main()
