# AHA credential enrollment rehearsal

Synthetic policy contract only. No database changes, account creation, Supabase credentials, or production authorization. Staging SQL connection unavailable during this work. Do not fall back to production.

The enrollment service is the only domain that receives the verified AHA account and session. The ballot service must not receive JWTs, account IDs, email, session IDs, recovery secrets, or the account-to-commitment mapping. A fixed common group is one candidate for a defined participation epoch. The experiment freezes a synthetic batch; it does not implement or approve a root-distribution protocol, revocation policy or a minimum anonymity set.

Authorization on the enrollment server must validate signature, issuer, audience, expiry, permanent account status, actual eligibility from server-owned data, and current session validity for sensitive actions. Supabase anonymous sign-ins also use the authenticated role. Session existence alone is insufficient to enforce inactivity/lifetime rules. Do not authorize from user-editable metadata or unverified client claims. Enrollment must use a transaction enforcing unique account and unique commitment, including concurrent enrollments. Retry the same commitment, never silently replace it during an open participation window.

Recovery of the same locally held membership secret may preserve the same scoped nullifier. Recovery of the AHA login is not recovery of the membership secret. Lost secrets, account deletion, eligibility revocation during the voting window, and closure require independently reviewed rules; the experiment deliberately denies replacement and leaves the frozen batch unchanged. This is not a production revocation policy. It does not invalidate proofs already possible from a frozen group. No new enrollment should proceed with a revoked session.

## Staging acceptance (not executed)

- Confirm isolated staging configuration and distinct origins before access; no production credentials.
- Two explicitly synthetic test accounts, actual signed JWTs, anonymous sign-in, expired/wrong issuer/audience, logout and revoked sessions; no real person data. Create accounts only through an approved test setup.
- Test server-owned qualification versus forged client metadata; direct API attempts, concurrent issuance, duplicate commitment, recovery and deletion.
- Inspect request boundaries for absence of identity on ballot routes and absence of proposal or action on enrollment routes. Test batching, group-root consistency and timing/correlation risk independently.
- Confirm account-to-commitment mapping and credentials have least-privilege access; no telemetry, raw token logs or analytics. Verify retention and removal.
- Rehearse key loss and revocation without allowing double participation or silently changing already counted votes. Review accessibility and physical iPad behavior.

The Node fixture accepts simulated already-verified claims and fixed commitment labels only. Passing it does not demonstrate authentic JWT validation, real Supabase authorization, cryptographic membership, concurrency safety, secure storage or anonymity.

References:
- https://supabase.com/docs/guides/auth/sessions
- https://supabase.com/docs/guides/auth/auth-anonymous
- https://supabase.com/docs/guides/auth/jwt-fields
- https://supabase.com/docs/reference/javascript/auth-getuser
