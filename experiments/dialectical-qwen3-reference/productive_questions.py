"""Evidence-directed questions: deterministic, research-only, no model or writes."""
import itertools
import json
import sys
import unittest
from pathlib import Path
from self_critique import REQUIRED_STAGES, ALLOWED_STATUS, review_gate

RULES={
 "source_identity":("source_provenance","Hvilken originalkilde, versjon og presis tekstpassasje kan dokumentere påstanden?","Hvilke kildeversjoner er i konflikt, og hvilken kan dokumenteres?",("source_id","version","exact_locator","approval_receipt")),
 "relevance":("relevance_test","Hvilken del av kilden belyser problemstillingen, og hva ligger utenfor dens rekkevidde?","Hvilke kildepassasjer taler for og imot relevansen til samme påstand?",("claim_id","source_locator","relevance_explanation","scope_limit")),
 "causal_status":("causal_discrimination","Hvilken undersøkelse kan skille årsak fra samvariasjon eller en alternativ forklaring?","Hvilken kontrollert sammenligning kan avklare motstridende årsaksevidens?",("causal_claim","comparison_design","outcome_measure","confounders")),
 "hypothesis_support":("hypothesis_discrimination","Hvilken observasjon ville skille forklaringene, eller vise at begge kan bidra?","Hvilken observasjon kan avklare motstriden uten å forutsette at én forklaring er riktig?",("hypothesis_ids","discriminating_observation","alternative_predictions","source_locator")),
 "synthesis_components":("component_verification","Hvilket synteseledd mangler støtte, og hvilken kilde kan avklare det?","Hvilke synteseledd motsies av evidensen, og hvilke tidligere ledd kan bevares?",("component_ids","per_component_evidence","counterevidence","scope_limit"))
}
BOUNDARY=dict(authoritative=False,canonical_write=False,production_write=False,review_required=True,source_accessed=False)

def question_plan(stages):
    gate=review_gate(stages)
    if (not isinstance(stages,dict) or set(stages)!=set(REQUIRED_STAGES) or
        any(not isinstance(v,str) or v not in ALLOWED_STATUS for v in stages.values())):
        return dict(status="invalid_receipt",questions=[],blocking_reasons=gate["blocking_reasons"],**BOUNDARY)
    questions=[]
    for stage in REQUIRED_STAGES:
        status=stages[stage]
        if status=="supported" or (status=="not_applicable" and stage=="hypothesis_support"):
            continue
        kind,missing,conflict,fields=RULES[stage]
        questions.append(dict(question_id=stage+":"+status,stage=stage,kind=kind,
            trigger=status,question=conflict if status=="contradicted" else missing,
            evidence_requested=list(fields),requires_new_review=True,
            ready_for_review=stage=="source_identity" or stages["source_identity"]=="supported"))
    if not questions and gate["status"]!="review_candidate":
        raise ValueError("Inconsistent review receipt")
    return dict(status="questions_pending" if questions else "review_candidate",
        questions=questions,blocking_reasons=gate["blocking_reasons"],**BOUNDARY)

def exhaustive_check():
    total=clear=blocked=questions=0
    by_stage={k:0 for k in REQUIRED_STAGES}
    for values in itertools.product(sorted(ALLOWED_STATUS),repeat=len(REQUIRED_STAGES)):
        s=dict(zip(REQUIRED_STAGES,values))
        p=question_plan(s);gate=review_gate(s)
        total+=1
        assert not p["canonical_write"] and not p["production_write"] and not p["authoritative"]
        assert p["status"]==("review_candidate" if gate["status"]=="review_candidate" else "questions_pending")
        expected=[k for k in REQUIRED_STAGES if s[k]!="supported" and not(k=="hypothesis_support" and s[k]=="not_applicable")]
        assert [q["stage"] for q in p["questions"]]==expected
        assert all(q["ready_for_review"]==(q["stage"]=="source_identity" or s["source_identity"]=="supported") for q in p["questions"])
        if p["questions"]: blocked+=1
        else: clear+=1
        for q in p["questions"]:
            assert q["evidence_requested"] and q["requires_new_review"]
            questions+=1;by_stage[q["stage"]]+=1
    return dict(status_combinations=total,review_candidates=clear,blocked_combinations=blocked,
        question_instances=questions,questions_by_stage=by_stage,
        semantic_quality_verified=False,independent_quality_verified=False,canonical_write=False)

def audit_archived(report):
    if (report.get("format")!="aha-self-critique-report-v1" or report.get("mode")!="synthetic" or
        report.get("posthoc") is not True or report.get("confidence_calibrated") is not False or
        report.get("production_write") is not False or report.get("independent_quality_verified") is not False):
        raise ValueError("Unexpected archive")
    expected={"competing_order_agreement":(32,"hypothesis_support"),
              "causality":(48,"causal_status"),"relevance":(16,"relevance")}
    out={}
    plan=question_plan({k:"unresolved" for k in REQUIRED_STAGES})
    for method,(n,stage) in expected.items():
        out[method]={}
        q=next(q for q in plan["questions"] if q["stage"]==stage)
        for t in ("0.0","2.0"):
            row=report["methods"][method][t]
            if row["total"]!=n or row["accepted"]+row["abstained"]!=n or row["correct"]+row["incorrect"]!=row["accepted"]:
                raise ValueError("Invalid archived counts")
            out[method][t]=dict(cases=n,abstained=row["abstained"],question_opportunities=row["abstained"],
                question_kind=q["kind"],template=q["question"],ready_for_review=False)
    return dict(format="aha-productive-questions-report-v1",mode="synthetic",fixed_threshold_diagnostic=out,
        exhaustive=exhaustive_check(),actual_question_answers_verified=False,
        independent_quality_verified=False,model_called=False,production_write=False)

class Tests(unittest.TestCase):
    def good(self): return {k:"supported" for k in REQUIRED_STAGES}
    def test_all_supported(self):
        p=question_plan(self.good())
        self.assertEqual(p["questions"],[])
        self.assertEqual(p["status"],"review_candidate")
        self.assertFalse(p["canonical_write"])
    def test_distinct_questions(self):
        kinds=[]
        for k in REQUIRED_STAGES:
            p=question_plan({**self.good(),k:"unresolved"})
            self.assertEqual(len(p["questions"]),1)
            kinds.append(p["questions"][0]["kind"])
        self.assertEqual(len(set(kinds)),5)
    def test_conflicting(self):
        for k in REQUIRED_STAGES:
            a=question_plan({**self.good(),k:"unresolved"})["questions"][0]
            b=question_plan({**self.good(),k:"contradicted"})["questions"][0]
            self.assertNotEqual(a["question"],b["question"])
    def test_source_blocks_downstream(self):
        p=question_plan({k:"unresolved" for k in REQUIRED_STAGES})
        self.assertEqual([q["ready_for_review"] for q in p["questions"]],[True,False,False,False,False])
    def test_optional(self):
        self.assertEqual(question_plan({**self.good(),"hypothesis_support":"not_applicable"})["questions"],[])
        self.assertEqual(len(question_plan({**self.good(),"causal_status":"not_applicable"})["questions"]),1)
    def test_malformed(self):
        for x in (None,{},[],{**self.good(),"relevance":"unknown"},{**self.good(),"relevance":[]}):
            p=question_plan(x)
            self.assertEqual(p["status"],"invalid_receipt")
            self.assertEqual(p["questions"],[])
    def test_exhaustive(self):
        r=exhaustive_check()
        self.assertEqual((r["status_combinations"],r["review_candidates"],r["blocked_combinations"]),(3125,2,3123))
        self.assertEqual(r["question_instances"],11875)
    def test_no_mutation(self):
        s={k:"unresolved" for k in REQUIRED_STAGES}
        p=question_plan(s)
        p["questions"][0]["evidence_requested"].append("extra")
        self.assertNotIn("extra",question_plan(s)["questions"][0]["evidence_requested"])

if __name__=="__main__":
    if sys.argv[1:]==["--self-test"]:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv)==4 and sys.argv[3]=="--posthoc-synthetic-only":
        result=audit_archived(json.loads(Path(sys.argv[1]).read_text()))
        with open(sys.argv[2],"x",encoding="utf-8") as f:
            json.dump(result,f,indent=2,ensure_ascii=False)
        print("PRODUCTIVE_QUESTIONS_REPORT",json.dumps(result,ensure_ascii=False))
    else:
        raise SystemExit("Use productive_questions.py ARCHIVED_REPORT OUTPUT --posthoc-synthetic-only")
