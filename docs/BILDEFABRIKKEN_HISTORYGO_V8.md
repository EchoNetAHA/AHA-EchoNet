# Bildefabrikken V8 — History Go

Read-only importer for the proposed shared map-logo register in History Go PR #7786, data/places/map-logos.json. It does not activate images or edit History Go. Input must include a pinned source commit and all three arrays (approved, candidates, intakeVariants). It preserves all variants and exact canonical place IDs, rejects conflicting identities and duplicate paths, and requires visual approval of the exact Git blob plus a reference before classifying an image as approved. Unbound variants are kept separately for identity review.

Observed source snapshot: 9857590ea8418088437da8e9deec9a481dae5a26 — 21 legacy candidates, 16 intake variants, 22 distinct linked places, 1 unbound variant (Sagene kirke), 0 approved. This is an unmerged PR snapshot, not live coverage. Counts were inspected via GitHub; importer tests are synthetic, and actual binary files and canonical place records have not been verified by this adapter. Do not treat any absent entry as proof that a motif has not been produced.

Explicit target IDs absent from the register are review-new only, unless an external hold is supplied. No automatic generation requests are emitted. Before activation: reconcile main and all relevant open image PRs, inspect unbound candidates and archives, verify canonical IDs/names and actual blobs, document geographical reference and approved visual brief, and reserve against concurrent jobs. Preserve transparent background and correct geographic geometry. No guessed aliases. The present planner's square-only format may need adapting to the actual motif.

Test: node --test tests/bildefabrikken-historygo-inventory.test.mjs

Source: https://github.com/Paradispartiet/History-Go/pull/7786
