import json
import unittest
from staged_review import staged, decision_messages, draft_messages, parse_lines, DECISION_KEYS

DATA={"previous_statement":"Tidligere påstand om X.","new_source":"I en fiktiv test er X forskjellig."}
DECISION="relation: new_condition\nreason: En mulig forskjell.\nuncertainty: Årsaken er ikke målt."
DRAFT="incoming_quote: I en fiktiv test er X forskjellig.\ncontribution: Virkningen kan variere.\npreserved: X kan være relevant.\nchanged: Virkningen er ikke universell.\nalternative: Gruppene kan være ulike.\nopen_question: Hva skiller gruppene?"

def fake(*texts):
    calls=[]
    def generate(messages,limit):
        calls.append((messages,limit))
        return {"status":"completed","output_text":texts[len(calls)-1]}
    return calls,generate

class StagedReviewTests(unittest.TestCase):
    def test_complete_two_stage_protocol(self):
        calls,generate=fake(DECISION,DRAFT)
        result=staged(DATA,generate)
        self.assertEqual(result["protocol_status"],"draft_supplied")
        self.assertEqual(len(calls),2)
        self.assertEqual([x[1] for x in calls],[192,576])
        decision=json.loads(result["output_text"])
        self.assertEqual(decision["incoming_quote"],DATA["new_source"])
        self.assertEqual(decision["open_question"],"Hva skiller gruppene?")
        self.assertEqual(decision["reason"],"En mulig forskjell.")
        self.assertEqual(json.loads(calls[0][0][1]["content"]),DATA)
        self.assertEqual(json.loads(calls[1][0][1]["content"])["previous_model_decision"]["relation"],"new_condition")
    def test_explicit_abstention_never_generates_draft(self):
        calls,generate=fake("relation: insufficient_evidence\nreason: Ingen ny måling.\nuncertainty: Virkningen er ukjent.")
        result=staged(DATA,generate)
        self.assertEqual(len(calls),1)
        d=json.loads(result["output_text"])
        self.assertIsNone(d["contribution"])
        self.assertIsNone(d["incoming_quote"])
        self.assertEqual(d["reason"],"Ingen ny måling.")
    def test_missing_or_repeated_fields_are_not_repaired(self):
        for malformed in [DECISION+"\nreason: another", DECISION.replace("reason: En mulig forskjell.","reason: null"),
                          DECISION.replace("relation: new_condition","relation: unknown")]:
            calls,generate=fake(malformed)
            result=staged(DATA,generate)
            self.assertEqual(len(calls),1)
            self.assertEqual(result["output_text"],"")
        calls,generate=fake(DECISION,DRAFT.replace("changed: Virkningen er ikke universell.","changed: None"))
        result=staged(DATA,generate)
        self.assertEqual(len(calls),2)
        self.assertEqual(result["protocol_status"],"draft_rejected")
        self.assertEqual(result["output_text"],"")
    def test_truncated_first_stage_no_retry(self):
        calls=[]
        def generate(messages,limit):
            calls.append(limit)
            return {"status":"incomplete","output_text":DECISION}
        result=staged(DATA,generate)
        self.assertEqual(calls,[192])
        self.assertEqual(result["status"],"incomplete")
    def test_no_expected_label_or_extra_source_data(self):
        with self.assertRaises(ValueError):
            decision_messages({**DATA,"expected":"contribution"})
        with self.assertRaises(ValueError):
            parse_lines(DECISION.replace("reason:","uncertainty:"),DECISION_KEYS)
    def test_rejects_fabricated_or_ambiguous_anchor(self):
        for data, draft in [
            (DATA, DRAFT.replace(DATA["new_source"], "Et oppdiktet sitat.")),
            ({**DATA, "new_source": DATA["new_source"] * 2}, DRAFT),
        ]:
            calls, generate = fake(DECISION, draft)
            result = staged(data, generate)
            self.assertEqual(result["protocol_status"], "draft_rejected")
            self.assertEqual(result["output_text"], "")
            self.assertEqual(len(calls), 2)

    def test_rejects_exact_copy_and_duplicate_fields(self):
        for draft in [
            DRAFT.replace("Virkningen kan variere.", DATA["previous_statement"]),
            DRAFT.replace("Virkningen kan variere.", DATA["new_source"]),
            DRAFT.replace("X kan være relevant.", "VIRKNINGEN KAN VARIERE!"),
            DRAFT.replace("Hva skiller gruppene?", "Gruppene er ulike."),
        ]:
            calls, generate = fake(DECISION, draft)
            result = staged(DATA, generate)
            self.assertEqual(result["protocol_status"], "draft_rejected")
            self.assertEqual(result["output_text"], "")
            self.assertEqual(len(calls), 2)

if __name__=="__main__":
    unittest.main()
