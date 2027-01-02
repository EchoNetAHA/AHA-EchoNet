# AHA Notes – bounded native Word import
**Goal:** Import supported ordinary DOCX into a new private notebook document through the existing editor.
**Spec:** approved own document motor phase 4. Preserve original file and existing notes. No active contents, external requests, macros, images/embedded files, fields, tracked changes, DTD/entities, or hidden document stories. Explicit warning for unsupported inline formatting and refusal of unsupported structural content. Bound compressed/expanded sizes and count, verify ZIP central/local headers, CRC, path and decompression. Support native paragraphs, headings, direct rich marks, safe external hyperlinks (not fetched), standard bullet/decimal lists and rectangular tables.
- [x] RED pure invalid package tests and real browser roundtrip.
- [x] Implement ZIP reader separate from XML parser, use native DecompressionStream bounded and DOMParser browser-only; reject unsupported ZIP/relationships and document structure before changing document.
- [x] Bind user file selection, explicit preview/confirm, new stable document ID only, captured selected folder, no real auth activation and no loss of old data.
- [x] Run pure Node/real browser rich import, compressed Word-compatible fixture, hostile package rejection, existing editor regression and visual check. Keep private draft only.

Virkelig staging, full CI og iPad-WebKit for denne kandidaten gjenstår; faktisk brukerdata ikke brukt.
