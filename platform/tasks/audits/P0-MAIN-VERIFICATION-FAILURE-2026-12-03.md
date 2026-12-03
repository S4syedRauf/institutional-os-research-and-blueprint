# P0 post-merge main verification failure — 3 December 2026

**Current verdict: P0 NOT CLOSED; P1 NOT STARTED.** The genuine ten-suite gate and green PR-head evidence remain true historical results, but they do not override the newly failed main verification.

## Integration and actual state

PR6 was merged only after final head3d260a8 CI https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47042851289 completed SUCCESS with test144035281498 SUCCESS and compose144035281914 SUCCESS. Exact-head match and unchanged323tracked non-doc hashes were verified before merge. Merge commit is `f926c5c304e017d2feca0690ea0030bfdb7c06f0`, at2026-12-03T05:33:50Z. Source26f, genuine browser-source ancestry and final head are ancestors of main; history was not rewritten.

GitHub automatically marked PR3 andPR4 merged/closed three seconds later because their shared prerequisite commits became ancestors of main. No merge/close/edit command was issued for either PR. PR3 headb443bb185f4e3603758cf6ffd4a60cc25bb1e11b is unchanged; PR4 head00c67201ef5179f85696c55d9dadbf2a7b69e0db and original acceptance body remain byte-identical. Report their actual current states, not the earlier open/unmerged snapshots. Their historical red runs were not merged separately as red heads; the combined current P0 head had green required jobs.

## Actual main CI failure

https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47043501543 — eventpush, headf926c5c, completedFAILURE.

| Job | Actual conclusion | Failure / other results |
|---|---|---|
| test144037445430 | FAILURE | Initial full-suite step SUCCESS; subsequent existing trust-report execution has raw root282passed/1failed283, web78passed. Equality fails; subsequent build/audit SKIPPED |
| compose-e2e144037445809 | FAILURE | Genuine Chromium7/7,0failed/skipped/retries/flaky,bothcontrols, digestd064…; live trust10/2/3 and equality fails. DB-down and edited-history follow-on steps SKIPPED; always-upload and teardown SUCCESS |

The sole raw failing unit assertion is:

```text
restore drill happy path: dump, restore into an empty database, every check holds
AssertionError: expected 0 to be greater than 0
.../platform/db/test/restore-drill.test.ts:225:35
```

That line requires `res.timings.restoreMs > 0`. This is the existing timing measurement failure, NOT the repaired numeric-order probe seq99/expected232. Restore-drill and authz-state-integrity selectors both include the happy-path test, so the live report honestly says:

```text
proven browser-signin 4 mocked selectors and 7 live Chromium proofs passed
failing restore-drill 1 of 8 covering tests failed
failing authz-state-integrity 1 of 37 covering tests failed
proven 10 / failing 2 / unverified 3
```

No failed output was imported into committed caches and no red CI was rerun for luck. Cached genuine source26f browser/trust outputs remain unchanged; browser digest still matches. Testgreen initial execution is not used to erase laterred execution.

## Cause boundary and authorized next action

Existing shell measures restore via `date +%s%3N` subtraction; checker clamps negative dump/restore input to0. The code can therefore convert a backwards wall interval into the observed strict-assertion failure. ActualCI clock endpoints were not captured: external clock adjustment/NTP causation is UNVERIFIED, not guessed. A new real dump/restore test with a backwards PATH date input will prove the vulnerability before correction.

New directive `tasks/directives/P0-restore-timing.md` first; fullbaseline, regressionfirst and minimal monotonic-clock fix retaining all strict assertions. Re-scan complete128skills first (done), independent read-only design/source review, parent-onlyserialDBtests. This source change costs genuine browser re-stamp and a NEWten-run unchanged-code streak, then green-only PR/main verification. P1 may not start before P0 closes. The original one-line correction and prior audits remain untouched. P0-F03 workflow readiness clock remains separate; no unrelated workflow change in this continuation.

## Evidence and limits

Lossless `tasks/docs/P0/P0-integration-main-failure.tar.gz` contains final-head and main actualresult/jobs/fulljoblogs/unit/browseralways-uploadartifacts, merge/relatedPRreceipts, preserved acceptance bodies and PR6 acceptance link. SHA256 `bbafe2acf0ce42ed5fffdb427b441693b10f2564b707590259f37e23859b28f3`; both extractedCI directories recursively byte-identical, exit0. No real data/credential values are intended; all DB fixtures synthetic.

Current branch `step/P0-restore-timing` starts from actualmainf926c5c. Decisionlog records currentauthority/newfailure separately. No production-ready or completedmainledger claim. Owner input needed:none for the already-authorized test-first blocking repair; genuine undecidable dependencies, if discovered, will be parked.

**Skills:**20APPLY skills are loaded and individually named in tasks/docs/P0/P0-TIMING-SKILL-SCAN-2026-12-03.md, enforcing cause-first/test-first repair, serial full verification and green-only integration. The108NOTAPPLICABLE skills retain individual reasons there and are reconsidered before new triggers; the recorded specific-owner precedence remains in force.
