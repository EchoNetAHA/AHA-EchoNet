# AHA Privacy Core – synthetic evidence and release blockers

Status: draft, synthetic experiments only; no release approval. All P01–P14 gates in AHA_PRIVACY_CORE_DEMOCRACY_V1.md remain open. Passing component tests does not establish end-to-end anonymity, user data security or legal compliance.

## Verified experiment evidence

| Experiment | Result | Actions run |
| --- | --- | --- |
| In-memory encryption and lock invalidation | 14/14 | 47542560788 |
| Independent recovery key and wrapped content key | 14/14 | 47543152216 |
| PostgreSQL storage ownership and rollback | Passed, simulated claims | 47627498918 |
| Vault and portable recovery, Chromium + WebKit | 4/4 | 47627979358 |
| Synthetic support state and actual Semaphore proofs | 21 assertions + 12/12 proof checks | 47629793221 |
| Proof-bound support integration | 12/12 | 47630069501 |
| Independent PostgreSQL connections and atomic support transitions | Passed, fixed synthetic identifiers | 47638298776 |
| Default-deny public result boundary | 13/13 | 47643441841 |
| Integrated profile with encrypted choices | Static checks and 2/2 browser cases | 47649367521 |

Run URLs: https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/<run-id>. Prior full CI at 6d8425e01fe115b1a587cfead276e1ef7096dbc3: 5/5 successful; this does not certify the new combined head. Four temporary branch-specific workflows remain in experiment branch history, not in the combined tree. Semaphore fixture pins the direct package only; transitive lockfile generated in CI has not been independently reviewed or committed. No approved runtime dependency.

## Open release gates

| Gate | Partial evidence | Still required |
| --- | --- | --- |
| P01 | Design domains | Actual data flows, recipients, retention, logs, backups |
| P02 | Disposable PostgreSQL simulated claims | Real staging accounts, signed tokens, direct API, revocation |
| P03 | Separate proof and storage fixtures | Deployed trust boundaries and verified network traces |
| P04 | Semaphore experiment | Independent protocol review, dependency and proof artifact review, enrollment, recovery, group policy |
| P05 | Proof binding and SQL concurrency separately | Integrated verifier and transactional persistence, failure and concurrency tests |
| P06 | Local encryption/recovery and browser checks | User-controlled key lifecycle, secure persistence, recovery and real logout integration |
| P07 | Requirements | Timing, IP, cookies, telemetry, correlation tests |
| P08 | Nonnumeric default-deny fixture | Reviewed publication policy, privacy loss analysis; no live counts |
| P09 | Restricted preview CSP | Independent origin, reviewed pinned dependencies, release integrity, XSS and compromised-client assessment |
| P10 | Disposable grants and ownership checks | Real staging permissions, independent roles and administrator review |
| P11 | Design | Access, export, erasure, account closure, retention and recovery |
| P12 | Design | DPIA, lawful bases including special category data, controller/processor duties, incident plan |
| P13 | Chromium/WebKit simulation | Physical iPad, accessibility, interrupted connectivity, login lifecycle |
| P14 | Draft | Independent security review, approval, server-side kill switch and incident rehearsal |

All gates OPEN. Next: rerun combined CI; establish approved isolated staging scope and inventory (previous SQL connection timed out; never substitute production); specify enrollment and recovery separately from ballot verification; review upstream dependency lock and integrate proof verification with transactional persistence. Keep public boundary nonnumeric. Production activation requires separate approval after all gates pass.

The profile preview uses temporary keys in page memory. Its choices are local simulations, not verified ballots. The proof, database and result fixtures remain separate experiments. No real voter records, account data or production migrations are authorized.
