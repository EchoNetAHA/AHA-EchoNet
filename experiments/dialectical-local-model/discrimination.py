"""Counterbalanced contribution discrimination probe; not a production gate.

Runs only on the fixed synthetic development benchmark. Free generation and
conditional A/B logits are reported separately. A forced binary choice cannot
count as a generated review. No API or user data.
"""
import hashlib
import json
import os
import pathlib
import sys
import time

from model_spec import verify_receipt
ROOT = pathlib.Path(__file__).resolve().parents[2]
CORPUS = ROOT / "server/fixtures/aha-dialectical-quality-v1.json"
OPTIONS = {
    "contribution": "Teksten tilfører en mulig ny betingelse, mekanisme, avgrensning eller et moteksempel.",
    "suppress": "Teksten gjentar påstanden eller gir ingen vesentlig ny opplysning om den."
}

def load_cases():
    raw = CORPUS.read_bytes()
    data = json.loads(raw)
    cases = data["cases"]
    if data["mode"] != "synthetic" or len(cases) != 12 or len({c["id"] for c in cases}) != 12:
        raise ValueError("Unexpected synthetic benchmark")
    if sum(c["expected"] == "contribution" for c in cases) != 6:
        raise ValueError("Unbalanced benchmark")
    if any("fiktiv" not in c["incoming"] or c["expected"] not in OPTIONS for c in cases):
        raise ValueError("Unexpected source")
    return cases, hashlib.sha256(raw).hexdigest()

def prompt(c, swap):
    mapping = {"A": "suppress", "B": "contribution"} if swap else {"A": "contribution", "B": "suppress"}
    messages = [
        {"role": "system", "content": "Du vurderer fiktive tekster. Velg A eller B. Svar bare med én bokstav. Tematisk likhet alene er ikke en ny innsikt. Ikke anta at en årsak er bevist."},
        {"role": "user", "content": (
            "Tidligere påstand: " + c["prior"] + "\nNy tekst: " + c["incoming"] +
            "\nA: " + OPTIONS[mapping["A"]] + "\nB: " + OPTIONS[mapping["B"]] + "\nSvar:")}
    ]
    return messages, mapping

def summarize(rows):
    summary = {}
    for field in ("free_choice", "forced_choice"):
        valid = [r for r in rows if r[field] in OPTIONS]
        correct = [r for r in valid if r[field] == r["expected"]]
        by_case = {}
        for r in rows:
            by_case.setdefault(r["id"], []).append(r)
        both = sum(len(group) == 2 and all(r[field] == r["expected"] for r in group)
                   for group in by_case.values())
        consistent = sum(len(group) == 2 and group[0][field] in OPTIONS and group[0][field] == group[1][field]
                         for group in by_case.values())
        summary[field] = {
            "valid": len(valid), "correct": len(correct), "total": len(rows),
            "both_label_orders_correct": both, "both_label_orders_consistent": consistent,
            "true_positive": sum(r["expected"] == "contribution" and r[field] == "contribution" for r in rows),
            "true_negative": sum(r["expected"] == "suppress" and r[field] == "suppress" for r in rows),
            "false_positive": sum(r["expected"] == "suppress" and r[field] == "contribution" for r in rows),
            "false_negative": sum(r["expected"] == "contribution" and r[field] == "suppress" for r in rows),
            "invalid": len(rows) - len(valid)
        }
    return summary

def main():
    if len(sys.argv) != 4:
        raise ValueError("Usage: discrimination.py LOCAL_MODEL_DIR NEW_REPORT MODEL_KEY")
    path = pathlib.Path(sys.argv[1]).resolve(strict=True)
    output = pathlib.Path(sys.argv[2])
    spec = verify_receipt(path, sys.argv[3])
    if output.exists():
        raise ValueError("Output already exists")
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1")
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer
    torch.set_num_threads(min(4, os.cpu_count() or 1))
    torch.manual_seed(42)
    tokenizer = AutoTokenizer.from_pretrained(path, local_files_only=True, trust_remote_code=False)
    model = AutoModelForCausalLM.from_pretrained(path, local_files_only=True,
        trust_remote_code=False, use_safetensors=True, torch_dtype=torch.float32, low_cpu_mem_usage=True)
    model.eval()
    parameters = sum(p.numel() for p in model.parameters())
    if parameters != spec["parameters"]:
        raise ValueError("Unexpected parameter count")
    token_ids = {}
    for label in ("A", "B"):
        ids = tokenizer.encode(label, add_special_tokens=False)
        if len(ids) != 1:
            raise ValueError("A/B labels must each be a single token")
        token_ids[label] = ids[0]
    if token_ids["A"] == token_ids["B"]:
        raise ValueError("Label tokens must differ")
    cases, corpus_hash = load_cases()
    rows = []
    start = time.monotonic()
    with torch.inference_mode():
        for c in cases:
            for swap in (False, True):
                messages, mapping = prompt(c, swap)
                rendered = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
                inputs = tokenizer(rendered, return_tensors="pt", add_special_tokens=False)
                length = inputs["input_ids"].shape[-1]
                if length > 4096:
                    raise ValueError("Prompt too long")
                # Score the actual first generated token and the conditional
                # choice between two token IDs. Never present forced output as free.
                logits = model(**inputs).logits[0, -1].float()
                label_scores = torch.stack([logits[token_ids["A"]], logits[token_ids["B"]]])
                conditional = torch.softmax(label_scores, dim=0)
                forced = "A" if conditional[0] >= conditional[1] else "B"
                out = model.generate(**inputs, max_new_tokens=4, do_sample=False,
                    pad_token_id=tokenizer.eos_token_id, use_cache=True)
                free = tokenizer.decode(out[0, length:], skip_special_tokens=True).strip()
                # Exact single-label response only; no rescue parser.
                rows.append({"id":c["id"],"swap":swap,"expected":c["expected"],
                    "free_raw":free,"free_choice":mapping.get(free),
                    "forced_label":forced,"forced_choice":mapping[forced],
                    "conditional_A":round(float(conditional[0]),6),
                    "conditional_B":round(float(conditional[1]),6),
                    "prompt_tokens":length})
    report = {"format":"aha-local-discrimination-probe-v1","mode":"synthetic",
        "model":spec["name"],"revision":spec["revision"],
        "parameters":parameters,"corpus_sha256":corpus_hash,
        "case_count":len(cases),"presentations":len(rows),"elapsed_seconds":round(time.monotonic()-start,3),
        "external_model_calls":0,"semantic_value_verified":False,"independent_quality_verified":False,
        "summary":summarize(rows),"rows":rows}
    with output.open("x", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print("LOCAL_DISCRIMINATION_SUMMARY", json.dumps({k:v for k,v in report.items() if k!="rows"}, ensure_ascii=False))

if __name__ == "__main__":
    main()
