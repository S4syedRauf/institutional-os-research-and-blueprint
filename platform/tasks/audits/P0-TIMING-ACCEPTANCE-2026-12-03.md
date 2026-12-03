# P0 restore timing continuation — evidence record, 3 December 2026

## Current verdict

**P0 OPEN; P1 NOT STARTED.** This is an append-only record, not a production verdict or final acceptance. PR6's numeric fix genuinely passed ten unchanged full-suite pairs and final CI47042851289 before merging as f926c5c. Main CI47043501543 then failed the existing restoreMs>0 assertion during trust-report execution. That separate measurement defect blocks progression. Prior audits and raw failures are preserved unchanged.

The main-failure audit is `P0-MAIN-VERIFICATION-FAILURE-2026-12-03.md`. Its lossless integration archive is `../docs/P0/P0-integration-main-failure.tar.gz`, SHA256 `bbafe2acf0ce42ed5fffdb427b441693b10f2564b707590259f37e23859b28f3`. No failing trust output was imported and no CI was manually rerun.

## Contract and scope

Directive: `../directives/P0-restore-timing.md`, including the six explicit reviewed contracts. Existing strict restore assertions, numeric query qualification, audit-probe role/context/expectation, migrations, immutable trust input, generators, workflow, frontend and dependencies are unchanged. Production changes are one shared TypeScript clock and scoped elapsed replacements in shell/checker; UTC timestamps and Date.now probe identity remain wall-clock values.

The shell exchanges unsigned decimal monotonic nanoseconds between same-host Node processes, preserves bigint precision until subtraction, then emits fractional finite nonnegative ms. Each timing call has an explicit checked failure path under the shell's existing set -uo pipefail (no set -e). Checker uses --started-ns, rejects --started-ms, and direct invocation without a start measures checker-only monotonic elapsed time. Total ends after optional anchor verification and is assigned once to durationMs/totalMs. `anchor.ms` is an additive measurement of real verification. Supplied dumpMs may legitimately be zero because no dump interval was measured.

Intervals include helper startup/scheduling after the PG operation; they are not pure syscall timings, production latency or sized RTO claims. The original CI captured no wall endpoints, so its specific external clock-change cause remains UNKNOWN. The deterministic backwards-clock test proves the vulnerable measurement path, not NTP causation.

## Baseline and test-first evidence

Fresh unchanged baseline at mainf926 passed root283/29 files and web78/12 files, zero failed/skipped. Raw baseline precedes production timing changes.

Initial new-test run at unchanged production source: backwards date +%s%3N input completed actual PG17 dump/restore, manifest hash/content digests, readiness, least privilege, reconciliation and audit probe; result ok=true but dumpMs=0/restoreMs=0. The strict positive assertion failed. The helper did not exist, so unit collection failed; forced-helper test obtained exit0 instead of3 because no helper was yet called. New anchor fixture incorrectly treated generateAnchorKeyPair as filesystem-writing and omitted privateKeyPem, causing a fixture TypeError. This is preserved as a TEST FIXTURE ERROR, not causal timing evidence. Reviewed prose contracts were appended after initial tests but before production implementation; that procedural gap is disclosed, not backdated.

Corrected fixture was rerun before production changes. It used a real Ed25519 keypair/privateKeyPem and real store/database verification. Backwards-clock and refusal tests remained red; real anchor verification passed but no anchor.ms existed, so its new measurement assertion failed. Test-only fs-read delay preserves actual manifest bytes/signature/database verification and ensures a pre-anchor total cannot pass by unrelated launch overhead. No fake PG, weakened assertion or expected-failure marker is used.

```text
Initial new tests: 2 files failed; 3 tests failed plus missing-helper collection failure.
Corrected real tests: 1 file failed; 3 tests failed.
backwards real restore: status0, DRILL CHECK OK, dumpMs0, restoreMs0; strict >0 fails.
forced clock dependency: expected3, received0 before helper exists.
corrected real anchor: status0, anchor.ok=true; anchor.ms undefined before implementation.
```

Raw attempts: `/home/ubuntu/institutionos-review/p0/timing/red/` and `red-corrected/`; no failed run counts toward acceptance.

## First scoped green and static checks

After the minimal helper/shell/checker implementation, focused command:

```sh
pnpm exec vitest run db/test/monotonic-clock.test.ts db/test/restore-drill-timing.test.ts --reporter=verbose --reporter=json --outputFile.json=<external>/tests.json
```

Actual result: 15 tests passed, 0 failed, 0 skipped, exit0. Unit cases include fractional ms/full bigint precision, reversed/negative/malformed/nonfinite refusals, separate real Node processes and unsafe checker CLI rejection. Real measured results:

```json
{"backwards":{"status":0,"dumpMs":431.046759,"restoreMs":534.85158,"digestMs":11.801142,"chainVerifyMs":7.156831,"durationMs":4233.078232,"totalMs":4233.078232}}
{"failed-clock":{"status":3,"result":null}}
{"anchored":{"status":0,"anchorOk":true,"anchorMs":3065.608001,"durationMs":6894.744329,"totalMs":6894.744329}}
```

`pnpm typecheck`, `pnpm lint`, `bash -n ops/backup-restore-drill.sh`, `git diff --check` each exit0. Root lint uses max-warnings0; web retains its four existing warnings/zero errors, not described as warning-free. Immutable trust/checks.json SHA256 remains `a95262325d8c66e584ac7426132d65365adaf8b5cb965f602065a05f038eafc5`. Original restore/probe-ordering test files and generated trust/browser outputs have no diff.

## Remaining gates

Complete new root/web suites, build and strict timing-file typecheck are running separately; their conclusions will be appended only after actual results. Independent implementation review is read-only; no reviewer runs SQL/tests while parent owns serial DB verification. Fresh genuine source CI/browser re-stamp, a NEW ten-run unchanged-source full-suite gate, final-head all-green CI, green-only integration and real main CI are still required. Original numeric ten-run proof does not apply to new timing source. P0-F03 readiness workflow clock and B0-F01 generator portability remain parked; no owner input is required for authorized P0 repair.

**Skills:** The 20 individually marked APPLY skills were reloaded and govern cause-first/test-first repair, real evidence, independent review and safe Git integration. The 108 NOT APPLICABLE skills retain individual reasons in `../docs/P0/P0-TIMING-SKILL-SCAN-2026-12-03.md`; new triggers require reclassification before work, not retroactive claims.

## Full verification and independent review receipt — 2026-12-03T05:56Z

The complete post-fix commands have finished, not inferred from focused tests:

```text
root: Test Files 31 passed (31); Tests 298 passed (298); failed0/skipped0; exit0.
web:  Test Files 12 passed (12); Tests 78 passed (78); failed0/skipped0; exit0.
pnpm build: exit0, built in1.30s.
strict tsc on helper/new tests (NodeNext, ES2022, strict): exit0.
prior pnpm typecheck/lint/shell syntax/diff checks: exits0/0/0/0; four existing web warnings.
```

Independent review `../docs/P0/P0-TIMING-IMPLEMENTATION-REVIEW.md.gz`: **Approve — static review, subject to required execution gates**, no critical/major blocker. Original design Request Changes report is preserved in `P0-TIMING-DESIGN-REVIEW.md.gz`; its six contracts are now addressed without rewriting its verdict. New exact baseline after repair is298root/78web, not283. The NEW ten-run gate remains unperformed; current browser cache is deliberately untouched until genuine new-source CI artifacts exist. No main integration or P0 completion claim.

**Skills:** Applied verification/review/documentation/Git skills within the complete20APPLY timing scan; these fresh outputs support only the stated local/static conclusions. The108NOTAPPLICABLE skills retain their individually stated reasons and no local browser/compose result is claimed.

## Published local evidence archive

`../docs/P0/P0-timing-baseline-red-green.tar.gz` preserves all168completed baseline, both red attempts, first-green, full/static verification, probe captures, diff and independent reviews. SHA256 `d7b810dcc5aaad7f8a8533037bf4cdf994a9f9dd58490efd265f90f6bc96c00e`; extraction compared every file byte-for-byte successfully. Private-key marker scan found no key material; signing keys stay in untracked synthetic test temp directories, not the archive. Original main-failure archive is separate and unchanged.

**Skills:** Applied evidence-preserving verification and Git documentation skills before archival/staging. All108NOTAPPLICABLE dispositions remain in the complete timing scan; no unrelated operation was introduced.

## Pre-commit documentation preservation

First staging attempt stopped before commit/push at `git diff --cached --check`: the independent design report's Markdown line3 has its original trailing spaces. No functional test or CI run occurred in this preflight. Store both independent reviewer reports as lossless `.md.gz` instead of trimming authentic bytes; decompressed contents compared byte-for-byte with external originals. The timing evidence tar already contains original report bytes. Source/tests and measured green results are unchanged.

**Skills:** Applied Git hygiene and evidence-preserving debugging to this documentation-only preflight; no red was retried or miscounted. The remaining108 skills stay NOT APPLICABLE for the reasons in the complete scan.

## Genuine source CI and generator-only output refresh — 2026-12-03T06:04Z

Source `e91aa1b834268404ca6ce34069bdf5b162e91d2b` pushed; PR7 https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pull/7. Actual source CI https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47046487235 completed FAILURE: test144047424488 failed ONLY committed-report equality after both full suites/trust execution; compose144047424881 SUCCESS including real Chromium7/7/both controls, live trust12/0/3/equality, DB-down/recovery/edited-history and teardown. Unit build/audit skipped after equality failure; no manual rerun. Watcher completion exit0 is not CI success.

Exact stale-evidence negative control:

```text
unverified browser-signin browser evidence code digest is stale
+ "reason": "browser evidence code digest is stale"
```

Same-run downloaded unit reports: root298passed/0failed/0skipped; web78passed/0failed/0skipped. Genuine envelope sourcee91aa1b/run47046487235/digest `baf85981f2e0dd8ead8c98b1ef1d858fbc2afe570e6ef6da92fe6789b2a6fd2f`; Chromium7/7,0failed/skipped/retries/flaky,errors[]. Digest before timing repair wasd064044c2fb9c47720a45a69856b84cc89cf395d8d1b1f777e8da9cdb095b272. Existing fingerprint filter and immutable trust manifest unchanged.

Only this same-run passing browser envelope is copied byte-for-byte. Regenerate trust with unchanged scripts/trust-report.ts from its genuine root/web reports at their exact absolute CI checkout root, detached sourcee91. The previous26f replay worktree (including its modified genuine caches) was MOVED intact to `/home/ubuntu/institutionos-review/p0/ci-replay-original-26f35b8`; no force/reset or data deletion. New exact-root source checkout retains full source ancestry. Clean generator output binds commite91/date2026-12-03T05:57:59.000Z/totals12/0/3; second generator replay byte-identical. No local/failing unit trust output or locally stamped browser evidence is imported.

```text
browser-signin = proven; 4 mocked selectors and 7 live Chromium proofs passed; matched11.
GENUINE_REPLAY_BYTE_IDENTICAL: e91aa1b, 2026-12-03T05:57:59.000Z, proven12/failing0/unverified3.
envelope SHA256 07b6bcb0a7551fa25b6a0588ec9df5b15e29eed45560ffc6f18caf6855caf6f9
trust SHA256 d6f69b50c701718be937b36729e8167e906d4f4fbb24d9f96f2bae3d52ff1205
```

Post-import full local verification is separate and currently running; no assumption of its success. New-head CI, NEW ten-run unchanged-source acceptance and green main remain open; P1 unstarted.

**Skills:** Applied genuine-CI/verification/Git/research-free debugging guidance from20APPLY scan to assess source artifacts and replay outputs without forgery. The108NOTAPPLICABLE skills remain individually justified; no local browser or production guarantee is claimed.

## Post-import verification receipt — 2026-12-03T06:07Z

```text
root31files/298passed, failed0/skipped0, exit0.
web12files/78passed, failed0/skipped0, exit0.
pnpm typecheck exit0; pnpm lint exit0 (four existing web warnings, zero errors).
```

Genuine source CI/replay archive `../docs/P0/P0-timing-source-CI.tar.gz` SHA256 `c942b631b49abf04f6c183ca5cc48161e8385c15432020d7a0c571f6c757bc47`: extracted source CI directory recursively byte-identical and replay output compared successfully. Only genuine generated outputs and related evidence/ledgers changed since sourcee91; protected source/tests/input/workflows unchanged. New-head CI and NEW ten unchanged full suites are next, not yet proven.

**Skills:** Applied fresh verification and evidence-preserving Git disciplines before the output commit. All108NOTAPPLICABLE skills retain individually recorded reasons; no production or local browser claim.

## New unchanged-source ten-suite gate and green CI — 2026-12-03T06:26Z

Output-only commit `42daf980bac1e47136efaa88e1016b64b098c649` is pushed on PR7. Actual CI https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47047664562 completed SUCCESS: test144051360250 SUCCESS; compose-e2e144051361129 SUCCESS. Typecheck, root max-warnings0 lint, both full-suite executions, both trust equality gates, build and production dependency audit passed. Genuine Chromium7/7, both negative controls, no retries/flaky/skips, live12/0/3/browserproven11, DB-down/recovery/no-restart and edited-history refusal passed. No local browser or production deployment claim.

```text
P0 RUN 1 RESULT {"run":1,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 2 RESULT {"run":2,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 3 RESULT {"run":3,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 4 RESULT {"run":4,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 5 RESULT {"run":5,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 6 RESULT {"run":6,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 7 RESULT {"run":7,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 8 RESULT {"run":8,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 9 RESULT {"run":9,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 10 RESULT {"run":10,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":298,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 TEN-CONSECUTIVE-FULL-SUITES GATE PASSED; not a merge or production verdict.
```

All326tracked non-documentation files, including source, tests, configuration, workflows and generated caches, remained hash-identical throughout the NEW streak. Final inventory independently matches the complete current tracked inventory; every actual raw root/web JSON confirms298/78, success=true, failed0/skipped0. Harness SHA256 `50fa3640104eccd7070148c8d1133c29dea851d7b8bc593722f79d91ffcb2538` unchanged. New-source browser fingerprint remains `baf85981f2e0dd8ead8c98b1ef1d858fbc2afe570e6ef6da92fe6789b2a6fd2f`; generated browser/trust outputs and immutable manifest unchanged from42daf98. All attempts are retained; the earlier numeric streak is not counted here.

Fresh CI also exposes invalid readiness timing, preserved under P0-F03: `ASSERT OK: the API never restarted (RestartCount 0, StartedAt unchanged) and 503 arrived in -125ms`. HTTP503/no-restart checks are genuine, but negative elapsed is NOT latency evidence; cause UNKNOWN. Do not attribute it to NTP or claim this monotonic restore repair changed the untouched workflow timing. Resolve that separately before P12.

**Current integration verdict:** required local ten-suite and new-head CI gates are proven; final documentation-head CI, exact-head green-only merge and actual main push CI remain pending. P0 is NOT CLOSED and P1 is NOT STARTED at this receipt. Original red CI and prior audit verdicts are unchanged.

**Skills:** The reloaded20APPLY skills govern fresh verification, independent evidence review, safe Git integration and accurate records. Every108NOTAPPLICABLE skill retains its individual reason in the complete timing scan; no unrelated implementation or production claim.

## Final documentation preparation — 2026-12-03T06:29Z

Fresh final-static pnpm typecheck/lint/build each exit0; shell syntax, diff and protected source/test/input/cache checks exit0. Ten RESULT lines in this audit were byte-compared against the raw console and all10match exactly. Independent evidence review accepts the stated local/new-head scope with no critical/major evidence defect; original review and parent response are preserved separately. Its one unsupported before-P1 deadline for parkedP0-F03 does not override the owner/recorded P12 deadline, and negative readiness remains invalid latency evidence.

A PR body preservation preflight stopped because the local source draft contains raw ANSI ESC controls but the actual API body uses literal `^[` display text. This is a comparison-fixture mismatch, not evidence of a changed PR or failed CI. After exactly that escaping transformation the text agrees. Preserve the actual API body byte-for-byte now before an append-only acceptance comment; do not edit either original or pretend the unavailable historical API body was compared. All earlier source/red/green evidence remains intact.

**Skills:** Applied cause-first verification, spec-compliance review and evidence-preserving Git documentation. All108unrelated skills retain individually recorded NOTAPPLICABLE reasons; no new source or output change.

## Lossless timing acceptance archive

`../docs/P0/P0-timing-ten-run-and-green-CI.tar.gz` preserves826completed raw files plus its manifest: all ten numbered runs/reports/logs/commands/exits/probe captures, fixed hashes/final validation, actual green CI47047664562/logs/artifacts, post-import/final static checks, unchanged accepted harness, original independent review/parent response and actual PR API body/comparison receipts. SHA256 `a3152f00839f0142627dec275244e9c3184cabd5e15c9ab5a7672a9a553e2b71`; extraction recursively compared every selected file byte-for-byte successfully, private-key marker scan clean. Earlier numeric/main-failure/local-red/source-CI archives remain unchanged.

Original evidence reviewer report is additionally stored losslessly at `../docs/P0/P0-TIMING-ACCEPTANCE-EVIDENCE-REVIEW.md.gz`, decompression compared to original; parent scope clarification is `../docs/P0/P0-TIMING-ACCEPTANCE-REVIEW-RESPONSE.md`. This archive supports only the verified local/new-head scope; final documentation-head/integration/main execution are still pending.

**Skills:** Applied verification and source-preserving Git documentation before this final evidence commit. All108NOTAPPLICABLE dispositions remain individually reasoned; no real-data/production or local-browser claim.
