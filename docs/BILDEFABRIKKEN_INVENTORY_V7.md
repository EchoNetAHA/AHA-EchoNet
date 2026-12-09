# Bildefabrikken V7 — Fysen inventory

Read-only adapter for Fysen's existing apps/web/scripts/dish-image-queue.mjs. It uses the canonical exact IDs, aliases, image paths, file existence and candidate holds instead of a competing registry. Run only against a trusted, reviewed, clean local Fysen checkout with installed dependencies, pinned to an exact commit.

Usage: node scripts/bildefabrikken-fysen-inventory.mjs TRUSTED_CHECKOUT COMMIT [external-holds.json]

Optional external holds are an array of canonical dish IDs reviewed against open PRs, earlier image archives and concurrent jobs. The importer verifies row uniqueness, status totals and completeness of the queue/held/productionQueue subsets. It preserves master images; routes thumbnails to upgrade, broken references to repair, and registered or externally held candidates to recovery. Missing dishes without holds are review-new, not authorized orders. Reservations in the output existing list are not proof of image coverage.

No new production requests are emitted. Fysen's native master requirement is at least 1600 x 1600; current 1024 x 1024 planner and archive cannot meet it. Do not upscale to pass. Production remains disabled until provider-native resolution, format conversion, accurate dish briefs, verified pricing and current cross-project reservations are implemented.

The checkout runner requires a trusted local checkout and git; it executes the canonical script, not untrusted downloaded code. The connector session has inspected Fysen's source but has not executed the checkout runner against actual files. Unit tests use synthetic reports. Automatic cross-repo scheduling and History Go/Paradisavisa adapters remain.

References:
- https://github.com/Paradispartiet/fysen/blob/main/apps/web/scripts/dish-image-queue.mjs
- https://github.com/Paradispartiet/fysen/blob/main/apps/web/scripts/dish-image-candidate-holds.json
- https://github.com/Paradispartiet/fysen/blob/main/scripts/check-dish-image-source.mjs
