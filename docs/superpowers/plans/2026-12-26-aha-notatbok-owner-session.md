# AHA Notes owner-bound editing session plan
> Execute test-first in the private draft. No actual auth data, DB migration or activation.
**Goal:** Connect existing document operations to verified owner storage through an edit session, with explicit legacy shadow-import.
**Architecture:** Reuse AHA Notebook cloud store plus pure document core. New in-memory controller opens only the authenticated requested owner, invalidates on logout/account change, handles single in-flight CAS save and preserves newer local edits and conflict drafts. Legacy notes are fetched only on explicit request and copied only after selection; original legacy rows never updated. No local unauthenticated cache.
**Spec:** docs/superpowers/specs/2026-12-25-aha-notatbok-design.md Phase 3. The existing synthetic workbench remains synthetic pending actual staging.
**Review focus:** wrong owner before query; late responses after logout; concurrent editing while saving; cloud CAS conflict without overwriting; duplicate legacy ID/unsafe batch or stale preview; no automatic read or write of legacy; literal legacy text, tags and timestamps.
- [x] Write targeted session tests against actual cloud adapter with isolated two-owner transport and delayed auth events.
- [x] Extend cloud store load/legacy with expected-owner gate and verifyOwner; retain existing no-argument call contract. Export workspace validator for session mutations.
- [x] Implement session open, view, edit, save, explicit discard/reload, owner-event invalidation, preview and selected import with atomic local application. Preserve legacy tag metadata in core provenance.
- [x] Run all existing core/store/DOCX and new session tests; verify actual browser synthetic scenario separately. Keep code draft and production routes unchanged until real staging and integration checks.

Full CI og faktisk staging/editor-integrasjon er IKKE kjørt. Reell browser-test av live eiereditor avventer binding og staging. Lokal PostgreSQL-repetisjon bruker kun syntetiske data.
