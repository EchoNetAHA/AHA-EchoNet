"""Fixed Qwen3 reference experiment: synthetic data only, local CPU.
No substantive output repair, hosted inference or real application records.
"""
import hashlib
import json
import os
from pathlib import Path
import sys
import time

REPO = "Qwen/Qwen3-1.7B"
REVISION = "70d244cc86ccca08cf5af4e1e306ecf908b1ad5e"
SHARDS = {
    "model-00001-of-00002.safetensors": "169ad53ec313c3a34b06c0809216e4fc072cce444a5d4ff2b59690d064130ed5",
    "model-00002-of-00002.safetensors": "912becff8d60672aa8628ef08c05898d9adf17c2ad4ae3caf99b065622fdeff9",
}
CORPUS = Path(__file__).resolve().parents[2] / "server/fixtures/aha-dialectical-quality-v1.json"
RECEIPT = {"repo": REPO, "revision": REVISION, "shards": SHARDS}
LIMITS = {"nonthinking": 768, "thinking": 1536}

def verify_shards(path):
    for name, expected in SHARDS.items():
        with (path/name).open("rb") as f:
            actual = hashlib.file_digest(f, "sha256").hexdigest()
        if actual != expected:
            raise ValueError("Pinned weight checksum mismatch")
    index = json.loads((path/"model.safetensors.index.json").read_text())
    if set(index["weight_map"].values()) != set(SHARDS):
        raise ValueError("Unexpected weight index")

def download(path):
    if path.exists():
        raise ValueError("Model directory already exists")
    os.environ["HF_HUB_DISABLE_IMPLICIT_TOKEN"] = "1"
    from huggingface_hub import snapshot_download
    snapshot_download(repo_id=REPO, revision=REVISION, local_dir=str(path), token=False,
        allow_patterns=[*SHARDS, "model.safetensors.index.json", "config.json",
                        "generation_config.json", "tokenizer.json", "tokenizer_config.json",
                        "merges.txt", "vocab.json", "LICENSE"])
    verify_shards(path)
    (path/"reference-receipt.json").write_text(json.dumps(RECEIPT), encoding="utf-8")

def benchmark_input(raw, sequence=False, stage=None):
    if len(raw)>32000:
        raise ValueError("Request too large")
    req=json.loads(raw)
    messages=req["input"]
    if len(messages)!=2 or [m["role"] for m in messages]!=["system","user"]:
        raise ValueError("Unexpected message format")
    data=json.loads(messages[1]["content"])
    corpus=json.loads(CORPUS.read_text(encoding="utf-8"))
    if corpus["mode"]!="synthetic" or len(corpus["cases"])!=12:
        raise ValueError("Unexpected corpus")
    allowed=[{"previous_statement":c["prior"],"new_source":c["incoming"]} for c in corpus["cases"][:4]]
    if sequence:
        seq=json.loads(CORPUS.with_name("aha-dialectical-sequence-v1.json").read_text(encoding="utf-8"))
        if (seq["mode"]!="synthetic" or set(data)!={"previous_statement","new_source"} or
            not isinstance(data["previous_statement"],str) or not 1<=len(data["previous_statement"].strip())<=1500 or
            data["new_source"] not in [s["incoming"] for s in seq["steps"]]):
            raise ValueError("Fixed synthetic source and bounded provisional hypothesis required")
    elif data not in allowed:
        raise ValueError("Only the first four fixed synthetic pairs are allowed")
    if req["store"] is not False:
        raise ValueError("Storage is not permitted")
    schema=req["text"]["format"]["schema"]
    if stage is None:
        if schema["additionalProperties"] is not False or len(schema["required"])!=9:
            raise ValueError("Unexpected schema")
    else:
        fields={"decision":{"relation","reason","uncertainty"},
                "contribution":{"incoming_quote","contribution","preserved","changed","alternative","open_question"}}
        if (not sequence or stage not in fields or schema["additionalProperties"] is not False or
            set(schema["required"])!=fields[stage] or len(schema["required"])!=len(fields[stage]) or
            set(schema["properties"])!=fields[stage] or
            req["text"]["format"]["name"]!="aha_sequence_"+stage+"_v1"):
            raise ValueError("Unexpected fixed sequence stage schema")
    return [{"role":"system","content":messages[0]["content"]+
        "\nReturner ett JSON-objekt uten markdown. Alle felt er obligatoriske. Skjema: "+
        json.dumps(schema,ensure_ascii=False)},messages[1]]

def split_tokens(ids,mode,end_think,eos):
    # Separate only the model's documented thinking delimiter, never rewrite
    # final-answer text or turn a truncated generation into a successful answer.
    if not ids or ids[-1] not in eos:
        return "incomplete", [], len(ids) if mode=="thinking" else 0
    if mode=="thinking":
        if ids.count(end_think)!=1:
            return "incomplete", [], len(ids)
        i=ids.index(end_think)
        answer=ids[i+1:-1]
        return ("completed" if answer else "incomplete"),answer,i
    if end_think in ids:
        return "incomplete",[],0
    return "completed",ids[:-1],0

def infer(path,mode,sequence=False,stage=None):
    if mode not in LIMITS:
        raise ValueError("Unknown mode")
    if json.loads((path/"reference-receipt.json").read_text())!=RECEIPT:
        raise ValueError("Model receipt mismatch")
    messages=benchmark_input(sys.stdin.read(32001),sequence,stage)
    os.environ.update(HF_HUB_OFFLINE="1",TRANSFORMERS_OFFLINE="1",HF_HUB_DISABLE_TELEMETRY="1")
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer
    torch.set_num_threads(min(4,os.cpu_count() or 1))
    torch.manual_seed(42)
    tokenizer=AutoTokenizer.from_pretrained(path,local_files_only=True,trust_remote_code=False)
    model=AutoModelForCausalLM.from_pretrained(path,local_files_only=True,trust_remote_code=False,
        use_safetensors=True,torch_dtype=torch.float32,low_cpu_mem_usage=True)
    model.eval()
    if model.config.model_type!="qwen3" or tokenizer.convert_tokens_to_ids("</think>")!=151668:
        raise ValueError("Unexpected architecture or thinking delimiter")
    rendered=tokenizer.apply_chat_template(messages,tokenize=False,add_generation_prompt=True,
        enable_thinking=(mode=="thinking"))
    inputs=tokenizer(rendered,return_tensors="pt",add_special_tokens=False)
    n=inputs["input_ids"].shape[-1]
    if n>4096:
        raise ValueError("Prompt too long")
    # Same sampling settings for both modes, fixed seed. The only experimental
    # difference is native thinking and its larger fixed token budget.
    start=time.monotonic()
    with torch.inference_mode():
        output=model.generate(**inputs,max_new_tokens=1024 if stage=="decision" else LIMITS[mode],do_sample=True,
            temperature=0.6,top_p=0.95,top_k=20,pad_token_id=tokenizer.eos_token_id,use_cache=True)
    ids=output[0,n:].tolist()
    end=model.generation_config.eos_token_id
    status,answer,thinking=split_tokens(ids,mode,151668,set(end if isinstance(end,list) else [end]))
    # Do not save intermediate reasoning traces. Only the final candidate,
    # token counts and status are needed to compare the six quality dimensions.
    print(json.dumps({"status":status,"output_text":tokenizer.decode(answer,skip_special_tokens=False),
        "mode":mode,"revision":REVISION,"parameters":sum(p.numel() for p in model.parameters()),
        "generated_tokens":len(ids),"thinking_tokens":thinking,"answer_tokens":len(answer),
        "prompt_tokens":n,"generation_seconds":round(time.monotonic()-start,3)},ensure_ascii=False))

if __name__=="__main__":
    if len(sys.argv)==3 and sys.argv[1]=="download":
        download(Path(sys.argv[2]).resolve())
    elif len(sys.argv)==4 and sys.argv[1]=="infer":
        infer(Path(sys.argv[2]).resolve(strict=True),sys.argv[3])
    elif len(sys.argv)==5 and sys.argv[1]=="infer" and sys.argv[3:]==["thinking","--sequence"]:
        infer(Path(sys.argv[2]).resolve(strict=True),"thinking",True)
    elif len(sys.argv)==5 and sys.argv[1]=="infer" and sys.argv[3]=="thinking" and sys.argv[4] in ("--sequence-decision","--sequence-contribution"):
        infer(Path(sys.argv[2]).resolve(strict=True),"thinking",True,sys.argv[4].removeprefix("--sequence-"))
    else:
        raise SystemExit("Use download DIR or infer DIR MODE [--sequence|--sequence-decision|--sequence-contribution]")
