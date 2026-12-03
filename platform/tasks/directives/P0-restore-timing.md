# P0 — Blocking restore-duration measurement continuation

**Objective:** Measure real restore-drill elapsed durations with a monotonic clock so a wall-clock adjustment cannot turn a successful dump or restore into zero-duration evidence.

**Architecture and stack:** Keep original numeric-order correction, PostgreSQL17 forced-RLS restore path, all existing strict happy-path assertions and immutable trust manifest. Existing Node22/TypeScript/tsx supplies monotonic nanoseconds; no dependency, migration, UI or framework change. The bash entrypoint and TypeScript checker share one timing helper; raw UTC checkedAt remains a wall timestamp, not elapsed duration.

## Preconditions and authority

Latest continuous master24 authorizes repairing new blocking failures, not idling or moving past red main. Mandatory complete128-skill revalidation is `tasks/docs/P0/P0-TIMING-SKILL-SCAN-2026-12-03.md`:20APPLY loaded/108NOTAPPLICABLE individually reasoned, recorded precedence retained. Earlier P0 one-line-only limit applied to that reviewed source correction; this new main-blocking elapsed defect is separately directed/tested/reviewed. No generic optimization or unrelated repair is bundled.

P0 PR6 merged only after final docs3d260a8 CI47042851289 SUCCESS/bothjobsSUCCESS, yielding mainf926c5c. Main CI47043501543 then FAILURE: initial283/78 pass; subsequent trust-report raw root282pass/1fail,web78pass; exact happy-path failure `restore-drill.test.ts:225:35`, `expected 0 to be greater than 0` for restoreMs. Both trust equality gates reject honest10/2/3. Chromium7/7/bothcontrols passed with same digestd064…; DB-down/edited-history steps skipped afterredtrust. Historical ten greens were genuine but do not close a subsequently red main.

Cause boundary from code: bash computes dump/restore milliseconds from `date +%s%3N`; checker clamps negatives to0. This precisely makes a backwards wall interval violate existing strict>0 assertions. The actual CI has no captured clock endpoints, so the specific external clock-change cause remains unverified; deterministic real-script reproduction will prove the measurement vulnerability before correction. Never claim NTP causation without captured evidence.

GitHub automatically marked PR3 andPR4 merged/closed at05:33:53Z because their shared prerequisite commits entered main through PR6's merge. Parent did not invoke merge/close/edit on either PR, PR3 headb443bb1 unchanged and PR4 original body byte-identical. Do not repeat old open/unmerged claims as current truth. Preserve automatic state receipts.

## Inputs and outputs

Inputs: `/home/ubuntu/newrepo/platform/ops/backup-restore-drill.sh`, `/home/ubuntu/newrepo/platform/scripts/restore-drill-check.ts`, `/home/ubuntu/newrepo/platform/db/test/restore-drill.test.ts`, `/home/ubuntu/newrepo/platform/tasks/plans/24-MASTER-BUILD-PROMPT.md`, `/home/ubuntu/newrepo/platform/tasks/plans/25-TECHNICAL-ARCHITECTURE-GUIDE.md`, raw mainCI47043501543 `/home/ubuntu/institutionos-review/p0/ci-main/`.

Outputs: new helper `/home/ubuntu/newrepo/platform/scripts/monotonic-clock.ts`; helper tests `/home/ubuntu/newrepo/platform/db/test/monotonic-clock.test.ts`; real wall-clock fault regression `/home/ubuntu/newrepo/platform/db/test/restore-drill-timing.test.ts`; smallest shell/checker timing edits; append-only new audit `/home/ubuntu/newrepo/platform/tasks/audits/P0-TIMING-ACCEPTANCE-2026-12-03.md`; raw evidence `/home/ubuntu/institutionos-review/p0/timing/`, published losslessly under tasks/docs/P0/. Current PROGRESS/CHANGELOG/D-log updated honestly. Historical diagnosis and prior P0 audit unchanged.

## Refusals and constraints

Keep existing restore/manifest/digest/RLS/leastprivilege/reconciliation/anchor/audit_probe failures and nonzero CLI exit semantics. New helper rejects malformed/negative/nonfinite inputs or decreasing monotonic endpoints with stable `invalid_monotonic_time`; no `Math.max(0,...)` or fabricated positive duration. Commands failing during dump/restore stay failures. No changed `expect(...).toBeGreaterThan(0)`, skipped test, selector edit, hand-edited JSON, local browser spoof, real data/secrets, history rewrite or red merge. Commands use synthetic local DBs only; parent owns serial DB suites. Fingerprinted source changes require new genuine browser re-stamp and a new10-run unchanged-source streak.

## Plan and acceptance

- [ ] Full root/web baseline before implementation; preserve both even if known main timing red reproduces. Stop for any new unrelated unexplained failure.
- [ ] Test-first helper behavior: measured nanoseconds converted to fractional milliseconds without truncation/clamp; invalid/reversed clock fails. Name real mutation each test catches.
- [ ] Test-first real synthetic dump/restore via original shell with PATH date shim stepping `+%s%3N` backwards; old result must fail strict positive dump/restore assertions while all actual restore integrity checks run. No fake pg clients or rewritten existing tests.
- [ ] Implement minimal monotonic helper; use it for bash dump/restore/total start and TypeScript digest/chain/reconciliation/total durations. Keep UTC timestamps and probe business identity unchanged. Capture elapsed ends after all checks; preserve CLI compatibility explicitly or document its replaced elapsed-only argument.
- [ ] Fresh focused real regression/helper, full root+web, typecheck/lint/build; exact new counts derived, no stale283copied.
- [ ] Independent read-only source/regression review, no concurrent SQL/tests. Branch step/P0-restore-timing from actual currentmain, reviewable commits/newPR.
- [ ] Capture genuine new-source CI; preserve expected stale-browser trust rejection, same-run true browser/unit artifacts only; generator-only re-stamp. Never rerunredCIforluck.
- [ ] Commit genuine outputs, all-green new-head CI and TENserial unchanged-code full suites with exact updated counts/nofailed/skipped; genuine external trust12/0/3/browserproven each. Preserve every attempt.
- [ ] Publish new audit/rawproof, all-green final-headCI, green-only merge and real mainCI. Record merged/main evidence and latest nextstep onmain, then P1 without asking again.

Tools: `pnpm exec vitest run --reporter=verbose --reporter=json --outputFile.json=<external>/root.json`; `pnpm --filter @ios/web exec vitest run --reporter=verbose --reporter=json --outputFile.json=<external>/web.json`; focused files through rootVitest; `pnpm typecheck`; `pnpm lint`; existing trust/browser generators; actualGitHubCLI CI watcher and artifactdownload. Existing10-run harness verifies strict zero failures/skips and trust12/0/3 without assuming exact root count; final audit explicitly verifies actual new count. All raw results external to .reports cache until archived.

## Append-only findings

2026-12-03T05:41Z: main red is restoreMs0, not seq99. Prior ten greens and genuine finalCI are preserved; no postmerge completion claim. Main failure archiveSHA256bbafe2acf0ce42ed5fffdb427b441693b10f2564b707590259f37e23859b28f3 is losslessly verified. P0-F03's workflow readiness clock issue remains separate/parked; this continuation repairs only blocking restore measurement. Owner input needed:none within authorized repair/gates.

**Skills:**20APPLY skills are loaded and individually named in P0-TIMING-SKILL-SCAN-2026-12-03.md, governing cause-first/test-first correction, serial verification, independent review and safe integration. The108NOTAPPLICABLE skills retain individual reasons there and will be reconsidered before new triggers; specific continuous-owner and repository constraints win the recorded conflicts.

## Reviewed implementation contracts — 2026-12-03T05:50Z

The independent design review at `/home/ubuntu/institutionos-review/p0/timing/DESIGN-REVIEW.md` requested six explicit contracts. They are recorded now, before production implementation; they were not present in the original directive's prose before the initial test run, so that procedural gap is not backdated.

1. Resolve existing tsx launcher before the first clock call. Every shell timing command substitution is explicitly checked because the script does not use `set -e`; any failure refuses with exit 3 and `invalid_monotonic_time`, retaining stderr.
2. Helper API: `monotonicNowNs(): bigint`, `elapsedMilliseconds(start: bigint, end?: bigint): number`, `parseMonotonicNs(value: string): bigint`, `parseDurationMs(value: string): number`. CLI: `now` emits one unsigned decimal ns line; `elapsed-ms START_NS [END_NS]` uses positional decimal bigint endpoints, samples absent end on entry, emits fractional ms only. Malformed/decreasing/negative/nonfinite conversions emit stderr token and exit 3. No wall fallback, floor or zero clamp.
3. Checker accepts `--started-ns`, rejects `--started-ms` explicitly with stable timing refusal. No start means checker-only monotonic start sampled on entry. `--dump-ms`/`--restore-ms` remain finite nonnegative decimal durations; no supplied dump measurement means legitimate zero dumpMs.
4. Preserve full bigint endpoints until subtracting, then convert the difference to fractional milliseconds. A real independent-process now/elapsed test proves comparability on this host. Preserve ISO timestamps and Date.now probe identity unchanged.
5. Total end is captured once AFTER optional anchor verification; durationMs and timings.totalMs are assigned the same value. Anchor verification has an additive `anchor.ms` measurement to identify its real interval. The anchor test uses real signatures/store/database plus a controlled filesystem-read delay so a prefix total cannot accidentally satisfy the assertion through unrelated startup overhead.
6. Shell operation intervals include end-helper launch and scheduling overhead, not pure PG syscall timing. No exact latency or RTO claim follows from these small fixtures. Capture endpoints before result serialization and preserve strict existing happy-path assertions unchanged.

Initial red at unchanged mainf926: backwards real drill status0/DRILL CHECK OK/all integrity checks but dumpMs0/restoreMs0; forced helper test got0 rather than required3 (helper not yet invoked); unit collection failed because helper does not yet exist. Anchor fixture incorrectly treated generateAnchorKeyPair as filesystem-writing and omitted required privateKeyPem; this is a TEST FIXTURE ERROR, not anchor/timing regression proof. Preserve original red and re-run corrected fixture before implementation. No red counted as acceptance.

**Skills:** The reloaded 20 APPLY skills govern these explicit contracts, genuine red proof, checked failures and green-only integration. The 108 NOT APPLICABLE dispositions remain individually justified in the timing skill scan.
