"""Inspect bounded JATS bytes without network or external entity processing."""
import json
import re
import sys
import xml.etree.ElementTree as ET

def inspect(raw, doi, pmcid):
    if not 0 < len(raw) <= 4000000:
        raise ValueError("size")
    text = raw.decode("utf-8", errors="strict")
    # Reject DTD internal subsets and all entity declarations; ElementTree
    # does not resolve external DTDs. Unsupported entities fail closed.
    if re.search(r"<!ENTITY|<!DOCTYPE[^>]*\[", text, re.I | re.S):
        raise ValueError("unsafe_xml")
    article = ET.fromstring(text)
    if article.tag != "article":
        raise ValueError("article_root")
    meta = article.find("./front/article-meta")
    body = article.find("./body")
    if meta is None or body is None or not "".join(body.itertext()).strip():
        raise ValueError("missing_body")
    ids = {}
    for item in meta.findall("./article-id"):
        kind = item.get("pub-id-type")
        ids.setdefault(kind, set()).add("".join(item.itertext()).strip().lower())
    if ids.get("doi") != {doi.lower()}:
        raise ValueError("doi_identity")
    pmc_ids = ids.get("pmc", set()) | ids.get("pmcid", set())
    if not pmc_ids or {v.removeprefix("pmc") for v in pmc_ids} != {pmcid[3:]}:
        raise ValueError("pmc_identity")
    allowed = {
        "https://creativecommons.org/licenses/by/4.0": "CC-BY-4.0",
        "https://creativecommons.org/publicdomain/zero/1.0": "CC0-1.0",
    }
    licences = []
    for licence in meta.findall("./permissions/license"):
        href = licence.get("{http://www.w3.org/1999/xlink}href", "").rstrip("/")
        # Recognize the historical HTTP spelling of the same CC URI.
        if href.startswith("http://creativecommons.org/"):
            href = "https://" + href[len("http://"):]
        if href not in allowed:
            raise ValueError("unsupported_license")
        licences.append(allowed[href])
    if len(set(licences)) != 1:
        raise ValueError("missing_or_conflicting_license")
    return {"doi": doi, "pmcid": pmcid, "license": licences[0]}

if __name__ == "__main__":
    print(json.dumps(inspect(sys.stdin.buffer.read(4000001), sys.argv[1], sys.argv[2])))
