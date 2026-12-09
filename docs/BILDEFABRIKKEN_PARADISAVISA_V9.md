# Bildefabrikken V9 — Paradisavisa

Read-only importer for the canonical draft article register (utkast/artikler.json) and notice image queue (redaksjon/notisbilder-produksjonsko.json). Supports current and historical notice source paths, checks IDs, paths, status, notice totals and ready-image evidence. Existing references, ready candidates and archived articles are preserved. Missing references and pending notices are review items, not automatic production orders. External reservations can protect existing candidates from duplicate production.

Observed source commit f3d9cd19a1a20a04eff33a9f2682acc01f59c6bc: 63 article rows (29 drafts, 33 published, 1 archived), all with a main-image reference; 91 notice queue rows (12 github-ready, 79 pending), 18 previously integrated according to the queue's baseline. The 154 IDs are unique. Checked source field/path compatibility against the actual JSON, including historical archive notices; no actual image files verified. This is not complete coverage of all published articles or notices.

Editorial brief validation follows BILDEHANDBOK v2.1: exact article content hash, full-text reading attestation, concrete motifs with source anchors, evidence of reviewing three distinct prior illustrations, visual medium/composition/perspective/palette, explicit prompt and preservation of existing illustrations. This is a structural contract, not automated factual or visual approval. Full text extraction, verification of references and image hashes, comparison of actual visual content, Bildelager and open-PR reconciliation remain necessary. For existing main images, additional article illustrations require explicit separate slot IDs and editorial briefs; never replace the main image implicitly.

No generation requests are emitted. Provider support for wide aspect ratios, verified costs, authenticated API, actual image QC and publishing remain blocked. No changes to Paradisavisa.

Sources:
- https://github.com/Paradispartiet/Paradisavisa/blob/main/utkast/artikler.json
- https://github.com/Paradispartiet/Paradisavisa/blob/main/redaksjon/notisbilder-produksjonsko.json
- https://github.com/Paradispartiet/Paradisavisa/blob/main/redaksjon/BILDEHANDBOK.md

Test: node --test tests/bildefabrikken-paradisavisa-inventory.test.mjs
