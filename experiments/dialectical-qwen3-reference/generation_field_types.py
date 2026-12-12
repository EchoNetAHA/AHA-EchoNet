"""Determine invalid field types and lengths in the pinned 6.2 archive."""
import collections
import json
import sys
from pathlib import Path
from blind_insight_review import validate_archive
from insight_generation import ARMS

def audit(report):
    rows=validate_archive(report)
    result={}
    for arm in ARMS:
        fields={}
        for name in ("insight","preserved","uncertainty","next_question"):
            counts=collections.Counter()
            for r in rows:
                if r["arm"]!=arm:
                    continue
                candidate=r["inspection"]["candidate"]
                value=candidate.get(name) if isinstance(candidate,dict) else None
                if isinstance(value,str):
                    n=len(value.strip())
                    kind="string_valid_length" if 8<=n<=1200 else "string_too_short" if n<8 else "string_too_long"
                else:
                    kind=type(value).__name__
                counts[kind]+=1
            fields[name]=dict(counts)
        result[arm]=fields
    return dict(format="aha-generation-field-types-v1",arms=result,validator_changed=False,semantic_quality_verified=False)

if __name__=="__main__":
    if len(sys.argv)!=2:
        raise SystemExit("Provide original archived report")
    print("GENERATION_FIELD_TYPES",json.dumps(audit(json.loads(Path(sys.argv[1]).read_text()))))
