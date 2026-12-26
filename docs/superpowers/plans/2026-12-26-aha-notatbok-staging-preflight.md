# AHA Notes staging – read-only catalog preflight

**Goal:** Provide a single small catalog-only prerequisite test for the separate AHA staging project, before any migration or activation.

**Architecture:** Use current canonical legacy schema/policies and exact staged candidate as evidence. The SQL only reads PostgreSQL catalogs and role/privilege metadata inside a read-only transaction, never selects user records. Output fixed check names and pass/block status. Existing tables/schema/grants or unknown states fail closed. A green result means ready for separate review, never authorization or two-user proof.

- RED test missing preflight on real isolated PGlite; then exercise exact legacy schema/own SELECT, missing or wrong column, RLS off, extra permissive/public policy, anonymous column grant, missing authenticated grant, colliding object or already-applied schema.
- Test catalog query as a synthetic role denied direct access to all legacy data. Verify sample row unchanged and existing staged candidate not changed. Use current canonical JSONB tags in actual owner-session rehearsal, not earlier text[] simplification.
- Document execution only in the exact separate AHA Staging project after access recovers, and no migration until separate approval and two-user negative tests. No live SQL/read of user data in this work.
