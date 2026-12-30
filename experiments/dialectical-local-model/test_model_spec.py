import json
import pathlib
import tempfile
import unittest
from model_spec import spec, verify_receipt

class ModelSpecTests(unittest.TestCase):
    def test_fixed_registry(self):
        self.assertEqual(spec("qwen-0.5b")["parameters"], 494032768)
        self.assertEqual(len(spec("qwen-1.5b")["weight_sha256"]),64)
        with self.assertRaises(ValueError):
            spec("arbitrary-repository")
    def test_receipt_cannot_swap_model(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=pathlib.Path(tmp)
            (p/"model.safetensors").touch()
            s=spec("qwen-0.5b")
            (p/"aha-download-receipt.json").write_text(json.dumps({"key":"qwen-0.5b","revision":s["revision"],"weight_sha256":s["weight_sha256"]}))
            self.assertEqual(verify_receipt(p,"qwen-0.5b"),s)
            with self.assertRaises(ValueError):
                verify_receipt(p,"qwen-1.5b")
if __name__=="__main__":
    unittest.main()
