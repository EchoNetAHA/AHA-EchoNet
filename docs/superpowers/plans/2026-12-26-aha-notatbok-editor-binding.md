# AHA Notes editor binding development candidate
**Goal:** Reuse the existing workbench editing UI with the verified owner session. Existing synthetic default stays synthetic. No active backend or real account access.
**Constraints:** deterministic local synthetic browser transport; explicit owner binding; no hidden cache; clear UI on auth change; preserve previous rich editor + DOCX; explicit selected shadow import with save; local working draft retained on conflict; explicit reload and no automatic overwrite. Use same HTML/CSS controls and portable editor, not second app.
- [x] RED browser test owner fixture with actual workbench controls and private session. Verify empty owner state, new book/folder/note, cloud adapter autosave, explicit legacy preview/select, CAS conflict, explicit reload, auth switch/privacy.
- [x] Extract reusable editor mount and synthetic bootstrap; add owner-bound mount controller only imported by isolated harness; add hidden owner controls to draft HTML. Use cleanup for all controls and events.
- [x] GREEN browser scenarios at 390, 820, 1440; existing synthetic default and DOCX regression; local Node and PGlite proofs unaffected. Keep private draft and staging off.

Privat lokal browser-fixture bestått; full CI, iPad WebKit og virkelig staging ikke verifisert for denne kandidaten.
