"""5.27: selective abstention and fail-closed experimental review.
Fixed post-hoc thresholds on existing synthetic artifacts; no training, calibrated
probabilities, primary-source verification, insight generation or production writes.
"""
import json
import math
import sys
import unittest
from pathlib import Path

THRESHOLDS=(0.,.25,1.,2.)
SWAP=(1,0,2,3)
REVISION="70d244cc86ccca08cf5af4e1e306ecf908b1ad5e"

def choice(scores,threshold):
    if len(scores)<2 or not all(type(v) in (int,float) and math.isfinite(v) for v in scores):
        raise ValueError("Invalid score vector")
    if threshold not in THRESHOLDS:
        raise ValueError("Unregistered threshold")
    order=sorted(range(len(scores)),key=lambda i:scores[i],reverse=True)
    margin=scores[order[0]]-scores[order[1]]
    if not math.isfinite(margin):
        raise ValueError("Nonfinite margin")
    return order[0] if margin>0 and margin>=threshold else None

def measure(labels,predictions):
    if not labels or len(labels)!=len(predictions):
        raise ValueError("Invalid evaluation size")
    if any(type(y) is not int or y<0 for y in labels):
        raise ValueError("Invalid label")
    accepted=sum(p is not None for p in predictions)
    correct=sum(p==y for y,p in zip(labels,predictions))
    incorrect=accepted-correct
    return dict(total=len(labels),accepted=accepted,abstained=len(labels)-accepted,
                correct=correct,incorrect=incorrect,coverage=accepted/len(labels),
                selective_accuracy=correct/accepted if accepted else None,
                selective_error=incorrect/accepted if accepted else None,
                unconditional_correct=correct/len(labels))

def paired_predictions(rows,t):
    table={(r["group"],r["case"],r["orientation"]):r for r in rows}
    if len(table)!=len(rows) or len(rows)%2:
        raise ValueError("Duplicate or unpaired case")
    out=[]
    for r in rows:
        if r["orientation"] not in (0,1) or r["label"] not in range(4):
            raise ValueError("Invalid orientation or label")
        other=table[(r["group"],r["case"],1-r["orientation"])]
        if other["label"]!=SWAP[r["label"]] or len(r["scores"])!=4:
            raise ValueError("Invalid swap receipt")
        a,b=choice(r["scores"],t),choice(other["scores"],t)
        out.append(a if a is not None and b==SWAP[a] else None)
    return out

def validate_report(report,fmt):
    if report.get("format")!=fmt or report.get("mode")!="synthetic" or report.get("model_revision")!=REVISION:
        raise ValueError("Unexpected report identity")
    for k in ("base_model_trained","checkpoint_exported","production_write","independent_quality_verified"):
        if report.get(k) is not False:
            raise ValueError("Unexpected report boundary")
    if report.get("external_model_calls")!=0:
        raise ValueError("External model call")

def validate_rows(rows,expected,multi):
    if len(rows)!=expected:
        raise ValueError("Unexpected evaluation size")
    for r in rows:
        if multi:
            p=choice(r["scores"],0.)
        else:
            p=choice([0.,r["score"]],0.)
        if p!=r["prediction"] or (p==r["label"])!=r["correct"]:
            raise ValueError("Inconsistent stored predictions")

def evaluate_artifacts(competing,causal,ranking):
    validate_report(competing,"aha-competing-explanations-report-v1")
    validate_report(causal,"aha-evidence-causality-report-v1")
    validate_report(ranking,"aha-evidence-ranking-report-v1")
    c=competing["arms"]["joint"]["test"]["rows"]
    a=causal["arms"]["pair"]["test"]["rows"]
    r=ranking["arms"]["original"]["fresh_test"]["rows"]
    for rows,n,multi,correct in ((c,32,True,18),(a,48,True,29),(r,16,False,10)):
        validate_rows(rows,n,multi)
        if sum(x["correct"] for x in rows)!=correct:
            raise ValueError("Baseline count mismatch")
    methods={}
    for name,rows,multi,paired in (
            ("competing_raw",c,True,False),("competing_order_agreement",c,True,True),
            ("causality",a,True,False),("relevance",r,False,False)):
        labels=[x["label"] for x in rows]
        methods[name]={}
        for t in THRESHOLDS:
            predictions=paired_predictions(rows,t) if paired else [choice(x["scores"] if multi else [0.,x["score"]],t) for x in rows]
            methods[name][str(t)]=measure(labels,predictions)
    return dict(format="aha-self-critique-report-v1",mode="synthetic",
        model_revision=REVISION,posthoc=True,threshold_selection_performed=False,
        independent_quality_verified=False,confidence_calibrated=False,
        real_world_release_allowed=False,production_write=False,methods=methods)

REQUIRED_STAGES=("source_identity","relevance","causal_status","hypothesis_support","synthesis_components")
ALLOWED_STATUS={"supported","unresolved","contradicted","invalid","not_applicable"}

def review_gate(stages):
    # This is an experimental receipt combiner, not a validator of semantic truth.
    # It never grants write permission, and a missing stage cannot become support.
    reasons=[]
    if not isinstance(stages,dict) or set(stages)!=set(REQUIRED_STAGES):
        reasons.append("missing_or_unexpected_stage")
    stages=stages if isinstance(stages,dict) else {}
    for name in REQUIRED_STAGES:
        status=stages.get(name)
        if not isinstance(status,str) or status not in ALLOWED_STATUS:
            reasons.append(name+":invalid")
        elif status=="not_applicable" and name!="hypothesis_support":
            reasons.append(name+":required")
        elif status not in ("supported","not_applicable"):
            reasons.append(name+":"+status)
    return dict(status="review_candidate" if not reasons else "needs_evidence",
                blocking_reasons=reasons,authoritative=False,independent_review_required=True,
                synthesis_allowed=False,canonical_write=False,production_write=False)

class Tests(unittest.TestCase):
    def test_threshold_and_ties(self):
        self.assertEqual(choice([2.,1.],1.),0)
        self.assertIsNone(choice([2.,1.],2.))
        self.assertIsNone(choice([1.,1.],0.))
        with self.assertRaises(ValueError): choice([float("nan"),1.],0.)
    def test_no_accepted_has_no_accuracy(self):
        r=measure([0,1],[None,None])
        self.assertEqual(r["coverage"],0.)
        self.assertIsNone(r["selective_accuracy"])
    def test_abstention_is_not_correct(self):
        r=measure([0,1,1],[0,None,0])
        self.assertEqual((r["accepted"],r["correct"],r["incorrect"],r["abstained"]),(2,1,1,1))
    def test_order_veto(self):
        rows=[dict(group="g",case=0,orientation=0,label=0,scores=[3,0,0,0]),
              dict(group="g",case=0,orientation=1,label=1,scores=[3,0,0,0])]
        self.assertEqual(paired_predictions(rows,0.),[None,None])
        rows[1]["scores"]=[0,3,0,0]
        self.assertEqual(paired_predictions(rows,0.),[0,1])
    def test_stage_veto(self):
        ok={k:"supported" for k in REQUIRED_STAGES}
        r=review_gate(ok)
        self.assertEqual(r["status"],"review_candidate")
        self.assertFalse(r["synthesis_allowed"])
        for k in REQUIRED_STAGES:
            for s in ("unresolved","invalid","contradicted"):
                self.assertEqual(review_gate({**ok,k:s})["status"],"needs_evidence")
            self.assertEqual(review_gate({a:b for a,b in ok.items() if a!=k})["status"],"needs_evidence")
    def test_invalid_stage_and_no_writes(self):
        for v in (None,[],{},{"source_identity":[]},{"unexpected":"supported"}):
            r=review_gate(v)
            self.assertFalse(r["canonical_write"])
            self.assertFalse(r["production_write"])
            self.assertEqual(r["status"],"needs_evidence")

if __name__=="__main__":
    if sys.argv[1:]==["--self-test"]:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv)==6 and sys.argv[5]=="--posthoc-synthetic-only":
        reports=[json.loads(Path(p).read_text()) for p in sys.argv[1:4]]
        r=evaluate_artifacts(*reports)
        with open(sys.argv[4],"x",encoding="utf-8") as f: json.dump(r,f,indent=2)
        print("SELF_CRITIQUE_REPORT",json.dumps(r))
    else: raise SystemExit("Use self_critique.py COMPETING CAUSAL RANKING OUTPUT --posthoc-synthetic-only")
