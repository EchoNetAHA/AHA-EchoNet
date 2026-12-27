# AHA Notatbok: organiser bøker og mapper

**Goal:** Complete the basic OneNote-style folder workflow by allowing a user to rename notebooks/folders and move a folder within the same notebook.

**Architecture:** Pure immutable owner-scoped core operations and explicit controls for the current selected navigation node. Existing owner session and workspace CAS persist the same schema. No new storage, auth, database, live data or activation.

## Scope
- Rename preserves all stable IDs, folder membership, document text, metadata, revision history, and notes; same normalized name is a no-op.
- Move existing folder only within its own notebook. Exclude itself, descendants and other notebooks. Moving keeps subtree and document IDs/content, no-op if same parent.
- Preview/selection/cancel do not write or mutate; only explicit buttons save. Clear pending form on navigation, create, trash, workspace replacement or account change, retaining ordinary editor behavior.
- Readable path and explicit accessible buttons on phone/tablet/desktop; no drag/drop, deletion/merge, cross-notebook folder moves or stage change.

## Tests
- RED tests for owner-scoped rename, immutable data/history, valid targets and no-op/malformed/cycle guard.
- RED actual browser scenario for rename, move, same ID/history, cancel/no write, stale pending state; second synthetic owner fixture tests workspace CAS and account A→B clearing.
- GREEN actual browser at 390/820/1440 and current version/typography/owner regressions, Node full focused suite. Candidate private only pending cumulative CI.
