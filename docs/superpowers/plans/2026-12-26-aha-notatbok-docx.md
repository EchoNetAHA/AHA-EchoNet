# AHA Notes native DOCX export implementation plan
> Execute test-first in the current isolated draft.

**Goal:** Add a private, browser-native Word-compatible document export to the agreed AHA Notes document engine.
**Architecture:** Export only one explicitly chosen validated document; WordprocessingML parts are packaged in a standards-compliant uncompressed ZIP without a server, external requests or identity metadata. Bind the existing synthetic workbench's explicit export button, not production notes.
**Spec:** docs/superpowers/specs/2026-12-25-aha-notatbok-design.md, phase 4; staging remains unavailable.
**Constraints:** Preserve text, marks, headings, links, alignment, tables and lists. Unsupported attachment content must stop export clearly rather than silently lose material. No macros, remote images, private owner or provenance metadata, live notes, schema, or activation changes.
**Review focus:** XML injection/control characters, invalid links, cross-owner retrieval, nested tables/list numbering, zip integrity and browser download. No new dependencies.

- [x] Test export from actual owner-bound core workspace, ZIP package contents, rich features, text escaping, refusal of foreign owner, unsafe links, unsupported attachments and invalid XML input.
- [x] Implement exportNotebookDocx(workspace,{ownerId,id}) -> Uint8Array in js/ahaNotebookDocx.mjs.
- [x] Bind explicit Word (.docx) button in the existing synthetic workbench and extend browser test to validate a downloaded ZIP file.
- [x] Run core/cloud/docx tests, Python python-docx and XML/ZIP readback on generated fixture; run browser checks where available. Keep PR draft.

CI og ekte staging-aktivering gjenstår.
