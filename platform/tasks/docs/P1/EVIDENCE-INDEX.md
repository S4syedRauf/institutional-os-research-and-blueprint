# P1 preserved evidence index

`P1-partial-transaction-evidence.tar.gz` contains96 original files with per-file sha256 manifest and verified byte-identical round trip. It includes original baseline298/78, first red5/2, green7, initial full305/78, review mutation1/7, focused8, final full306/78, raw commands/exits/JSON, and all independent original reports.

`BACKEND-DISCOVERY.md.gz` and `IDEMPOTENCY-DESIGN-REVIEW.md.gz` preserve original report bytes, including Markdown two-space line breaks that git diff --check reports as trailing whitespace. Decompress with gzip -dc; do not edit an original report merely to pass whitespace checks. The same original bytes are also in the archive. The new compressed representation is a docs-only correction after the first preservation commit, not a rewritten verdict.

`TRANSACTION-SOURCE-REVIEW.md` is the original static Request Changes report. `REVIEW-RESPONSE-2026-12-03.md` is the separately authored parent response and final306/78 verification, not an independent approval. `FRONTEND-DISCOVERY.md` is original; its line154 workflow-root mistake is corrected append-only in decisionD52.

No P1 acceptance or local browser/compose proof. The draft PR receipt records actual CI; source fingerprint is intentionally not disguised by hand-edited output.

Skills: Applied lossless evidence documentation and Git verification. Unrelated skills retain explicit individual scan reasons.
