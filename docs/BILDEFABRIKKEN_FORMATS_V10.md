# Bildefabrikken V10 – native production formats

Explicit formatProvider in the planning manifest chooses project defaults: OpenAI Fysen 2048x2048; Runway Fysen 2560x2560; maps 1536x1024 (OpenAI) or 1920x1280 (Runway), with supported portrait override; editorial 2048x1152 (OpenAI) or 2560x1440 (Runway). Fysen and map artwork require transparency; editorial defaults to opaque 16:9. AHA and party defaults can be overridden within the provider allowlist. These are conservative selections from current documentation, not proof of account entitlement or successful live generation. OpenAI flags larger sizes as experimental; verify the exact model and resolution in staging.

Legacy manifests retain the dry-run 1024x1024 format for compatibility; live adapters now enforce project format. Runway uses its own exact documented dimension strings, not OpenAI Batch JSONL. Runway receipts retain the requested native size and model; legacy receipts without this evidence require reconciliation. Both adapters reject a PNG whose header differs from the exact ordered dimensions. Shared original archive records requested size and actual header width/height; original files are not resampled. PNG checks still do not establish full decoding, alpha content, visual quality or native detail provenance.

The Fysen inventory still emits no production candidates: the resolution profile removes one design obstacle but does not clear inventory, budget and authorization gates. Provider selection must be durably bound to job, exact payload and quote before activation. No live call has been made. Test fixtures are synthetic headers, not real images.

Sources checked 2026-12-08:
- https://developers.openai.com/api/reference/resources/images/methods/generate
- https://developers.openai.com/api/docs/guides/image-prompting
- https://docs.dev.runwayml.com/assets/inputs/
- https://docs.dev.runwayml.com/guides/pricing/

Test: node --test tests/bildefabrikken-formats.test.mjs
