import unittest
from evidence_interaction import partitions,interaction

class InteractionTests(unittest.TestCase):
    def test_fresh_group_and_text_disjoint(self):
        rows=partitions()
        self.assertEqual(len(rows),76)
        previous,fresh=rows[:60],rows[60:]
        self.assertEqual(len({r["group"] for r in fresh}),4)
        self.assertFalse({r["group"] for r in previous}&{r["group"] for r in fresh})
        for key in ("prior","source"):
            self.assertFalse({r[key] for r in previous}&{r[key] for r in fresh})
            for value in {r[key] for r in fresh}:
                self.assertEqual(sorted(r["label"] for r in fresh if r[key]==value),[0,1])
    def test_explicit_interaction_can_distinguish_crossed_pairs(self):
        import torch
        from evidence_readout import fit
        p=torch.tensor([[1.],[1.],[-1.],[-1.]])
        s=torch.tensor([[1.],[-1.],[1.],[-1.]])
        x=interaction(p,s,4)
        self.assertEqual(x.shape,(4,2))
        self.assertEqual(x[:,0].tolist(),[1.,-1.,-1.,1.])
        train,test,receipt=fit(x,torch.tensor([1.,0.,0.,1.]),x)
        self.assertTrue(all(v>0 for v in (test[0],test[3])))
        self.assertTrue(all(v<0 for v in (test[1],test[2])))
    def test_fresh_values_cannot_change_training_normalization(self):
        import torch
        p=torch.tensor([[1.],[-1.],[2.]])
        s=torch.tensor([[2.],[-2.],[3.]])
        a=interaction(p,s,2)
        p[2]=100000.;s[2]=-100000.
        b=interaction(p,s,2)
        self.assertTrue(torch.equal(a[:2],b[:2]))
        with self.assertRaises(ValueError):interaction(p,s[:2],2)
if __name__=="__main__":unittest.main()
