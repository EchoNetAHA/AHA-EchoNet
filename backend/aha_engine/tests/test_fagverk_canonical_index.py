"""Structural validation of the existing canonical Fagverk cache, independent of review approval."""
from __future__ import annotations

from copy import deepcopy
import json
import unittest

from app.engine.fagverk_canonical import BRIDGE_PATH, CANONICAL_INDEX_PATH, _validate


class CanonicalIndexValidationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bridge = json.loads(BRIDGE_PATH.read_text(encoding="utf-8"))
        cls.index = json.loads(CANONICAL_INDEX_PATH.read_text(encoding="utf-8"))

    def test_generated_index_is_accepted(self):
        _validate(self.index, self.bridge)

    def test_inconsistent_index_is_rejected(self):
        def wrong_count(index):
            index["summary"]["chapter_count"] -= 1

        def missing_chapter(index):
            next(s for s in index["subjects"] if s["chapters"])["chapters"].pop()

        def foreign_source(index):
            next(s for s in index["subjects"] if s["emner"])["emner"][0]["source_ref"] = "0" * 40

        def wrong_kind(index):
            next(s for s in index["subjects"] if s["kind"] == "subject")["kind"] = "specialization"

        def missing_supplement(index):
            next(s for s in index["subjects"] if s["supplements"])["supplements"].pop()

        def wrong_repository(index):
            index["canonical_source"]["repository"] = "invalid/other"

        def duplicate_id(index):
            index["subjects"][1]["subject_id"] = index["subjects"][0]["subject_id"]

        for mutate in (wrong_count, missing_chapter, foreign_source, wrong_kind,
                       missing_supplement, wrong_repository, duplicate_id):
            with self.subTest(mutation=mutate.__name__):
                index = deepcopy(self.index)
                mutate(index)
                with self.assertRaises(ValueError):
                    _validate(index, self.bridge)


if __name__ == "__main__":
    unittest.main()
