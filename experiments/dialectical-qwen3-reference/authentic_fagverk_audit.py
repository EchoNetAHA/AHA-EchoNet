"""Audit authentic public Fagverk candidates without copying content into a training set.
Approval is fail-closed: candidate inventory is never an authorization to train or evaluate.
"""
import hashlib
import json
import re
import sys
import unittest
from pathlib import Path, PurePosixPath

MANIFEST=Path(__file__).with_name("authentic-fagverk-candidate-v1.json")
REFS={"d52cebbe2c6c01e5780be301e9b0e4a9c61c5254","c16a187453d16a40f9cab4ca694c32e96014f31b"}
SUBJECTS={"by","historie","kunst","musikk","naeringsliv","natur","politikk","subkultur"}
PARTITIONS={"development_candidate","evaluation_candidate"}

def validate(m):
    if m.get("schema")!="aha-authentic-fagverk-candidate-v1" or m.get("source_repo")!="Paradispartiet/History-Go":
        raise ValueError("Unexpected source")
    if m.get("purpose")!="source_provenance_audit_only" or any(m.get(k) is not False for k in ("training_approved","evaluation_approved","independent_review_complete")):
        raise ValueError("Candidate cannot authorize learning")
    entries=m["entries"]
    if len(entries)!=8 or {e["subject"] for e in entries}!=SUBJECTS:
        raise ValueError("Expected eight distinct subjects")
    if {e["source_ref"] for e in entries}!=REFS or {e["partition"] for e in entries}!=PARTITIONS:
        raise ValueError("Unexpected revisions or partitions")
    if any(sum(e["partition"]==p for e in entries)!=4 for p in PARTITIONS):
        raise ValueError("Unexpected partition size")
    if len({e["blob_sha"] for e in entries})!=len(entries):
        raise ValueError("Duplicate blobs")
    for e in entries:
        p=PurePosixPath(e["path"])
        if p.is_absolute() or ".." in p.parts or p.parts[:3]!=("data","fagverk",e["subject"]) or p.suffix!=".json":
            raise ValueError("Invalid source path")
        if not re.fullmatch("[0-9a-f]{40}",e["blob_sha"]):
            raise ValueError("Invalid blob identity")
        for k in ("paragraphs","trace_paragraphs","claim_ids","local_sources"):
            if type(e[k]) is not int or e[k]<0:
                raise ValueError("Invalid count")
        if not 0<=e["trace_paragraphs"]<=e["paragraphs"] or e["paragraphs"]==0:
            raise ValueError("Invalid trace count")
    return entries

def blob_sha(raw):
    return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()

def audit_entry(e,raw):
    if blob_sha(raw)!=e["blob_sha"]:
        raise ValueError("Pinned content changed: "+e["subject"])
    d=json.loads(raw)
    paragraphs=trace=0; paragraph_hashes=[]; unique_claims=set()
    for s in d["sections"]:
        ps=s["paragraphs"]; ids=s.get("paragraphClaimIds",[])
        if not isinstance(ps,list) or any(not isinstance(t,str) or not t.strip() for t in ps):
            raise ValueError("Invalid paragraph")
        if ids and (len(ids)!=len(ps) or any(not isinstance(v,list) or any(not isinstance(i,str) or not i for i in v) for v in ids)):
            raise ValueError("Invalid claim trace")
        paragraphs+=len(ps)
        trace+=sum(bool(v) for v in ids)
        unique_claims.update(i for v in ids for i in v)
        paragraph_hashes.extend(hashlib.sha256(" ".join(t.casefold().split()).encode()).hexdigest() for t in ps)
    counts={"paragraphs":paragraphs,"trace_paragraphs":trace,"claim_ids":len(d.get("claimIds",[])),"local_sources":len(d.get("sources",[]))}
    if any(counts[k]!=e[k] for k in counts):
        raise ValueError("Manifest count mismatch: "+e["subject"])
    # Local source lists are not claim-level proof. External references are not followed.
    blockers=["explicit_training_or_evaluation_approval_missing","independent_review_missing","primary_source_verification_pending"]
    if trace!=paragraphs: blockers.append("paragraph_claim_trace_incomplete")
    if not counts["local_sources"]: blockers.append("resolve_chapter_claim_and_source_register")
    return dict(subject=e["subject"],partition=e["partition"],blob_sha=e["blob_sha"],**counts,
                referenced_claim_ids=len(unique_claims),blockers=blockers,eligible=False),paragraph_hashes

def audit(m,roots):
    entries=validate(m); results=[]; partitions={p:set() for p in PARTITIONS}
    for e in entries:
        root=roots[e["source_ref"]].resolve(); p=(root/e["path"]).resolve()
        if not p.is_relative_to(root):
            raise ValueError("Source path escapes snapshot")
        report,hashes=audit_entry(e,p.read_bytes())
        results.append(report); partitions[e["partition"]].update(hashes)
    shared=set.intersection(*partitions.values())
    return dict(schema="aha-authentic-fagverk-audit-v1",source_repo=m["source_repo"],
                subjects=len(results),modules=len(results),paragraphs=sum(x["paragraphs"] for x in results),
                trace_paragraphs=sum(x["trace_paragraphs"] for x in results),
                local_source_entries=sum(x["local_sources"] for x in results),
                cross_partition_exact_normalized_duplicates=len(shared),semantic_overlap_verified=False,
                source_truth_verified=False,training_eligible=0,evaluation_eligible=0,
                training_performed=False,evaluation_performed=False,production_write=False,entries=results)

class Tests(unittest.TestCase):
    def setUp(self):
        self.m=json.loads(MANIFEST.read_text())
    def test_inventory(self):
        self.assertEqual(len(validate(self.m)),8)
        self.assertEqual(sum(e["paragraphs"] for e in self.m["entries"]),81)
    def test_fail_closed(self):
        for key in ("training_approved","evaluation_approved","independent_review_complete"):
            m=dict(self.m);m[key]=True
            with self.assertRaises(ValueError): validate(m)
    def test_path_and_duplicate(self):
        m=json.loads(json.dumps(self.m));m["entries"][0]["path"]="../private.json"
        with self.assertRaises(ValueError): validate(m)
        m=json.loads(json.dumps(self.m));m["entries"][0]["blob_sha"]=m["entries"][1]["blob_sha"]
        with self.assertRaises(ValueError): validate(m)
    def test_blob_and_trace(self):
        raw=json.dumps({"sections":[{"paragraphs":["Example"],"paragraphClaimIds":[["id"]]}],"claimIds":["id"],"sources":[]}).encode()
        e=dict(subject="test",partition="development_candidate",blob_sha=blob_sha(raw),paragraphs=1,trace_paragraphs=1,claim_ids=1,local_sources=0)
        r,h=audit_entry(e,raw)
        self.assertFalse(r["eligible"]);self.assertEqual(len(h),1)
        with self.assertRaises(ValueError): audit_entry(e,raw+b" ")

if __name__=="__main__":
    if sys.argv[1:]==["--self-test"]:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv)==4 and sys.argv[3]=="--audit-only":
        roots={ref:Path(sys.argv[1])/ref for ref in REFS}
        result=audit(json.loads(MANIFEST.read_text()),roots)
        with open(sys.argv[2],"x",encoding="utf-8") as f:
            json.dump(result,f,indent=2,ensure_ascii=False)
        print("AUTHENTIC_FAGVERK_AUDIT",json.dumps(result,ensure_ascii=False))
    else:
        raise SystemExit("Use authentic_fagverk_audit.py SNAPSHOT_DIR OUTPUT --audit-only")
