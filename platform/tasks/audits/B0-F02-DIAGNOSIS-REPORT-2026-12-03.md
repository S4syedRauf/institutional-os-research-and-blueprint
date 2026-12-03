# B0-F02 — diagnosis report, 3 December 2026

## 1. Result and authorized scope

**Diagnosis PROVEN; B0-F02 closure PARTIAL. No correction has been implemented.** The current owner instruction, `tasks/plans/23-B0-F02-AUTHORISATION.md`, says “DIAGNOSIS FIRST. Do not fix anything yet.” Six genuine failing probe transactions are preserved. Their identical triple is **231 : 231 : 232**; the INSERT returns232, but the original latest-row query returns99. The cause is projected-text ordering, not a restore losing rows or a concurrent writer being necessary.

Repository: https://github.com/S4syedRauf/institutional-os-research-and-blueprint

Branch: `step/S1-real-browser-auth`; untouched baseline/source predecessor: `e6c9ced04c9ef5bae69137bae746b66799fcbb2b`. Main remains `66c8f8d1b81e16aa3f34c164daa0781f6fb4283c`. PR #4 stays open/unmerged; PR #3 is untouched. B1 is unauthorized, B0-F01 stays parked, the fictional demo is unchanged. This report is documentation of an intentionally unfixed diagnosis, not production/backend/platform completion.

The owner's two initial conclusions stay distinct: identical functional code produced green/red/green CI (46972810296 / 46976217252 / 46978050420), so documentation did not introduce a functional defect. The formerly UNKNOWN99/232 mechanism is now measured. The owner's proposed “race” explanation is not repeated as fact when actual instrumentation shows deterministic query ordering conditioned on fixture actor visibility.

## 2. Changes and protected boundaries

Observation-only changes are in `scripts/restore-drill-check.ts`, new `scripts/restore-probe-diagnostics.ts`, `scripts/drill-seed.ts`, and the log-preservation wrapper in `db/test/restore-drill.test.ts`. `IOS_RESTORE_DIAGNOSTICS_DIR` enables durable captures outside `.reports`; scratch cleanup does not remove them. INSERT gained RETURNING solely to observe seq/id/tenant/actor. The original visible SELECT, its seq variable, restored-head argument, sequence assertion, verify call and COMMIT remain unchanged.

The helper records raw tenant/actor/account GUCs and actual helper values, DB/current/session roles and PIDs; direct committed restored counts/max for every manifest tenant; actor-visible counts/max; actual catalog sequence ownership/last_value, including unowned objects; original query replay, numeric-column read-only control and PostgreSQL EXPLAIN; all client sessions, role attributes, endpoint and locks. No new grant, SECURITY DEFINER helper, RLS bypass, invented app.actor_id() helper or changed app context is introduced.

The privileged observer uses a separate connection **after INSERT and before the original COMMIT**. It cannot see the uncommitted probe: `authoritativeCommittedPreProbe` explicitly excludes it. The app connection can see its own row, subject to RLS. Actual superuser/BYPASSRLS flags distinguish authority from a merely assumed role name. The existing latest query is explicitly post-insert, not falsely labelled a pre-insert head.

New tests: a mocked measurement-contract test (explicitly not reproduction evidence), and `db/test/restore-probe-ordering.test.ts`, a genuine source→dump→fresh restore regression using real migrations and the original ios_app checker. The latter remains red. Two read-only reviewers performed no tests, SQL, DB/Git mutations or source edits.

Applied migrations, shell dump/restore ordering, workflow configuration, dependencies, UI, `trust/checks.json`, cached generated trust output and cached browser envelope are unchanged. Existing eight restore assertions and RLS/red-team tests are not weakened, skipped or deleted. Immutable input SHA-256 remains:

```text
a95262325d8c66e584ac7426132d65365adaf8b5cb965f602065a05f038eafc5
```

## 3. Untouched baseline and complete pre-fix run ledger

Environment: Manus Ubuntu sandbox, Node22.23.4, pnpm11.25.0, PostgreSQL17/local pg_dump17.12. Docker is unavailable; **no local browser/compose proof** is claimed. Before runtime instrumentation, untouched e6c9ced ran once: typecheck0/lint0/root0/web0, root281/web78. Full raw baseline JSON/log/exit evidence is preserved.

The measurement-contract red was a missing helper module (exit1), then its unit test passed. That red is instrumentation setup proof, **not** a cause regression or genuine restore mismatch. Final measurement unit/typecheck/strict diagnostic script typecheck/lint all exit0; web lint retains four existing warnings.

Every diagnostic run is retained, including greens and the first red. File concurrency remains serial; no agent or second test process introduced DB writers. Runs06–17 used unchanged observation-only source within that batch. These are **pre-fix diagnosis runs, never ten post-fix acceptance greens**.

| Run | Scope | Root passed / failed | Web passed / failed | Exit(s) |
|---|---|---:|---:|---|
| 01 | Existing restore file | 8 / 0 | Not run | 0 |
| 02 | Existing restore file | 8 / 0 | Not run | 0 |
| 03 | Existing restore file | 8 / 0 | Not run | 0 |
| 04 | Existing restore file | 8 / 0 | Not run | 0 |
| 05 | Existing restore file | 8 / 0 | Not run | 0 |
| 06 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 07 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 08 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 09 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 10 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 11 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 12 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 13 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 14 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 15 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 16 | Full root + web | 282 / 0 | 78 / 0 | 0 / 0 |
| 17 | Full root + web | 281 / 1 | 78 / 0 | 1 / 0 |
| Candidate a | Real restored regression + seed capture | 0 / 1 | Not run | 1 |
| Candidate b | Same regression + sort/counter capture | 0 / 1 | Not run | 1 |
| Candidate c | Same regression + cluster/role capture | 0 / 1 | Not run | 1 |
| 18 | Final full root + web, regression present | 282 / 1 | 78 / 0 | 1 / 0 |

The bounded harness completed18 numbered runs: five restore-only, thirteen full root/web pairs. All three candidate runs are separate and retained. The final root has283 tests/29 files; web78/12. A harness exit0 means capture completed, **not** that its child suite was green. Child exits remain1/0 on runs17/18.

Raw run17:

```text
check failed: audit_probe_failed:probe seq 99, expected 232: the chain did not continue
... expected 3 to be +0 // Object.is equality
```

Raw real-restore regression:

```text
CANDIDATE_A_AND_REGRESSION_RED_EXIT=1
manifest source head=231; restored head=231
probe seq 99, expected 232
```

Raw final static proof:

```text
MEASUREMENT_UNIT=0 TYPECHECK=0 STRICT_DIAGNOSTIC_TYPES=0 LINT=0
```

## 4. Failing triple and six genuine pre-COMMIT captures

The first triple was pasted to the owner before continuing the ordered candidates:

```text
manifest_head : restored_max_seq : expectation
231           : 231              : 232
INSERT RETURNING seq = 232
original actor-visible SELECT seq = 99
```

All six are separate scratch-database transactions; none was created by faking a status or changing the original assertion.

| Capture | Scratch database | Triple | INSERT / original read |
|---|---|---|---|
| Run17 before acknowledgement | ios_drill_1796271980_452962 | 231 : 231 : 232 | 232 / 99 |
| Run17 after acknowledgement | ios_drill_1796271983_453168 | 231 : 231 : 232 | 232 / 99 |
| Candidate a | ios_f02_restored_455331 | 231 : 231 : 232 | 232 / 99 |
| Candidate b | ios_f02_restored_455564 | 231 : 231 : 232 | 232 / 99 |
| Candidate c | ios_f02_restored_455740 | 231 : 231 : 232 | 232 / 99 |
| Final run18 regression | ios_f02_restored_457931 | 231 : 231 : 232 | 232 / 99 |

Representative run17 capture was recorded04:26:26.358–26.373Z before COMMIT. Probe roleios_app, non-superuser/NOBYPASSRLS; raw tenant setting and function both`00000000-0000-4000-8000-00000000d11a`; raw account/function both`0137b4d6-f66e-46be-a675-6f19b24335b8`; raw app.actor_id is absent/null (not silently invented). Observerpostgres is superuser/BYPASSRLS in the same named scratch DB.

| Tenant | Direct committed rows / max | Actor-visible rows / max before COMMIT |
|---|---|---|
| A (...d11a) | 231 / 231 | 232 / 232 |
| B (...d11b) | 22 / 22 | 0 / null |

The actor sees the new row in its aggregate; therefore the older99 returned by the latest query is not proof that the new row is RLS-hidden. The only actual sequence is `public.audit_event_id_seq`, schema public, OID4146630 in this representative scratch, last_value254, owned by audit_event.id. `pg_get_serial_sequence(...,'seq')` is null; the complete database sequence catalog contains no separate seq counter. The numeric tenant ledger head and global id identity are distinct measurements, not interchangeable expectations.

## 5. Ordered candidate findings and proven cause

**(a) Seed→manifest committed state.** The candidate-a seed COMMIT returned04:29:43.521Z; direct post-commit read at04:29:43.522222Z found tenant heads/counts231/231 and22/22. Explicit seed input was5 events per tenant, not the final head: authz row-change triggers also emit ledger events. Source and restored manifests agree with the committed heads. The proposed intended-count/stale seed explanation is ruled out for this reproduction; no seed ordering was changed.

**(b) Counter/head and actual query ordering.** Sequence last_value254 owns id, while restored tenant max231 and the inserted seq232 are correct. The original comparison receives restored head231, not a global identity counter. Additional read-only measurements on the same transaction provide the decisive mechanism:

```text
originalOrderReplay.seq       = "99"
qualifiedNumericOrder.seq     = "232"
projectedSeqType              = "text"
actual PostgreSQL Sort Key    = ["((audit_event.seq)::text) DESC"]
```

The original SQL is `SELECT seq::text ... ORDER BY seq DESC`. PostgreSQL resolves unqualified ORDER BY seq to the projected output named seq, so the sort is textual. For this visible set,99 sorts above232. The numeric-column observation `ORDER BY audit_event.seq DESC` selects232, without changing original behavior. The independent causal reviewer confirms this is the smallest actual query defect, not a restore or sequence allocator defect.

**(c) Concurrent writers/shared resources.** Candidate-c reproduces the same error with only two client sessions: ios_app probe455775 and postgres observer455776, both in ios_f02_restored_455740. Captured roles: ios_app is non-superuser/NOBYPASSRLS, ios_definer BYPASSRLS/NOLOGIN, ios_owner non-superuser/NOBYPASSRLS/NOLOGIN; sequence OID4185074 is a distinct restored-database object. Cluster endpoint/role/lock records are retained. Cluster roles are shared by PostgreSQL design, but a concurrent writer is **not required** for this deterministic reproduction. A point-in-time session snapshot is not an assertion that no transient writer has ever existed.

**Why intermittent:** firstAccountId selects the smallest random UUID, not a guaranteed account kind. Sampled captures contain52 passing student-actor cases and6 failing staff/group_admin cases. Staff actors can read the full ledger; sampled student actors see their own new row. No fixture UUID, RLS policy, role or actor context was changed to make the regression fail. The deterministic restored regression simply selects the valid staff branch actually observed in run17. This explains the observed intermittence without attributing it to documentation or claiming a writer race.

## 6. Verification, trust freshness and Git/CI provenance

Final local full suite is deliberately red because the real restored regression remains unfixed:282 passed/1 failed of283 root tests, web78 passed. The original eight restore tests and existing RLS/red-team/tamper tests passed in final run18. No failure is hidden by a skipped test or expected-failure annotation.

No ten post-fix greens have been attempted: there is no fix. The11 consecutive pre-fix full-suite greens06–16 were followed by the genuine run17 failure and cannot close this defect.

Fingerprint evidence, computed after all six diagnostic source/test files were tracked:

```text
cached envelope c952dd5ffb53abcaff3bc6e2f6d0e0732a366f88a6c98b97819eea1bf1ec3209
diagnostic code 6e2a7f1c254b40aa3dcf897ea07850073c1baa3181b96faff2c495825702e1ea
cachedProofStale = true
```

Using final run18's existing local raw reports, the unchanged generator was run **only to an external diagnostic output**, not the cached output and without another test execution. Actual result11 proven/0 failing/4 unverified; browser-signin unverified with`browser evidence code digest is stale`. The immutable manifest's existing selectors cover the old eight restore tests, not the new supplemental regression; therefore this trust total does not erase the failing full-suite exit. No local report is imported into cached output or called CI proof.

Diagnostic source commit `c963c1d2ffe36c0e17ddcf5ddd5d7e95feb1db11` was pushed and independently triggered genuine CI https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47037176400. Actual conclusion: **failure**. `test` failed at the suite step: root282passed/1failed of283, web78passed; the failing test is the new restored staff-actor regression, seq99/expected232. Typecheck/lint passed; unit trust generation/equality were skipped after the suite failure. Always-upload retained the raw reports. The CI log additionally contains a seventh genuine failing pre-COMMIT capture (beyond the six local ones), scratchios_f02_restored_10981, the same231:231:232/INSERT232/read99 and actual text-sort plan.

The independent `compose-e2e` job **passed**: genuine Chromium7/7, both controls, fresh browser digest6e2a7… matching diagnostic source, browser-signin proven11matches, live trust12/0/3 and committed-report equality passed. This is possible because the immutable trust selectors cover the old eight restore tests (all passed), not the supplemental new regression. **A green trust summary does not override the failing root suite.** API restart count remained0/StartedAt unchanged, DB-down503 arrived135ms, teardown passed. This browser artifact is diagnosis evidence only; it was not imported into the cache or called a repaired fix-head re-stamp. Historical46976217252 was never rerun/imported.

Raw new-head logs, per-job API results, unit/browser/trust artifacts and losslessly extracted CI probe payload are preserved in `tasks/docs/B0-F02/B0-F02-source-CI-evidence.zip`. PR #4 append-only diagnosis comment: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pull/4#issuecomment-7367972236. Prior acceptance body is byte-identical. This report is a declared documentation-only follow-up to sourcec963c1d; its own automatically triggered CI is reported separately in PR #4 and final handoff, not recursively predicted here. Source fingerprint is unchanged by this docs follow-up.

## 7. Negative-control integrity and outstanding acceptance

All existing eight restore assertions, RLS denial/red-team tests, tampered dump/audit/content/reconciliation controls remain unchanged. Protected-file diff is0; no applied migration, trust input, generator, cached output or UI change exists. The new regression is genuine red evidence, not a weakened negative control.

**The specific planned S2/F-A4-3 no-op/plausibility control cannot be called intact: it is NOT IMPLEMENTED.** The governing status-plan reference proposes `restore_implausibly_fast` when restoreMs<50 and dump.bytes>100000, plus a stubbed no-op restore negative test. Searching runtime/scripts/db/ops finds no such check/test. No such test was removed by this work. Unrelated RLS/tamper controls cannot satisfy this specific acceptance. Implementing that separate gate incidentally during diagnosis would exceed the current no-fix boundary.

| Owner closure requirement | Actual status |
|---|---|
| Failing triple before COMMIT | Proven; six captures |
| Named cause proved by instrumentation | Proven; PostgreSQL text sort plan/replay/numeric control |
| Regression fails before fix | Proven; genuine source/dump/restore + original ios_app checker |
| Ten consecutive full suites after fix | Not done; no fix |
| Trust12/0/3 and genuine browser proven across those runs | Not done; cached proof stale after diagnostic fingerprint change |
| Final fix-head CI both jobs green | Not done; no fix head |
| Specific F-A4-3/S2 negative control intact | Not implemented at baseline; cannot confirm |

Gate0/fullB0 remain Partial. Merge/main reconciliation, B1, B0-F01 portability, substantial missing domain backend/frontend and real-data permissions are not advanced. The separately hosted fictional-data demo remains unchanged and is not production evidence.

## 8. Decisions and single owner need

`tasks/decisions/DECISIONS-2026-12-03.md` preserves D01–D31: owner reframing, observation-only boundaries, serial capture limits, reviewer caveats, actual cause vs race hypothesis, genuine red regression, no-fix stop, absent S2 control and honest stale evidence. All chosen/rejected/undo paths are recorded. Root AGENTS references an absent tasks/SKILL.md; no replacement instruction is invented or unrelated file repaired—the readable current owner plan23 and ios-step charter govern this narrow step.

**Single owner question:** Authorize the reviewed one-line numeric-order correction and remaining B0-F02 closure work—including the currently unimplemented specific S2 plausibility control—while retaining the merge hold and no-B1 restriction?

The reviewed future correction is at the original query site: qualify ORDER BY to numeric audit_event.seq while retaining seq::text output, the app-role visibility path, expected head and every existing check. It is **not implemented** here. Continuation must preserve all red evidence, run the real restored regression red→green, produce the required unchanged-code10-run acceptance and genuine re-stamp/final CI before any closure claim. Do not merge or begin B1. Stop after this diagnosis report.
