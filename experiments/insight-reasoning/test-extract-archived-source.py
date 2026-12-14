import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("extractor", Path(__file__).with_name("extract-archived-source.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class ExtractionTest(unittest.TestCase):
    def test_only_main_text_and_hash(self):
        raw = b"<nav><p>Navigation must never be considered as a candidate.</p></nav><main><h2>Cooling</h2><script>Bad script content must never be extracted.</script><p>Cities can reduce heat exposure by using shaded spaces.</p><p>Cities can reduce heat exposure by using shaded spaces.</p></main>"
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            sha = hashlib.sha256(raw).hexdigest()
            (root / "raw-sources").mkdir()
            path = root / "raw-sources" / (sha + ".source")
            path.write_bytes(raw)
            journal = {"schema":"aha_research_worker_journal_v1","rows":[{"state":"collected","sourcePlan":["epa-adapting-heat"],"receipts":[{"source_id":"epa-adapting-heat","sha256":sha,"archive_ref":sha+".source","bytes":len(raw),"retrieved_at":"2026-12-14T08:44:14Z"}]}]}
            (root / "research.json").write_text(json.dumps(journal))
            result = m.extract(root)
            self.assertEqual(len(result["blocks"]), 1)
            self.assertEqual(result["blocks"][0]["locator"]["heading"], "Cooling")
            self.assertEqual(result["semantic_status"], "not_reviewed")
            path.write_bytes(raw + b"x")
            with self.assertRaisesRegex(ValueError, "archive_integrity_failure"):
                m.extract(root)

if __name__ == "__main__":
    unittest.main()
