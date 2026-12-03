# P0 corrected-source re-stamp evidence

## Provenance and actual result

Source commit: `26f35b85aecd6f166cda9ed5d71f7e35cb5904e4`. Genuine run: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47039584685 . Overall FAILURE. Test job144024242164 fails only `Trust report must equal the committed file` after full-suite/root283/web78 and trust generation pass. Its stale report states exactly `unverified browser-signin browser evidence code digest is stale`. Compose job144024242422 succeeds: Chromium7/7,0failed/skipped/retries/flaky,11browser-signin matches,live12proven/0failing/3unverified,equality and teardown pass. No workflow rerun occurred.

Fresh code fingerprint: `d064044c2fb9c47720a45a69856b84cc89cf395d8d1b1f777e8da9cdb095b272`.

Artifact browser envelope SHA256 and imported cache SHA256 are identical: `7228b4b8e68aa9692d9ee339b60fce0c2c9635e8ae01ad909967328460bf1815`. This is that genuine compose artifact, not locally stamped JSON.

## Unchanged generator procedure

Use raw unit-test-reports/root.json and web.json from that same source run, both entirely passing. Retain the existing portability workaround: execute unchanged `scripts/trust-report.ts` at `/home/runner/work/institutional-os-research-and-blueprint/institutional-os-research-and-blueprint/platform` with the authentic browser envelope at its ordinary cached path and the source commit checked out. The raw test names contain that absolute root; they are not rewritten. Preserve prior generated output externally before clean regeneration; the parked portability defect is not changed.

The existing generator writes totals12/0/3 and browser-signin proven11matches, with authentic source26f35b8/date2026-12-03T05:01:26.000Z metadata. A second clean replay with identical inputs produces byte-identical output. Copy both generated outputs byte-for-byte into the feature working tree. Immutable hand-authored trust input SHA256 remains `a95262325d8c66e584ac7426132d65365adaf8b5cb965f602065a05f038eafc5`.

## Raw archive

`P0-source-CI-and-restamp.tar.gz` preserves complete ci-source/ and restamp/ directories, including actual API result/jobs, raw logs, unit/browser always-upload artifacts, generator/replay logs and prior cached report. `SOURCE-CI-ARCHIVE-SHA256.txt` records its checksum. Extracted directories were compared recursively byte-for-byte to both originals with `diff -qr`, exit0. This archive is separate from the earlier genuine red/green baseline archive and immutable historical diagnosis bundles.

A further local post-import full verification (not counted toward the ten-run gate) passed root283/29files,web78/12files,typecheck0/lint0; raw reports/logs/exits remain under the external `p0/restamp-verification/` directory for inclusion in the final stability archive. Four existing web lint warnings are unchanged. No local browser or Docker result is claimed.

## Limits

This re-stamp is evidence refresh, not P0 closure. New-head all-green CI, ten serial unchanged-code full suites, green-only integration and verified main CI are still required. Specific historical S2 plausibility/no-op control and wider production hardening are not certified by these selector totals. The historical diagnosis audit is untouched.

**Skills:**20APPLY skills loaded and individually listed in `SKILL-SCAN-2026-12-03.md` govern verification, documentation and safe Git integration. The108NOTAPPLICABLE skills have individual phase-specific reasons there and must be reconsidered before their triggers; the scan records conflict precedence.
