"""Extract bounded, inert text blocks from an exact journal-bound HTML archive.

No network, scripts, model, or factual approval. HTMLParser is a structural
extractor, not a browser; headings are locators, not independent evidence.
"""
import hashlib
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

MAX_BYTES = 512000
PINNED_SOURCE = "epa-adapting-heat"
CATALOG = json.loads(Path(__file__).with_name("public-source-catalog.json").read_text(encoding="utf-8"))

class ArticleParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.main = False
        self.skip = []
        self.tag = None
        self.parts = []
        self.heading = ""
        self.blocks = []

    def handle_starttag(self, tag, attrs):
        if tag == "main":
            self.main = True
        if not self.main:
            return
        if tag in {"script", "style", "template", "noscript", "nav", "aside", "footer", "svg", "form"}:
            self.skip.append(tag)
        if not self.skip and tag in {"h1", "h2", "h3", "h4", "p", "li"}:
            self.flush()
            self.tag = tag
        if not self.skip and tag == "br" and self.tag:
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if self.skip:
            if tag == self.skip[-1]:
                self.skip.pop()
            return
        if tag == self.tag:
            self.flush()
        if tag == "main":
            self.flush()
            self.main = False

    def handle_data(self, data):
        if self.main and not self.skip and self.tag:
            self.parts.append(data)

    def flush(self):
        text = re.sub(r"\s+", " ", "".join(self.parts)).strip()
        if self.tag and self.tag.startswith("h") and text:
            self.heading = text[:200]
        elif self.tag and 30 <= len(text) <= 2000:
            self.blocks.append((self.heading, text))
        self.tag = None
        self.parts = []

def extract(archive_root, journal_id=None, source_id=PINNED_SOURCE):
    if source_id not in CATALOG:
        raise ValueError("unsupported_source")
    entry = CATALOG[source_id]
    root = Path(archive_root)
    journal = json.loads((root / "research.json").read_text(encoding="utf-8"))
    if journal.get("schema") != "aha_research_worker_journal_v1":
        raise ValueError("invalid_journal")
    rows = [r for r in journal.get("rows", []) if r.get("state") == "collected" and (journal_id is None or r.get("id") == journal_id)]
    if len(rows) != 1:
        raise ValueError("invalid_collected_plan")
    plan = rows[0].get("sourcePlan")
    if not isinstance(plan, list) or not 1 <= len(plan) <= 12 or any(not isinstance(s, str) or s not in CATALOG for s in plan) or plan != sorted(set(plan)) or source_id not in plan:
        raise ValueError("invalid_collected_plan")
    receipts = rows[0].get("receipts", [])
    if not isinstance(receipts, list) or len(receipts) != len(plan) or [r.get("source_id") for r in receipts] != plan:
        raise ValueError("invalid_receipts")
    receipt = receipts[plan.index(source_id)]
    sha = receipt.get("sha256", "")
    if receipt.get("source_id") != source_id or not re.fullmatch(r"[a-f0-9]{64}", sha) or receipt.get("archive_ref") != sha + ".source":
        raise ValueError("invalid_receipt")
    path = root / "raw-sources" / (sha + ".source")
    with path.open("rb") as f:
        raw = f.read(MAX_BYTES + 1)
    if not 0 < len(raw) <= MAX_BYTES or len(raw) != receipt.get("bytes") or hashlib.sha256(raw).hexdigest() != sha:
        raise ValueError("archive_integrity_failure")
    parser = ArticleParser()
    parser.feed(raw.decode("utf-8", errors="strict"))
    parser.close()
    parser.flush()
    if not parser.blocks:
        raise ValueError("no_main_text_blocks")
    seen = set()
    blocks = []
    for heading, text in parser.blocks:
        if text in seen:
            continue
        seen.add(text)
        if len(blocks) >= 128:
            raise ValueError("block_budget_exceeded")
        index = len(blocks) + 1
        blocks.append({"id": f"{source_id}:{index}", "locator": {"heading": heading, "block_index": index},
                       "text": text, "text_sha256": hashlib.sha256(text.encode()).hexdigest()})
    return {"schema": "aha_archived_source_blocks_v1", "source": {
        "id": source_id, "url": entry["url"], "publisher": entry["originGroup"],
        "sha256": sha, "bytes": len(raw), "retrieved_at": receipt["retrieved_at"]},
        "blocks": blocks, "extraction": "main-htmlparser-whitespace-normalized",
        "semantic_status": "not_reviewed", "publication_allowed": False}

if __name__ == "__main__":
    if len(sys.argv) not in (3, 4, 5):
        raise SystemExit("usage: extract-archived-source.py archive-directory output.json [journal-id] [source-id]")
    result = extract(sys.argv[1], sys.argv[3] if len(sys.argv) >= 4 else None, sys.argv[4] if len(sys.argv) == 5 else PINNED_SOURCE)
    if sys.argv[2] == "-":
        print(json.dumps(result, ensure_ascii=False))
        raise SystemExit(0)
    Path(sys.argv[2]).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"block_count": len(result["blocks"]), "source": result["source"],
                      "semantic_status": "not_reviewed"}, ensure_ascii=False))
