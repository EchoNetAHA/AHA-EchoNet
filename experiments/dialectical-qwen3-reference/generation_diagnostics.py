"""Revalidate archived generated candidates; count exact failure reasons without weakening the gate."""
import collections
import json
import sys
from pathlib import Path
from blind_insight_review import validate_archive
from insight_generation import ARMS

def diagnose(report):
    rows=validate_archive(report)
    arms={}
    for arm in ARMS:
        part=[r for r in rows if r["arm"]==arm]
        failures=collections.Counter()
        for row in part:
            i=row["inspection"]
            reasons=i["blocking_reasons"]
            if i["structural_pass"]!=(not reasons):
                raise ValueError("Inconsistent archived gate")
            if len(reasons)!=len(set(reasons)):
                raise ValueError("Duplicate reason")
            failures.update(reasons)
        arms[arm]=dict(cases=len(part),passed=sum(r["inspection"]["structural_pass"] for r in part),
            failures=dict(sorted(failures.items())),
            all_source_anchors=sum(len(r["inspection"]["anchor_receipts"])==2 for r in part))
    return dict(format="aha-generation-diagnostics-v1",mode="synthetic",arms=arms,
        gate_modified=False,semantic_quality_verified=False,production_write=False)

if __name__=="__main__":
    if len(sys.argv)!=2: raise SystemExit("Provide archived synthetic report")
    print("GENERATION_DIAGNOSTICS_REPORT",json.dumps(diagnose(json.loads(Path(sys.argv[1]).read_text()))))
