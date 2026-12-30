"""5.29 bounded, session-only inquiry cycle with revision and revocation.
Synthetic structural experiment. Human-supplied stage receipts, not semantic proof.
No model calls, persistence, training, source fetching or canonical writes.
"""
import copy
import hashlib
import json
import re
import sys
import unittest
from productive_questions import question_plan, REQUIRED_STAGES, ALLOWED_STATUS

MAX_ROUNDS=8
MAX_SOURCES=16
BOUNDARY=dict(authoritative=False,independent_review_required=True,
              canonical_write=False,production_write=False,model_called=False)

def digest(data):
    return hashlib.sha256(json.dumps(data,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()

def source_key(source):
    if not isinstance(source,dict) or set(source)!={"id","revision","content_sha256","approved_for_session"}:
        raise ValueError("Invalid source receipt")
    if any(not isinstance(source[k],str) or not re.fullmatch(r"[a-zA-Z0-9_.:-]{1,128}",source[k]) for k in ("id","revision")):
        raise ValueError("Invalid identity")
    if not isinstance(source["content_sha256"],str) or not re.fullmatch("[0-9a-f]{64}",source["content_sha256"]):
        raise ValueError("Invalid content digest")
    if source["approved_for_session"] is not True:
        raise ValueError("Source not approved for this synthetic session")
    return source["id"],source["revision"],source["content_sha256"]

class InquirySession:
    def __init__(self,resolve_source):
        if not callable(resolve_source):
            raise TypeError("Explicit source resolver required")
        self._resolve=resolve_source
        self._rounds=[]
        self._closed=False

    def _active(self,source):
        try:
            return source_key(self._resolve(source["id"]))==source_key(source)
        except (ValueError,TypeError,KeyError,AttributeError):
            return False
        except Exception:
            return False

    def _live(self):
        # A changed ancestor invalidates its descendants. No silent re-approval
        # of old rounds, even if the exact old source subsequently reappears.
        live=True
        for r in self._rounds:
            live=live and not r["invalidated"] and all(self._active(s) for s in r["sources"])
            if not live:
                r["invalidated"]=True
        return live

    def append(self,stages,sources,*,parent=None,reviewed_question=None):
        if self._closed or len(self._rounds)>=MAX_ROUNDS:
            raise ValueError("Session closed or full")
        if not self._live():
            raise ValueError("Prior lineage invalidated; start a new session")
        plan=question_plan(stages)
        if plan["status"]=="invalid_receipt":
            raise ValueError("Invalid stage receipt")
        if not isinstance(sources,list) or not 1<=len(sources)<=MAX_SOURCES:
            raise ValueError("Invalid source list")
        identities=[source_key(s) for s in sources]
        if len({k[0] for k in identities})!=len(identities) or not all(self._active(s) for s in sources):
            raise ValueError("Duplicate or unavailable source")
        previous=self._rounds[-1] if self._rounds else None
        if previous is None:
            if parent is not None or reviewed_question is not None:
                raise ValueError("First round has no parent or prior question")
        else:
            if parent!=previous["receipt_sha256"]:
                raise ValueError("Stale or incorrect parent")
            prior_sources={source_key(s) for s in previous["sources"]}
            if not prior_sources.issubset(set(identities)):
                raise ValueError("Prior evidence may not be silently removed")
            if not set(identities)-prior_sources:
                raise ValueError("Fresh source required")
            choices={q["question_id"]:q for q in previous["plan"]["questions"] if q["ready_for_review"]}
            if not isinstance(reviewed_question,str) or reviewed_question not in choices:
                raise ValueError("Explicit ready question required")
        changes=[]
        if previous:
            for k in REQUIRED_STAGES:
                before=previous["stages"][k];after=stages[k]
                if before!=after:
                    changes.append(dict(stage=k,before=before,after=after))
            target=choices[reviewed_question]["stage"]
            addressed=stages[target]=="supported"
        else:
            addressed=False
        body=dict(round=len(self._rounds)+1,parent=parent,reviewed_question=reviewed_question,
            question_marked_supported_by_receipt=addressed,sources=copy.deepcopy(sources),
            stages=copy.deepcopy(stages),changes=changes,plan=plan,
            semantic_resolution_verified=False,**BOUNDARY)
        body["receipt_sha256"]=digest(body)
        self._rounds.append({**body,"invalidated":False})
        return copy.deepcopy(self._rounds[-1])

    def history(self):
        self._live()
        return copy.deepcopy(self._rounds)

    def current(self):
        self._live()
        if self._closed or not self._rounds or self._rounds[-1]["invalidated"]:
            return None
        return copy.deepcopy(self._rounds[-1])

    def close(self):
        self._closed=True
        self._rounds.clear()

def source(i,revision="v1"):
    return dict(id="s"+str(i),revision=revision,content_sha256=digest([i,revision]),approved_for_session=True)

def stages(**overrides):
    return {**{k:"supported" for k in REQUIRED_STAGES},**overrides}

def scenario():
    registry={s["id"]:s for s in [source(i) for i in range(1,5)]}
    session=InquirySession(registry.get)
    r1=session.append(stages(causal_status="unresolved",synthesis_components="unresolved"),[registry["s1"]])
    r2=session.append(stages(causal_status="supported",synthesis_components="unresolved"),
        [registry["s1"],registry["s2"]],parent=r1["receipt_sha256"],reviewed_question="causal_status:unresolved")
    r3=session.append(stages(causal_status="contradicted",synthesis_components="unresolved"),
        [registry["s1"],registry["s2"],registry["s3"]],parent=r2["receipt_sha256"],reviewed_question="synthesis_components:unresolved")
    r4=session.append(stages(),list(registry.values()),parent=r3["receipt_sha256"],reviewed_question="causal_status:contradicted")
    assert session.current()["plan"]["status"]=="review_candidate"
    before=session.history()
    del registry["s2"]
    assert session.current() is None
    after=session.history()
    assert [r["invalidated"] for r in after]==[False,True,True,True]
    registry["s2"]=source(2)
    assert session.current() is None
    return dict(format="aha-inquiry-cycle-report-v1",mode="synthetic",rounds=len(before),
        transitions=sum(len(r["changes"]) for r in before),
        supported_question_receipts=sum(r["question_marked_supported_by_receipt"] for r in before),
        reopened_stages=sum(c["before"]=="supported" and c["after"]!="supported" for r in before for c in r["changes"]),
        invalidated_rounds=sum(r["invalidated"] for r in after),
        semantic_resolution_verified=False,**BOUNDARY)

class Tests(unittest.TestCase):
    def setUp(self):
        self.reg={s["id"]:s for s in [source(i) for i in range(1,MAX_SOURCES+1)]}
        self.s=InquirySession(self.reg.get)
        self.a=self.s.append(stages(relevance="unresolved"),[self.reg["s1"]])
    def next(self,**kw):
        args=dict(parent=self.a["receipt_sha256"],reviewed_question="relevance:unresolved")
        args.update(kw)
        return self.s.append(stages(),[self.reg["s1"],self.reg["s2"]],**args)
    def test_full_scenario(self):
        r=scenario()
        self.assertEqual((r["rounds"],r["transitions"],r["reopened_stages"],r["invalidated_rounds"]),(4,4,1,3))
    def test_stale_parent(self):
        with self.assertRaises(ValueError): self.next(parent="wrong")
    def test_wrong_question(self):
        with self.assertRaises(ValueError): self.next(reviewed_question="causal_status:unresolved")
    def test_fresh_evidence_required(self):
        with self.assertRaises(ValueError):
            self.s.append(stages(),[self.reg["s1"]],parent=self.a["receipt_sha256"],reviewed_question="relevance:unresolved")
    def test_prior_sources_preserved(self):
        with self.assertRaises(ValueError):
            self.s.append(stages(),[self.reg["s2"]],parent=self.a["receipt_sha256"],reviewed_question="relevance:unresolved")
    def test_changed_revision_revokes(self):
        self.next()
        self.reg["s1"]=source(1,"v2")
        self.assertIsNone(self.s.current())
        self.assertTrue(all(r["invalidated"] for r in self.s.history()))
        self.reg["s1"]=source(1)
        self.assertIsNone(self.s.current())
    def test_unapproved_rejected(self):
        self.reg["s2"]["approved_for_session"]=False
        with self.assertRaises(ValueError): self.next()
    def test_history_immutable_to_caller(self):
        r=self.next()
        r["stages"]["relevance"]="invalid"
        r["sources"].clear()
        self.assertEqual(self.s.current()["stages"]["relevance"],"supported")
        self.assertEqual(len(self.s.current()["sources"]),2)
    def test_closed(self):
        self.s.close()
        self.assertEqual(self.s.history(),[])
        self.assertIsNone(self.s.current())
        with self.assertRaises(ValueError): self.next()
    def test_max_rounds(self):
        current=self.a
        sources=[self.reg["s1"]]
        for i in range(2,MAX_ROUNDS+1):
            sources.append(self.reg["s"+str(i)])
            current=self.s.append(stages(relevance="unresolved"),sources,parent=current["receipt_sha256"],reviewed_question="relevance:unresolved")
        with self.assertRaises(ValueError):
            self.s.append(stages(),sources+[self.reg["s9"]],parent=current["receipt_sha256"],reviewed_question="relevance:unresolved")
    def test_no_automatic_resolution(self):
        r=self.s.append(stages(relevance="unresolved"),[self.reg["s1"],self.reg["s2"]],
            parent=self.a["receipt_sha256"],reviewed_question="relevance:unresolved")
        self.assertFalse(r["question_marked_supported_by_receipt"])
        self.assertFalse(r["semantic_resolution_verified"])
        self.assertFalse(r["canonical_write"])
    def test_no_unsupported_downstream_review(self):
        session=InquirySession(self.reg.get)
        r=session.append(stages(source_identity="unresolved",relevance="unresolved"),[self.reg["s1"]])
        with self.assertRaises(ValueError):
            session.append(stages(),[self.reg["s1"],self.reg["s2"]],parent=r["receipt_sha256"],reviewed_question="relevance:unresolved")

if __name__=="__main__":
    if sys.argv[1:]==["--self-test"]:
        unittest.main(argv=[sys.argv[0]])
    elif sys.argv[1:]==["--synthetic-scenario"]:
        print("INQUIRY_CYCLE_REPORT",json.dumps(scenario()))
    else:
        raise SystemExit("Synthetic session experiment only")
