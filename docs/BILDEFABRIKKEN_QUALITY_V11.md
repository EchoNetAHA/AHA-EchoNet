# Bildefabrikken V11 – technical image QA

A read-only audit of the private original archive. The report is a separate new file, never overwrites originals or metadata, and never approves publication.

Usage: node scripts/bildefabrikken-quality.mjs PRIVATE_ARCHIVE EXPECTATIONS.json REPORT.json

EXPECTATIONS.json maps each task ID to its trusted expected background ("transparent" or "opaque"). Supply these values from the exact authorized order, not the image itself. Missing expectations require review.

Checks: recorded SHA-256 and byte length, ordered native dimensions, PNG chunk CRCs, bounded decompression and pixel reconstruction for 8-bit noninterlaced RGB/RGBA, actual transparent/partial/opaque pixel counts, visible alpha bounding box and edge contact. Exact file and normalized decoded RGBA pixel hashes identify duplicates in the audited archive, including differently compressed images. Invisible RGB is normalized; color profiles, visual similarity and semantic duplicates are not evaluated. Edge contact is a warning, not proof of a cropped motif.

Unsupported PNG encodings (including indexed color, 16-bit, interlace, tRNS and animation), damaged or incomplete files, missing expectations and metadata mismatches require technical review. Empty images and background violations fail technical assessment. No automatic regeneration, deletion, conversion or publication. A technical pass still requires visual editorial approval. The decoder is deliberately limited, not a general-purpose PNG conformance validator; full independent decoder verification remains advisable before live activation. Audit must run on a trusted private archive without concurrent untrusted writes.

Six tests generate actual synthetic decodable PNGs, including different compression/filter encodings and CRC corruption. No live image or visual inspection is asserted.

The V11 audit is an independent offline tool, not yet a mandatory worker or UI gate. Next integrate trusted request expectations, review status and controlled derivatives into the authenticated production pipeline. Perceptual comparison, geographic/semantic/visual review and AVIF/WebP derivatives remain.
