"""Download pinned public weights; do not send benchmark data."""
import json
import pathlib
import sys
from huggingface_hub import snapshot_download
from model_spec import spec, verify_download
if len(sys.argv) != 3:
    raise SystemExit("Expected empty local model directory and allowlisted model key")
path = pathlib.Path(sys.argv[1]).resolve()
key = sys.argv[2]
s = spec(key)
if path.exists():
    raise SystemExit("Model directory already exists")
snapshot_download(repo_id=s["repo_id"], revision=s["revision"],
    local_dir=str(path), token=False, allow_patterns=[
        "model.safetensors", "config.json", "generation_config.json",
        "tokenizer.json", "tokenizer_config.json", "merges.txt", "vocab.json", "LICENSE"])
verify_download(path, key)
with (path / "aha-download-receipt.json").open("x", encoding="utf-8") as f:
    json.dump({"key":key,"revision":s["revision"],"weight_sha256":s["weight_sha256"]}, f)
