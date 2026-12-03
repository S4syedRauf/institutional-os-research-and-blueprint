# B0-F02 — genuine diagnosis evidence

The eight-section report is `../../audits/B0-F02-DIAGNOSIS-REPORT-2026-12-03.md`; latest scope is `../../plans/23-B0-F02-AUTHORISATION.md`. No repair, merge or B1 is performed. Source/cache fingerprint differs honestly; cached outputs are untouched.

`B0-F02-raw-evidence.zip` losslessly contains untouched baseline logs/reports/exits, diagnostic-contract red/green proof, every numbered reproduction01–18 raw command/report/drill output, ordered candidate-a/b/c raw captures and source/restored manifests, available genuine synthetic source dumps matched by manifest SHA-256, final static proof, external local-only trust report, source hash ledger and independent review notes. `EVIDENCE-MANIFEST.json` lists every original file's size/hash; `ARCHIVE-VERIFICATION.json` records lossless read-back verification and archive hash. Private working-state notes are not packaged. Any database passwords present in raw logs are already public, explicitly synthetic fixture defaults from the existing test/CI configuration, not production credentials. No real student data or generated cached output is added.

`captures/` exposes the pre-COMMIT JSON files without requiring extraction. `RUN-LEDGER.json` retains all completed run counts and six mismatches. `INSTRUMENTATION-REVIEW.md` and `CAUSAL-REVIEW.md` preserve independent read-only conclusions and parent dispositions. All files here are evidence documentation under the existing `/docs/` fingerprint exclusion; no inclusion rule is changed.

From `platform/`, reproduce the real pre-fix regression:

```bash
mkdir -p /tmp/f02-capture
IOS_RESTORE_DIAGNOSTICS_DIR=/tmp/f02-capture pnpm exec vitest run db/test/restore-probe-ordering.test.ts
```

This test is intentionally RED until the owner authorizes the reviewed correction. It creates synthetic source and separate restored DBs, compares real manifests, then invokes the unchanged ios_app checker with a valid staff fixture account. Do not suppress, mark expected-failure or substitute a privileged probe.

The numbered harness is also preserved as `reproduce.py`; its current absolute paths document the actual run environment, not a portability fix. Original eight restore-test assertions and global serial-file concurrency remain unchanged. Harness completion0 does not imply child-suite success; individual exits/reports are authoritative. The11 pre-fix full-suite greens06–16 were followed by red17 and are not ten post-fix acceptance runs.

The PostgreSQL capture proves projected text ordering: original replay99, numeric-column observation232, actual Sort Key `((audit_event.seq)::text) DESC`. Manifest/restored/expected triple231:231:232, INSERT RETURNING232. All observations occur before the existing COMMIT. The privileged observer's committed state excludes the uncommitted probe; actor-visible aggregate includes it where RLS permits. Sequence last_value254 belongs to audit_event.id, not tenant seq.

The specifically planned S2 `restore_implausibly_fast` no-op/plausibility negative control is not implemented and cannot be falsely confirmed intact. Existing RLS/tamper/restore assertions are unchanged and their genuine outcomes are in the raw suite reports. No ten post-fix runs, current cache re-stamp or final green fix-head CI is claimed.
