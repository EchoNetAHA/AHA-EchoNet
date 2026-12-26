# AHA Private Vault – staging rehearsal (draft)

Not deployed, not a production migration, not a security approval. This step tests access boundaries with disposable synthetic placeholder bytes, not political data. Existing PR #1199 remains the single integration path.

## Design under evaluation

One opaque fixed-size envelope per account, a version number and the minimum ownership link needed for access. No proposal IDs, votes, keys, titles, plaintext, timestamps or public result counters. The 4096-byte envelope is a test bucket only, not a final capacity decision. Padding and authenticated framing must be designed and tested in the client. Storage metadata (owner, traffic, WAL, backups) still exists. The database cannot determine whether arbitrary submitted bytes truly are encrypted.

Default-deny dedicated schema, explicit grants, forced RLS and owner checks; no exposed schema change, no privileged function, no realtime, no UPDATE. Anonymous Auth accounts are denied in this experiment. Replacing a backup requires a reviewed concurrency and durability protocol; do not delete a sole copy to update it. Production design must establish auth lifecycle, foreign key/deletion behavior, quota, rate limits, revocation, logging, storage retention and independent review.

The transaction-only script in tests/fixtures/aha-private-vault-storage-rehearsal.sql is for a disposable local Supabase-compatible database with auth.uid()/auth.jwt() and standard roles. Its SQL assertions exercise two synthetic identities, anonymous access, malformed size/version, overwrite and own deletion. It deliberately rolls back and is not automatically run by migrations. Simulated JWT claims are not real signed JWT verification; a later hosted staging gate needs two real nonprivileged test accounts through the actual API. Do not expose this schema, install it in production or copy real user records.

RLS and grants do not protect against database administrators who can change policies/roles; user-controlled client encryption and independent client integrity controls remain necessary. The backup must be kept separate from anonymous support issuance and tallying. An owner link is pseudonymous, not anonymous.

## Required before any hosted test

1. Verify local SQL assertions and review effective grants, schema and default permissions.
2. Verify a separate staging project and approved scope; use only synthetic data, no production credentials, no shared data import.
3. Review current platform changes and design a minimal test-only endpoint with hard server-side activation boundaries.
4. Test genuine signed JWTs and negative API requests, including expired/revoked sessions, cross-account read/write and anonymous sign-in.
5. Verify encrypted portability with real browser engines, no raw recovery key in storage, no plaintext or key in logs, and no link from identity to vote.
6. Remove temporary test resources and document evidence. Production activation requires separate approval and all Privacy Core gates.

References: https://supabase.com/docs/guides/api/securing-your-api and https://supabase.com/docs/guides/database/postgres/row-level-security.
