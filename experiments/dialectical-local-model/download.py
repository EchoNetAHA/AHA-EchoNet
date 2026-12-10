"""Download only the pinned public model files; never send benchmark data."""
import pathlib
import sys
from huggingface_hub import snapshot_download

REVISION = "7ae557604adf67be50417f59c2c2f167def9a775"
if len(sys.argv) != 2:
    raise SystemExit("Expected empty local model directory")
path = pathlib.Path(sys.argv[1]).resolve()
if path.exists():
    raise SystemExit("Model directory already exists")
snapshot_download(repo_id="Qwen/Qwen2.5-0.5B-Instruct", revision=REVISION,
    local_dir=str(path), token=False, allow_patterns=[
        "model.safetensors", "config.json", "generation_config.json",
        "tokenizer.json", "tokenizer_config.json", "merges.txt", "vocab.json", "LICENSE"])
if not (path / "model.safetensors").is_file():
    raise SystemExit("Missing model weights")
