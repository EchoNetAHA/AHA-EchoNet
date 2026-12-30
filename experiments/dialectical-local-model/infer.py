"""Bounded CPU inference on fixed synthetic benchmark inputs; never a web service."""
import json
import os
import pathlib
import sys
import time

from model_spec import verify_receipt
from staged_review import staged
from fieldwise_review import fieldwise
MAX_TOKENS = 768

def main():
    if len(sys.argv) not in (3,4):
        raise ValueError("local model directory, model key and optional prompt mode required")
    mode=sys.argv[3] if len(sys.argv)==4 else "baseline"
    if mode not in ("baseline","staged","fieldwise"):
        raise ValueError("Unknown prompt mode")
    path = pathlib.Path(sys.argv[1]).resolve(strict=True)
    spec = verify_receipt(path, sys.argv[2])
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer

    raw = sys.stdin.read(32001)
    if len(raw) > 32000:
        raise ValueError("request too large")
    req = json.loads(raw)
    messages = req["input"]
    if len(messages) != 2 or messages[0]["role"] != "system" or messages[1]["role"] != "user":
        raise ValueError("expected benchmark messages")
    data = json.loads(messages[1]["content"])
    if set(data) != {"previous_statement", "new_source"} or "fiktiv" not in data["new_source"]:
        raise ValueError("expected synthetic source")
    schema = req["text"]["format"]["schema"]
    messages = [
        {"role": "system", "content": messages[0]["content"] + "\nReturner ett JSON-objekt uten markdown. Alle felt er obligatoriske. Skjema: " + json.dumps(schema, ensure_ascii=False)},
        messages[1],
    ]
    torch.set_num_threads(min(4, os.cpu_count() or 1))
    torch.manual_seed(42)
    tokenizer = AutoTokenizer.from_pretrained(path, local_files_only=True, trust_remote_code=False)
    model = AutoModelForCausalLM.from_pretrained(path, local_files_only=True,
        trust_remote_code=False, use_safetensors=True, torch_dtype=torch.float32, low_cpu_mem_usage=True)
    model.eval()
    parameters = sum(p.numel() for p in model.parameters())
    if parameters != spec["parameters"]:
        raise ValueError("Unexpected parameter count")
    if mode in ("staged","fieldwise"):
        def generate(stage_messages, max_tokens):
            rendered = tokenizer.apply_chat_template(stage_messages, tokenize=False, add_generation_prompt=True)
            inputs = tokenizer(rendered, return_tensors="pt", add_special_tokens=False)
            n = inputs["input_ids"].shape[-1]
            if n > 4096:
                raise ValueError("prompt exceeds experiment limit")
            start = time.monotonic()
            with torch.inference_mode():
                out = model.generate(**inputs,max_new_tokens=max_tokens,do_sample=False,
                    pad_token_id=tokenizer.eos_token_id,use_cache=True)
            generated=out[0,n:]
            ids=model.generation_config.eos_token_id
            eos=set(ids if isinstance(ids,list) else [ids])
            complete=len(generated)>0 and int(generated[-1]) in eos
            return {"status":"completed" if complete else "incomplete",
                "output_text":tokenizer.decode(generated,skip_special_tokens=True),
                "generated_tokens":len(generated),"prompt_tokens":n,
                "generation_seconds":round(time.monotonic()-start,3)}
        result=(staged if mode=="staged" else fieldwise)(data,generate)
        for key in ("generated_tokens","prompt_tokens","generation_seconds"):
            result[key]=sum(t[key] for t in result["stages"])
        result.update(parameters=parameters,revision=spec["revision"],prompt_mode=mode,
                      inference_calls=len(result["stages"]))
        print(json.dumps(result,ensure_ascii=False))
        return
    rendered = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = tokenizer(rendered, return_tensors="pt", add_special_tokens=False)
    n = inputs["input_ids"].shape[-1]
    if n > 4096:
        raise ValueError("prompt exceeds experiment limit")
    start = time.monotonic()
    with torch.inference_mode():
        out = model.generate(**inputs, max_new_tokens=MAX_TOKENS, do_sample=False,
            pad_token_id=tokenizer.eos_token_id, use_cache=True)
    generated = out[0, n:]
    ids = model.generation_config.eos_token_id
    eos = set(ids if isinstance(ids, list) else [ids])
    complete = len(generated) > 0 and int(generated[-1]) in eos
    print(json.dumps({"status":"completed" if complete else "incomplete",
        "output_text":tokenizer.decode(generated, skip_special_tokens=True),
        "generated_tokens":len(generated), "prompt_tokens":n,
        "generation_seconds":round(time.monotonic()-start,3),
        "parameters":parameters, "revision":spec["revision"], "prompt_mode":"baseline", "inference_calls":1},
        ensure_ascii=False))

if __name__ == "__main__":
    main()
