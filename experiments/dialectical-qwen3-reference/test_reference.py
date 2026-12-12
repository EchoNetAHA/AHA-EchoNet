import json
import unittest
from reference import benchmark_input, split_tokens, CORPUS, LIMITS

class ReferenceTests(unittest.TestCase):
    def request(self):
        c=json.loads(CORPUS.read_text())["cases"][0]
        return {"store":False,"input":[{"role":"system","content":"Review"},
            {"role":"user","content":json.dumps({"previous_statement":c["prior"],"new_source":c["incoming"]})}],
            "text":{"format":{"schema":{"additionalProperties":False,"required":list(range(9))}}}}
    def test_exact_synthetic_pair_only(self):
        req=self.request()
        self.assertEqual(len(benchmark_input(json.dumps(req))),2)
        data=json.loads(req["input"][1]["content"]);data["new_source"]+=" Endret."
        req["input"][1]["content"]=json.dumps(data)
        with self.assertRaises(ValueError):benchmark_input(json.dumps(req))
    def test_storage_opt_out(self):
        req=self.request();req["store"]=True
        with self.assertRaises(ValueError):benchmark_input(json.dumps(req))
    def test_thinking_boundary_preserves_final_answer(self):
        self.assertEqual(split_tokens([1,2,9,3,4,0],"thinking",9,{0}),("completed",[3,4],2))
    def test_missing_or_repeated_boundary_fails(self):
        for ids in ([1,2,0],[1,9,2,9,3,0],[1,9,0],[1,9,2]):
            self.assertEqual(split_tokens(ids,"thinking",9,{0})[0],"incomplete")
    def test_nonthinking_no_delimiter_repair(self):
        self.assertEqual(split_tokens([1,2,0],"nonthinking",9,{0}),("completed",[1,2],0))
        self.assertEqual(split_tokens([1,9,2,0],"nonthinking",9,{0})[0],"incomplete")
        self.assertEqual(split_tokens([1,2],"nonthinking",9,{0})[0],"incomplete")
    def test_bounded_comparison(self):
        self.assertEqual(4*sum(LIMITS.values()),9216)
    def test_fixed_sequence_source_and_bounded_hypothesis(self):
        req=self.request()
        seq=json.loads(CORPUS.with_name("aha-dialectical-sequence-v1.json").read_text())
        req["input"][1]["content"]=json.dumps({"previous_statement":"A provisional hypothesis.","new_source":seq["steps"][0]["incoming"]})
        self.assertEqual(len(benchmark_input(json.dumps(req),True)),2)
        with self.assertRaises(ValueError):benchmark_input(json.dumps(req))
        req["input"][1]["content"]=json.dumps({"previous_statement":"x"*1501,"new_source":seq["steps"][0]["incoming"]})
        with self.assertRaises(ValueError):benchmark_input(json.dumps(req),True)
    def test_stage_schemas_require_explicit_fixed_sequence(self):
        req=self.request()
        seq=json.loads(CORPUS.with_name("aha-dialectical-sequence-v1.json").read_text())
        req["input"][1]["content"]=json.dumps({"previous_statement":seq["prior"],"new_source":seq["steps"][0]["incoming"]})
        for stage,keys in [("decision",["relation","reason","uncertainty"]),("contribution",["incoming_quote","contribution","preserved","changed","alternative","open_question"])]:
            req["text"]["format"]={"name":"aha_sequence_"+stage+"_v1","schema":{"additionalProperties":False,"required":keys,"properties":{k:{"type":"string"} for k in keys}}}
            self.assertEqual(len(benchmark_input(json.dumps(req),True,stage)),2)
            with self.assertRaises(ValueError):benchmark_input(json.dumps(req),True)
            with self.assertRaises(ValueError):benchmark_input(json.dumps(req),True,"unknown")
            req["text"]["format"]["schema"]["required"]=keys+["extra"]
            with self.assertRaises(ValueError):benchmark_input(json.dumps(req),True,stage)
if __name__=="__main__":unittest.main()
