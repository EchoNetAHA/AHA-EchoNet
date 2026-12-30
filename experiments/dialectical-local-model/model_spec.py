"""Shared fixed allowlist for the synthetic CPU model comparison."""
import hashlib
import json
import pathlib

REGISTRY = json.loads(pathlib.Path(__file__).with_name("models.json").read_text(encoding="utf-8"))

def spec(key):
    if key not in REGISTRY:
        raise ValueError("Unknown local reference model")
    return REGISTRY[key]

def verify_download(path, key):
    s = spec(key)
    weights = pathlib.Path(path) / "model.safetensors"
    if not weights.is_file():
        raise ValueError("Missing safetensors weights")
    if s["weight_sha256"]:
        with weights.open("rb") as f:
            actual = hashlib.file_digest(f, "sha256").hexdigest()
        if actual != s["weight_sha256"]:
            raise ValueError("Pinned weight checksum mismatch")
    return s

def verify_receipt(path, key):
    s = spec(key)
    path = pathlib.Path(path)
    receipt = json.loads((path / "aha-download-receipt.json").read_text(encoding="utf-8"))
    if receipt != {"key":key, "revision":s["revision"], "weight_sha256":s["weight_sha256"]}:
        raise ValueError("Wrong local model download receipt")
    if not (path / "model.safetensors").is_file():
        raise ValueError("Missing weights")
    return s
