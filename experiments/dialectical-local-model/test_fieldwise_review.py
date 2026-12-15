import json
import unittest
from fieldwise_review import fieldwise, PLAN, parse_value
DATA={"previous_statement":"Rammer kan begrense kreativitet.","new_source":"I en fiktiv prøve var lydvalgene frie. Gruppene hadde ulik erfaring."}
ANSWERS=["new_condition","Handlingsrommet kan variere.","Ingen årsak er dokumentert.",
 "I en fiktiv prøve var lydvalgene frie.","Rammer kan begrense valg.","Frihet kan finnes på andre områder.",
 "Erfaring kan forklare forskjellen.","Rammer og kreativitet kan avhenge av hvor valgfriheten ligger.","Hva skjer ved lik erfaring?"]
def fake(answers):
    calls=[]
    def generate(messages,limit):
        calls.append((messages,limit))
        return {"status":"completed","output_text":answers[len(calls)-1]}
    return calls,generate
class FieldwiseTests(unittest.TestCase):
    def test_nine_fields_budget_and_provenance(self):
        calls,g=fake(ANSWERS)
        r=fieldwise(DATA,g)
        self.assertEqual(r["protocol_status"],"draft_supplied")
        self.assertEqual(len(calls),9)
        self.assertEqual(sum(c[1] for c in calls),736)
        self.assertEqual(json.loads(r["output_text"]),dict(zip((p[0] for p in PLAN),ANSWERS)))
        last=json.loads(calls[-1][0][1]["content"])
        self.assertEqual(last["texts"],DATA)
        self.assertEqual(last["previous_model_fields"]["contribution"],ANSWERS[-2])
        self.assertNotIn("expected",last)
    def test_abstention(self):
        calls,g=fake(["duplicate","Bare gjentakelse.","Ingen nye data."])
        r=fieldwise(DATA,g)
        self.assertEqual(len(calls),3)
        self.assertEqual(r["protocol_status"],"explicit_abstention")
        self.assertIsNone(json.loads(r["output_text"])["contribution"])
    def test_bad_quote_stops(self):
        for quote in ["Oppdiktet sitat.","I"]:
            calls,g=fake(ANSWERS[:3]+[quote])
            r=fieldwise(DATA,g)
            self.assertEqual(len(calls),4)
            self.assertEqual(r["protocol_status"],"incoming_quote_rejected")
            self.assertEqual(r["output_text"],"")
    def test_incomplete_no_retry(self):
        calls=[]
        def g(messages,limit):
            calls.append(limit)
            return {"status":"incomplete","output_text":"new_condition"}
        self.assertEqual(fieldwise(DATA,g)["status"],"incomplete")
        self.assertEqual(calls,[32])
    def test_no_rescue_parser_or_label_leak(self):
        for value in ["relation: new_condition","new_condition\nduplicate","NONE","**new_condition**"]:
            with self.assertRaises(ValueError):
                parse_value("relation",value,DATA)
        with self.assertRaises(ValueError):
            parse_value("incoming_quote","abcdefghijkl", {**DATA,"new_source":"abcdefghijkl abcdefghijkl"})
        with self.assertRaises(ValueError):
            fieldwise({**DATA,"expected":"contribution"},lambda *_:None)
    def test_shared_validator(self):
        for i,value in [(7,DATA["previous_statement"]),(7,ANSWERS[4]),(8,"Dette er en konklusjon.")]:
            answers=ANSWERS[:]
            answers[i]=value
            calls,g=fake(answers)
            result=fieldwise(DATA,g)
            self.assertEqual(len(calls),9)
            self.assertEqual(result["protocol_status"],"draft_rejected")
            self.assertEqual(result["output_text"],"")
if __name__=="__main__":
    unittest.main()
