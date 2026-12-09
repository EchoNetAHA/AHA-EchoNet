# Bildefabrikken V5 — Runway

Server-only submission and status client, disabled by default. Explicit model selection supports Runway GPT Image 2.6 Flare and Sunburst, preserving the requested square PNG, background, quality and single output. This is an explicit model choice, not automatic fallback from OpenAI.

Before submission, the client requires a trusted authorization callback for the exact provider and payload, creates a private exclusive task directory and writes an intent receipt with a request hash. The returned Runway UUID is persisted separately. A repeated submit with the same local task ID fails even after an ambiguous network failure. The caller must reuse the original durable task ID; this is not provider-side idempotency. A crash or power failure during file persistence may still require manual reconciliation.

Status reads use the stored UUID and a GET request, not a second POST. Runway documents polling at intervals of at least five seconds; the caller must implement this cadence and bounded waiting. The output URL is private and ephemeral. No automatic fallback, cancellation, refund, download or resubmission is implemented.

Next: bind provider/model and exact payload to the verified job quote, integrate the Runway asynchronous state machine with the durable queue and worker, implement approved output-host download and full file validation, then store the original. Do not fetch arbitrary URLs or forward authorization headers to asset hosts. No real provider call has been made. Current tests use mocked HTTP only. Live activation requires authenticated operator, verified price/limits, secrets and persistent private storage.

References:
- https://docs.dev.runwayml.com/api/
- https://docs.dev.runwayml.com/assets/inputs/
- https://docs.dev.runwayml.com/assets/outputs/
- https://docs.dev.runwayml.com/api-details/sdks/

Test: node --test tests/bildefabrikken-runway.test.mjs
