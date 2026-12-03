# R0.2 — Transaction boundary only

## Objective

Make the existing tenant wrapper return success only after a real COMMIT command tag and discard its pooled client when rollback cleanup fails, without replacing the original error.

## Authority and preconditions

The owner-approved five-PR R0 sequence supersedes historical bundled P1, evidence re-stamp and whole-phase ceremony. No features on PR #9. R0.1 PR #11 merged normally at `66dfb629314123a884585d9e3299903b5f8f7f32`, 2026-12-03T17:04:04Z; actual main push run `47158076292` SUCCESS, browser-signin job `144437540965` and test job `144437541548` both SUCCESS. Fresh artifacts prove root309/web78, zero failures/pending; Chromium7/7, no failed/skipped/retry/flaky, both negative controls; unit trust11/0/3 without a browser verdict. Main has both app-bound required checks, enforced for everyone. Existing PR9 stays draft at `c6d45a166e6fc5fcf6b4cd7d084a0d87fb860512`.

Separate branch `step/R0-transaction-boundary` starts from that verified main. Untouched baseline before any source/test edits: root309/web78, typecheck/lint/DB-build/API-build/web-build exit0; clean tree. Four existing web lint warnings remain disclosed. Raw logs and exit files are outside Git at `/home/ubuntu/institution-os-evidence/r0-2/baseline/`.

## Inputs

- `/home/ubuntu/institution-os-r0/HANDOFF.md`, `platform/PROGRESS.md`, `platform/tasks/SKILL.md`, `platform/tasks/plans/24-MASTER-BUILD-PROMPT.md` and `25-TECHNICAL-ARCHITECTURE-GUIDE.md`.
- `/home/ubuntu/institution-os-r0/platform/packages/db/src/tenant.ts`: existing `withTenant`, transaction-local context and context-free access.
- `/home/ubuntu/institutional-os-research-and-blueprint/platform/db/test/tenant-tx.test.ts`: preserved, reviewed P1 transaction tests; read-only input, not a feature push to PR9.
- `/home/ubuntu/institution-os-r0/platform/tasks/docs/P1/TRANSACTION-SOURCE-REVIEW.md` and `P1-REVIEW-REMEDIATION-PLAN.md`: preserved findings, no rewrite.
- `/home/ubuntu/institution-os-r0/platform/db/test/env.ts`, `platform/scripts/verify-all.sh`, `platform/package.json`.
- `/home/ubuntu/institution-os-evidence/R0-RECEIPT-RESUME-SKILL-SCAN-2026-12-03.md`: fresh48-path scan,4APPLY/44NOTAPPLICABLE; git-attribution Device-only applicability condition is false.

## Intended outputs / scope

Only this directive, `platform/packages/db/src/tenant.ts`, new `platform/db/test/tenant-tx.test.ts`, concise append-only `platform/PROGRESS.md` and new top `platform/CHANGELOG.md` entry. Existing `withTenant` name/signature and index/API imports remain unchanged: renaming to `withTenantTx` is unnecessary for the two R0 fixes and would expand the slice. `withoutTenant` is byte-unchanged. No migration, dependency, workflow, trust selector, generated committed output, frontend, error registry, pagination, permissions or timeout configuration.

## Refusals and tests

- Invalid tenant/account UUIDs still reject `invalid tenant context` before checkout/callback.
- A resolved COMMIT query whose command is not exactly `COMMIT` rejects `tenant transaction did not commit`; never return the callback's apparent success.
- A callback/setup/commit rejection remains the original thrown object; rollback cleanup failure must not replace it. A cleanup rejection requires `release(true)` rather than returning an uncertain connection to the pool.
- Transaction-local tenant/account settings remain parameterized with `set_config(...,true)` and vanish after commit/rollback on a reused backend.
- Genuine savepoint recovery continues to commit.
- Reuse preserved real-pool tests with direct calls to existing `withTenant`, not a conditional export fallback. No new domain/person rows: identifiers are synthetic setting values only.
- Fault-injected rollback I/O must assert original callback/commit error identity, exact discard call, different clean replacement PID and usable subsequent transaction. Keep actual pg checkout/release/replacement, not merely pg-pool's automatic termination detection.
- Termination characterization keeps its error listener until wrapper cleanup completes and bounds its transport wait. It is not the causal discard proof.

## Execution and acceptance

Working directory `/home/ubuntu/institution-os-r0/platform`; logs outside Git at `/home/ubuntu/institution-os-evidence/r0-2/`.

1. Add tests and run `pnpm exec vitest run db/test/tenant-tx.test.ts` once against unchanged source; accurately separate already-correct characterization from behavioural defects. Owner requires test-first only for access/money/consent/sync; these focused before/after tests are a cheap causal check, not a resurrection of whole-P1 ceremony.
2. Apply smallest source fix; run the same focused tests green. Temporarily remove each fix independently, run its named negative test and require failure; restore exact source bytes. No assertion removal or fake result.
3. Independent read-only source/test review; no concurrent DB suites.
4. Typecheck, lint, DB-before-API production builds, full root/web suites and trust from fresh reports, web build, production audit and diff/secret/scope checks. No report re-stamp.
5. Commit only declared product/directive/status changes; run strict clean-tree `pnpm verify` exit0 before push. No evidence archives in Git. Open separate main-based PR, preserve original body, verify both required checks on exact pushed head, merge normally only when accepted/green, then verify actual merged-main CI before R0.3.

## School-user outcome and limits

No new school workflow. The API will no longer signal transaction success after a swallowed SQL error aborts the transaction, and uncertain rollback connections will not be reused. This is not idempotency, full access hardening, deployment proof or production readiness. F1–F7 and R0.3–5 remain unfinished; no real student data.

## Findings

- Source inspection: existing wrapper ignores the command returned by `commit`, swallows rollback rejection and always calls `release()`; the preserved reviewed P1 tests provide the narrow regression model. Existing local-context cleanup is already correct and must not be claimed as a newly fixed leak.

Skills: Applied automation-and-scheduling, github-integration, ios-step and workflow-composer for approved native CI, scoped Git, preserved findings and serial gates. All44other installed entries have individual non-applicability reasons in the current external scan. Latest owner R0 scope overrides historical P1 ceremony.

### Focused behavioural RED — before source change

`pnpm exec vitest run db/test/tenant-tx.test.ts` EXIT1: 9tests,6passed/3failed. The real swallowed SQL error test resolved `{status:'success'}` instead of rejecting. Callback and commit rollback-I/O fault tests expected exact `release(true)` but received `release()` with no arguments. Existing context cleanup, savepoint recovery, invalid UUID and backend-termination characterizations passed; these are not claimed as newly fixed defects. Raw original log/JSON/exit are preserved outside Git at `/home/ubuntu/institution-os-evidence/r0-2/focused-red.*`.

Class: source defects. Cause: successful COMMIT query resolution is not a successful commit when PostgreSQL returns command ROLLBACK after an aborted transaction; failed cleanup leaves an uncertain client reusable unless explicitly discarded. The real-pool fault seam distinguishes explicit discard from pg-pool's already-working automatic removal of terminated clients. Smallest correction: inspect command tag and pass a discard flag after rollback rejection; keep original error object. Reject export/API renaming, error registries and timeout config as outside R0.2.

Skills: Applied ios-step and scoped Git/native CI/orchestration guidance; current four applied skills and 44 individual non-applicable entries remain unchanged.

### Independent review and characterization strengthening

Independent read-only review found no blocking source/causal-regression issue. Low test finding: a generic wrapper rejection also accepts the transport-wait timeout, and an early rejection can leave the backend PID sentinel at zero. Class: test vacuity, not a newly demonstrated product leak. Smallest strengthening: record transport event observation and assert it plus a positive callback backend PID outside the generic rejection boundary; keep the listener through cleanup. Experiment: disable only transport acknowledgement in a bounded negative control; the external observation assertion must fail rather than accepting the timeout as success. No source or domain scope expansion. Original RED and first full post-fix318/78 green remain preserved externally; final restored-source full verification is still required.

Skills: Applied ios-step, github-integration, automation-and-scheduling and workflow-composer for scoped strengthening, preserved review and serial execution; all44 other installed entries retain individual reasons in the refreshed external scan.

### Local implementation proof and micro-audit

Fixed source and strengthened tests: focused9/9, no failures/pending. First full post-fix root318/33files and web78/12files, failed/pending0; typecheck/lint/DB-before-API/web-build/production-audit EXIT0. Existing four web lint warnings remain; no known dependency vulnerabilities. Final clean-tree `pnpm verify` is a separate required gate after scoped commit, not inferred from these results.

Separate bounded mutation controls, all genuine EXIT1 for the intended assertions: removing COMMIT-tag validation yielded one false-success failure; disabling discard yielded two exact `release(true)` failures receivingfalse; ignoring transport observation with a short bounded deadline yielded one external observed-event assertion failure. Named-test selection accounts for unrelated tests shown skipped in these controls only; there are no `.skip`/`.only` edits and final complete focused execution has no pending tests. Original error identity remained asserted in both rollback-failure tests. Exact source/test bytes restored; focused9/9 again. Original RED/JSON, mutation reports and independent review remain external, never regenerated or overwritten.

Scope audit: only existing tenant helper, new transaction test, this directive, append-only PROGRESS and top CHANGELOG entry. `withoutTenant`, imports/exports/API name, applied migrations, dependencies, workflows, trust definitions/generated committed outputs and all stopped P1 work are untouched. No weakened assertions, test bypass, personal fixture rows or new runtime dependencies. Check staged diff/secret patterns and strict clean-tree exit before push. Exact-head required `test` and `browser-signin` and actual merged-main proof are still required; receipts go on the separate PR, not another evidence commit.

Skills: Applied ios-step, github-integration, automation-and-scheduling and workflow-composer for scoped micro-audit, native CI and serial mutation/restoration proof. All44 non-applicable installed entries retain individual reasons in the refreshed external scan. No school workflow or production-readiness claim.
