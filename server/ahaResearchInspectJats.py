"""Inspect bounded JATS bytes without network or external entity processing."""
import json
from datetime import date, datetime, timezone
import hashlib
import re
import sys
import xml.etree.ElementTree as ET

def inspect(raw, doi, pmcid, extract=False, provider="europe-pmc"):
    if not 0 < len(raw) <= 4000000:
        raise ValueError("size")
    text = raw.decode("utf-8", errors="strict")
    # Reject DTD internal subsets and all entity declarations; ElementTree
    # does not resolve external DTDs. Unsupported entities fail closed.
    if re.search(r"<!ENTITY|<!DOCTYPE[^>]*\[", text, re.I | re.S):
        raise ValueError("unsafe_xml")
    article = ET.fromstring(text)
    if provider == "ncbi-pmc-oai":
        ns = "{http://www.openarchives.org/OAI/2.0/}"
        if article.tag != ns + "OAI-PMH" or article.findall(ns + "error"):
            raise ValueError("oai_envelope")
        records = article.findall(f"./{ns}GetRecord/{ns}record")
        if len(records) != 1:
            raise ValueError("oai_envelope")
        record = records[0]
        headers = record.findall(ns + "header")
        if len(headers) != 1 or headers[0].get("status") == "deleted":
            raise ValueError("oai_envelope")
        identifiers = headers[0].findall(ns + "identifier")
        if len(identifiers) != 1 or identifiers[0].text != "oai:pubmedcentral.nih.gov:" + pmcid[3:]:
            raise ValueError("oai_envelope")
        metadata = record.findall(ns + "metadata")
        if len(metadata) != 1 or len(metadata[0]) != 1:
            raise ValueError("oai_envelope")
        article = metadata[0][0]
        # PMC OAI wraps JATS in a versioned archiving namespace. Normalize
        # only that namespace, never arbitrary foreign XML element names.
        allowed_ns = {
            "{https://jats.nlm.nih.gov/ns/archiving/1.2/}",
            "{https://jats.nlm.nih.gov/ns/archiving/1.3/}",
            "{https://jats.nlm.nih.gov/ns/archiving/1.4/}",
        }
        article_ns = next((prefix for prefix in allowed_ns
                           if article.tag == prefix + "article"), None)
        if article_ns:
            for node in article.iter():
                if not node.tag.startswith("{"):
                    raise ValueError("article_root")
                if node.tag.startswith(article_ns):
                    node.tag = node.tag[len(article_ns):]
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
    # PMC accepts legacy xlink, ALI license_ref and older license-p
    # ext-link representations. Compare canonical values, not prose.
    xlink = "{http://www.w3.org/1999/xlink}href"
    ali = "{http://www.niso.org/schemas/ali/1.0/}"
    def describe_ref(value):
        value = (value or "").strip()
        if not value:
            return {"kind": "empty"}
        # Return only bounded public CC URI tokens, never arbitrary URLs,
        # article prose, query parameters, or other source-controlled text.
        if re.fullmatch(r"https?://creativecommons\.org/[A-Za-z0-9._/-]{1,120}", value):
            return {"kind": "cc_uri", "uri": value}
        return {"kind": "other", "sha256": hashlib.sha256(value.encode()).hexdigest()}
    entries = meta.findall("./permissions/license")
    def describe_attrs(item):
        attrs = []
        known = {"id", "content-type", "specific-use", "start_date", "applies_to", "end_date"}
        for key, value in sorted(item.attrib.items())[:12]:
            name = key.removeprefix(ali)
            if name not in known:
                name = "xml:base" if key == "{http://www.w3.org/XML/1998/namespace}base" else "other"
            safe = value in {"vor", "am", "tdm", "open-access", "open", "cc-by", "CC-BY", "CC-BY-4.0"} or bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}", value))
            digest = hashlib.sha256(value.encode()).hexdigest()
            # Disclose only the two exact previously observed public metadata
            # values of this pinned article; never general source attributes.
            reviewed = {"content-type": "4c4204b972a322b2f3d3566f15f26da4be11b51b40630224371fd08cd7b935b1",
                        "specific-use": "4bf0649ac5343ebf44d461747ba9549a14203b1910eebf0902a825f931758a58"}
            pinned = (provider == "ncbi-pmc-oai" and doi == "10.1186/s12889-024-17973-5"
                      and pmcid == "PMC10865713" and reviewed.get(name) == digest
                      and len(value) <= 160 and all(32 <= ord(c) <= 126 for c in value))
            attrs.append({"name": name, **({"value": value, "sha256": digest} if pinned else {"value": value} if safe else {"sha256": digest})})
        return {"childCount": min(len(item), 9), "attributes": attrs}
    def data_waiver_scoped(entry):
        for paragraph in entry.findall("./license-p"):
            prose = re.sub(r"\s+", " ", "".join(paragraph.itertext())).strip()
            for item in paragraph.iter("ext-link"):
                href = item.get(xlink, "").strip().rstrip("/")
                label = "".join(item.itertext()).strip()
                if href in {"https://creativecommons.org/publicdomain/zero/1.0", "http://creativecommons.org/publicdomain/zero/1.0"} and label and re.search(r"Public Domain Dedication waiver\s*\(\s*" + re.escape(label) + r"\s*\)\s*applies to the data\b", prose, re.I):
                    return True
        return False
    def license_diagnostic(reason):
        return {
            "reason": reason,
            "count": min(len(entries), 9),
            "entries": [{
                "href": describe_ref(entry.get(xlink)),
                "dataWaiverScoped": data_waiver_scoped(entry),
                "ali": [describe_ref(item.text) for item in entry.findall(ali + "license_ref")[:4]],
                "aliDetails": [describe_attrs(item) for item in entry.findall(ali + "license_ref")[:4]],
                "links": [describe_ref(item.get(xlink)) for item in entry.findall("./license-p//ext-link")[:8]],
            } for entry in entries[:8]]
        }
    def reject_license(code, reason="license_conflict_or_absence"):
        print("AHA_LICENSE_DIAGNOSTIC " + json.dumps(license_diagnostic(reason), separators=(",", ":")), file=sys.stderr)
        raise ValueError(code)
    def canonical(value):
        value = value.strip().rstrip("/")
        if value.startswith("http://creativecommons.org/"):
            value = "https://" + value[len("http://"):]
        if value not in allowed:
            reject_license("unsupported_license", "uri_not_allowed")
        return allowed[value]
    licences = []
    for licence in meta.findall("./permissions/license"):
        refs = []
        href = licence.get(xlink)
        if href is not None and href.strip():
            refs.append(canonical(href))
        ali_refs = licence.findall(ali + "license_ref")
        if len(ali_refs) > 1:
            reject_license("missing_or_conflicting_license")
        for item in ali_refs:
            # Allow only an already-effective grant for the article version.
            if len(item):
                reject_license("unsupported_license", "ali_child_elements")
            # PMC supplies these two classification attributes for text
            # mining. They are not sufficient to establish reuse rights.
            # The explicitly reviewed pilot requires the exact CC BY URI,
            # a corroborating CC BY link and the scoped CC0 data clause.
            pmc_annotation = (
                provider == "ncbi-pmc-oai"
                and doi == "10.1186/s12889-024-17973-5"
                and pmcid == "PMC10865713"
                and item.attrib.get("content-type") == "ccbylicense"
                and item.attrib.get("specific-use") == "textmining"
                and (item.text or "").strip().rstrip("/") == "https://creativecommons.org/licenses/by/4.0"
                and any(link.get(xlink, "").strip().rstrip("/") == "https://creativecommons.org/licenses/by/4.0"
                        for link in licence.findall("./license-p//ext-link"))
                and data_waiver_scoped(licence)
            )
            seen = set()
            for key, value in item.attrib.items():
                name = key.removeprefix(ali)
                if name in seen:
                    reject_license("unsupported_license", "ali_duplicate_attribute")
                seen.add(name)
                if name == "start_date":
                    try:
                        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value) or date.fromisoformat(value) > datetime.now(timezone.utc).date():
                            reject_license("unsupported_license", "ali_start_date")
                    except ValueError:
                        reject_license("unsupported_license", "ali_start_date")
                elif name == "applies_to" and value == "vor":
                    pass
                elif pmc_annotation and key in {"content-type", "specific-use"}:
                    pass
                else:
                    reject_license("unsupported_license", "ali_attribute_not_allowed")
            refs.append(canonical(item.text or ""))
        # A structured CC BY grant can coexist with a separate CC0 data
        # waiver. Only ignore that link when its own clause scopes it to data.
        structured = set(refs)
        for paragraph in licence.findall("./license-p"):
            prose = re.sub(r"\s+", " ", "".join(paragraph.itertext())).strip()
            for item in paragraph.iter("ext-link"):
                href = item.get(xlink, "").strip()
                if not href.startswith(("https://creativecommons.org/", "http://creativecommons.org/")):
                    continue
                link_license = canonical(href)
                if link_license == "CC0-1.0" and structured == {"CC-BY-4.0"}:
                    # Match the specific data-waiver statement, not an
                    # arbitrary mention of data elsewhere in the notice.
                    label = "".join(item.itertext()).strip()
                    if label and re.search(r"Public Domain Dedication waiver\s*\(\s*" + re.escape(label) + r"\s*\)\s*applies to the data\b", prose, re.I):
                        continue
                refs.append(link_license)
        if len(set(refs)) != 1:
            reject_license("missing_or_conflicting_license")
        licences.append(refs[0])
    if len(set(licences)) != 1:
        reject_license("missing_or_conflicting_license")
    result = {"doi": doi, "pmcid": pmcid, "license": licences[0]}
    if extract:
        blocks = []
        omitted = 0
        skipped = {"fig", "table-wrap", "supplementary-material", "ref-list",
                   "fn-group", "boxed-text", "media", "alternatives", "license"}
        def walk(node, section=()):
            nonlocal omitted
            if node.tag in skipped:
                return
            if node.tag == "sec":
                title = node.find("title")
                if title is not None:
                    label = re.sub(r"\s+", " ", "".join(title.itertext())).strip()
                    if label:
                        section = (*section, label[:120])[-8:]
            if node.tag == "p":
                # Only simple paragraph content; embedded figures, tables,
                # math or other non-text structures are not flattened.
                if any(c.tag not in {"italic", "bold", "underline", "sup", "sub", "xref", "ext-link", "named-content", "sc", "monospace"} for c in node.iter() if c is not node):
                    omitted += 1
                    return
                text = re.sub(r"\s+", " ", "".join(node.itertext())).strip()
                if not 12 <= len(text) <= 2000 or len(blocks) >= 256:
                    omitted += 1
                    return
                index = len(blocks) + 1
                blocks.append({"id": f"{pmcid}:{index}", "section": list(section),
                               "text": text, "sha256": hashlib.sha256(text.encode()).hexdigest()})
                return
            for child in node:
                walk(child, section)
        walk(body)
        result.update({"blocks": blocks, "omittedParagraphs": omitted, "coverage": "partial-body-paragraphs"})
    return result

if __name__ == "__main__":
    print(json.dumps(inspect(sys.stdin.buffer.read(4000001), sys.argv[1], sys.argv[2], len(sys.argv) >= 4 and sys.argv[3] == "blocks", sys.argv[4] if len(sys.argv) == 5 else "europe-pmc"), ensure_ascii=False))
