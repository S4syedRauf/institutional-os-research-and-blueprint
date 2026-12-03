# B0 re-stamp — morning report, 3 December 2026

## 1. Result and authorized scope

**The two-run re-stamp and corrected trigger acceptance passed, but later documentation CI `46976217252` failed both equality gates on an unchanged restore/rollback audit-probe assertion. PR #4 is not merged and this is not a clean-current-CI closure. Gate 0, S1 programme closure and full B0 remain Partial. B1 was not started.** Merge/main reconciliation remains PARKED under the explicit owner hold; the newly observed drill defect is separately PARKED as B0-F02, not repaired or retried for green.

Repository: https://github.com/S4syedRauf/institutional-os-research-and-blueprint

Product branch: `step/S1-real-browser-auth`. Last completed re-stamp acceptance head: `5c4b1822e8177d664d7aceadbb76eb93beed1032`. Main remains `66c8f8d1b81e16aa3f34c164daa0781f6fb4283c`.

The governing documents are `tasks/plans/18-BACKEND-PRODUCTION-BUILD.md`, the narrow authorization in `19-B0-RESTAMP-AUTHORISATION.md`, reversible-decision authority in `21-OVERNIGHT-OPERATING-INSTRUCTIONS.md`, and latest corrections/merge hold in `22-B0-RESTAMP-CORRECTIONS-AND-MERGE-HOLD.md`. Earlier historical Next-step text does not override those instructions.

## 2. What changed — and what did not

Commit `8730004a510937d5e5c4fc7d439d7838fe0c2e7b` changes exactly two workflows: `.github/workflows/platform-ci.yml` scopes push triggers to main and adds SHA-keyed concurrency; `.github/workflows/restore-drill.yml` adds the same concurrency. The browser fingerprint includes the first workflow, not the second. The group is `${{ github.workflow }}-${{ github.event.pull_request.head.sha || github.sha }}` with `cancel-in-progress: true`; this groups same-SHA events, not superseded different-SHA heads.

Commit `5c4b1822e8177d664d7aceadbb76eb93beed1032` imports genuine run #1 browser evidence and generator-produced trust output, plus scope/history documentation. The subsequent close-out updates only documentation: current PROGRESS/CHANGELOG pointers, decision log, parked portability follow-up, latest owner corrections, this report, and raw proof records under `tasks/docs/B0-restamp/`. That namespace uses the existing documentation exclusion; no fingerprint filter is narrowed.

No runtime, test, generator, selector, migration, dependency or UI change was made by this re-stamp. `platform/trust/checks.json` remains immutable. No test was skipped or weakened, no failed CI run was rerun, no history was rewritten, and no real student data or production credential was introduced.

The generated-output delta is inspectable with:

```bash
git diff 8730004 5c4b182 -- \
  platform/apps/web/src/generated/trust-checks.json \
  platform/ops/e2e/evidence/browser-signin.json
```

Actual summary:

```text
 platform/apps/web/src/generated/trust-checks.json |  4 +-
 platform/ops/e2e/evidence/browser-signin.json     | 98 +++++++++++------------
 2 files changed, 51 insertions(+), 51 deletions(-)
```

The trust report's changed fields are source metadata. The browser envelope carries the new genuine raw run. The immutable trust input is absent from the delta. Full delta source: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/commit/5c4b1822e8177d664d7aceadbb76eb93beed1032

## 3. Baseline and the required failing proof

The untouched main baseline ran once in a detached worktree at `66c8f8d`: `pnpm typecheck && pnpm lint && pnpm test`, exit 0. Environment was the Manus Linux sandbox with PostgreSQL 17; Docker was unavailable. No local compose or browser verification is claimed. Full raw output is preserved in `tasks/docs/B0-restamp/main-baseline.log`.

```text
 Test Files  26 passed (26)
      Tests  270 passed (270)
 Test Files  12 passed (12)
      Tests  77 passed (77)
B0_BASELINE_EXIT=0
```

Web lint emitted four existing warnings; root lint's `--max-warnings 0` passed. This is not a warning-free frontend claim.

Run #1: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46970913224

| Job or gate | Actual conclusion |
|---|---|
| `test` | failure |
| `Trust report must equal the committed file (never stale, never hand-edited)` | failure |
| `compose-e2e` | success |
| `Trust report consumes the real browser run; browser-signin must be proven` | success |

The unit generator uses the committed browser envelope when no browser artifact is supplied. The workflow change invalidated that envelope's digest, so the unit report downgraded browser-signin and its diff gate correctly failed. **The separate compose job did reach its fresh evidence and passed.** The predicted compose failure and the wording that compose never reached its proof are contradicted by the actual log, and are not repeated as facts.

Raw lines, preserved with their original timestamps in `tasks/docs/B0-restamp/run1-acceptance-excerpt.log.gz` (lossless compression preserves the raw log's whitespace; `gzip -dc` recovers the exact excerpt):

```text
unverified browser-signin         browser evidence code digest is stale
+      "reason": "browser evidence code digest is stale",
##[error]Process completed with exit code 1.
ACCEPTANCE: browser-signin = proven; 11 covering tests
ASSERT OK: fresh live trust report equals committed report
```

Root 281 / 27 files and web 78 / 12 files passed in that run; the failure was evidence freshness, not a substituted test result. Run #1 was never rerun.

## 4. Genuine artifact provenance and unchanged-generator reproduction

Before and after browser code digests:

```text
before f2c84b74f6c5dd049a21a8dd6e04700d8b73044e320ae0c4d8ae8b3611430332
after  c952dd5ffb53abcaff3bc6e2f6d0e0732a366f88a6c98b97819eea1bf1ec3209
```

Only run #1's uploaded unit root/web reports and compose browser envelope were used. The committed `ops/e2e/evidence/browser-signin.json` is byte-identical to that downloaded envelope. It was generated by `browser-evidence.ts` in genuine CI, not constructed or field-edited locally.

| Metadata | Actual value |
|---|---|
| Browser source commit | `8730004a510937d5e5c4fc7d439d7838fe0c2e7b` |
| Browser runId | `46970913224` |
| Browser generatedAt | `2026-12-02T21:11:25.232Z` |
| Trust report commit | `8730004a510937d5e5c4fc7d439d7838fe0c2e7b` |
| Trust report generatedAt | `2026-12-02T21:07:26.000Z` — recorded source committer instant |
| Trust totals | 12 proven / 0 failing / 3 unverified |
| browser-signin | proven; 11 matches = 4 unchanged mocked selectors + 7 live Chromium proofs |

The initial sandbox-root regeneration exposed a real path-portability defect. The generator was not changed, and neither were the downloaded raw paths. A disposable worktree at the artifacts' recorded root `/home/runner/work/institutional-os-research-and-blueprint/institutional-os-research-and-blueprint` allowed the unchanged generator to produce the actual CI-relative evidence paths. The command, run from its `platform/` directory with the downloaded inputs staged at `.reports/`, was:

```bash
pnpm exec tsx scripts/trust-report.ts \
  .reports/root.json .reports/web.json \
  --browser=.reports/browser-evidence.json \
  --out=apps/web/src/generated/trust-checks.json
cp .reports/browser-evidence.json ops/e2e/evidence/browser-signin.json
```

Generation was clean to record source metadata, then replayed from the identical inputs. It was byte-identical; logs and input hashes are preserved under `tasks/docs/B0-restamp/`. The trust output hash is:

```text
1e7f3c54ab0656a99209d8bedf90b47f4593862ec4ae29f7e456cfceeaf0199d
```

The immutable input's before/after SHA-256 is unchanged:

```text
a95262325d8c66e584ac7426132d65365adaf8b5cb965f602065a05f038eafc5  platform/trust/checks.json
```

An independent read-only provenance check confirmed the source metadata, raw artifact identity, unchanged selectors and absence of runtime/test/generator/migration changes. Portability is PARKED as B0-F01; it was not silently fixed during this cycle.

## 5. Passing run #2 and the seven real browser assertions

Run #2 at `5c4b182`: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46972810296

| Job or gate | Actual conclusion |
|---|---|
| `test` | success |
| Unit committed-report equality | success |
| `compose-e2e` | success |
| Fresh live browser trust acceptance and committed-report equality | success |

Raw acceptance lines, with their original timestamps in `tasks/docs/B0-restamp/run2-acceptance-excerpt.log`:

```text
 Test Files  27 passed (27)
      Tests  281 passed (281)
      Tests  78 passed (78)
UNIT EXIT STATUS: root=0 web=0
  7 passed (2.1m)
browser evidence 7/7 passed -> .reports/browser-evidence.json
proven     browser-signin         4 mocked selectors and 7 live Chromium proofs passed
proven 12 / failing 0 / unverified 3  -> .reports/live-trust-checks.json
ACCEPTANCE: browser-signin = proven; 11 covering tests
ASSERT OK: fresh live trust report equals committed report
```

Real Chromium ran only in the existing compose-e2e CI job against the SPA, Keycloak and API. Full raw Playwright output is `tasks/docs/B0-restamp/run2-browser-job.log`:

```text
ASSERT 1: actual SPA redirect -> idp.localhost, code + PKCE S256
ASSERT 2: real Keycloak credential form visible
ASSERT 3: credentials -> actual callback -> real Keycloak token exchange
ASSERT 4: Overview renders fixture identity from real GET /v1/me
NEGATIVE CONTROL: localStorage token contamination was rejected
ASSERT 5: localStorage contains no access/refresh/id token
ASSERT 6: sessionStorage contains no access/refresh/id token
NEGATIVE CONTROL: genuine expired signed token -> API 401
ASSERT 7: expired token -> real IdP reauthentication form, not a blank/guarded page
  7 passed (2.1m)
```

All seven mandatory proofs passed, with both negative controls and no skipped/retried/flaky outcomes. The 12/0/3 trust summary does not imply all capabilities are built: config-versioning, consent and classification remain explicitly unverified.

For this head SHA the actual run list contains **one successful pull_request run, zero push runs and zero cancelled runs**. A cancelled duplicate was predicted, but was not observed; cancellation-by-design is configuration semantics, not an exercised proof in these results. No fresh browser artifact was passed into the unit job to bypass its committed-envelope fallback.

**Later documentation-head failure — not erased by the earlier green run.** Head `b81d460d9462c5a8c9afb9fde212915c1df7c8fd` triggered https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46976217252. `test` failed the committed-report equality gate and `compose-e2e` failed its live-report equality gate. Typecheck, lint and the initial root/web command passed (281/78, root=0/web=0); the existing workflow's subsequent trust-report execution uploaded root evidence with 280 passed / 1 failed. The agent did not manually rerun it.

The raw failure is `restore drill a restore from a dump older than the anchor fails the anchor check until the rollback is acknowledged`, at `db/test/restore-drill.test.ts:333:42`:

```text
check failed: audit_probe_failed:probe seq 99, expected 232: the chain did not continue
: expected 3 to be +0 // Object.is equality
```

Committed and fresh browser digests are identical, and the fresh envelope has 7 passed, 0 failed/skipped/retries/flaky. The browser proof remains proven, but the actual live report is:

```text
proven     browser-signin         4 mocked selectors and 7 live Chromium proofs passed
failing    restore-drill          1 of 8 covering tests failed
failing    authz-state-integrity  1 of 37 covering tests failed
proven 10 / failing 2 / unverified 3  -> .reports/live-trust-checks.json
```

This is neither a stale digest nor the old restore timing assertion. The underlying mismatch cause is UNKNOWN; empty GUC context in the post-commit diagnostic is not asserted to be its cause. Original artifacts were downloaded for diagnosis only. No generated output was replaced, no script/test was changed, and no failed run was manually rerun. Exact evidence is under `tasks/docs/B0-restamp/docs-*`; the next investigation is `tasks/follow-ups/B0-F02-restore-audit-probe.md`.

## 6. Corrected trigger experiment, Git and cleanup

Throwaway head: `a555b1dca09debc9f78f7f0051606a492e3e2f3f`, a docs-only marker on top of `5c4b182`. No PR existed during six observations over **66.366 seconds**; every query returned zero platform-CI runs. This is a bounded observation, not a claim of unlimited future monitoring.

The same SHA was then opened as temporary, explicitly never-to-merge PR #5. Exactly one platform-CI run appeared, event `pull_request`, with no push or cancelled duplicate:

https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46974374755

Both `test` and `compose-e2e` completed successfully. Genuine API results are preserved in `tasks/docs/B0-restamp/trigger-no-pr-result.json`, `trigger-all-runs.json`, `trigger-result.json` and `trigger-jobs.json`.

```text
TRIGGER ACCEPTANCE: before PR=0; after PR=1 pull_request success; push=0; cancelled=0
```

The original request for one no-PR feature-push run is impossible under the authorized main-only push filter. The actual zero-before/one-after result proves the corrected intended trigger behavior; no result was fabricated to fit the old wording. It does not prove cancellation under deliberately duplicated events.

PR #5 was closed **without merging** (`mergedAt: null`); its remote/local temporary branch and worktree were deleted. The disposable CI-root and baseline worktrees were removed after preserving evidence and verifying the generated trust bytes against the committed output. Source worktree `/home/ubuntu/newrepo` remains intact. PR #3 remains untouched. PR #4 remains open:

https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pull/4

PR #4's existing acceptance text is preserved before the appended B0 proof and subsequent red-incident record. The first documentation run is explicitly recorded as red above. CI for the incident-record commit containing this amended report is recorded separately in PR #4's final close-out comment and the final owner response; that automatic new-head run is not a rerun of the failed workflow and cannot repair or erase B0-F02. This report does not predict its own commit's CI conclusion.

## 7. Parked items and honest limits

| Item | Exact owner decision or later work | Workaround / blocked step |
|---|---|---|
| Merge/main reconciliation — PARKED | Retain the hold until required CI is green; owner must separately lift the hold before any merge | Keep branch and evidence pushed; leave main unchanged. Blocks S1 main closure; no main CI or merge SHA exists for this re-stamp. Never merge a red head. |
| B0-F01 portability — PARKED | Separately authorize a portability negative test, normalization fix and genuine re-stamp | Used the unchanged generator at the recorded CI root. Follow-up: `tasks/follow-ups/B0-F01-trust-report-portability.md`. Not implemented. |
| B0-F02 audit probe — PARKED | Authorize the remaining B0/S2 drill-isolation investigation of seq99/expected232 | Preserve the failed raw report and gates; no bypass, repair, retry or failing-output import. Follow-up: `tasks/follow-ups/B0-F02-restore-audit-probe.md`. |
| Full B0 / Gate 0 | Authorize remaining S2–S5 work in order | This cycle does not repair the existing drill timing defect, consolidate versions, close counts globally or declare Gate 0 exit. |
| Historical restore failure causation | Later evidence must establish the cause | The old `restoreMs > 0` failure with 0 is observed; runner contention as its cause is unproven. Green current runs do not close that separate defect. |
| Production/domain/frontend completion | Continue the gated backend plan and substantial missing frontend only when authorized | No school-domain module or production-readiness claim is made. No real child data is permitted. |

The published `institutiono-xj39dusv.manus.space` remains the separately completed, owner-only fictional-data stakeholder demo, with no live API/DB/Keycloak connection. It was not altered or treated as production evidence by this work.

## 8. Decisions, morning handoff and the single owner need

Decision log: `tasks/decisions/DECISIONS-2026-12-03.md`. It records actual gate interpretation, genuine artifact selection, immutable-input discipline, the CI-path workaround, portability parking, corrected trigger acceptance, unexercised cancellation, merge hold, documentation namespace and cleanup, including rejected alternatives and undo paths.

**Single owner need: authorize B0-F02 as the next remaining B0/S2 drill-investigation work, retaining the merge hold.** Do not lift the hold as a substitute for fixing a red required gate. B1 remains unauthorized. After any later approved green merge and genuine main verification, keep Gate 0/B0 Partial until all remaining Gate 0 work is completed.

Continuation starts with `git fetch origin`, `platform/PROGRESS.md` from origin/main, this branch's declared evidence and the current owner plan. The lagging main ledger is explained by the deliberate merge hold. Never erase older red history, substitute local results for genuine CI inputs, implement B0-F01 incidentally, or point the fictional demo at real data.
