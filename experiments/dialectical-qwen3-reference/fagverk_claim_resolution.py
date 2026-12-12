"""Resolve actual Fagverk claim references. A registry's verified status is not independent verification."""
import json
import sys
import unittest
from pathlib import Path, PurePosixPath
from authentic_fagverk_audit import MANIFEST, validate, blob_sha

REGISTRY=Path(__file__).with_name("fagverk-claim-resolution-v1.json")
EXPECTED={"by","kunst","musikk","naeringsliv","politikk"}

def resolve(module, registry):
    claims=registry["claims"]
    sources=registry["sources"]
    by_claim={c["id"]:c for c in claims}
    by_source={s["id"]:s for s in sources}
    if len(by_claim)!=len(claims) or len(by_source)!=len(sources):
        raise ValueError("Duplicate registry identity")
    rows=[]; all_refs=set(); missing=set(); unlinked=set(); urls=set()
    for section in module["sections"]:
        paragraphs=section["paragraphs"]
        ids=section["paragraphClaimIds"]
        if len(paragraphs)!=len(ids):
            raise ValueError("Misaligned paragraph trace")
        for i,refs in enumerate(ids):
            resolved=bool(refs);all_refs.update(refs)
            for ref in refs:
                claim=by_claim.get(ref)
                if claim is None:
                    missing.add(ref);resolved=False;continue
                links=claim.get("source_ids",[])
                if not links or any(s not in by_source or not str(by_source[s].get("url","")).startswith("https://") for s in links):
                    unlinked.add(ref);resolved=False;continue
                if claim.get("status")!="verified":
                    unlinked.add(ref);resolved=False;continue
                urls.update(by_source[s]["url"] for s in links)
            rows.append(dict(section=section["id"],paragraph=i+1,claim_ids=refs,structurally_resolved=resolved))
    return dict(paragraphs=len(rows),resolved_paragraphs=sum(r["structurally_resolved"] for r in rows),
                referenced_claims=len(all_refs),registry_claims=len(claims),registry_sources=len(sources),
                linked_source_urls=len(urls),missing_claim_ids=sorted(missing),unlinked_claim_ids=sorted(unlinked),
                rows=rows,primary_sources_verified=False,training_eligible=False,evaluation_eligible=False)

def run(snapshot):
    entries={e["subject"]:e for e in validate(json.loads(MANIFEST.read_text()))}
    r=json.loads(REGISTRY.read_text())
    if r["schema"]!="aha-fagverk-claim-resolution-v1" or r["primary_sources_verified"] is not False or r["training_approved"] is not False:
        raise ValueError("Invalid registry manifest")
    if len(r["registries"])!=5 or {x["subject"] for x in r["registries"]}!=EXPECTED:
        raise ValueError("Unexpected registry set")
    out={}
    for x in r["registries"]:
        e=entries[x["subject"]]; root=(snapshot/e["source_ref"]).resolve()
        p=PurePosixPath(x["path"])
        if p.is_absolute() or ".." in p.parts or p.parts[:3]!=("data","fagverk",e["subject"]):
            raise ValueError("Invalid registry path")
        paths=[(root/e["path"]).resolve(),(root/x["path"]).resolve()]
        if not all(p.is_relative_to(root) for p in paths):
            raise ValueError("Invalid snapshot path")
        a,b=[p.read_bytes() for p in paths]
        if blob_sha(a)!=e["blob_sha"] or blob_sha(b)!=x["blob_sha"]:
            raise ValueError("Pinned identity changed")
        out[e["subject"]]=resolve(json.loads(a),json.loads(b))
    return dict(schema="aha-fagverk-claim-resolution-report-v1",subjects=len(out),
        paragraphs=sum(x["paragraphs"] for x in out.values()),
        resolved_paragraphs=sum(x["resolved_paragraphs"] for x in out.values()),
        registry_claims=sum(x["registry_claims"] for x in out.values()),
        registry_sources=sum(x["registry_sources"] for x in out.values()),
        primary_sources_verified=False,independent_review_complete=False,training_eligible=0,
        entries=out)

class Tests(unittest.TestCase):
    def fixture(self):
        return {"sections":[{"id":"s","paragraphs":["Text"],"paragraphClaimIds":[["c"]]}]}, {"claims":[{"id":"c","source_ids":["s"],"status":"verified"}],"sources":[{"id":"s","url":"https://example.org"}]}
    def test_resolved_not_approved(self):
        a,b=self.fixture();r=resolve(a,b)
        self.assertEqual(r["resolved_paragraphs"],1)
        self.assertFalse(r["training_eligible"])
    def test_missing_claim(self):
        a,b=self.fixture();b["claims"]=[]
        self.assertEqual(resolve(a,b)["missing_claim_ids"],["c"])
    def test_missing_source(self):
        a,b=self.fixture();b["sources"]=[]
        self.assertEqual(resolve(a,b)["unlinked_claim_ids"],["c"])
    def test_duplicate_identity(self):
        a,b=self.fixture();b["claims"]*=2
        with self.assertRaises(ValueError): resolve(a,b)

if __name__=="__main__":
    if sys.argv[1:]==["--self-test"]:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv)==4 and sys.argv[3]=="--audit-only":
        result=run(Path(sys.argv[1]))
        with open(sys.argv[2],"x",encoding="utf-8") as f: json.dump(result,f,indent=2,ensure_ascii=False)
        summary={**result,"entries":{k:{a:b for a,b in v.items() if a!="rows"} for k,v in result["entries"].items()}}
        print("FAGVERK_CLAIM_RESOLUTION_REPORT",json.dumps(summary,ensure_ascii=False))
    else: raise SystemExit("Audit only")
