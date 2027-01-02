# AHA Notatbok: typografi og justering

> **For agentic workers:** use test-first implementation with the existing native document engine.

**Goal:** Expose already supported Word-compatible font size, text color and paragraph alignment in the private document workbench.

**Architecture:** No new storage, schema, authentication or activation. Use the current narrow canonical run and paragraph properties, explicit buttons and existing selection/undo/save lifecycle.

**Tech Stack:** Existing ES modules, DOM Selection/Range, native HTML controls, Playwright.

## Constraints
- Size 8–72 points, color exact #RRGGBB, paragraph alignment left/center/right/justify.
- Formatting applies only to marked text within one explicit text block, alignment to the current explicit paragraph/heading/quote; no selection outside editor, attachment or cross-block mutation.
- Preserve other marks, links and existing alignments on heading conversion. Existing draft content and historical snapshots remain untouched until explicit formatting edit.
- The workbench remains synthetic/private, actual stage and production blocked.

## Tasks
- [x] Write failing browser acceptance for controls, selected text and persisted canonical model, changing old style, alignment, invalid/outside selections, undo, export and responsive width.
- [x] Add bounded DOM functions and native toolbar controls, connect to existing selection/save lifecycle. Preserve the selected text and disabling rules.
- [x] Run actual browser scenario at 390/820/1440; run version history regression and existing node tests. Inspect exact diff. Record any unrun full CI, keep candidate inactive.
