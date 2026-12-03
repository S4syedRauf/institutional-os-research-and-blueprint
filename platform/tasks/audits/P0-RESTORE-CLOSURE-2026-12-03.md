# P0 restore-probe acceptance — 3 December 2026

**Snapshot:** source correction26f35b85aecd6f166cda9ed5d71f7e35cb5904e4; genuine output importdf42e3968361668bb7059c1940ca732f85938490; counted unchanged-code head8a22a5467d0e143d1f5baec298605e4cfdaf0216. **Verdict at this snapshot: P0 test/stability acceptance PROVEN; phase integration NOT YET COMPLETE.** Final documentation-head CI, green-only merge and actual main CI remain required. This new report does not edit or relabel the historical diagnosis-only audit.

## Cause, red proof and smallest correction

The original `select seq::text ... order by seq desc` ordered the projected text alias lexicographically. Genuine failures measured `manifest_head : restored_max_seq : expectation = 231 : 231 : 232`; INSERT RETURNING232 and app-visible numeric aggregate232 coexisted with original read99. Staff/group_admin sees the full ledger; sampled student visibility explains intermittent old greens without requiring a concurrent writer. The diagnosis contains six local pre-COMMIT failures and a seventh genuine CI capture. Root cause was measured before repair; the genuine restored staff-actor regression was committed before the fix.

Fresh pre-change full baseline: root282passed/1failed of283, web78passed; sole red was the new restored-probe regression. The independent one-line review approved only qualifying the original ordering as `order by audit_event.seq desc`. Source26f changes exactly that original query line in `scripts/restore-drill-check.ts:260`, retaining `seq::text`, tenant predicate, ios_app/actor/RLS, expected head, all assertions, chain verification and COMMIT. No migration, selector, test weakening or framework change. Actual first post-fix proof: real restore regression1/1, root283/29files, web78/12files, typecheck0/lint0. Initial lossless evidence: `tasks/docs/P0/P0-red-green-initial.tar.gz` and its checksum file.

## Genuine re-stamp and actual CI

| Run / source | Actual overall | test | compose-e2e | Meaning |
|---|---|---|---|---|
| https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47039584685 /26f35b8 | FAILURE | Full root283/web78 passed; failed committed-report equality | SUCCESS: Chromium7/7, live12/0/3, equality | Correctly rejected old browser evidence with exact reason `browser evidence code digest is stale` |
| https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47040641810 /df42e39 | SUCCESS | SUCCESS144027807987; both full suites and trust equality/build/audit pass | SUCCESS144027808492; Chromium7/7/live12/0/3/equality | Genuine re-stamp accepted; not a rerun of the red run |
| https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47040839525 /8a22a54 | SUCCESS | SUCCESS144028477348; root283/web78, trust equality/build/audit | SUCCESS144028477603; Chromium7/7/live12/0/3/equality | Counted-streak head green after harness-only correction |

All downloaded green-run root/web reports have0failed/0skipped. Genuine Chromium envelopes each have7passed,0failed/skipped/retries/flaky and both negative controls, at digest `d064044c2fb9c47720a45a69856b84cc89cf395d8d1b1f777e8da9cdb095b272`. No Docker or browser was run in the sandbox. No red workflow was manually rerun.

Only source47039584685's passing same-run raw unit reports and its authentic new browser envelope were used for generator-only refresh. Envelope SHA256 artifact/cache: `7228b4b8e68aa9692d9ee339b60fce0c2c9635e8ae01ad909967328460bf1815`. Existing generator ran at the recorded CI checkout root without rewriting raw paths; clean replay was byte-identical. Generated metadata source26f/date2026-12-03T05:01:26Z;12proven/0failing/3unverified,browser-signin proven11matches. Immutable input SHA256 remains `a95262325d8c66e584ac7426132d65365adaf8b5cb965f602065a05f038eafc5`. Details and raw archive: `tasks/docs/P0/RESTAMP-EVIDENCE.md`, `P0-source-CI-and-restamp.tar.gz`.

## Ten consecutive unchanged-code full suites — all results

Command, from repository root:

```sh
node platform/tasks/docs/P0/full-suite-gate.mjs /home/ubuntu/newrepo/platform /home/ubuntu/institutionos-review/p0/stability
```

Each numbered run serially executes these commands, with separate raw verbose logs, JSON reports, command arrays and exit statuses; no concurrent DB agent or omitted run:

```sh
pnpm exec vitest run --reporter=verbose --reporter=json --outputFile.json=<run>/root.json
pnpm --filter @ios/web exec vitest run --reporter=verbose --reporter=json --outputFile.json=<run>/web.json
pnpm exec tsx scripts/trust-report.ts <run>/root.json <run>/web.json --out=<run>/trust.json
```

| Consecutive run | Root passed/failed/skipped | Web passed/failed/skipped | root/web/trust exits | Trust proven/failing/unverified | Browser |
|---|---|---|---|---|---|
| 1 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |
| 2 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |
| 3 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |
| 4 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |
| 5 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |
| 6 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |
| 7 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |
| 8 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |
| 9 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |
| 10 | 283/0/0 | 78/0/0 | 0/0/0 | 12/0/3 | proven11 |

Fixed-source manifest records8a22a54 and323tracked non-documentation files, including root workflows, runtime/tests/config, generated trust and browser cache. Every hash is checked before/after each run and after run10; final separate recheck found changed=[]; the harness's own SHA256 also remained identical. Local trust reports were written externally, never imported over genuine generated caches. Fresh post-import local verification outside the counted streak also passed root283/web78/typecheck0/lint0; four existing web warnings are disclosed, not errors.

The original harness invocation failed BEFORE ANY TEST because platform-relative Git paths were joined to the repo root (ENOENT `.dockerignore`). It is not a counted suite, green or red. Preserved error/diagnosis showed386missing paths. Minimal docs-only harness correction uses `git -C <repo> ls-files`, now complete root-relative inventory; syntax/preflight pass, no missing files. No product code/test/config/cache changed. The corrected harness was committed before counted run1. Raw failed preflight is included, not silently omitted.

Complete captured console (all ten runs, unedited):

```text
P0 RUN 1/10 START 2026-12-03T05:12:18.456Z
P0 RUN 1 ROOT exit=0
P0 RUN 1 WEB exit=0
P0 RUN 1 TRUST exit=0
P0 RUN 1 RESULT {"run":1,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 2/10 START 2026-12-03T05:13:31.884Z
P0 RUN 2 ROOT exit=0
P0 RUN 2 WEB exit=0
P0 RUN 2 TRUST exit=0
P0 RUN 2 RESULT {"run":2,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 3/10 START 2026-12-03T05:14:48.627Z
P0 RUN 3 ROOT exit=0
P0 RUN 3 WEB exit=0
P0 RUN 3 TRUST exit=0
P0 RUN 3 RESULT {"run":3,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 4/10 START 2026-12-03T05:16:06.801Z
P0 RUN 4 ROOT exit=0
P0 RUN 4 WEB exit=0
P0 RUN 4 TRUST exit=0
P0 RUN 4 RESULT {"run":4,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 5/10 START 2026-12-03T05:17:22.149Z
P0 RUN 5 ROOT exit=0
P0 RUN 5 WEB exit=0
P0 RUN 5 TRUST exit=0
P0 RUN 5 RESULT {"run":5,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 6/10 START 2026-12-03T05:18:34.243Z
P0 RUN 6 ROOT exit=0
P0 RUN 6 WEB exit=0
P0 RUN 6 TRUST exit=0
P0 RUN 6 RESULT {"run":6,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 7/10 START 2026-12-03T05:19:50.091Z
P0 RUN 7 ROOT exit=0
P0 RUN 7 WEB exit=0
P0 RUN 7 TRUST exit=0
P0 RUN 7 RESULT {"run":7,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 8/10 START 2026-12-03T05:21:04.296Z
P0 RUN 8 ROOT exit=0
P0 RUN 8 WEB exit=0
P0 RUN 8 TRUST exit=0
P0 RUN 8 RESULT {"run":8,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 9/10 START 2026-12-03T05:22:16.581Z
P0 RUN 9 ROOT exit=0
P0 RUN 9 WEB exit=0
P0 RUN 9 TRUST exit=0
P0 RUN 9 RESULT {"run":9,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 RUN 10/10 START 2026-12-03T05:23:30.548Z
P0 RUN 10 ROOT exit=0
P0 RUN 10 WEB exit=0
P0 RUN 10 TRUST exit=0
P0 RUN 10 RESULT {"run":10,"exits":{"root":0,"web":0,"trust":0},"root":{"passed":283,"failed":0,"skipped":0},"web":{"passed":78,"failed":0,"skipped":0},"trust":{"proven":12,"failing":0,"unverified":3},"browser":{"status":"proven","matched":11}}
P0 TEN-CONSECUTIVE-FULL-SUITES GATE PASSED; not a merge or production verdict.
```

## Review, archives, scope and continuation

Independent read-only review `tasks/docs/P0/INDEPENDENT-P0-REVIEW.md.gz` found no blocking implementation issue in the one-line fix, genuine prior regression, generator provenance or harness correction. Its Comment/pending-gates verdict is a historical review-time snapshot, not amended to predict subsequent success. Parent separately verified all ten results and actual fresh green CI. Preserve the review's Skills wording as its original text; parent phase scan still has20APPLY/108NOTAPPLICABLE, not only the reviewer's two directly used skills.

`tasks/docs/P0/P0-ten-run-and-green-CI.tar.gz` preserves every numbered raw report/log/command/exits/capture, fixed hash manifest, console, both green-run complete logs/jobs/artifacts, post-import static/full verification, preflight failure and independent review. SHA256: `30292f532f7bcbb6c013d91ef4b60c37d823293780b15ec5ccbe4bb0806e676c`. All archived directories were extracted and compared byte-for-byte with originals (`diff -qr`, exit0); raw console cmp exit0. This is separate from preserved initial red/green and historical diagnosis archives.

One new observation is parked, not hidden: re-stamp CI47040641810 prints DB-down elapsed **-432ms**, an invalid duration measurement whose cause is UNKNOWN; its HTTP503 and no-restart assertions still passed. Do not claim a negative duration as credible speed. Later same-code CI47040839525 records a credible positive137ms with API RestartCount0/StartedAt unchanged. Follow-up `tasks/follow-ups/P0-F03-readiness-clock.md` must resolve timing instrumentation before production, not bundle a fingerprinted workflow change into this one-line source repair.

Specific historical S2 plausibility/no-op control remains absent; B0-F01 absolute-path portability remains parked using its established workaround. This report proves the new master P0 restore/stability gate, not wider S2/B0/P12 closure, production readiness or permission for real data. Fictional hosted demo is unchanged. PR4 body preserved byte-identically; append-only historical receipt is https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pull/4#issuecomment-7368463198 . PR4 may be marked superseded only after P0 integration; PR3 remains untouched.

Decisions are D33–D39 in `tasks/decisions/DECISIONS-2026-12-03.md`; the timing follow-up decision is appended separately. Touched product file is only the original checker line, plus genuine generated outputs and evidence/ledger/directive/harness documentation. No migration/workflow/dependency/selector or UI change in this P0 correction. Final docs-head CI and green-only integration/main receipts are intentionally recorded as subsequent append-only evidence, avoiding a self-referential commit loop. After they pass, record closure on main and continue P1 without another approval stop. **Owner input needed: none for authorized P0 integration or P1 continuation.**

**Skills:**20APPLY skills were loaded and individually recorded in `tasks/docs/P0/SKILL-SCAN-2026-12-03.md`, governing minimal repair, serial verification, independent review, CI and safe Git integration. The108NOTAPPLICABLE skills retain individual reasons there and must be reconsidered before new triggers; recorded precedence resolves generic approval menus against the owner's continuous gated execution.
