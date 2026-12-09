# Bildefabrikken V13 – isolated server simulation

Fixes V12's shared global nav/footer regression by loading ahaModules.js and ahaGlobalNav.js in the new page. Existing CI assertions unchanged.

server/ahaBildefabrikkenSimulation.mjs exports createBildefabrikkenSimulation({directory,operatorToken,stepMs}). The service uses an exclusive, dedicated private durable queue and a non-live simulated adapter. Its HTTP routes accept a bearer token supplied by a trusted operator, not an AHA local profile label. Use a random strong server-side secret and bind only to a private loopback interface for local staging. No public deployment, no CORS, no provider keys, no real images or monetary authorization.

GET /bildefabrikken/simulation/jobs lists simulation summaries.
POST /bildefabrikken/simulation/jobs accepts only count (1–20) and durationMinutes (1–120).
GET /bildefabrikken/simulation/jobs/:id reads durable progress.
POST /bildefabrikken/simulation/jobs/:id/stop cancels queued work; in-flight simulated step can finish.
Only one active job; at most 100 persisted jobs. Unknown/unfinished work blocks new jobs until reconciliation. Restart preserves queue state, but does not automatically resume interrupted tasks. No public AHA server mount or browser connection is implemented. The standalone service must be started by a trusted staging harness; never reuse a real production queue. Simulated ready tasks are explicitly counted as simulatedCompleted, with realImages always zero.

Tests bind ephemeral loopback HTTP servers, exercise authorization, start, polling, stop, input bounds and rejection of paid fields. They do not contact providers. Live authentication integration, server-side inventory/brief binding, quote and total account budget, restart reconciliation, authenticated frontend session, mandatory QA and deployment still required. V12 Start/Stop in the browser remain disabled.
