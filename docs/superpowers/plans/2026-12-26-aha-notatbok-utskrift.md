# AHA Notatbok: sikker utskrift

**Goal:** Print or save to PDF only the selected document's title and current body, never prior revisions, search/replace values or owner/staging controls.

**Architecture:** Reproduce with actual print CSS/Chromium before a minimal fix. Use an explicit print-only title synchronized to the current document/input and a print stylesheet that allows only title/body in the editor. Existing print action, private owner boundary and data schema remain unchanged.

- Verify screen layout has no duplicate title; print media hides every control, context, previous-version preview, search/replace and owner panel even when open.
- Real Chromium PDF extraction/rendering confirms only current title/body (including long title) and no private preview/old text. Browser print action runs once after flush, read-only rendering creates no new revision.
- Test actual synthetic and synthetic owner flows, account disposal clears print title and hidden editor. No real user note, production, schema, storage or activation.
