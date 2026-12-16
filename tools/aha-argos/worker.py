"""Translate bounded English input using only the preinstalled direct model."""
import json
import sys
from argostranslate import package, translate

def valid(value, limit):
    return isinstance(value, str) and 0 < len(value) <= limit and value.strip() == value and not any(ord(c) < 32 or ord(c) == 127 for c in value)

def main():
    raw = sys.stdin.buffer.read(32769)
    if not raw or len(raw) > 32768:
        raise ValueError("input_size")
    data = json.loads(raw)
    text, sections = data["originalText"], data["originalSection"]
    if not valid(text, 4000) or not isinstance(sections, list) or len(sections) > 8 or not all(valid(s, 240) for s in sections):
        raise ValueError("input_schema")
    models = [p for p in package.get_installed_packages() if p.from_code == "en" and p.to_code == "nb"]
    if len(models) != 1 or str(models[0].package_version) != "1.9":
        raise ValueError("direct_model_required")
    src = translate.get_language_from_code("en")
    dst = translate.get_language_from_code("nb")
    engine = src.get_translation(dst)
    def convert(value, limit):
        result = " ".join(engine.translate(value).split())
        if not valid(result, limit):
            raise ValueError("translation_output")
        return result
    print(json.dumps({"model": "argos-en-nb-1.9", "norwegianText": convert(text, 6000), "norwegianSection": [convert(s, 240) for s in sections]}, ensure_ascii=False))
if __name__ == "__main__":
    try:
        main()
    except Exception:
        sys.exit("local_translation_failed")
