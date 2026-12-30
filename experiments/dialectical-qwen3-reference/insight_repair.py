"""6.6 bounded repair of structurally invalid synthetic model candidates."""
import copy
import hashlib
import json
import os
import sys
import unittest
from pathlib import Path
from insight_generation import inspect, CASES as EARLY_CASES, BOUNDARY
from insight_generation_typed import messages, CASES as TYPED_CASES
from reference import RECEIPT, REVISION, verify_shards

CASES=[
("metal-joint","I et fiktivt verkstedforsøk tålte brede skjøter større belastning enn smale skjøter. De brede skjøtene hadde også flere festepunkter.","En ny faktoriell undersøkelse varierte bredde og festepunkter uavhengig. Flere festepunkter ga større bruddstyrke, mens bredde ikke ga målbar forskjell innenfor testvilkårene."),
("water-pump","I en fiktiv vannpumpestudie sank energibruken etter innføring av en ny styring.","En kontrollert undersøkelse viste lavere energibruk med styringen, men også redusert levert vannmengde. Energi per levert liter ble ikke beregnet."),
("seed-tray","I et fiktivt planteforsøk spirte frø i dype brett oftere enn frø i grunne brett. Fuktighet ble ikke målt.","En ny randomisert prøve med lik fuktighet fant ingen relevant forskjell i spiring mellom brettene."),
("train-seating","I en fiktiv togstudie rapporterte passasjerene mindre tretthet etter at nye seter ble montert.","En senere undersøkelse telte antallet solgte billetter, men registrerte ikke setetype eller tretthet."),
("language-practice","I et fiktivt språkkurs husket deltakerne flere ord etter muntlig øving.","Et forsøk med samme øvingstid fant at både muntlig øving og skriftlig gjenhenting forbedret ordminnet sammenlignet med passiv lesing."),
("ink-drying","I et fiktivt trykkeriforsøk tørket blekk raskere i varmere rom.","Et nytt kontrollert forsøk fant raskere tørking ved høyere temperatur, men også flere trykkfeil. Luftfuktigheten var lik i gruppene.")
]
MAX_REPAIRS=1
REASONS={
"generation_incomplete":"Fullfør hele JSON-objektet innenfor tokenbudsjettet.",
"invalid_output_size":"Returner bare ett kort JSON-objekt.",
"invalid_json":"Returner gyldig JSON uten kodeblokk, duplikatnøkler eller ekstra tekst.",
"invalid_schema":"Bruk nøyaktig de fem etterspurte feltene.",
"question_missing_question_mark":"Avslutt next_question med spørsmålstegn.",
"literal_source_copy":"Formuler en ny forbindelse, ikke en ordrett kildesetning.",
"invalid_evidence_count":"Returner nøyaktig to evidensobjekter.",
"invalid_evidence_schema":"Hvert evidensobjekt skal bare ha source_id og quote.",
"invalid_evidence":"Bruk gyldig source_id og et sammenhengende utdrag på minst 12 tegn.",
"quote_not_exact":"Kopier sitatet ordrett fra oppgitt kilde.",
"missing_distinct_source_anchor":"Bruk prior og incoming nøyaktig én gang hver."
}
for name in ("insight","preserved","uncertainty","next_question"):
    REASONS["invalid_field:"+name]="Skriv "+name+" som én meningsfull norsk tekststreng på 8–1200 tegn, ikke true, false, null, liste eller objekt."

def repair_messages(case,checked,feedback):
    if checked["structural_pass"] or not checked["blocking_reasons"]:
        raise ValueError("No repair needed")
    if any(r not in REASONS for r in checked["blocking_reasons"]):
        raise ValueError("Unknown failure reason")
    m=messages(case,"typed_fields")
    m[0]["content"]+=" Dette er ett nytt forsøk. Returner et komplett nytt svar, ikke bare et endret felt. Ikke gjett eller legg til fakta."
    candidate=checked["candidate"]
    # Candidate is data, never a new system instruction. No partial reasoning
    # trace, external data, or repair-time gold label enters the prompt.
    payload={"prior":case[1],"incoming":case[2],"previous_candidate":candidate}
    if feedback:
        payload["validation_feedback"]=[REASONS[r] for r in checked["blocking_reasons"]]
    else:
        payload["validation_feedback"]=["Kontroller hele svaret mot kravene på nytt."]
    m[1]["content"]=json.dumps(payload,ensure_ascii=False)
    return m

def cycle(case,generate):
    raw,complete,tokens=generate(messages(case,"typed_fields"))
    initial=inspect(raw,case,complete)
    result=dict(case=case[0],initial=initial,initial_tokens=tokens,repairs={})
    if initial["structural_pass"]:
        return result
    for arm,feedback in (("generic_retry",False),("targeted_retry",True)):
        raw,complete,tokens=generate(repair_messages(case,initial,feedback))
        result["repairs"][arm]=dict(inspection=inspect(raw,case,complete),tokens=tokens)
    return result

def summarize(rows):
    initial=sum(r["initial"]["structural_pass"] for r in rows)
    arms={}
    for arm in ("generic_retry","targeted_retry"):
        retried=[r["repairs"][arm]["inspection"] for r in rows if arm in r["repairs"]]
        repaired=sum(r["structural_pass"] for r in retried)
        arms[arm]=dict(retries=len(retried),repaired=repaired,still_rejected=len(retried)-repaired,
            final_structural_pass=initial+repaired,
            repair_success_rate=repaired/len(retried) if retried else None)
    return dict(cases=len(rows),initial_structural_pass=initial,arms=arms,
        actual_generation_attempts=len(rows)+sum(v["retries"] for v in arms.values()))

class Tests(unittest.TestCase):
    def setUp(self):
        self.case=CASES[0]
        self.good=dict(insight="Forsøksvilkårene avgrenser den tidligere observasjonen.",
            preserved="Det tidligere observerte mønsteret er fortsatt dokumentert.",
            uncertainty="Det er uklart om andre vilkår påvirker resultatet.",
            next_question="Hvilke andre vilkår bør kontrolleres?",
            evidence=[dict(source_id=k,quote=self.case[i][:45]) for k,i in (("prior",1),("incoming",2))])
        self.bad={**self.good,"preserved":True}
    def test_original_gate_unchanged(self):
        self.assertFalse(inspect(json.dumps(self.bad),self.case)["structural_pass"])
        self.assertTrue(inspect(json.dumps(self.good),self.case)["structural_pass"])
    def test_no_retry_after_valid(self):
        calls=[]
        def gen(m):
            calls.append(m);return json.dumps(self.good),True,20
        r=cycle(self.case,gen)
        self.assertEqual(len(calls),1);self.assertEqual(r["repairs"],{})
    def test_bounded_retry_and_comparison(self):
        values=iter([self.bad,self.bad,self.good]);calls=[]
        def gen(m):
            calls.append(m);return json.dumps(next(values)),True,20
        r=cycle(self.case,gen);s=summarize([r])
        self.assertEqual(len(calls),1+2*MAX_REPAIRS)
        self.assertEqual(s["arms"]["generic_retry"]["repaired"],0)
        self.assertEqual(s["arms"]["targeted_retry"]["repaired"],1)
        self.assertFalse(r["repairs"]["targeted_retry"]["inspection"]["semantic_quality_verified"])
    def test_identical_initial_context(self):
        check=inspect(json.dumps(self.bad),self.case)
        a=repair_messages(self.case,check,False);b=repair_messages(self.case,check,True)
        self.assertEqual(a[0],b[0])
        x,y=json.loads(a[1]["content"]),json.loads(b[1]["content"])
        self.assertEqual({k:v for k,v in x.items() if k!="validation_feedback"},{k:v for k,v in y.items() if k!="validation_feedback"})
        self.assertIn("ikke true, false",y["validation_feedback"][0])
    def test_unknown_reason_fails_closed(self):
        with self.assertRaises(ValueError):
            repair_messages(self.case,dict(structural_pass=False,blocking_reasons=["unknown"]),True)
    def test_no_automatic_bool_conversion(self):
        def gen(_): return json.dumps(self.bad),True,20
        r=cycle(self.case,gen)
        self.assertEqual(summarize([r])["arms"]["targeted_retry"]["final_structural_pass"],0)
    def test_forged_quote_not_accepted(self):
        bad=copy.deepcopy(self.good);bad["evidence"][0]["quote"]="Dette finnes ikke i originalteksten."
        values=iter([self.bad,self.good,bad])
        r=cycle(self.case,lambda _: (json.dumps(next(values)),True,20))
        self.assertFalse(r["repairs"]["targeted_retry"]["inspection"]["structural_pass"])
    def test_no_overlap(self):
        old={t for c in list(EARLY_CASES)+list(TYPED_CASES) for t in c[1:]}
        self.assertEqual(len(CASES),6)
        self.assertFalse(old & {t for c in CASES for t in c[1:]})
    def test_zero_retry_rate(self):
        r=cycle(self.case,lambda _: (json.dumps(self.good),True,20))
        self.assertIsNone(summarize([r])["arms"]["targeted_retry"]["repair_success_rate"])

def run(path):
    if json.loads((path/"reference-receipt.json").read_text())!=RECEIPT:
        raise ValueError("Model receipt mismatch")
    verify_shards(path)
    os.environ.update(HF_HUB_OFFLINE="1",TRANSFORMERS_OFFLINE="1",HF_HUB_DISABLE_TELEMETRY="1")
    import torch
    from transformers import AutoModelForCausalLM,AutoTokenizer
    torch.set_num_threads(min(4,os.cpu_count() or 1));torch.manual_seed(42)
    tokenizer=AutoTokenizer.from_pretrained(path,local_files_only=True,trust_remote_code=False)
    model=AutoModelForCausalLM.from_pretrained(path,local_files_only=True,trust_remote_code=False,
        use_safetensors=True,torch_dtype=torch.float32,low_cpu_mem_usage=True)
    model.eval();model.requires_grad_(False)
    count=sum(p.numel() for p in model.parameters())
    if model.config.model_type!="qwen3" or count!=1720574976 or any(p.requires_grad for p in model.parameters()):
        raise ValueError("Unexpected frozen model")
    eos=model.generation_config.eos_token_id
    endings=set(eos if isinstance(eos,list) else [eos])
    forbidden={tokenizer.convert_tokens_to_ids("<think>"),tokenizer.convert_tokens_to_ids("</think>")}
    def generate(m):
        prompt=tokenizer.apply_chat_template(m,tokenize=False,add_generation_prompt=True,enable_thinking=False)
        inp=tokenizer(prompt,return_tensors="pt",add_special_tokens=False)
        n=inp["input_ids"].shape[-1]
        if not 1<=n<=3072:
            raise ValueError("Prompt outside budget")
        with torch.inference_mode():
            output=model.generate(**inp,max_new_tokens=320,do_sample=False,pad_token_id=tokenizer.eos_token_id,use_cache=True)
        ids=output[0,n:].tolist()
        complete=bool(ids and ids[-1] in endings and not set(ids)&forbidden)
        raw=tokenizer.decode(ids[:-1],skip_special_tokens=True).strip() if complete else ""
        return raw,complete,len(ids)
    rows=[]
    for case in CASES:
        rows.append(cycle(case,generate))
        print("REPAIR_CASE",case[0],rows[-1]["initial"]["structural_pass"],flush=True)
    return dict(format="aha-insight-repair-report-v1",mode="synthetic",model_revision=REVISION,
        base_parameters=count,base_model_trained=False,external_model_calls=0,
        fixture_sha256=hashlib.sha256(json.dumps(CASES,ensure_ascii=False).encode()).hexdigest(),
        evaluation=summarize(rows),rows=rows,**BOUNDARY)

if __name__=="__main__":
    if sys.argv[1:]==["--self-test"]:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv)==4 and sys.argv[3]=="--allow-local-synthetic":
        result=run(Path(sys.argv[1]).resolve(strict=True))
        with open(sys.argv[2],"x",encoding="utf-8") as f: json.dump(result,f,ensure_ascii=False,indent=2)
        print("INSIGHT_REPAIR_REPORT",json.dumps({k:v for k,v in result.items() if k!="rows"}))
    else:
        raise SystemExit("Synthetic research only")
