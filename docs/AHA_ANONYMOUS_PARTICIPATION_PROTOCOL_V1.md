# AHA anonymous participation: protocol evaluation V1

Status: design and synthetic state-machine rehearsal only. No live votes, political records, cryptographic proof integration, blockchain or production activation. This supplements AHA_PRIVACY_CORE_DEMOCRACY_V1.md; none of its 14 release gates are waived.

## Candidate comparison

- Semaphore v4: group membership proof, scope-dependent nullifier, message binding. Candidate for a bounded off-chain experiment; upstream default one-shot signalling rejects reused nullifiers. Reversible support needs a separate reviewed application state model. Do not claim the upstream audit covers our application.
- Privacy Pass (RFC 9576/9577): privacy-preserving authorization, issuance/redemption separation. Ordinary spent tokens alone do not enforce a stable per-account per-proposal right across repeated actions. Useful reference for metadata and unlinkability.
- BBS credential-bound pseudonyms: candidate for selective disclosure and scoped pseudonyms. The referenced W3C text is a candidate recommendation draft, not a final recommendation. Issuance, revocation, dependency maturity and client performance need evaluation.

Evaluate precise upstream versions, audit coverage, dependency lockfiles, reproducibility, proof artifacts, trusted setup assumptions, iPad WebKit memory/performance and license before importing a package. No new cryptographic primitives or homemade proof verifier. No public ledger: individual nullifiers, timestamps, proofs and activity are not public results.

## Proposed credential lifecycle

1. An eligible signed-in account registers at most one client-generated membership commitment in the common eligible population. No proposal choice at enrollment, no issuer-held secret, no per-proposal membership group. Account identity stays in the enrollment service. A commitment is pseudonymous data; protect it accordingly.
2. The ballot service verifies membership against an approved common group root, verifies the bound message and stable proposal scope, and receives a proposal-specific nullifier, not the commitment, account ID, session token or recovery secret. Do not allow a caller to choose arbitrary scopes or roots.
3. An authoritative proposal identifier is immutable for its voting window. The deployment namespace and group context are fixed. Scope cannot change on key rotation, group-root update or action change while the proposal remains open.
4. A user who loses their membership secret cannot silently receive another credential that yields a new nullifier in the same open proposal. Recovery of the same secret is distinct from account recovery. Reissue, revocation, closure, eligibility changes and support already counted require explicit reviewed policies. Do not assume one account means one human.
5. Batch enrollment/root distribution and avoid per-user roots, authenticated lookups and timing links; a malicious issuer that isolates an individual in a group defeats anonymity. Threat-model issuer and verifier collusion, network correlation, logging and compromised client distribution. Require independently reviewable common roots and a minimum eligible population before opening.

## Reversible support – candidate application contract

Unlike default one-shot Semaphore signalling, the application would maintain one current support state per immutable (proposal, nullifier), not append an individual vote timeline. A repeated nullifier on the same proposal may only alter that same state when a fresh, valid, correctly bound proof authorizes a compare-and-set revision. An independently reviewed proof verifier must first validate group membership, scope, message and approved root; client assertions never suffice.

The proof message must bind the deployment, proposal, action, expected revision and a unique operation identifier under a fixed canonical encoding. Define expiration and accepted roots. The database transition must atomically compare the expected revision, update support and revision, and prevent stale/replayed requests from changing the current state. Retry after uncertain response must retrieve a trustworthy result without allowing an old request to reinstate withdrawn support. No client bearer token from the identity service in the ballot request.

An unknown state is not a confirmation. A private history deletion is not ballot withdrawal. Scope-specific linkage of support/withdrawal is intentional and must remain restricted to the ballot service; no individual public result, timeline or analytics. A zero state may require retaining the minimum anti-replay state until the proposal closes. Define erasure and retention separately; don't promise deleting history removes all traces.

The synthetic Node test rehearses the state transition after hypothetical independent proof verification, with fixed labels that are NOT cryptographic nullifiers. It deliberately does not implement enrollment, proof creation/verification, signature/message encoding, database transactions, real authorization, rate limits, API, encryption or vote storage. A revision check in a JS Map is not proof of concurrency safety in a distributed database.

## Open acceptance tests

- Real upstream proof generation/verification in isolated offline environments; wrong scope, message, root, version and modified proof fail; no account identifier in proof payload.
- Two identities in one common group, stable nullifier for a proposal, different nullifiers across proposals; challenge malicious/adaptive group roots and membership size.
- Race/replay tests at the transactional server boundary, including delayed retry after withdrawal, two devices, group-root replacement, recovery and lost key policy.
- Explicit integrity and abuse review: credential duplication, issuer manipulation, group censorship, unauthorized tally changes, audit without publishing participant records.
- Metadata and privacy review: timing, IP, cookies, origin/referrer, logs and traffic linkage; aggregate differencing; privacy impact assessment and independent review.

No protocol selected for production. Do not install dependencies, deploy services or enable user participation until separately approved.

Sources:
- https://docs.semaphore.pse.dev/
- https://docs.semaphore.pse.dev/guides/proofs
- https://docs.semaphore.pse.dev/technical-reference/circuits
- https://www.rfc-editor.org/rfc/rfc9576.html
- https://www.rfc-editor.org/rfc/rfc9577.html
- https://www.w3.org/TR/2026/CRD-vc-di-bbs-20260910/
