"""6.0 Alpha: synthetic, source-bound review orchestration.
Integrates exact text anchors, experimental stage gate, questions and inquiry history.
Stage assessments are supplied, not generated or semantically validated by this code.
No user records, model calls, training, persistence or product writes.
"""
import copy
import hashlib
import json
import re
import sys
import unittest
from inquiry_cycle import InquirySession, source_key, digest, MAX_SOURCES
from self_critique import REQUIRED_STAGES, ALLOWED_STATUS, review_gate
from productive_questions import question_plan

MAX_TEXT=8000
MAX_ANCHORS=16
BOUNDARY=dict(authoritative=False,semantic_quality_verified=False,
              independent_review_required=True,model_called=False,
              canonical_write=False,production_write=False,training_performed=False)

def text_hash(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()

def clean_source(record):
    if not isinstance(record,dict) or set(record)!={"id","revision","text","approved_for_session","mode"}:
        raise ValueError("Invalid source record")
    if record["mode"]!="synthetic" or not isinstance(record["text"],str) or not 1<=len(record["text"])<=MAX_TEXT or not record["text"].strip():
        raise ValueError("Synthetic text required")
    receipt=dict(id=record["id"],revision=record["revision"],content_sha256=text_hash(record["text"]),
                 approved_for_session=record["approved_for_session"])
    source_key(receipt)
    return receipt

def anchor_receipt(anchor,records):
    if not isinstance(anchor,dict) or set(anchor)!={"source_id","start","end","quote"}:
        raise ValueError("Malformed anchor")
    ident=anchor["source_id"]
    if not isinstance(ident,str) or ident not in records:
        raise ValueError("Anchor source unavailable")
    text=records[ident]["text"];a,b=anchor["start"],anchor["end"]
    if type(a) is not int or type(b) is not int or not 0<=a<b<=len(text):
        raise ValueError("Invalid anchor offsets")
    if not isinstance(anchor["quote"],str) or not anchor["quote"].strip() or text[a:b]!=anchor["quote"]:
        raise ValueError("Anchor does not match source")
    return dict(source_id=ident,start=a,end=b,quote_sha256=text_hash(anchor["quote"]))

class AlphaSession:
    def __init__(self,resolve_source,*,mode):
        if mode!="synthetic" or not callable(resolve_source):
            raise ValueError("Explicit synthetic research session required")
        self._resolver=resolve_source
        self._inquiry=InquirySession(self._resolve_receipt)
        self._rounds={}
        self._closed=False

    def _resolve_receipt(self,ident):
        record=self._resolver(ident)
        receipt=clean_source(record)
        if receipt["id"]!=ident:
            raise ValueError("Source identity mismatch")
        return receipt

    def submit(self,case_id,source_ids,assessments,*,parent=None,reviewed_question=None):
        if self._closed:
            raise ValueError("Session closed")
        if not isinstance(case_id,str) or not re.fullmatch(r"[a-zA-Z0-9_.:-]{1,128}",case_id):
            raise ValueError("Invalid case identity")
        if not isinstance(source_ids,list) or not 1<=len(source_ids)<=MAX_SOURCES or any(not isinstance(i,str) for i in source_ids) or len(set(source_ids))!=len(source_ids):
            raise ValueError("Invalid source selection")
        records={i:copy.deepcopy(self._resolver(i)) for i in source_ids}
        sources=[clean_source(records[i]) for i in source_ids]
        if [s["id"] for s in sources]!=source_ids:
            raise ValueError("Resolver returned wrong identity")
        if not isinstance(assessments,dict) or set(assessments)!=set(REQUIRED_STAGES):
            raise ValueError("All stage assessments required")
        stages={};evidence={}
        for name in REQUIRED_STAGES:
            item=assessments[name]
            if not isinstance(item,dict) or set(item)!={"status","anchors"}:
                raise ValueError("Malformed assessment")
            status=item["status"];anchors=item["anchors"]
            if not isinstance(status,str) or status not in ALLOWED_STATUS:
                raise ValueError("Invalid stage status")
            if not isinstance(anchors,list) or len(anchors)>MAX_ANCHORS:
                raise ValueError("Invalid anchor list")
            refs=[anchor_receipt(a,records) for a in anchors]
            if len({(r["source_id"],r["start"],r["end"]) for r in refs})!=len(refs):
                raise ValueError("Duplicate stage anchor")
            if status in ("supported","contradicted") and not refs:
                raise ValueError("Claimed judgment needs an exact anchor")
            if status=="not_applicable" and (name!="hypothesis_support" or refs):
                raise ValueError("Invalid stage non-applicability")
            stages[name]=status;evidence[name]=refs
        # Identity is structurally verified above; a supplied supported label
        # must cite each selected source, not merely a single convenient source.
        if stages["source_identity"]=="supported" and {a["source_id"] for a in evidence["source_identity"]}!=set(source_ids):
            raise ValueError("Incomplete identity evidence")
        previous=self._inquiry.current()
        if previous is not None:
            prev=self._rounds[previous["receipt_sha256"]]
            if case_id!=prev["case_id"] or parent!=prev["alpha_receipt_sha256"]:
                raise ValueError("Wrong case or stale alpha receipt")
            inner_parent=previous["receipt_sha256"]
        else:
            if self._rounds or parent is not None:
                raise ValueError("Unavailable prior alpha lineage")
            inner_parent=None
        gate=review_gate(stages)
        plan=question_plan(stages)
        round_data=self._inquiry.append(stages,sources,parent=inner_parent,reviewed_question=reviewed_question)
        body=dict(schema="aha-dialectical-alpha-receipt-v1",mode="synthetic",
            case_id=case_id,parent=parent,round=round_data["round"],
            inquiry_receipt_sha256=round_data["receipt_sha256"],
            sources=sources,stage_statuses=stages,stage_anchor_receipts=evidence,
            gate=gate,plan=plan,changes=round_data["changes"],
            reviewed_question=reviewed_question,question_marked_supported_by_receipt=round_data["question_marked_supported_by_receipt"],
            **BOUNDARY)
        body["alpha_receipt_sha256"]=digest(body)
        self._rounds[round_data["receipt_sha256"]]=copy.deepcopy(body)
        return copy.deepcopy(body)

    def current(self):
        row=self._inquiry.current()
        return copy.deepcopy(self._rounds[row["receipt_sha256"]]) if row else None

    def history(self):
        return [{**copy.deepcopy(self._rounds[r["receipt_sha256"]]),"invalidated":r["invalidated"]}
                for r in self._inquiry.history()]

    def close(self):
        self._closed=True;self._inquiry.close();self._rounds.clear()

def sample(i):
    return dict(id="s"+str(i),revision="v1",mode="synthetic",approved_for_session=True,
                text="Fiktiv kilde "+str(i)+": registrert observasjon i et avgrenset forsøk.")

def assessment(records,**overrides):
    a=[dict(source_id=r["id"],start=0,end=len(r["text"]),quote=r["text"]) for r in records]
    out={}
    for k in REQUIRED_STAGES:
        status=overrides.get(k,"supported")
        out[k]=dict(status=status,anchors=copy.deepcopy(a if k=="source_identity" else a[-1:]) if status in ("supported","contradicted") else [])
    return out

def scenario():
    reg={r["id"]:r for r in [sample(i) for i in range(1,4)]}
    session=AlphaSession(reg.get,mode="synthetic")
    a=session.submit("trial",["s1"],assessment([reg["s1"]],causal_status="unresolved"))
    b=session.submit("trial",["s1","s2"],assessment([reg["s1"],reg["s2"]],synthesis_components="unresolved"),
                     parent=a["alpha_receipt_sha256"],reviewed_question="causal_status:unresolved")
    c=session.submit("trial",list(reg),assessment(list(reg.values())),
                     parent=b["alpha_receipt_sha256"],reviewed_question="synthesis_components:unresolved")
    assert c["gate"]["status"]=="review_candidate" and c["gate"]["synthesis_allowed"] is False
    before=session.history()
    reg["s2"]["text"]+=" Endret."
    assert session.current() is None
    after=session.history()
    assert [r["invalidated"] for r in after]==[False,True,True]
    return dict(format="aha-dialectical-alpha-report-v1",mode="synthetic",rounds=len(before),
                stage_assessments=sum(len(r["stage_statuses"]) for r in before),
                exact_anchor_receipts=sum(len(a) for r in before for a in r["stage_anchor_receipts"].values()),
                review_candidates=sum(r["gate"]["status"]=="review_candidate" for r in before),
                invalidated_rounds=sum(r["invalidated"] for r in after),**BOUNDARY)

class Tests(unittest.TestCase):
    def setUp(self):
        self.reg={r["id"]:r for r in [sample(1),sample(2)]}
        self.s=AlphaSession(self.reg.get,mode="synthetic")
    def start(self,**overrides):
        return self.s.submit("case",["s1"],assessment([self.reg["s1"]],**overrides))
    def test_scenario(self):
        r=scenario()
        self.assertEqual((r["rounds"],r["stage_assessments"],r["review_candidates"],r["invalidated_rounds"]),(3,15,1,2))
        self.assertFalse(r["production_write"])
    def test_non_synthetic_rejected(self):
        with self.assertRaises(ValueError): AlphaSession(self.reg.get,mode="live")
        self.reg["s1"]["mode"]="private"
        with self.assertRaises(ValueError): self.start()
    def test_unapproved_rejected(self):
        self.reg["s1"]["approved_for_session"]=False
        with self.assertRaises(ValueError): self.start()
    def test_wrong_quote(self):
        a=assessment([self.reg["s1"]]);a["relevance"]["anchors"][0]["quote"]="forged"
        with self.assertRaises(ValueError): self.s.submit("case",["s1"],a)
    def test_invalid_offsets(self):
        a=assessment([self.reg["s1"]]);a["relevance"]["anchors"][0]["end"]=99999
        with self.assertRaises(ValueError): self.s.submit("case",["s1"],a)
    def test_missing_support_anchor(self):
        a=assessment([self.reg["s1"]]);a["relevance"]["anchors"]=[]
        with self.assertRaises(ValueError): self.s.submit("case",["s1"],a)
    def test_missing_source_identity(self):
        a=assessment(list(self.reg.values()));a["source_identity"]["anchors"].pop()
        with self.assertRaises(ValueError): self.s.submit("case",list(self.reg),a)
    def test_wrong_parent_or_case(self):
        r=self.start(relevance="unresolved")
        for case,parent in (("wrong",r["alpha_receipt_sha256"]),("case","wrong")):
            with self.assertRaises(ValueError): self.s.submit(case,list(self.reg),assessment(list(self.reg.values())),
                    parent=parent,reviewed_question="relevance:unresolved")
    def test_no_new_source(self):
        r=self.start(relevance="unresolved")
        with self.assertRaises(ValueError): self.s.submit("case",["s1"],assessment([self.reg["s1"]]),
                    parent=r["alpha_receipt_sha256"],reviewed_question="relevance:unresolved")
    def test_no_raw_text_in_receipt(self):
        r=self.start()
        self.assertNotIn(self.reg["s1"]["text"],json.dumps(r,ensure_ascii=False))
        self.assertFalse(r["authoritative"]);self.assertFalse(r["gate"]["synthesis_allowed"])
    def test_revoke_and_no_resurrection(self):
        r=self.start(relevance="unresolved")
        self.reg["s1"]["approved_for_session"]=False
        self.assertIsNone(self.s.current())
        self.reg["s1"]["approved_for_session"]=True
        self.assertIsNone(self.s.current())
        self.assertTrue(self.s.history()[0]["invalidated"])
    def test_incomplete_stage(self):
        a=assessment([self.reg["s1"]]);del a["causal_status"]
        with self.assertRaises(ValueError): self.s.submit("case",["s1"],a)
    def test_immutability_and_close(self):
        r=self.start();r["sources"].clear()
        self.assertEqual(len(self.s.current()["sources"]),1)
        self.s.close();self.assertEqual(self.s.history(),[])
        self.assertIsNone(self.s.current())
        with self.assertRaises(ValueError): self.start()
    def test_unknown_anchor(self):
        a=assessment([self.reg["s1"]]);a["relevance"]["anchors"][0]["source_id"]="s2"
        with self.assertRaises(ValueError): self.s.submit("case",["s1"],a)

if __name__=="__main__":
    if sys.argv[1:]==["--self-test"]: unittest.main(argv=[sys.argv[0]])
    elif sys.argv[1:]==["--synthetic-scenario"]: print("DIALECTICAL_ALPHA_REPORT",json.dumps(scenario()))
    else: raise SystemExit("Synthetic research only")
