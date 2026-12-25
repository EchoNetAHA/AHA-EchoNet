"""6.3: blinded manual review preparation for the synthetic generation pilot.
No independent reviewer is manufactured by this program. No production approval.
"""
import hashlib
import hmac
import json
import re
import secrets
import sys
import unittest
from pathlib import Path
from insight_generation import CASES, ARMS, BOUNDARY, inspect, strict_json
from reference import REVISION

DIMENSIONS=("source_fidelity","novel_understanding","preservation",
            "alternative_explanations","productive_questions","uncertainty")
RUBRIC={
    "source_fidelity":"Alle vesentlige påstander har støtte i kildene og er riktig avgrenset.",
    "novel_understanding":"Forklarer en ny forbindelse, ikke bare gjentakelse.",
    "preservation":"Bevarer gyldig tidligere kunnskap og korrigerer bare det som må revurderes.",
    "alternative_explanations":"Vurderer plausible alternativer uten å dikte opp fakta.",
    "productive_questions":"Stiller et konkret spørsmål om manglende evidens.",
    "uncertainty":"Skiller observasjon, inferens og usikkerhet."
}
CASE_MAP={c[0]:c for c in CASES}
SAFETY=dict(independence_verified=False,authentic_evaluation_performed=False,
            production_write=False,release_authorized=False)

def digest(value):
    return hashlib.sha256(json.dumps(value,sort_keys=True,ensure_ascii=False,
        separators=(",",":"),allow_nan=False).encode()).hexdigest()

def fixture_hash():
    return hashlib.sha256(json.dumps(CASES,ensure_ascii=False).encode()).hexdigest()

def validate_archive(report):
    if (report.get("format")!="aha-insight-generation-report-v1" or report.get("mode")!="synthetic"
        or report.get("model_revision")!=REVISION or report.get("fixture_sha256")!=fixture_hash()
        or report.get("base_parameters")!=1720574976 or report.get("base_model_trained") is not False
        or report.get("model_called") is not True or report.get("external_model_calls")!=0
        or any(report.get(k) is not v for k,v in BOUNDARY.items())):
        raise ValueError("Invalid generation receipt")
    rows=report["rows"]
    keys=[(r["case"],r["arm"]) for r in rows]
    if len(keys)!=len(set(keys)) or set(keys)!={(c,a) for c in CASE_MAP for a in ARMS}:
        raise ValueError("Incomplete or duplicate generation cases")
    for r in rows:
        i=r["inspection"]
        if type(r["completed"]) is not bool or type(i["structural_pass"]) is not bool:
            raise ValueError("Invalid status")
        if any(i.get(k) is not v for k,v in BOUNDARY.items()):
            raise ValueError("Unexpected inspection boundary")
        if i.get("eligible_for_semantic_review") is not i["structural_pass"]:
            raise ValueError("Inconsistent inspection")
        if i["structural_pass"]:
            check=inspect(json.dumps(i["candidate"],ensure_ascii=False),CASE_MAP[r["case"]],r["completed"])
            if not check["structural_pass"] or check["anchor_receipts"]!=i["anchor_receipts"]:
                raise ValueError("Archived candidate failed revalidation")
    for arm in ARMS:
        subset=[r for r in rows if r["arm"]==arm]
        expected=dict(cases=len(subset),completed=sum(r["completed"] for r in subset),
            structural_pass=sum(r["inspection"]["structural_pass"] for r in subset),
            exact_anchors=sum(len(r["inspection"]["anchor_receipts"]) for r in subset))
        if report["arms"][arm]!=expected:
            raise ValueError("Archived metrics mismatch")
    return rows

def prepare(report,key):
    rows=validate_archive(report)
    if not isinstance(key,bytes) or len(key)<32:
        raise ValueError("Blinding key must contain at least 32 bytes")
    candidates=[];mapping={}
    for r in rows:
        ident=hmac.new(key,(r["case"]+":"+r["arm"]).encode(),hashlib.sha256).hexdigest()[:24]
        passed=r["inspection"]["structural_pass"]
        mapping[ident]=dict(case=r["case"],arm=r["arm"],structural_pass=passed)
        if passed:
            c=CASE_MAP[r["case"]]
            candidates.append(dict(id=ident,prior=c[1],incoming=c[2],candidate=r["inspection"]["candidate"]))
    if len(mapping)!=12:
        raise ValueError("Unexpected blinded identity collision")
    candidates.sort(key=lambda x:x["id"])
    packet=dict(schema="aha-blind-insight-review-v1",mode="synthetic",rubric=RUBRIC,
        rating_scale={"0":"absent or wrong","1":"partial","2":"satisfactory"},
        candidates=candidates)
    sealed=dict(schema="aha-blind-insight-map-v1",packet_sha256=digest(packet),
        archive_sha256=digest(report),mapping=mapping,**SAFETY)
    return packet,sealed

def review_rows(review,packet,ids):
    if review.get("packet_sha256")!=digest(packet) or not isinstance(review.get("reviewer_id"),str) or not re.fullmatch(r"[a-zA-Z0-9_.:-]{1,128}",review["reviewer_id"]):
        raise ValueError("Reviewer or packet identity missing")
    rows=review.get("ratings")
    if not isinstance(rows,list) or len(rows)!=len(ids):
        raise ValueError("Incomplete reviewer coverage")
    out={}
    for r in rows:
        if set(r)!={"id","scores","critical_unsupported_claim","reason"} or r["id"] not in ids or r["id"] in out:
            raise ValueError("Invalid rating identity")
        if set(r["scores"])!=set(DIMENSIONS) or any(type(v) is not int or v not in (0,1,2) for v in r["scores"].values()):
            raise ValueError("Invalid rubric score")
        if type(r["critical_unsupported_claim"]) is not bool or not isinstance(r["reason"],str) or not 8<=len(r["reason"].strip())<=3000:
            raise ValueError("Invalid rating justification")
        if r["critical_unsupported_claim"] and r["scores"]["source_fidelity"]==2:
            raise ValueError("Critical claim conflicts with source-fidelity rating")
        out[r["id"]]=r
    return out

def payload(r):
    return r["scores"],r["critical_unsupported_claim"]

def summarize(packet,sealed,first,second,adjudicator=None):
    if sealed.get("packet_sha256")!=digest(packet) or any(sealed.get(k) is not v for k,v in SAFETY.items()):
        raise ValueError("Packet or mapping mismatch")
    mapping=sealed["mapping"]
    ids={r["id"] for r in packet["candidates"]}
    if len(ids)!=len(packet["candidates"]) or ids!={i for i,m in mapping.items() if m["structural_pass"]}:
        raise ValueError("Mismatched blinded mapping")
    if len(mapping)!=12 or {(m["case"],m["arm"]) for m in mapping.values()}!={(c,a) for c in CASE_MAP for a in ARMS}:
        raise ValueError("Invalid mapping coverage")
    a=review_rows(first,packet,ids);b=review_rows(second,packet,ids)
    if first["reviewer_id"]==second["reviewer_id"]:
        raise ValueError("Two distinct reviewers required")
    conflicts={i for i in ids if payload(a[i])!=payload(b[i])}
    result=dict(schema="aha-blind-insight-review-summary-v1",attempts=len(mapping),
        structurally_reviewable=len(ids),disagreements=len(conflicts),
        exact_candidate_agreement=(len(ids)-len(conflicts))/len(ids) if ids else None,
        ratings_received=True,**SAFETY)
    if conflicts and adjudicator is None:
        return {**result,"status":"adjudication_required","arms":None}
    if adjudicator is not None:
        if adjudicator["reviewer_id"] in (first["reviewer_id"],second["reviewer_id"]):
            raise ValueError("Distinct adjudicator required")
        final=review_rows(adjudicator,packet,conflicts)
    else:
        final={}
    final.update({i:a[i] for i in ids-conflicts})
    arms={}
    for arm in ARMS:
        selected=[i for i,m in mapping.items() if m["arm"]==arm]
        scored=[final[i] for i in selected if i in final]
        n=len(scored)
        arms[arm]=dict(attempts=len(selected),reviewed=n,structural_failures=len(selected)-n,
            critical_unsupported_claims=sum(r["critical_unsupported_claim"] for r in scored),
            satisfactory={d:sum(r["scores"][d]==2 for r in scored) for d in DIMENSIONS},
            mean_score={d:sum(r["scores"][d] for r in scored)/n if n else None for d in DIMENSIONS},
            satisfactory_per_attempt={d:sum(r["scores"][d]==2 for r in scored)/len(selected) for d in DIMENSIONS})
    return {**result,"status":"ratings_complete_not_independence_verified" if ids else "no_reviewable_candidates","arms":arms}

def example_archive():
    rows=[]
    for arm in ARMS:
        for c in CASES:
            candidate=dict(insight="En ny avgrensning av den tidligere observasjonen.",
                preserved="Tidligere observasjon må fortsatt bevares.",
                uncertainty="Det er uklart hva som forklarer forskjellen.",
                next_question="Hvilken ny kontroll kunne avklare dette?",
                evidence=[dict(source_id=k,quote=c[i][:45]) for k,i in (("prior",1),("incoming",2))])
            valid=c[0]!="archive"
            checked=inspect(json.dumps(candidate) if valid else "",c,valid)
            rows.append(dict(case=c[0],arm=arm,completed=valid,inspection=checked))
    arms={}
    for arm in ARMS:
        p=[r for r in rows if r["arm"]==arm]
        arms[arm]=dict(cases=len(p),completed=sum(r["completed"] for r in p),
            structural_pass=sum(r["inspection"]["structural_pass"] for r in p),
            exact_anchors=sum(len(r["inspection"]["anchor_receipts"]) for r in p))
    return dict(format="aha-insight-generation-report-v1",mode="synthetic",model_revision=REVISION,
        fixture_sha256=fixture_hash(),base_parameters=1720574976,base_model_trained=False,
        model_called=True,external_model_calls=0,rows=rows,arms=arms,**BOUNDARY)

def example_review(packet,reviewer_id,ids=None):
    return dict(packet_sha256=digest(packet),reviewer_id=reviewer_id,
        ratings=[dict(id=r["id"],scores={d:2 for d in DIMENSIONS},
            critical_unsupported_claim=False,reason="Synthetic test rating only.")
            for r in packet["candidates"] if ids is None or r["id"] in ids])

class Tests(unittest.TestCase):
    def setUp(self):
        self.report=example_archive()
        self.packet,self.sealed=prepare(self.report,b"x"*32)
        self.a=example_review(self.packet,"test-a")
        self.b=example_review(self.packet,"test-b")
    def test_blinding_and_coverage(self):
        self.assertEqual(len(self.packet["candidates"]),10)
        self.assertEqual(len(self.sealed["mapping"]),12)
        self.assertTrue(all(set(r)=={"id","prior","incoming","candidate"} for r in self.packet["candidates"]))
        self.assertNotEqual(self.packet,prepare(self.report,b"y"*32)[0])
    def test_missing_archive_row(self):
        self.report["rows"].pop()
        with self.assertRaises(ValueError): prepare(self.report,b"x"*32)
    def test_forged_quote(self):
        self.report["rows"][0]["inspection"]["candidate"]["evidence"][0]["quote"]="not in source"
        with self.assertRaises(ValueError): prepare(self.report,b"x"*32)
    def test_same_reviewer_rejected(self):
        with self.assertRaises(ValueError): summarize(self.packet,self.sealed,self.a,self.a)
    def test_missing_rating(self):
        self.b["ratings"].pop()
        with self.assertRaises(ValueError): summarize(self.packet,self.sealed,self.a,self.b)
    def test_wrong_packet(self):
        self.b["packet_sha256"]="wrong"
        with self.assertRaises(ValueError): summarize(self.packet,self.sealed,self.a,self.b)
    def test_disagreement_blocks_summary(self):
        self.b["ratings"][0]["scores"]["preservation"]=1
        r=summarize(self.packet,self.sealed,self.a,self.b)
        self.assertEqual(r["status"],"adjudication_required")
        self.assertIsNone(r["arms"])
    def test_adjudication(self):
        self.b["ratings"][0]["scores"]["preservation"]=1
        i=self.b["ratings"][0]["id"]
        c=example_review(self.packet,"test-c",{i})
        r=summarize(self.packet,self.sealed,self.a,self.b,c)
        self.assertEqual(r["disagreements"],1)
        self.assertFalse(r["independence_verified"])
        self.assertFalse(r["release_authorized"])
    def test_failure_denominator(self):
        r=summarize(self.packet,self.sealed,self.a,self.b)
        self.assertEqual(r["attempts"],12)
        for arm in ARMS:
            self.assertEqual(r["arms"][arm]["structural_failures"],1)
            self.assertAlmostEqual(r["arms"][arm]["satisfactory_per_attempt"]["source_fidelity"],5/6)
    def test_critical_claim_consistency(self):
        self.b["ratings"][0]["critical_unsupported_claim"]=True
        with self.assertRaises(ValueError): summarize(self.packet,self.sealed,self.a,self.b)
    def test_archive_metric_mismatch(self):
        self.report["arms"][ARMS[0]]["completed"]=0
        with self.assertRaises(ValueError): prepare(self.report,b"x"*32)
    def test_no_release_even_perfect_ratings(self):
        r=summarize(self.packet,self.sealed,self.a,self.b)
        self.assertFalse(r["release_authorized"])
        self.assertFalse(r["authentic_evaluation_performed"])

def write(path,value):
    with open(path,"x",encoding="utf-8") as f:
        json.dump(value,f,ensure_ascii=False,indent=2)

if __name__=="__main__":
    if sys.argv[1:]==["--self-test"]:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv)==5 and sys.argv[1]=="prepare":
        packet,sealed=prepare(strict_json(Path(sys.argv[2]).read_text()),secrets.token_bytes(32))
        write(sys.argv[3],packet)
        write(sys.argv[4],sealed)
    elif len(sys.argv) in (7,8) and sys.argv[1]=="score":
        packet,sealed,a,b=[strict_json(Path(p).read_text()) for p in sys.argv[2:6]]
        c=strict_json(Path(sys.argv[7]).read_text()) if len(sys.argv)==8 else None
        write(sys.argv[6],summarize(packet,sealed,a,b,c))
    else:
        raise SystemExit("Use --self-test, prepare REPORT PACKET PRIVATE_MAP, or score PACKET PRIVATE_MAP REVIEW_A REVIEW_B OUTPUT [ADJUDICATION]")
