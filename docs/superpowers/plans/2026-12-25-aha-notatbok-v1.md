# AHA Notatbok V1 Implementation Plan

> **For agentic workers:** Use test-driven-development and executing-plans. Test, then code, then verify. No live database change.

**Goal:** Egen strukturert dokumentkjerne som kan brukes av eksisterende AHA Notes og History Go.
**Architecture:** Pure module with a validated versioned document envelope (blocks/inline runs), immutable workspace state (notebooks, folder tree, documents), legacy note normalization, history, optimistic revision check, plain-text projection and JSON roundtrip.
**Tech Stack:** ES module, Node test runner, browser-native UI in later stage; no extra runtime dependencies.
**Spec:** docs/superpowers/specs/2026-12-25-aha-notatbok-design.md.

## Global constraints
Preserve all legacy note identifiers, text and provenance; no storage or network I/O in core; no executable HTML; per-owner state; invalid input rejected, not silently dropped; no migration or launch claim.
## Review focus
- legacy whitespace/newlines and exact text survive migration; duplicate ID collision is reported.
- cross-owner data and stale revision rejected without changing original.
- nested folder move cannot create a cycle or orphan.
- invalid rich block/unsafe link is rejected; inline marks must survive JSON roundtrip.
- trash/restore and version snapshots remain readable without modifying original state.

## Tasks
1. Write failing tests in tests/aha-notebook-core-v1.test.mjs for new document, rich blocks, serialization, legacy migration.
2. Implement js/ahaNotebookCore.mjs: createWorkspace(ownerId), importLegacyNote(state,note,{source,notebookId,folderId}), createNotebook, createFolder, moveFolder, saveDocument, moveDocument, trashDocument, restoreDocument, search, exportDocument, documentText. State transformations return a new object and use explicit errors via thrown Error codes; unchanged state on rejection. Use ownerId + expectedRevision, preserve raw plain legacy text as a one-paragraph run including newlines.
3. Add failing tests for ownership, cycle, stale updates, search excluding trash, immutable snapshots. Implement and run full focused test suite.
4. Build a private native fixture for an actual AHA-style notebook navigation and rich editor; preserve existing production notes entrypoint until full staging/auth/roundtrip verification. No public auto activation. 
5. Run actual browser smoke and record roadmap for next stages, GitHub branch/pull request after source and exact test scope review.
