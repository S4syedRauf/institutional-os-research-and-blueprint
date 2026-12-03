# CHANGELOG — institution-os platform

This file is the **handoff record**. Anyone (human or agent) continuing the build starts here, then follows `AGENTS.md`.
Format: newest entry first. Each entry says what was built, how (technical approach), how it was verified, and what comes next.

---


## [Unreleased — P0 repository handoff] - 2026-12-03

### Added
- Add root HANDOFF.md as the single11-section entry point with exact resume prompt, verified full reading URLs and P1–P13gates.
- Preserve all five read-only recon lanes, parent re-verification, PR provenance and original P0/main receipts losslessly.
- Copy the owner's controlled-handoff instruction byte-identically to tasks/plans/P0-HANDOFF.md; name four unavailable originals without reconstruction.
- Add a build-status section immediately after the root README title while keeping the entire research index byte-identical.
- Append P0closure at main8c/CI47053229874 to PROGRESS.md without rewriting history; Next step remains P1.
- Preserve partial P1 documentary evidence/directive and draftPR9 atc33be09; no P1runtime/test changes enter this docs-only main PR.
- Record current accepted main298/31root+78/12web, Chromium7/7, trust12/0/3 and1/14formal phases, not production ready.
- Require exact-head CI, green-only merge, actual merge-main green and merged-main HTTP200 receipts; no rerun for luck.

**Current resume receipt takes precedence over historical snapshots below:** read ROOT /HANDOFF.md, then authoritative platform/PROGRESS.md. P0accepted, partialP1draft/unaccepted; no real data. Handoff PR's final append-only receipt supplies its actual merge/mainCI/HTTP evidence after it exists.

Skills: Applied evidence documentation, verified Git integration and owner single-writer handoff rules; unrelated skills retain their individual scan reasons.

## [Unreleased — P1 draft preservation] - 2026-12-03

### Added
- Preserve partial P1 on step/P1-request-spine as DRAFT / NOT MERGEABLE, never P1 acceptance; Next step remains P1.
- Add canonical tenant transaction helper/compatibility alias and reject aborted COMMIT success; discard rollback-cleanup failures without losing original error.
- Add8 tests: original real-PG behavioral red and later discard mutation retained, final root306/32files + web78/12files with zero failed/pending.
- Preserve full raw baseline/red/green/mutation/final logs and independent reports in tasks/docs/P1 with manifest/round-trip hashes.
- Record typecheck/lint/DBbuild/APIbuild/webbuild exits0, four known web warnings, stale browser evidence and unproven fullP1/CI boundary.

**Current receipt supersedes historical resume snapshots below:** P0 alone accepted on main8c/CI47053229874; this partial work is not on main. No real data. Root HANDOFF.md will be supplied by a separate docs-only P0-handoff PR.

Skills: Applied evidence-preserving Git/review/testing/verification guidance; unrelated skills retain individual scan reasons.

## Resume here (always kept current)

**Current work:** Master24 P0 is DONE on verified main9ffbc58/CI47051398643 SUCCESS/bothjobsSUCCESS. PR7 exactfinalhead42562d6/CI47050650203 green-only merged at06:36:57Z; NEW ten298/78full greens/326non-doc hashes unchanged proven. This docs-only ledger follow-up records the actual merge/main evidence, then P1 Request spine starts without another approval pause. WiderGate0 remainsPartial; no production claim or real data. Numeric/main timing red history remains preserved unchanged.

| Item | State |
|---|---|
| Programme ledger (authoritative) | `PROGRESS.md` — continuous master24/guide25; P0Done at main9ffbc58/greenCI47051398643; current nextP1. This ledger follow-up receives its own green-only PR/maincheck without self-referential hashes. Automatic PR3/PR4 shared-history integration preserved. |
| Handoff | `HANDOFF.md` — continuation prompt, access, built-vs-documented map, next tasks (27 Nov 2026) |
| Current gate | **Gate 0 — Trust Spine**, still **Partial** (consent/classification/config and operational gates later). Master24P0 isDone, P1next; governing master24/guide25, plan18 supplies deeper schema context. Older hardening briefs remain history. |
| Done | T1 workspace scaffold · T2 tenancy schema + RLS · T3 audit ledger · UI1 web shell on Spike Admin · **T4 API skeleton** (`apps/api`: health, OIDC bearer guard, `GET /v1/me`, all data through `withTenant()`) · **T5 grants, relationships and person access over HTTP** (`0.4.0-authz-http`: red-team suite, migration 0005) · **UI2 web HTTP adapter** (live/demo chosen by `VITE_API_URL`; audit and account reads; CORS) · **Hardening P0 (0.6.0): T-0.1 account_update lockdown (migration 0007), T-0.2 generated trust checklist + doc corrections, T-0.3 API/db lint in CI** · **Hardening P1 (0.8.0): T-1.5 authz-state integrity** (migration 0010 row-change triggers on the six scoped tables, reconciler, manifest v2 with per-tenant state digest + schema fingerprint, offline rollback key, drill and anchor workflow both reconcile, HARD GATE 3) · **Hardening P1 (0.7.0): T-1.0 trust report committed + CI-diffed; T-1.1 browser sign-in (OIDC code + PKCE, in-memory token, route guard, ADR-0010/0011); T-1.2 deployment (Dockerfile, compose, /health/ready, `compose-e2e` green: real Keycloak sign-in, DB-down 503, edited-history 503, teardown); T-1.3 restore drill (storage-agnostic script + checker, 4 tests incl. two failing proofs, weekly workflow, trust check now proven)** |
| Next task | P1 Request spine after this docs-only ledger follow-up green onmain: complete installed-skill scan before work, directive first, fullbaseline, test-first non-leak/stablecodes/actualcursorclamp100000/follow/idempotencyone-row/permissioneveryroute/pool-querylint, backend+contract+SpikeUI+CIe2e. P0integrationaudit proves final/main gates; all10actual lines remain in timingaudit. B0-F01/P0-F03 stay parked; next migration0014, no P0migration. |
| Parked follow-up | `tasks/follow-ups/B0-F01-trust-report-portability.md` — genuine CI artifacts depend on the checkout's absolute root; reproduced using an unchanged generator at the recorded CI root. Fix only in a separately authorized follow-up with its own negative test and re-stamp. |
| Then | Follow new master P1–P13 gates continuously; plan18 supplies deeper schema detail. Substantial missing backend and frontend remain unbuilt until their own vertical/e2e gates. Fictional hosted demo stays separate; no real data until a proven P13 verdict. |
| Docs still to write (not blocking) | `spec/SPEC-design-system.md`, `docs/decisions/0009-frontend-spike-admin.md`, `apps/web/README.md`. The authoritative UI record today is `apps/web/SPIKE-PROVENANCE.md` |
| UI rule | Every screen is built on the **Spike Admin UI System**, Spike Admin group only, upstream commit `9d6b5f2`. Read `apps/web/SPIKE-PROVENANCE.md` before touching `apps/web`; never hand-edit vendored files, change `scripts/adapt-spike-core.py` instead |
| Open decisions (owner) | name (v3 §2, codename until cleared) · licence AGPL vs open-core (v3 Q4) · wedge/state (v3 Q2–Q3) |
| Verify the baseline | Untouched main `66c8f8d`: `pnpm typecheck && pnpm lint && pnpm test` exit 0, root **270 / 26 files**, web **77 / 12 files**. Re-stamped S1 CI `46972810296`: root **281 / 27 files**, web **78 / 12 files**, Chromium **7/7**. `pnpm lint`: api/db/scripts use `--max-warnings 0`; web has 0 errors and 4 existing warnings. No local Docker/browser claim. Do not regenerate trust from fresh local inputs in this CI-artifact-only re-stamp. Historical audit/version counts below are snapshots, not a new security audit. |
| Run the API | `cd platform && DATABASE_URL=postgres://ios_app:<pw>@localhost:5432/<db> pnpm --filter @ios/api start` → `GET /health`. Full steps in `apps/api/README.md` |
| Run the UI | `cd platform && pnpm dev:web` → http://localhost:5173 (sign-in at `/auth/sign-in`). Screenshots: `cd apps/web && python3 scripts/snap.py --out .cache/snaps` (needs `pip install playwright && playwright install chromium`) |

### Local environment recipe (Ubuntu 24.04, no Docker)
```bash
# PostgreSQL 17 from PGDG
sudo install -d /usr/share/postgresql-common/pgdg
sudo curl -s -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc https://www.postgresql.org/media/keys/ACCC4CF8.asc
. /etc/os-release
echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt ${VERSION_CODENAME}-pgdg main" | sudo tee /etc/apt/sources.list.d/pgdg.list
sudo apt-get update && sudo apt-get install -y postgresql-17
sudo pg_ctlcluster 17 main start
sudo -u postgres psql -c "alter user postgres password 'postgres'"
# workspace
cd platform && pnpm install && pnpm test
```

---

## P0 — 2026-12-03 — Integrated closure on actual green main; P1 next

PR7 exactfinalhead42562d6 CI47050650203/test144061429422/compose144061429693 allSUCCESS, checked again through actualAPI before merge; all326accepted non-doc hashes and original postedPRbody unchanged. Green-only merged at06:36:57Z as9ffbc58. ActualmainpushCI47051398643/test144063948436/compose144063948783 allSUCCESS, genuine298/78/failed0/skipped0/Chromium7/7/bothcontrols/trust12-0-3/browserproven11/equality/build/audit/readiness/recovery/edited-history green. NEWten timing greens at42daf98 already pasted/archived. Master24P0Done, widerGate0Partial, P1next. Append-only integration audit and lossless final/main/merge receipts preserve oldred/pending snapshots. Main219ms/no-restart credible for this synthetic observation; earlier-432/-125ms still invalid/parkedP0-F03/causeUNKNOWN/byP12. Docs-only ledger reconciliation through its own green-onlyPR/maincheck; no self-hash or endless receipt commits.

**Skills:** Applied20loaded P0 skills for genuine execution evidence and green-only integration; all108NOTAPPLICABLE entries keep their individual reasons. P1 requires its own complete revalidation before new triggers.

## P0 — 2026-12-03 — NEW timing ten-suite acceptance and green CI proven

At42daf980bac1e47136efaa88e1016b64b098c649, all10serial full-suite pairs passed root298/web78/failed0/skipped0, exitsroot/web/trust0/0/0,trust12/0/3/browserproven11. All326tracked non-doc inventory/hashes and harness SHA unchanged; audit pastes every RESULT line and raw reports/logs/captures are archived losslessly. Actual CI47047664562 SUCCESS/test144051360250 SUCCESS/compose144051361129 SUCCESS; both equality gates, Chromium7/7/bothcontrols, build/audit, DB-down/recovery/edited-history passed. Fresh invalid readiness-125ms remains parkedP0-F03/causeUNKNOWN/notcrediblelatency; untouched workflow not repaired by restore helper. Final documentation-head CI and integration/main remain pending; P0OPEN/P1NOTSTARTED. Owner input:none for authorized continuous gates.

**Skills:** Reloaded20APPLY skills govern test-first proof, genuine CI, evidence preservation and green-only Git integration. All108NOTAPPLICABLE skills retain individual reasons in the complete timing scan and are reclassified before new triggers.

## P0 — 2026-12-03 — Genuine timing-source evidence refresh; gates pending

Sourcee91aa1b/PR7 CI47046487235: test job FAILS equality with exact `browser evidence code digest is stale`, after genuine root298/web78 all passing; compose SUCCESS, real Chromium7/7/both controls/live12/0/3/equality/readiness/recovery/edited-history green. No manual rerun. Copy only same-run passing browser envelope byte-identically at new digestbaf85981f2e0dd8ead8c98b1ef1d858fbc2afe570e6ef6da92fe6789b2a6fd2f and regenerate trust through unchanged generator at recorded CI root/e91 (metadatae91/date05:57:59Z,12/0/3,replay byte-identical). Preserve genuine raw source CI/replays/archiveSHAc942b631…; previous26f replay worktree moved intact, not discarded. Protected input/source/tests/workflows remain unchanged. Post-import full verification and next-head CI are separately checked; NEW ten-suite gate/green main still required. P1 NOT STARTED, no production claim.

**Skills:**20APPLY skills govern genuine evidence, generator-only outputs and verified Git updates. All108NOTAPPLICABLE skills retain their individual reasons in the timing scan; no local browser result is invented.

## P0 — 2026-12-03 — Main verification failure; separate timing continuation

PR6 final-head3d260 CI47042851289 passed both jobs and mergedf926 at05:33:50Z. Main push CI47043501543 then FAILED on existing restore-drill.test.ts:225 restoreMs0 during its trust-report rerun: root282pass/1fail, web78pass, actual Chromium7/7; honest live10/2/3 causes both equality gates to fail. No rerun or failed-output import. GitHub automatically marked PR3/PR4 merged through shared history, with heads/original PR4 body byte-identical. Full raw merge/main evidence is losslessly preserved in new archive/audit; prior numeric audit is unchanged.

New directive first, fresh unchanged full baseline283/78, real backwards date +%s%3N shim completes dump/restore/integrity but produces zero timings (genuine red). Initial new anchor fixture omitted privateKeyPem; preserved as fixture error and corrected before implementation, not claimed as timing proof. Shared Node22/TS monotonic helper retains BigInt endpoints/fractional ms; shell helper failures explicitly refuse; checker rejects legacy --started-ms, uses --started-ns and final total AFTER anchor. Date.now probe identity and UTC timestamps remain unchanged. No dependency, migration, workflow or UI change. New verification/review/re-stamp/ten-run/main gates remain open. D41–D43 record choices/undo; owner input needed:none for this authorized repair.

**Skills:**20 individually marked APPLY skills were reloaded to govern evidence-first debugging, tests, checked measurements and safe integration. The108 NOT APPLICABLE skills retain individual reasons in tasks/docs/P0/P0-TIMING-SKILL-SCAN-2026-12-03.md and are reconsidered before new triggers.

## P0 — 2026-12-03 — Ten-suite acceptance proven; integration next

At8a22a54, every numbered run1–10 passed root283/29files and web78/12files,0failed/0skipped; root/web/external-trust exits0/0/0,trust12/0/3,browserproven11. All323tracked non-doc file hashes and harness SHA remained unchanged. Complete raw results are pasted in new P0 audit; lossless archive/extracted-byte-compare under tasks/docs/P0. No local browser/Docker claim. Actual CI47040641810(df42e39) and47040839525(8a22a54) both SUCCESS/test SUCCESS/compose SUCCESS, Chromium7/7/equality/build/audit green. Independent read-only review has no blocking code finding; its earlier pending-gates snapshot is preserved, not rewritten. Final docs-head CI and integration/main are still pending, so this is not phase completion on main.

New observationP0-F03 preserves invalid readiness elapsed-432ms from47040641810 (causeUNKNOWN, not credible latency); later47040839525 records positive137ms and no restart. Park instrumentation proof for P12 rather than change a fingerprinted workflow in this one-line repair. Specific S2 plausibility/no-op control and wider operational hardening remain uncertified. DecisionsD33–D40, no owner input needed for authorized integration/continuation.

**Skills:**20APPLY skills govern evidence-first verification, review, documentation and green-only Git integration; complete128individual dispositions are in tasks/docs/P0/SKILL-SCAN-2026-12-03.md. The108NOTAPPLICABLE skills retain phase-specific reasons and are re-evaluated before later triggers; owner-specific continuous execution resolves generic approval menus.

## P0 — 2026-12-03 — Acceptance-harness preflight correction

The first ten-run harness invocation failed BEFORE any tests: its platform-relative `git ls-files` paths were joined to the repository root, causing ENOENT for `.dockerignore`. No acceptance run was counted or omitted. Reproduced386missing paths; root-working-directory inventory resolves them and includes root workflow/config files. Correct only the harness inventory command to `git -C <repo> ls-files`; preserve the raw preflight error/diagnosis for final archive. Product code/tests/config/generated caches and browser digest remain unchanged. Post-import full local root283/web78/typecheck0/lint0 had passed; genuine re-stampdf42e39 is pushed and its CI is being captured, not predicted. Ten-run gate remains pending.

**Skills:**20APPLY skills govern cause-first debugging, evidence-preserving verification and reviewable commits, as individually listed in tasks/docs/P0/SKILL-SCAN-2026-12-03.md. The108NOTAPPLICABLE skills retain their individual phase-specific reasons there and are re-evaluated before new triggers.

## P0 — 2026-12-03 — Genuine corrected-source browser re-stamp (gate pending)

### Changed
P0: import byte-identical browser envelope generated in genuine source26f35b8 CI47039584685 and regenerate the trust output with the unchanged generator from that run's passing root/web reports at their actual CI checkout root. Generated trust metadata is source26f35b8/date2026-12-03T05:01:26Z, totals12/0/3 and browser-signin proven11matches. Immutable trust input unchanged; no fingerprint filter or source change. Regeneration replay byte-identical. Source archive/evidence index and complete128-skill scan are preserved under tasks/docs/P0/.

### Actual CI and remaining gate
Source run https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47039584685: test FAILURE at committed-report equality, exact reason `browser evidence code digest is stale`; both actual full root283/web78 executions pass. Compose-e2e SUCCESS, Chromium7/7/no retries/skips/flaky, fresh digestd064044c2fb9c47720a45a69856b84cc89cf395d8d1b1f777e8da9cdb095b272, live12/0/3 and equality passed. This preserved red is the deliberate stale-evidence barrier, not a retry or regression failure. Post-import full verification, next-head CI, ten-run gate, integration/main CI remain pending here; no phase completion claimed.

**Skills:**20APPLY skills and108NOTAPPLICABLE skills are individually classified in tasks/docs/P0/SKILL-SCAN-2026-12-03.md; relevant loaded skills govern this evidence-only import. Inapplicable skills remain excluded for P0 and must be re-evaluated before later triggers; precedence choices are recorded in that scan and D37.

## P0 — 2026-12-03 — Authorized numeric-order correction (verification in progress)

### Fixed
P0/B0-F02: qualify only the original probe ORDER BY as `audit_event.seq DESC`, avoiding the projected `seq::text` alias. Preserve returned text, ios_app/actor/RLS context, expected restored head and every original verification/assertion. No migration, input-selector, workflow, dependency, UI or cached-output change in this source correction.

### Evidence and authority
Master24/guide25 authorize continuous P0–P13 and green-only integration; prior diagnosis-only/ask/hold instruction is historical. Fresh full pre-change baseline root282passed/1failed of283 and web78passed; the sole red is genuine restored staff-actor regression, seq99/expected232. Independent read-only reviewer approves the one-line correction. Actual first post-fix: real regression1/1, root283/29files, web78/12files, typecheck0/lint0 (four existing web warnings). Raw initial red/green bundle is `tasks/docs/P0/P0-red-green-initial.tar.gz`. Ten-run gate, genuine re-stamp and final CI remain pending; no phase completion predicted. Diagnosis report and all old red evidence are preserved unchanged.

## B0-F02 — 2026-12-03 — Cause proven by pre-commit instrumentation; no repair

**Authority/approach.** Latest owner authorization23 requires diagnosis first and no fix yet. Untouched e6c9ced baseline typecheck/lint/root/web0, root281/web78. Added optional pre-COMMIT observation-only capture, INSERT RETURNING measurement, direct privileged committed-state counts, raw identities/GUCs, actual sequence catalog, source post-COMMIT seed heads and original-vs-numeric query/EXPLAIN measurements. Original probe SELECT, expected head, assertion, ios_app role, RLS, migrations and all eight restore-test assertions remain unchanged.

**Evidence.** Five restore-only suites passed; full-suite runs06–16 passed282/78, run17 failed281passed/1failed with original rollback mismatch. Three ordered candidate runs and final full-suite run18 preserve six genuine failing transactions. Every failing triple is231:231:232, RETURNING232, original visible99. CandidateA seed COMMIT/post-commit heads231/22 equal manifests; B real sort key`((audit_event.seq)::text) DESC`, original replay99/numeric observation232; C fails with only app/observer sessions and correct role attributes. Staff/full-ledger visibility exposes lexicographic sorting; sampled student-only visibility passes. Two independent read-only reviews support the measurement and cause.

**Regression/verification.** New real dump/restore regression uses a valid staff account through unchanged ios_app checker and genuinely fails seq99/expected232. Final full suite: root282passed/1failed of283, web78passed; measurement unit/typecheck/strict-script-types/lint0 (four existing web warnings). No post-fix green claimed. Cached browser proof is stale after fingerprinted instrumentation; no generated output/input edits, local report imports or old-CI reruns. New diagnostic-head CI is recorded separately after push, not predicted here.

**Actual source CI.** Commitc963c1d, https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47037176400: test failure at suite (root282pass/1fail, web78pass; unit trust/equality skipped), compose-e2e success. Genuine seventh CI pre-COMMIT mismatch agrees231:231:232, INSERT232/read99. Fresh Chromium7/7/bothcontrols and live trust12/0/3/equality passed; immutable selectors cover old tests, not supplemental regression, so this is not a green full-suite/fix claim. No artifact import. Raw evidence added in docs-only follow-up; its own CI is recorded in append-only PR4/final handoff.

**Integrity/next.** All existing RLS/red-team/tamper tests and restore assertions are intact; the specific planned `restore_implausibly_fast` no-op/S2 control is not present in source/tests, so its acceptance is NOT satisfied. Stop at diagnosis; reviewed future change is qualifying the original ORDER BY to numeric `audit_event.seq`. Ten post-fix full suites, genuine browser re-stamp/trust/final green CI and remaining S2 control are outstanding. Merge held, main66c8f8d, B1/F01/demo untouched. Raw evidence: `tasks/docs/B0-F02/`; report and D-log carry resume details.

## B0 — 2026-12-03 — Later documentation CI red; audit-probe defect parked

**Actual result.** https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46976217252 at `b81d460` failed both trust equality gates. Initial root/web execution passed 281/78, but the existing trust-report execution uploaded root evidence with 280 passed / 1 failed: acknowledged-rollback drill expected exit0, got3, audit probe seq99/expected232 at `db/test/restore-drill.test.ts:333:42`. Fresh/committed browser digests match, Chromium7/7 and browser-signin11 remain proven; actual live trust10/2/3 correctly rejects the failed restore/authz-state evidence.

**Action.** Preserved raw failure/job/browser/trust evidence under `tasks/docs/B0-restamp/docs-*`; updated the morning report/ledger and parked `tasks/follow-ups/B0-F02-restore-audit-probe.md`. Cause UNKNOWN; no runner-contention or empty-context explanation inferred. No test/script/generator/output change and no manual rerun. This documentation-only incident-record push receives a separate automatic CI run, whose actual conclusion is recorded in PR #4; it cannot erase this failure or repair B0-F02.

**Next.** Authorize B0-F02 within remaining B0/S2 investigation, retaining the merge hold. Gate0/S1/fullB0 Partial; no B1 or real-data permission. Earlier successful two-run/trigger proofs are retained below, not promoted to a current-head green claim.

## B0 — 2026-12-03 — Re-stamp and trigger acceptance proven; merge held

**Changed.** Documentation-only close-out after genuine output commit `5c4b182`: current PROGRESS/Resume-here status, decision log, B0-F01 portability follow-up, latest owner corrections, eight-section morning report and raw proof under `tasks/docs/B0-restamp/`. Historical release entries below remain unchanged. No runtime/test/generator/migration/selector change.

**Proven.** Run #2 https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46972810296 passed `test` and `compose-e2e`, both equality gates, root 281 / 27 files, web 78 / 12 files, Chromium 7/7 and both controls; browser-signin proven with 11 matches, trust 12/0/3. One PR run existed for the SHA; no push or cancelled duplicate was observed. Run #1's stale committed-envelope failure remains disclosed, not rerun or relabelled as a compose failure.

**Trigger proof.** Throwaway head `a555b1d`: zero no-PR runs over six observations/66.366 seconds, then exactly one successful `pull_request` run https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46974374755 after temporary PR #5 opened. Both jobs passed. PR #5 closed unmerged; temporary remote/local branch and trigger/CI-root/baseline worktrees removed after preserving proof. No cancellation was exercised.

**Held / parked.** Latest owner instruction explicitly holds PR #4 merge. Main remains `66c8f8d`; S1/Gate 0/full B0 remain Partial; S2–S5 and B1 were not executed. B0-F01 is parked, not implemented. The fictional demo remains separate and unchanged. Report: `tasks/audits/B0-RESTAMP-MORNING-REPORT-2026-12-03.md`; decisions: `tasks/decisions/DECISIONS-2026-12-03.md`. CI for this documentation commit is captured separately in PR #4 after the push; this entry does not predict its own future result.

## B0 — 2026-12-03 — S1b workflow and evidence re-stamp (closure pending)

### Changed
- B0: scoped platform push CI to main and added the authorized SHA-key concurrency block to platform-ci and restore-drill in `8730004`; restore-drill is not part of the browser digest.
- B0: imported the unchanged browser-evidence artifact from CI `46970913224`, source `8730004`, and regenerated the trust output from that run's raw root/web reports with the unchanged generator.
- B0: recorded reversible decisions in `tasks/decisions/DECISIONS-2026-12-03.md` and preserved the current owner plan and authorization under `tasks/plans/`.

### Evidence
- B0: untouched main `66c8f8d` baseline `pnpm typecheck && pnpm lint && pnpm test` exited 0: root 270 / 26 files, web 77 / 12 files; web lint has 4 existing warnings.
- B0: run `46970913224` has root 281 / web 78 passing; `test` fails at the committed trust-report diff with `browser evidence code digest is stale`; `compose-e2e` passes, Chromium 7/7, both controls, browser-signin proven with 11 matches. No rerun.
- B0: before digest `f2c84b74f6c5dd049a21a8dd6e04700d8b73044e320ae0c4d8ae8b3611430332`; after digest `c952dd5ffb53abcaff3bc6e2f6d0e0732a366f88a6c98b97819eea1bf1ec3209`.
- B0: generator reproduction from downloaded inputs at their recorded CI checkout root is byte-identical; trust 12 proven / 0 failing / 3 unverified; immutable input SHA-256 `a95262325d8c66e584ac7426132d65365adaf8b5cb965f602065a05f038eafc5` unchanged.

### Deferred
- B0: run #2, the branch-trigger experiment, PR merge and main reconciliation remain pending at this commit. S2–S5 are not executed by this re-stamp. B1 and real-data use are not authorized.

## S1 — 2026-12-01 — Genuine browser evidence imported; required CI Blocked

Source b4229f8dea832e3de5a931e1def68f5af036e353; CI 46709644708 and 46709630540 compose-e2e success, 7 Chromium assertions and both controls passed; browser-signin proven (4 unchanged selectors + 7 live proofs). Exact raw PR artifact imported under ops/e2e/evidence and fingerprint validated. Local root 281 / web 78, trust 12 proven / 0 failing / 3 unverified. Required CI remains red: unchanged restore-drill dumpMs=0 assertion at216:32, causing restore-drill/authz-state-integrity failures and trust-diff failure. S1 Blocked, not Done; no red merge, no S2 repair, no local browser or flake closure. Full raw Playwright/trust/failed proof is pasted in PR #4. Next step remains S1 awaiting owner decision.

## S1 — 2026-12-01 — Correct first CI fixture failures (still Partial)

### S1 first real CI attempt — red evidence retained

Implementation source `9067469a4cca38234ef25aae4901e00eddf738af` passed local `pnpm verify` (8 steps, root 280 / web 78). Pushed PR #4: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pull/4. Push CI 46707008003 and PR CI 46707023356 both failed. Chromium genuinely passed assertions 1–6, including storage contamination rejection; assertion 7 waited only exp+1.5s while existing IdentityService allows 30s clock tolerance (API returned 200), and the synthetic master-admin token had expired before cleanup (401 instead of 204). These are S1 fixture defects, not a product-policy change. The narrow follow-up waits past the existing 30s tolerance and obtains fresh synthetic cleanup credentials. Both failed browser logs are preserved; no retry or local browser is used.

The PR unit job independently failed the unchanged restore-drill happy-path `dumpMs > 0` assertion at db/test/restore-drill.test.ts:216:32. S1 does not repair it. S1 CI evidence collection now emits raw root/web reports during the first unit execution and runs web even when root fails, retaining both exit statuses and a failing job if either fails. This prevents a missing artifact from obscuring otherwise independent live browser proof; it is not a rerun or a weakened baseline gate. S1 remains Partial until genuine acceptance AND green required CI.

## S1 — 2026-12-01 — Resumed real browser authentication (CI acceptance pending)

**Authority/scope.** The owner reauthorized S1 after the blocked report. One-line transition b443bb1 was pushed first. Preserve all failed-run history below. No S2 work, schema/migration, applied migration, selector, or vendored UI change.

**Approach.** Playwright 1.65.1 (official release notes / npm registry checked at execution) is a test-only dependency. The existing compose-e2e job installs Chromium and runs seven real SPA/Keycloak/API assertions. Storage contamination must trip the same assertion; the actual signed token must expire at the API before the paused tab resumes and reauthenticates. The auth provider now subscribes to the real OIDC expiry event and removes the listener during cleanup, proven failing first.

**Evidence wiring.** Existing mocked/unit selectors remain unchanged, but alone now report browser-signin unverified. The report also requires all seven raw Chromium proofs, no skipped/retried/flaky outcomes, source commit ancestry and a SHA-256 code/CI fingerprint. Genuine CI artifacts, not a literal status or local synthetic fixture, are imported for the final generated report. Static inventory/typechecking is not real browser verification.

**Verification/state.** Untouched renewed baseline: root 270 / web 77 passed. Expiry and mocked-only wiring regressions failed first, then passed. Full local typecheck/lint/test passed: root 280 / web 78. Trust regeneration passed: 11 proven / 0 failing / 4 unverified (browser-signin awaits actual CI). Real CI acceptance is pending; S1 is Partial, not Done. Keep Next step S1 until the owner authorizes S2 after closure. The S1 implementation PR supersedes the pending metadata PR #3; merge only with green S1 CI.

## S1 — 2026-12-01 — Authorized; Blocked at the existing CI baseline

**Owner instruction and scope.** After S0 closed on main `66c8f8d1b81e16aa3f34c164daa0781f6fb4283c` with CI
`46697160494` green, the owner authorized S1 — Real browser authentication (T-1.5), with Playwright in the
existing compose-e2e job only, seven assertions and both negative controls, and trust selectors unedited.
Commit `b123562a546df0186e7270d5900ddd96324e9c6a` changed exactly one Next step line and was pushed in
PR https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pull/3. This follow-up changes only
PROGRESS/CHANGELOG to record the blocked state; no implementation or dependency was added.

**Evidence.** Untouched local `pnpm test`: root 270 / 26 files, web 77 / 12 files. `pnpm verify`:
`VERIFY OK: 8 steps, b123562`. Push CI https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46698959792
failed during trust-report regeneration: existing `restore drill happy path: dump, restore into an empty
database, every check holds` was recorded `[failed]`. Trust totals became 10 proven / 2 failing / 3 unverified,
and the generated-report diff failed. Both failing trust checks include that same test. The underlying
exception is not exposed by the JSON-only reporter in the available log, so its exact cause is UNKNOWN.
The independently triggered PR run https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46698983628
passed; it was not a manual rerun and does not erase the failed push run. Both compose jobs passed.

**Stop and handoff.** Charter Phase 2 / Section 10: stop on an existing red test baseline. S1 is **Blocked**;
no Playwright run, local browser verification, auth fix, selector edit, generated-status change, migration,
drill repair, or S2 execution. The existing browser-signin proven result still comes from mocked/unit tests,
not S1 acceptance. PR #3 stays unmerged. Owner must decide how to resolve the baseline stop condition;
Next step remains S1, not an unauthorized S2. Full raw logs are pasted in PR #3 and delivered separately.

## S0 — 2026-12-01 — Environment probe and programme bootstrap

**Scope.** Documentation only: create `platform/PROGRESS.md` as the authoritative programme ledger and add this
CHANGELOG entry/pointer. Preserve `tasks/PROGRESS.md`, all past audit verdicts, and historical entries. Execute the
one-step charter in `15-THE-PROMPT.md`; the latest owner instruction explicitly selects S0 only.

**Probe.** `node --version` → `v22.23.4`; `pnpm --version` → `11.25.0`; `git --version` → `2.43.0`;
`command -v docker` → unavailable; `gh api user` → `S4syedRauf`, repository pull/push permissions available;
bounded `curl -I https://github.com` → `HTTP/2 200`; `pg_isready` → accepting connections;
SQL `show server_version` → `17.12`. Full commands and output are in `PROGRESS.md`.

**Baseline/red proof.** Before repository changes, `pnpm test` → root `270 passed (270)` in `26 passed (26)` files,
web `77 passed (77)` in `12 passed (12)` files. The bootstrap existence assertion failed with exit 1 because
`platform/PROGRESS.md` did not exist. No security or product test was changed to bootstrap a documentation file.

**Verification/closure.** Bootstrap acceptance `8 assertions passed`; `pnpm typecheck && pnpm lint && pnpm test`
exited 0; `pnpm trust:report` → `proven 12 / failing 0 / unverified 3`, generated-report diff exit 0. Implementation `dc2c12a` merged via PR #1 to main as
`11384e8dff3163d2a3a54588f223e10f1ee25ff2`; main CI `46694773355` passed `test` and `compose-e2e`.
S0 is **Done**: `PROGRESS.md` is on main with green CI; the implementation SHA and acceptance command are
recorded in its step log. This ledger-only follow-up records the closure; it does not authorize S1. `ios-step` was created outside the repository with the exact supplied body,
validated, and is delivered separately as a skill; it is not a product dependency.

**Not done.** No feature, migration, dependency pin, auth test, drill fix, workflow edit, trust selector edit, or
historical count repair. No local compose claim (Docker unavailable). No S1–S24 execution. Next: ask the owner to authorize selecting S1. The authoritative Next step field stays at S0 until that instruction.

## 0.8.5-hardening-a4 — 2026-11-28 — The owner's ten proofs, mapped (A4)

**What.** `db/test/authz-state.test.ts` now opens with a table mapping each of the ten proofs in
`tasks/REVIEW-NOTES.md` (MASTER-BRIEF §6) to the test that proves it and the file it lives in. Four tests were added
under `describe("authz state: the owner's proofs 4, 5 and 7")`: a rogue `tenant_idp` row, a reparented `org_unit`, an
altered SECURITY DEFINER function body, and an altered RLS policy. The file goes 9 → 13 tests.

**How.** No product code changed. Each new test disables the relevant trigger with `withoutTriggers(...)` (or does a
`create or replace` / `alter policy` inside `begin … rollback`), performs the change as superuser, and asserts both the
reconciler's finding code (`missing_event`, `content_mismatch`) and, for the fingerprint proofs, that
`app.schema_fingerprint()` moved **and** the verifier now answers `schema_fingerprint_mismatch`.

**Verified.** Three mutations, each reverted: dropping `tenant_idp` from the baseline union, printing `''` instead of
`pr.prosrc`, and printing only `policyname` instead of `qual | with_check | roles`. Each killed exactly its own proof
(`Tests 1 failed | 12 skipped (13)`), pasted in `tasks/audits/AUDIT-A4.md` §M3. Green: `Tests 13 passed (13)`.

**Honest note.** Two map entries are not one-to-one and the file says so: proof 6 is proven by two tests (anchored row
hash, and anchored digest) rather than one, and brief-proofs 2/3 are file-tests 3/2 because the derived tests predate
the owner's list and keep their names so older evidence still resolves.

**Also fixed (found by running the Level 2 audit, not by reading it).** `scripts/self-audit.sh` failed G1 because it
writes its own report into the tree and then checks for a clean tree — the audit file is the audit, not a dirty
working copy, so G1 now ignores exactly that path. G3 swallowed `gh`'s stderr and called an empty answer "none has
run"; it now retries three times and prints the stderr it got. The root cause of G3's empty answer was found while
fixing it: on a TTY `gh` colourises even `--json` output, so the JSON began with ANSI escapes and `json.load` raised
`JSONDecodeError` at char 0 — the gate was failing because of terminal colour, which is exactly the kind of noise
that gets a check switched off. `gh` now runs with `NO_COLOR=1 CLICOLOR=0 TERM=dumb` and the parser strips any
escape it still finds (F-BATCH-A-1). Neither change relaxes a gate: G1 still fails on any other untracked file, G3
still fails when the runs are not all green.

**Level 2 audit.** `scripts/self-audit.sh A` → `SELF-AUDIT OK: 0 failures` on `6dbd7c5` (G1–G9, including a
clean-room clone that runs the full gate). `tasks/audits/AUDIT-BATCH-A.md` adds J1–J6, the five Batch A additions
(A-a ledger PII scan 0, A-b erasure walkthrough, A-c differential + mutation, A-d 3,015 ms replay + EXPLAIN, A-e
fingerprint v2 proofs + a v1 manifest verified as v1), three red-team attempts (all caught) and a findings table.
Verdict **PASS-WITH-RECORDED-MINORS**: one open finding, F-A4-3, the restore drill's audit probe failing
intermittently under full-suite parallelism (2 in ~7 full runs, 0 in 6 isolated runs), with a richer diagnostic now
in place so the next occurrence names the database, role, tenant context, row count and head.

**Next.** Merge to `main`, tag `batch-a-done`, report and stop. Next migration number stays **0014**.

## 0.8.4-hardening-a3 — 2026-11-28 — Schema fingerprint v2 (A3)
MASTER-BRIEF A3. No features were added.

**What v1 could not see.** The fingerprint hashed policies, function bodies, trigger definitions, table privileges
and `ios_*` role attributes — but not function ACLs, and not memberships whose other side is not named `ios_*`. So
`grant execute on app.authz_state_digest to ios_app` (a second, unlogged read path over a whole tenant) and
`grant ios_anchor to a_new_role` both left it unchanged.

**v2.** Every v1 input, plus `pg_auth_members` for all memberships touching an `ios_*` role in both directions
(with `admin_option`), the four role attributes on their own line, and `proacl` for every function in `public`/`app`
(`NULL` printed as `<default>`). The digest stays 64 hex characters; the algorithm is reported by
`app.schema_fingerprint_version()` and carried in the manifest as `schemaFingerprintVersion`. A manifest without
that field is a v1 manifest, verified with the v1 algorithm, and the verifier reports which version it used.

| Task | What changed | Where |
|---|---|---|
| Migration 0013 | `app.schema_fingerprint_v1()` (the old body, preserved), `app.schema_fingerprint()` (v2), `app.schema_fingerprint_version()` | `db/migrations/0013_schema_fingerprint_v2.sql` |
| Producer / verifier | `schemaFingerprintVersion` in the manifest; `schemaFingerprintFor()` computes with the claimed algorithm; `VerifyResult.fingerprintVersion` reports it; same for `verifyAnchoredAuthzDigest` | `scripts/anchor-lib.ts`, `scripts/authz-state-lib.ts` |
| Tests | 5 proofs: stable + version reported; `grant ios_anchor` to a non-`ios_*` role moves it; a role attribute moves it; EXECUTE to `ios_app` moves it; a v1 manifest verifies as v1 and says so | `db/test/schema-fingerprint-v2.test.ts` |
| ADR | Amendment section on v2, what it adds, how the version travels, and the cluster-global property | `docs/decisions/0013-authz-state-integrity.md` |
| Audit | Level 1 micro-audit M1–M7, verdict PASS | `tasks/audits/AUDIT-A3.md` |

**Proven, not claimed.** Red run (v2 function made to return the v1 digest): `Tests 3 failed | 2 passed (5)` — the
membership proof, the ACL proof and the version proof fail, while the role-attribute proof passes because v1 already
covered it (stated honestly rather than counted as new). Green: `Tests 5 passed (5)`, full suite `26 files / 266
passed`.

**A finding CI produced, and the fix.** CI run `46074064927` failed the restore drill with
`anchor_check:schema_fingerprint_mismatch`. The check was right and the test was wrong: the membership proof granted
`ios_anchor` to a new role outside a transaction, and a role membership is cluster-global, so for a moment every
database on the cluster had a different fingerprint. The proofs now run inside `begin … rollback`. The check was not
relaxed and the membership was not removed from the fingerprint.
---
## 0.8.3-hardening-a2 — 2026-11-28 — Replay the ledger as a fold (A2, ADR-0015)
MASTER-BRIEF A2. No features were added. ADR first: `docs/decisions/0015-set-based-replay.md`.

**The wall this removes.** `app.authz_replay()` looped over every event and called `jsonb_set()` on a growing object,
so its cost was events × distinct rows: 3.5 s at 2M events/661 rows, and it did not finish in 20 minutes at 110,000
distinct rows. The anchor workflow reconciles **before** signing and the restore drill reconciles **after** restoring,
so that was a wall in front of any real tenant.

**The change.** The state a ledger implies is "the last event per row", which is a fold, and a fold is one statement:
`DISTINCT ON (object_type, object_id) … ORDER BY object_type, object_id, seq DESC`, then drop rows whose last event is
a delete. Same signature, same columns, same meaning of `p_to_seq`; the digest, the diff, the manifest and the verifier
did not change. A partial index `audit_event_authz_fold_idx (tenant_id, object_type, object_id, seq desc) WHERE action
like 'authz.row.%'` is what makes the fold an index walk instead of a sort.

| Task | What changed | Where |
|---|---|---|
| ADR-0015 | The measured problem, the fold, why the index is part of the decision, the differential method, sizing, `EXPLAIN`, consequences, limits | `docs/decisions/0015-set-based-replay.md` |
| Migration 0012 | Set-based `app.authz_replay()`; the partial fold index | `db/migrations/0012_authz_replay_setbased.sql` |
| Oracle | The quadratic implementation kept verbatim, test-only, under `app.authz_replay_oracle()` | `db/test/sql/authz_replay_oracle.sql` |
| Tests | Randomized differential test: 5 fixed seeds × 3 tenants × 40 operations (inserts, updates, deletes, re-inserts), compared at head and three earlier bounds, plus a hand-written delete-then-reinsert case | `db/test/authz-replay-differential.test.ts` |
| Bench | `scripts/authz-replay-bench.ts` — seeds through the triggers, times the fold, prints the plan, opt-in oracle timing | `scripts/authz-replay-bench.ts` |
| Audit | Level 1 micro-audit M1–M7, verdict PASS | `tasks/audits/AUDIT-A2.md` |

**Proven, not claimed.** At 110,000 distinct rows and 1,100,001 events: `replayMs 3015`, `replayDigestMs 3023` (target
30,000). The anchor workflow's pre-signing reconcile at that size: `AUTHZ STATE RECONCILES: 1 tenant(s), 110001 rows,
0 findings` in 11.8 s. The restore drill at 123 MB / 1,280,017 rows: `DRILL CHECK OK`, `authz reconciled in 26986 ms`.
Mutation: taking the first event instead of the last fails both tests (`Tests 2 failed (2)`), the randomized one
printing its seed.

**Recorded limitation.** The fold still reads every `authz.row.*` event of the tenant up to the bound; that is what
exactness costs. A checkpoint would need its own ADR, because a checkpoint that disagrees with the ledger is exactly
the failure the reconciler exists to catch.
---
## 0.8.2-hardening-a1 — 2026-11-28 — No personal values in the ledger (A1, ADR-0014)
MASTER-BRIEF A1. No features were added. ADR written first: `docs/decisions/0014-pii-in-the-ledger.md`.

**The defect, verified on a real database before it was fixed.** Migration 0010 stored `to_jsonb(NEW)` verbatim, so
every `person` event carried `given_name`, `family_name` and `date_of_birth` in plaintext, and every `account` event
carried the OIDC `subject` — inside an append-only, hash-chained table that can never be updated or deleted. Minors'
data, in a table that cannot honour an erasure request. Pasted from the pre-fix ledger: `"given_name": "A1",
"family_name": "drill", "date_of_birth": "2010-01-02"`.

**The rule now enforced in the database, not in the application.** The trigger projects an image through
`app.authz_projection()` before it is written: `person` loses `given_name`, `family_name`, `date_of_birth` and the salt
and gains `pii`, a salted digest; `account` loses `subject` and gains `subject_sha256`; the six other tables are
untouched. The salt is 32 random bytes per row in `person.pii_salt` and **never** enters the ledger, which is what
turns a 30,000-value enumeration of a date of birth into a dead end. Erasure is a supported write: values and salt
nulled, `pii_erased_at` set, `person_erasure_shape` making a half-erasure unreachable, and a distinct
`authz.row.erase` action that reconciliation treats as the valid end state.

| Task | What changed | Where |
|---|---|---|
| ADR-0014 | Redaction in the DB, per-row salt, erasure protocol, `account.subject` decision + its condition, history not rewritten, threat model, what is NOT protected, alternatives | `docs/decisions/0014-pii-in-the-ledger.md` |
| Migration 0011 | `person.pii_salt`, `person.pii_erased_at`, `person_erasure_shape`; `app.person_pii_digest()`, `app.authz_projection()`; rewritten `app.authz_row_change()` (projection, `changed` column names, `authz.row.erase`), `app.authz_baseline()`, `app.authz_state_diff()`, `app.authz_state_digest()` | `db/migrations/0011_pii_redaction.sql` |
| Tests | 8 tests: PII scan of the whole ledger text, changed-column-names proof, account subject proof, reconciliation still passes, erasure end-to-end, explicit erase event, half-erasure refused, and the load-bearing-salt proof | `db/test/ledger-pii.test.ts` |
| Docs | Level 1 micro-audit M1–M8, verdict PASS | `tasks/audits/AUDIT-A1.md` |

**Proven, not claimed.** Red first: 5 failed / 1 passed before 0011 existed. Mutation: making the digest unsalted
fails exactly the salt proof (`Tests 1 failed | 7 passed`). Green: `Tests 8 passed (8)`, full suite
`Test Files 24 passed (24) / Tests 258 passed (258)` (251 + 7).

**Two defects the task's own tests caught before the commit.** (1) `record "old" has no field "pii_salt"` — the
trigger read a person-only column on all six tables; it now reads the field through the jsonb image. (2)
`digest_mismatch` — the live digest was still computed over raw rows while the replay digest used projections, so
every tenant with a person in it disagreed; §7 of 0011 projects both sides.

**Recorded limitation.** History written before 0011 still holds plaintext images. It is synthetic fixture data and
was not rewritten: rewriting the ledger would break the chain the design rests on. Erasure bounds what is
recoverable from a ledger dump; it cannot retract a digest that has already left.
---
## 0.8.1-hardening-a0 — 2026-11-28 — The local gate (A0)
MASTER-BRIEF 0.2/0.10. No product change. Nothing is pushed unless `pnpm verify` exits 0 locally, and the batch gate has a script instead of a promise.

| Task | What changed | Where |
|---|---|---|
| A0 | `scripts/verify-all.sh` + `pnpm verify`: install (only when the lockfile moved), typecheck, lint `--max-warnings 0`, tests (root + web), trust report **and** `git diff --exit-code` on it, web build, `pnpm audit --prod --audit-level high`, then `git status --porcelain` must be empty | `scripts/verify-all.sh`, `package.json` |
| A0 | `scripts/self-audit.sh <batch>`: G1 sync, G2 clean-room clone + verify, G3 CI on the exact SHA, G4 migration immutability + upgrade-in-place, G5 test integrity, G6 trust report, G7 security invariants (SQL), G8 no new deps/secrets, G9 fresh-vs-upgraded schema fingerprint; writes `tasks/audits/AUDIT-BATCH-<x>.md` and exits non-zero on any FAIL | `scripts/self-audit.sh` |
| Docs | The master brief (with the self-audit addendum), the Trust-First Builder doctrine, the ten proofs, `tasks/PROGRESS.md`, `tasks/audits/` | `tasks/` |
| Docs | `AGENTS.md`: "Read tasks/SKILL.md before every task." | `AGENTS.md` |

**Proven, not claimed.** Red run: a deliberate unused variable stops the gate at step 2 (`VERIFY FAILED at step 2: lint`). Second red run: the gate's own first execution stopped at step 8 on a dirty tree. Green run on the committed tree: `VERIFY OK: 8 steps, a149077`. Micro-audit M1–M8: `tasks/audits/AUDIT-A0.md`, verdict PASS.

**Recorded limitation.** Step 8 demands a clean tree, which cannot hold before a task's first commit, so the order is: commit the task, run the gate, then push; a red gate is fixed in a follow-up commit that records the finding, never by pushing anyway.
---
## 0.8.0-hardening-p1-authz — 2026-11-28 — Authorization state that matches its own ledger (T-1.5)
Owner brief: T-1.5 (rules 1–10). No features were added. ADR written first: `docs/decisions/0013-authz-state-integrity.md`. Method: `test-driven-development`, `security-and-hardening`, `ci-cd-and-automation`.

**The gap this closes.** Until now the ledger proved what the *application* wrote. It said nothing about the tables themselves: a superuser `insert into role_grant`, a table restored from another source, or a migration with a bug could put a grant in the database that no event describes, and every existing check stayed green — `verify_audit_chain` verifies the ledger, the anchor verifies the ledger, the drill compares a restore to its own dump. T-1.5 makes "the tables say what the ledger says" a checkable claim.

**Item 0 found a real defect in ADR-0012, not a documentation gap.** Rollback acknowledgements were signed by the *producer* key — the key that lives on the anchoring host, next to the database. Anyone who could compromise that host could truncate the ledger and then publish a perfectly-signed statement that the truncation was an approved restore. The acknowledgement now requires a **separate offline key**: the verifier reads an allow-list (`rollback-key-ids.txt`, fail-closed) and refuses a rollback block signed by the producer key id even though its signature verifies. ADR-0012 gained an amendment section; the proof is "an acknowledgement signed with the PRODUCER key is refused although its signature verifies".

| Task | What changed | Where |
|---|---|---|
| ADR-0013 | Triggers, canonical serialization, digest v1, manifest v2, fingerprint, threat model, what is NOT detected, measured sizing | `docs/decisions/0013-authz-state-integrity.md` |
| Migration 0010 | `app.authz_row_change()` AFTER INSERT/UPDATE/DELETE on the six scoped tables (SECURITY DEFINER, `ios_definer`), `app.write_source()`, `app.authz_baseline(uuid)` (idempotent, called by the migration), `app.authz_tenants()`, `app.authz_row_line()`, `app.authz_state_digest()`, `app.authz_replay()`, `app.authz_replay_digest()`, `app.authz_state_diff()`, `app.authz_unattributed()`, `app.schema_fingerprint()`; grants to `ios_anchor` only | `db/migrations/0010_authz_state.sql` |
| Reconciler | `reconcileAuthzState` (one statement per tenant for the live digest + head seq, so the two cannot skew), `verifyAnchoredAuthzDigest`, `liveAuthzState`; CLI with exit 0 / 3 findings / 4 could-not-run | `scripts/authz-state-lib.ts`, `scripts/authz-reconcile.ts` |
| Manifest v2 | Per-tenant `authzDigest` + `authzRows`, `schemaFingerprint`, canonical sorted-key JSON; producer refuses to sign on `authz_seq_skew`; verifier adds `authz_state_mismatch`, `authz_state_absent`, `schema_fingerprint_mismatch`, `rollback_key_not_authorized` | `scripts/anchor-lib.ts` |
| Restore drill | Runs reconciliation against the restored database before the probe insert; reports `authz_check:<reason>`; result JSON carries `authz.{ok,digestVersion,schemaFingerprint,tenants,ms}` | `scripts/restore-drill-check.ts` |
| Anchor workflow | Reconciles **before** producing a manifest, then a negative control (a `role_grant` inserted with the trigger off) that must fail; `authzReconcileMs` recorded | `.github/workflows/audit-anchor.yml` |
| Sizing | `scripts/authz-bench.ts` — trigger overhead on 100,000 `role_grant` inserts, reconciliation at 2M events; `--skip-reconcile` so the two are measured separately | `scripts/authz-bench.ts` |
| Trust | New check `authz-state-integrity` covering 33 tests; `proven 12 / failing 0 / unverified 3` | `trust/checks.json` |
| Hard gate | HARD GATE 3: no real tenant until reconciliation passes in CI **and** in the anchor workflow, the drill reconciles, the fingerprint is checked, and acknowledgements use the offline key | `tasks/todo.md` |

### The ten proofs, and where each one lives
The review's own T-1.5 list was **not available in this session** (the only review text present states T-1.5 in five sentences and contains no numbered list of ten). The ten below are **derived** from the brief's clauses and are labelled *derived* at the top of the test file. Anyone holding the original list should map it against this table and report a mismatch rather than assume agreement.

| # | Proof | Test | First result |
|---|---|---|---|
| 0 | An acknowledgement signed with the **producer** key is refused although its signature verifies; the same rollback signed by the offline key passes | `db/test/anchor.test.ts` → "an acknowledgement signed with the PRODUCER key is refused…" | the check did not exist; written failing first (the verifier accepted any published key) |
| 1 | A clean database reconciles and the two digests agree | `db/test/authz-state.test.ts` → "proof 1" | failed: `permission denied for table tenant` — `ios_definer` had no `select` on `person`/`org_unit`/`tenant` |
| 2 | A superuser insert with the trigger ON is recorded **and** reported as `unattributed` (source is not a security control) | "proof 2" | passed once `app.write_source` was read; `seed` is excused, a bare superuser write is not |
| 3 | A row inserted with the trigger disabled is `missing_event` | "proof 3" | failed before the trigger existed; now detects the row |
| 4 | A row updated with the trigger disabled is `content_mismatch` | "proof 4" | detects a value change that keeps the row count |
| 5 | A row deleted with the trigger disabled is `missing_row` | "proof 5" | detects the row the ledger still implies |
| 6 | A legitimate `ios_app` write is attributed to the actor and reconciles clean | "proof 6" | failed with an RLS refusal until the actor was taken from a `group_admin` grant |
| 7 | `authz_baseline` accounts for rows that predate the trigger | "proof 7" | detects a pre-existing row only if the baseline ran; proven by disabling the baseline |
| 8 | The manifest carries the digest, and a manifest with a wrong digest is refused | "proof 8" | verifier says `authz_state_mismatch` |
| 9 | Disabling the trigger changes the schema fingerprint, and the verifier says so | "proof 9" | `pg_get_triggerdef()` does **not** include enabled state, so the fingerprint was unchanged; fixed by appending `tgenabled::text`, and the test now calls `verifyAnchors` **while the trigger is disabled** |

### What the run printed (this commit)
```
npx vitest run db/test/authz-state.test.ts     → 9 passed (9)
npx vitest run db/test/anchor.test.ts          → 16 passed (16)
npx vitest run db/test/restore-drill.test.ts   → 8 passed (8)   (was 7: + reconciliation, + a consistent-rollback proof)
npx vitest run                                 → 251 passed (251) in 23 files
pnpm typecheck                                 → Done (db, api, web)
pnpm lint                                      → 0 errors, 4 warnings (vendored Spike debt)
pnpm trust:report                              → proven 12 / failing 0 / unverified 3; authz-state-integrity 33 covering tests
```
Restore drill, happy path (`DRILL CHECK OK`): the restored database reconciles, `authz.ok=true`, `digestVersion=1`, two tenants `status=ok`, 0 diffs, 0 unattributed, and the new proof shows a dump that agrees with its own restore still fails because one `role_grant` has no event behind it (`authz_check:missing_event:`) while **no** `content_digest` check fails — that is the whole point of the task in one line.

### Sizing (item 8) — recorded, not tuned
| Measurement | Value |
|---|---|
| 100,000 `role_grant` inserts, triggers off | 2,907 ms |
| 100,000 `role_grant` inserts, triggers on | 24,295 ms |
| Overhead | **+21,388 ms (+8.4×, 214 µs/row)**, one event per row |
| Reconciliation at 2,000,661 events / 661 rows / 2 tenants | **3.5 s** in the database (4.4 s wall) |
| Reconciliation at 2,100,000 events / **110,000 distinct rows** | **did not finish in 20 min 40 s** |

The second reconcile number is a real finding, not a flake: `app.authz_replay()` folds the ledger with `jsonb_set` on a growing object, which is linear in events and **quadratic in distinct rows**. It is recorded and not fixed because the brief says "record, do not tune". Recommendation and the decision it needs are in ADR-0013 §Consequences: make the fold set-based (`DISTINCT ON` the last event per row, then one join) before any tenant has more than ~10,000 scoped rows; the owner decides whether that is T-1.6 or part of Phase 0f.

### Claim → command
| Claim | Command that backs it |
|---|---|
| The tables must equal the state the ledger implies | `npx vitest run db/test/authz-state.test.ts` → 9 passed |
| A row with no event is caught even when dump and restore agree | `npx vitest run db/test/restore-drill.test.ts` → "a role_grant with no event behind it fails the drill…" |
| A rollback needs the offline key, not the producer key | `npx vitest run db/test/anchor.test.ts` → "an acknowledgement signed with the PRODUCER key is refused…" |
| The anchor workflow reconciles before it signs | `.github/workflows/audit-anchor.yml` steps "Reconcile authz state" + "Negative control: reconciliation catches a row with no event" |
| Trigger overhead and reconcile time are measured, not claimed | `npx tsx scripts/authz-bench.ts --database-url … --rows 100000` |

### Not done in T-1.5, stated
- **The review's ten-proof list was unavailable**, so the ten are derived (table above). No claim is made that they match the reviewer's numbering.
- **Replay is not set-based** (quadratic in distinct rows, measured above). Recorded, not tuned.
- **The fingerprint covers what it names** — policies, function bodies, trigger definitions with enabled state, table privileges, role attributes — and not `pg_proc` grants on every function, nor `pg_auth_members` (role membership). A grant of `ios_anchor` to a new role would be invisible; stated in ADR-0013 rather than implied.
- **Nothing here is witnessed externally yet.** No real store, no real tenant, no second human. The owner's instruction stands: do not use "tamper-evident" in product or sales text until the three hard gates close.
---
## 0.7.0-hardening-p1 — 2026-11-27 — Make the claims true (T-1.0 … T-1.4)
Owner brief: Phase 1 (`/upload` brief 2; decisions D1–D7 pre-answered). No features were added. Entries are appended per task as each is accepted.
| Task | What changed | Where |
|---|---|---|
| T-1.0 | The trust report is **committed** and **diffed in CI**: CI regenerates it, then `git diff --exit-code` fails if it differs from the committed file (`git add -N` first, so a missing file also fails). The report carries `commit` and `generatedAt`; `generatedAt` is that commit's committer date, and the generator replaces a previous file whose commit/date do not match git (so forging either is caught: a hand-edited verdict and a hand-edited timestamp both failed CI). `commit` is the commit the tests ran on, i.e. the parent of the commit storing the file (a file cannot hold its own SHA). Each check lists its evidence tests. account-update and audit-web-parity are listed as evidence of `no-escalation` / `audit-tamper` (proven) | `scripts/trust-report.ts` (+ test, 11 tests), `.github/workflows/platform-ci.yml`, `apps/web/src/generated/trust-checks.json`, `trust/checks.json` |
| T-1.1 | **Real browser sign-in.** `oidc-client-ts` 3.5.0 (exact pin; its one transitive dependency is `jwt-decode`): authorisation code + PKCE S256, no secret. The user (access/refresh/id tokens) lives in memory only; sessionStorage holds only the single-use PKCE state; localStorage is never used (library default overridden explicitly). `RequireAuth` guards the whole full layout; `/auth/callback` completes the exchange and returns to the page asked for; sign-out ends the IdP session. `select.ts` now takes an injected `getToken` (the `sessionStorage['ios.token']` path and `TOKEN_KEY` are deleted, no flag). Live mode fails closed without `VITE_OIDC_AUTHORITY`/`VITE_OIDC_CLIENT_ID` or with a non-https authority (loopback excepted). Dev IdP: `ops/keycloak/realm-export.json` (realm + public client + audience mapper + one dev user) and `ops/dev-seed.sql`. ADR-0010 (auth, BFF, DPDP) and ADR-0011 (ledger visibility; implementation is T-2.6) | `apps/web/src/auth/*`, `src/data-access/select.ts`, `src/routes/Router.tsx`, `src/modules/ios-auth/`, `ops/`, `docs/decisions/0010-*.md`, `0011-*.md` |
| T-1.2 (a) | **Migration runner and readiness.** `packages/db/src/migrate.ts` is now idempotent and loud: a `checksum` column, a Postgres advisory lock (two runners cannot interleave), numbering validated (no gap or duplicate) before the database is touched, and a typed `MigrationError` (`bad_numbering`, `missing_file`, `checksum_mismatch`, `out_of_order`, `locked`, `failed`); each migration runs in one transaction; the CLI prints `MIGRATION FAILED [code]` and exits 1. Rows applied before this change have no checksum: they are stamped on first sight (trust-on-first-use, stated below). `GET /health/ready` now checks the database AND that every migration this build ships is applied with the same checksum (503 with a logged reason `database_unreachable` / `migrations_pending` / `migrations_mismatch`; the body never says which). `ios_app` can now read `schema_migrations` (select only) | `packages/db/src/migrate*.ts`, `db/test/migrate.test.ts` (11), `apps/api/src/health/health.controller.ts`, `apps/api/test/health.test.ts` (6) |
| T-1.2 (b) | **Deployment, proven in CI.** Multi-stage `Dockerfile` (`api` = compiled JS + prod deps only, `web` = static nginx), `compose.yaml` (postgres → migrate → seed → api → web, plus Keycloak 26 with the dev realm), `ops/nginx/default.conf.template` (CSP from `CSP_CONNECT_SRC`, `nosniff`, `frame-ancestors 'none'`, SPA fallback), `ops/coolify/*` (env-file only, refuses to render without secrets), and a new `compose-e2e` job: build → cold start → readiness 200 → real PKCE sign-in → API call with the real token → DB-down 503 → edited-history 503 → teardown. Two defects **only this job could find**, both fixed with a test that fails first: (1) the access token had `sub: null`, because since Keycloak 25 `sub` is produced by the `oidc-sub-mapper` inside the built-in `basic` client scope and the hand-written realm export omitted `basic` from `defaultClientScopes` (symptom would have been a permanent 401); (2) stopping Postgres **killed the API process** — `pg` emits `'error'` on the pool when a dead *idle* client is reaped, and an unhandled EventEmitter `'error'` is an uncaught exception — so readiness answered `000` (port gone) instead of `503`. The API now absorbs that event and keeps serving; readiness reports `database_unreachable` and recovers on its own | `platform/Dockerfile`, `compose.yaml`, `.dockerignore`, `ops/nginx/`, `ops/coolify/`, `ops/e2e/login-flow.py`, `ops/keycloak/`, `apps/api/src/app.ts`, `apps/api/test/db-pool-resilience.test.ts` (4), `.github/workflows/platform-ci.yml` |
| T-1.2 (b) follow-up | Two gaps the acceptance log could not see. (1) **"Recovered" did not mean "did not crash":** with a `restart:` policy a crashed API comes back by itself, so the DB-down step could pass while the pool-guard fix regressed. compose-e2e now pins the container identity — `RestartCount` 0 and `StartedAt` unchanged across the stop/start — and fails if either moves. (2) **"503" did not mean "fast":** `pg`'s default `connectionTimeoutMillis` is 0 (wait forever), so a black-holed database would have hung readiness instead of failing it. `DB_CONNECT_TIMEOUT_MS` (default 5000, bounded 100–30000) is now set on the pool through the single `createPool()` factory, and compose-e2e asserts the 503 arrives in under 15 s and prints the measured time | `apps/api/src/db/pool.ts`, `apps/api/src/config.ts`, `apps/api/src/main.ts`, `apps/api/test/pool-timeout.test.ts` (3), `.github/workflows/platform-ci.yml` |
| T-1.3 | **Restore drill, proven.** `ops/backup-restore-drill.sh` is storage-agnostic: it takes a dump (or a source database to dump) and never knows where a dump came from, so drill A (synthetic, CI) and drill B (a real off-host backup) are the same code path. It dumps as a superuser/BYPASSRLS role (all 8 tables are FORCE RLS: dumping as the owner would be filtered — the quiet way to lose data), creates a FRESH scratch database and asserts it is empty, creates the three cluster-global roles with the same attributes, and restores with `--exit-on-error` and **no** `--no-owner` / `--disable-triggers`. `scripts/restore-drill-check.ts` then compares a manifest taken at dump time: per-table counts (and no empty table), RLS enabled AND forced on all 8, policy count per table, the three audit triggers, the real `assertLeastPrivilege` (moved to `@ios/db` so the drill runs the same code the API runs at start-up), `verify_audit_chain` per tenant, then **one new audit event as `ios_app`** which must continue the chain at seq+1 and verify again. Duration, dump bytes and sha256, per-table counts and per-tenant verdicts go to `drill-result.json` and `$GITHUB_STEP_SUMMARY`. `db/test/restore-drill.test.ts` runs the real script against the CI database on two private source databases (never the shared fixtures) and proves both required failures: a byte-corrupted dump (`restore_failed`, exit 4) and a dump taken after a superuser edited one audit row (`audit_chain_broken:<tenant>:5`, exit 3), plus an empty dump (exit 3) so a vacuous pass is impossible. `.github/workflows/restore-drill.yml` runs the same script weekly on freshly seeded synthetic data (sizing knob `persons`) with a 45-minute timeout, artifacts and cleanup under `if: always()` | `ops/backup-restore-drill.sh`, `scripts/restore-drill-check.ts`, `scripts/drill-seed.ts`, `packages/db/src/privilege.ts`, `db/test/restore-drill.test.ts` (4), `.github/workflows/restore-drill.yml`, `trust/checks.json` |
| T-1.3 Step 0 | **The dump is verified before it is restored, and its content is compared, not just its row counts.** `ops/backup-restore-drill.sh` now records a manifest at dump time and refuses to restore a file that does not match it: `scripts/restore-drill-check.ts --manifest-out` captures per-table counts AND a per-table content digest (`md5` of every row's text form, sorted, so physical row order does not matter but any changed value does), RLS and policy shape, the audit triggers, per-tenant chain heads and the migration ledger, together with the dump's sha256; `--verify-dump` then runs BEFORE `pg_restore`, so a tampered or truncated file never reaches a database (exit 3, `dump_sha256_mismatch`). Two defects were found while wiring this, both fixed here: (1) with `--dump-in` the manifest hashed **the file under test**, so the check agreed with itself and passed a dump with an edited `role_grant` row — the manifest is now built from a reference dump of the source, and the supplied file is verified against that; (2) the migrate CLI, run on the restored database, **created the schema** in an empty restore and turned a failed drill into a passing one — readiness (`--readiness-only`, the same test `/health/ready` makes) is now judged before any migration is applied, and the migrate CLI then has to be a no-op (`up to date`). `db/test/restore-drill.test.ts` is now 6 tests: happy path (readiness ok, per-table digests present, timings separated), one `role_grant` value edited inside a dump (`dump_sha256_mismatch`, and the log proves `restoring into` never happened), a corrupted dump whose manifest hash was rewritten (still `restore_failed`), the pre-dump audit edit (`audit_chain_broken:<tenant>:5`), a `role_grant` row changed after the manifest was recorded (`content_digest:role_grant` with the row count unchanged — a count-only drill would have passed it), and an empty dump (`migrations_pending`) | `ops/backup-restore-drill.sh`, `scripts/restore-drill-check.ts`, `db/test/restore-drill.test.ts` (6), `trust/checks.json` |
| T-1.4 | **Audit anchor, proven.** The chain detects a rewrite by anyone who cannot recompute every later hash; a superuser can, so the head of each tenant's chain is now published outside the database once an hour. `docs/decisions/0012-audit-anchor.md` comes first: threat model, the hourly interval window (up to an hour of unwitnessed history, stated plainly), what is **not** detected (a rewrite inside the open window, an attacker holding both credentials, deleted anchors, a false event that was appended honestly), restore/rollback (a restore looks exactly like a truncation, so it must be recorded with a signed rollback manifest and reported as an incident — never silenced by deleting anchors), and key rotation. Migration `0008_audit_anchor.sql` adds `ios_anchor` (NOLOGIN, owns nothing, cannot read one audit row) and three SECURITY DEFINER functions it alone may execute: `app.audit_heads()`, `app.audit_hash_at()`, `app.verify_audit_chain_from()`; `ios_app` is explicitly revoked from all three. `scripts/anchor-lib.ts` is the producer and verifier: the manifest is `{version, generatedAt, keyId, prevManifestSha256, tenants[{tenantId, seq, hash}], signature}`, signed with **Ed25519 from `node:crypto`** over a canonical (sorted-key) form, and chained to the previous manifest by the sha256 of the previous **file**. The producer refuses to sign anything it cannot verify: it checks the anchored row still carries the anchored hash, verifies the chain forward from the anchor, then walks from genesis (an incremental walk starts *after* the head, so it can never re-derive the head row's own content) — on any failure nothing is written and the run exits 3. The publisher is a one-method interface with a single local-directory implementation that refuses to overwrite an existing key; no storage credential exists in this repository. The verifier is independent: signature per `keyId` (unknown key = failure, not a skip), manifest chain, anchored row hash, full chain from genesis, forward chain, staleness (2 h), and the tenant set in both directions. `.github/workflows/audit-anchor.yml` runs hourly on synthetic data with an **ephemeral** key, anchors twice to prove the chain, verifies, then runs a negative control: rewrite a row, re-hash the whole chain, confirm `verify_audit_chain()` says "intact", and fail the job unless the anchor check refuses it | `docs/decisions/0012-audit-anchor.md`, `db/migrations/0008_audit_anchor.sql`, `scripts/anchor-lib.ts`, `scripts/anchor-produce.ts`, `scripts/anchor-verify.ts`, `db/test/anchor.test.ts` (8), `.github/workflows/audit-anchor.yml`, `trust/checks.json`, `tasks/todo.md` |
| T-1.4 (CI) | **The compose assertion no longer hardcodes a migration name.** `compose-e2e` failed on the T-1.4 commit with `grep -q '"schema":"0007_account_update_lockdown.sql"'` against the body `{"status":"ok","schema":"0008_audit_anchor.sql"}`: the readiness body was right and the assertion was stale. It now asserts the newest shipped migration (`ls db/migrations | sort | tail -1`), so adding a migration cannot fail the job by itself, and the assertion still fails if `/health/ready` reports anything else | `.github/workflows/platform-ci.yml` |
| T-1.4 close-out | **The eight proofs are mapped to named tests, the walk is inclusive, rollbacks are signed, and the drill now fails on a truncated ledger.** (1) `db/test/anchor.test.ts` opens with a table mapping the review's eight proofs, verbatim, to test names; the titles carry the numbers, so a renamed test breaks the mapping visibly. (2) Migration `0009_anchor_head_walk.sql` adds `app.verify_audit_from_head(tenant, seq, anchored_hash)` (granted to `ios_anchor` only): the hourly producer now starts **AT** the anchored seq, re-derives that row's hash from its content and the stored `prev_hash`, requires it to equal the anchored hash, then walks forward — O(rows since the anchor) instead of O(all rows), with the head-row hole still closed; `--full-walk` (genesis) remains for the daily run. (3) `scripts/anchor-acknowledge.ts` + `acknowledgeRollback()` publish a **signed** manifest whose tenants are the restored heads and whose `rollback {from, reason, approvedBy, acknowledgedAt}` records what was lost; it refuses when nothing moved backwards. Proofs a/b/c: acknowledged rollback passes, the same rollback without one fails `head_behind_anchor`, an acknowledgement naming the wrong seq fails. (4) `ops/backup-restore-drill.sh` takes `--anchor-store`/`--anchor-keys` and runs `verifyAnchors` against the **restored** database, adding `anchor_check:<reason>` to failures — the 7th drill test truncates a tail, proves the drill exits 3 with `anchor_check:head_behind_anchor`, acknowledges, and proves the same drill then exits 0. (5) Content digests moved from `md5` to **sha256** (pgcrypto) in the dump manifest. (6) `drill-seed.ts` takes `--tenants N` (deterministic ids …d11a/b/c) and seeds audit events through the trigger. (7) The workflow was **relabelled a daily smoke test** rather than pretending to be an hourly service — see the row below. (8) `pnpm test:db` = **240 tests in 22 files**, web 77 in 12; trust report `proven 11 / failing 0 / unverified 3`, `audit-anchor` 15 covering tests, `restore-drill` 7 | `db/migrations/0009_anchor_head_walk.sql`, `db/test/anchor.test.ts` (15), `scripts/anchor-lib.ts`, `scripts/anchor-acknowledge.ts`, `scripts/anchor-produce.ts`, `scripts/restore-drill-check.ts`, `ops/backup-restore-drill.sh`, `db/test/restore-drill.test.ts` (7), `scripts/drill-seed.ts`, `docs/decisions/0012-audit-anchor.md` |
| T-1.4 close-out (workflow) | **The hourly workflow could not prove what it claimed, so it no longer claims it.** Three defects, each found by a run rather than by reading the YAML. (a) The store-loss guard called the runs API with only `contents: read` and died on `HTTP 403: Resource not accessible by integration` — the guard could not tell a cold start from a lost witness; `actions: read` was added. (b) A manifest restored without the key that signed it cannot be verified, so the ephemeral key was cached with the store. (c) With both fixed, the run **failed correctly**: the synthetic ledger is re-created every run, so the restored manifest anchored a row whose hash no longer existed and the producer refused (`audit_chain_broken:…d11a:50`, exit 3). Persisting a store while re-creating the ledger manufactures a chain instead of witnessing one, so the persistence was **removed**, not taught to tolerate a mismatched head, and the workflow is now a **daily smoke test** (cron `30 2 * * *`) covering producer, signature, verifier, inclusive walk and the negative control. Cross-run continuity is proven where the ledger does persist: a new test runs the producer twice as **separate OS processes** over one database and asserts the second manifest names the sha256 of the first file **and** that its walk started at the anchored seq (this test fails against the pre-close-out producer, which walked from genesis). Evidence: cold start run 46057397682 green (`COLD START: no run since the epoch has persisted a store`), continuity run 46057532816 red for the right reason | `.github/workflows/audit-anchor.yml`, `db/test/anchor.test.ts` |
| Sizing run (T-1.4 item 5) | **The ledger, measured — not the person table.** `restore-drill` run [46056515810](https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46056515810) with `persons=100000`, `audit_events=333334`, `tenants=3`: **1,000,002 audit rows**, all seeded **through the trigger** (so the per-tenant advisory lock and hashing cost is inside the number). Recorded separately: **seed 38,902 ms** · **dump 11,895 ms** · **restore 15,057 ms** · **content digests 6,358 ms** · **`verify_audit_chain` 5,571 ms** (all tenants, from the drill) · **producer full walk 5,682 ms** over 1,000,002 rows · **producer incremental walk 4 ms** with 0 rows since the anchor (the walk is O(delta), so this figure measures the fixed cost, not a rate) · head read 183–198 ms. Drill total 68,158 ms, `ok: true`, anchor check inside the drill `ok: true`. RTO is therefore **"measured at 1,000,002 audit rows on a CI runner"** and nothing more — no tuning was applied, and a CI runner is not the target host | `drill-result.json`, `seed-timing.txt`, `anchor-full-1.json`, `anchor-incremental.json`, `anchor-verify.json` (artifacts of run 46056515810), `tasks/todo.md` |
- **Residual risk (T-1.4), stated:** the anchor proves the ledger was not **rewritten**; it does not prove the events in it are true (an attacker who appends a false event with correct hashes gets it anchored), it says nothing about reads, and it does not cover non-audit tables — a superuser `update` of `person` writes no audit event and no anchor notices. Detection is bounded by the hour: a rewrite completed inside the open window is witnessed by nothing. The local-directory publisher is a **test double** for a real append-only store; until HARD GATE 2 is met (append-only store, PutObject-only credential, separate from backups, one verification passed against it, key rotation rehearsed) no real tenant data may be anchored — or held. The hourly walk is now O(rows since the anchor) — 4 ms at zero delta, 5,682 ms for 1,000,002 rows when it runs from genesis — so the per-hour cost is bounded by activity, not by ledger size; the daily genesis walk is the one that grows with the ledger and will need a decision (batching, or a per-tenant shard) somewhere past ~10 million rows. **Not yet proven:** an anchor against a real append-only store, a second human holding the store credential, and the hourly window under real traffic.
- **Residual risk (T-1.3), stated:** what is proven is the PROCEDURE on synthetic data. There is **no backup of real data yet** — no off-host store, no encryption, no versioning, no separate credential — so `tasks/todo.md` carries a hard gate: no real student data until an off-host encrypted backup exists and one real drill has passed against it. **RPO** with a nightly dump is up to 24 h of loss. **RTO: measured at 1,000,002 audit rows** (68,158 ms end to end on a CI runner, run 46056515810) — that is a basis, not the blueprint's "restore in under 4 hours" claim, and it is not the target host. Point-in-time recovery (WAL archiving) is a new tool and a Gate 1 decision. The drill needs `ios_app`'s password to prove the app role can still append; that is acceptable for a CI fixture and must not be a production credential.
- **Residual risk (T-1.2 b), stated:** the images are single-arch `linux/amd64` and unpinned by digest (`postgres:17`, `keycloak:26.0`); no SBOM, no signing, no vulnerability scan; the API image is 375 MB because it carries the production dependency tree. `compose.yaml` is a single-host development topology, not HA: one database, no failover, no backup (that is T-1.3). Keycloak here is a **dev fixture** and must never be the production IdP.
- **Residual risk (T-1.2 a), stated:** the checksum ledger is trust-on-first-use for rows that predate it, and a database superuser can rewrite `schema_migrations`; the ledger detects accidents and edited files, not a malicious superuser. `ios_app` gained `select` on `schema_migrations` (names and hashes only).
- **Residual risk (T-1.1), stated:** a script running in the page (XSS) can use the in-memory token while the tab is open. BFF cookie is the Gate 2 upgrade; a pilot with real children's data needs it or a signed DPDP risk acceptance (ADR-0010).
- **Known gap, still open:** any admin/auditor grant reads the tenant-wide audit ledger (ADR-0011 decides the fix; code in T-2.6).
- Evidence limit: the e2e test mocks the IdP (as the brief allows). A live Keycloak round trip is exercised by the T-1.2 compose job.
### T-1.4 close-out evidence — 2026-11-28
| Run | Result | What it proves |
|---|---|---|
| [platform-ci 46058525741](https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46058525741) | green (`test`, `compose-e2e`) | 240 tests in 22 files, typecheck, lint, trust-report diff, and the compose path, on commit `e457a63` |
| [restore-drill 46056515810](https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46056515810) | green | the sizing basis: 1,000,002 audit rows, `ok: true`, anchor check inside the drill `ok: true` |
| [audit-anchor 46059063547](https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46059063547) | green | `anchored 2 tenant(s): d11a=50 (verified 1..50), d11b=50`, `walk: from the anchored row, inclusive`, `verify_audit_chain says: intact`, `NEGATIVE CONTROL OK: the re-hashed rewrite failed the anchor check` |
| [audit-anchor 46057532816](https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46057532816) | **red, on purpose** | the persisted store anchored a row the re-created ledger no longer had: `ANCHOR REFUSED [audit_chain_broken:…d11a:50]`. This is the run that decided the relabel |
### compose-e2e evidence (T-1.2 b) — run 46019941553, both jobs green
| Acceptance criterion | Log line |
|---|---|
| Images build | `build seconds: 63` |
| Image sizes | `ios-api:local 375MB`, `ios-web:local 77.3MB` |
| API is compiled and non-root | `1000` (uid), `no tsx`, `ls dist/main.js db/migrations` |
| compose up, cold | `COLD START: GET /health/ready = 200 after 29.283134909s (postgres -> migrate -> seed -> api)`; `every service healthy (incl. keycloak) after 58.177791282s` |
| Readiness is a real check | `ASSERT OK: /health/ready = 200, schema at 0007` |
| Migrations idempotent | second run prints `up to date` |
| Real browser-grade sign-in | `ok code + correct verifier redeemed; access token has iss, sub and aud=institution-os`; `ok API accepted the real IdP token`; `ok no token -> 401`; `ok tampered signature -> 401`; `LOGIN FLOW OK` |
| Database loss is reported, not fatal | `readiness with postgres stopped: 503`, `WARN [Health] not ready: database_unreachable`, `readiness after postgres restarted: 200` |
| Edited migration history is loud | `MIGRATION FAILED [checksum_mismatch]: applied migration 0003_audit.sql was edited after it was applied`, `readiness with a mismatched ledger: 503` |
| Teardown | `TEARDOWN OK` |

### Claim → command (T-1.2 b)
| Claim | Command that backs it |
|---|---|
| An idle client dying must not kill the API | `npx vitest run apps/api/test/db-pool-resilience.test.ts` — with the guard call removed: `1 failed | 3 passed`; with it: `4 passed` |
| Keycloak issues `sub` | `python3 ops/e2e/login-flow.py` (CI only; needs the compose stack) — `LOGIN FLOW OK` |
| The whole deployment works | GitHub run 46019941553, jobs `test` + `compose-e2e` green |

### Restore drill evidence (T-1.3) — `pnpm test` and the drill's own output
| Check | Evidence |
|---|---|
| Happy path | `checks: 9 tables, 2 tenants, chain verified, probe seq 21, 1145 ms, dump 128616 bytes` → `DRILL CHECK OK` (exit 0) |
| Corrupted dump fails | `pg_restore: error: input file does not appear to be a valid archive` → `DRILL FAILED [restore_failed]` (exit 4). First CI attempt was RED for the right reason: the proof flipped 4 bytes at the dump's midpoint, which pg_restore tolerated (it only checksums blocks it reads), so a corrupt dump restored fine. A failing proof that only fails sometimes is worse than none: the test now flips the format magic at offset 0 first, then a data block |
| Pre-dump audit edit fails | `check failed: audit_chain_broken:00000000-0000-4000-8000-00000000d11a:5` → `DRILL CHECK FAILED` (exit 3) |
| Empty dump fails | `table_missing:<table>` / `count_mismatch:<table>` (exit 3) — never a vacuous pass |
| Scratch is fresh | `drill: scratch database is empty (0 tables)` |
| Roles restored | `drill: app role connection: ios_app @ ios_drill_…` then `assertLeastPrivilege` passes |
| RLS + policies + triggers survived | `rlsForced` all `true` for the 8 tables; `auditTriggers` lists `audit_event_chain`, `audit_event_no_update`, `audit_event_no_truncate`; policy counts compared with the source |
| Trust checklist | `pnpm trust:report` → `proven 10 / failing 0 / unverified 3` (restore-drill: 6 covering tests) |
| The weekly workflow really runs it (CI) | run 46029005154: `seeded 5500 persons, 1000 audit events, tenants 2` → `drill: dump size: 287493 bytes`, `drill: scratch database is empty (0 tables)`, `drill: restore completed`, `checks: 9 tables, 2 tenants, chain verified, probe seq 501, 6171 ms, dump 287493 bytes`, `DRILL CHECK OK` |
| No API restart while the database was down (CI) | run 46028977734, compose-e2e: `api container before: 0 2026-11-27T15:55:44.185485151Z`, `readiness with postgres stopped: 503 after 687ms`, `readiness after postgres restarted: 200`, `api container after:  0 2026-11-27T15:55:44.185485151Z`, `ASSERT OK: the API never restarted (RestartCount 0, StartedAt unchanged) and 503 arrived in 687ms` |


### Audit anchor evidence (T-1.4) — `pnpm test` and the workflow's own output
| Proof | Evidence |
|---|---|
| 1. `ios_app` cannot read chain heads | `expect(c.query('select * from app.audit_heads()')).rejects.toThrow(/permission denied/i)` — passes; `ios_anchor` is the only grantee |
| 2. Happy path + manifest chain | `anchored 2 tenant(s)`, `prev_manifest_sha256: (first manifest)` then manifest 2 → `CHAIN OK`; `ANCHOR CHECK OK` |
| 3. Edited manifest body | `signature_invalid` |
| 4. Deleted manifest | `manifest_chain_broken` |
| 5. Anchor older than 2 h | `stale:latest=…:ageMs=10800000` |
| 6. Tenant added after the last anchor | `tenant_missing:<uuid>` |
| 7. Audit row edited, hash left alone | producer: `ANCHOR REFUSED [audit_chain_broken:…]`, manifest count unchanged; verifier: `chain_broken:<tenant>:<seq>` |
| 8. **Central:** fully re-hashed rewrite | `verify_audit_chain` returns `null` (asserted) while the verifier reports `anchored_row_mismatch:<tenant>:<seq>` and the producer refuses with `anchored_row_mismatch:` |
| Trust checklist | `pnpm trust:report` → `proven 11 / failing 0 / unverified 3` (audit-anchor: 8 covering tests) |

### Claim → command (T-1.2 b follow-up, T-1.3)
| Claim | Command that backs it |
|---|---|
| The pool has a bounded connect timeout | `npx vitest run apps/api/test/pool-timeout.test.ts` → 3 passed (including a TEST-NET-1 black hole settling in ~400 ms); in CI the 503 arrived 687 ms after `docker compose stop postgres` (run 46028977734) |
| The API never restarted while the database was down | compose-e2e, `Readiness tells the truth…` → `ASSERT OK: the API never restarted (RestartCount 0, StartedAt unchanged) and 503 arrived in <n>ms` |
| The drill passes on a good dump | `bash ops/backup-restore-drill.sh --source-url … --admin-url … --app-password …` → `DRILL CHECK OK` |
| The drill fails on both required corruptions | `npx vitest run db/test/restore-drill.test.ts` → 4 passed (2 of them assert non-zero exits) |
| The drill runs weekly on synthetic data | `.github/workflows/restore-drill.yml` (cron `17 3 * * 1` + `workflow_dispatch`) |

### Claim → command (Phase 1)
| Claim | Command that backs it |
|---|---|
| CI fails on a stale or hand-edited trust report | `pnpm trust:report && git add -N apps/web/src/generated/trust-checks.json && git diff --exit-code -- apps/web/src/generated/trust-checks.json`; failing runs 46011176092, 46011180045 |
| Unauthenticated → IdP → token → guarded page with Bearer | `pnpm --filter @ios/web exec vitest run src/auth/auth.e2e.test.tsx` |
| Guard redirects; fail-closed config; no token in storage (source rules) | `pnpm --filter @ios/web exec vitest run src/auth/guard.test.tsx` |
| No `navigate('/')` sign-in, no `ios.token`, no token in storage | `grep -rnE "navigate\(['\"]/['\"]\)|ios\.token|TOKEN_KEY" apps/web/src --include=*.ts --include=*.tsx \| grep -v '\.test\.'` and `grep -rnE "localStorage\|sessionStorage" apps/web/src --include=*.ts --include=*.tsx \| grep -v '\.test\.'` (output pasted in the T-1.1 report) |
---
## 0.6.0-hardening-p0 — 2026-11-27 — Stop the bleeding (T-0.1, T-0.2, T-0.3)

Owner brief: `tasks/HARDENING-BRIEF.md` (Phase 0 of 4). No features were added. Method: `test-driven-development` (failing test first), `security-and-hardening`, `ci-cd-and-automation`.

| Task | What changed | Where |
|---|---|---|
| T-0.1 | Closed the `account_update` self-relink escalation found by the audit (a campus admin could point its own `account.person_id` at a guardian on another campus and then read that child). `ios_app` now has UPDATE on `account.disabled` only; the policy refuses self-update and targets outside the caller's admin reach. 13 tests, **8 red before the migration, all green after** | `db/migrations/0007_account_update_lockdown.sql`, `db/test/account-update.test.ts` |
| T-0.2 | The Overview "Trust spine" card no longer reads a constant. `trust/checks.json` names the tests that prove each check; `pnpm trust:report` runs both suites with the JSON reporter and writes `apps/web/src/generated/trust-checks.json` (git-ignored). A check with no covering test, or a selector that matches nothing, renders **unverified**; any failing covering test renders **failing**; with no report, everything is unverified | `trust/checks.json`, `scripts/trust-report.ts` (+ test), `apps/web/src/data-access/trust.ts` (+ test), `OverviewPage.tsx` |
| T-0.2 | Hash parity implemented, not deleted: the web demo ledger now reproduces `app.audit_canonical()` and `sha256(prev || canonical)` byte for byte (tenant id, microsecond UTC time, jsonb text ordering). Proven against rows the database wrote. **Limit, stated:** HTTP events carry millisecond timestamps, so only the server can verify live data | `apps/web/src/data-access/audit-hash.ts`, `db/test/audit-web-parity.test.ts` |
| T-0.2 | Doc corrections: duplicate T5 removed; "web 61" vs "38/38" replaced by one command-derived line; sign-in page description corrected (buttons only `navigate('/')`); audit immutability stated precisely (owner/app UPDATE and DELETE match 0 rows, TRUNCATE raises, superuser can edit, re-hash undetectable until T-1.4); capability-map and ADR-0001/0005 no longer claim `brand.ts` or `check()`; `todo.md` migration filename; mis-titled test in `rls.test.ts`; web task IDs W1/W2/W3 renamed **UI1/UI2/UI3** so they no longer collide with blueprint features W1–W11; planned frontend ADR renumbered 0009 (0008 is reserved for PWA-vs-Expo, T-3.2) | see PR table below |
| T-0.3 | Root `eslint.config.js` covers `apps/api`, `packages/db`, `db/test`, `scripts` with `--max-warnings 0`; `pnpm lint` runs it before the web lint; CI runs `pnpm lint`. All six inline `eslint-disable` comments in institution-os code removed (4 web, 2 api tests): `useResource` now uses `useEffectEvent`, the api test JSON helper is typed, jest-dom and ColumnMeta typings no longer need suppressions, and the one remaining exception (`any` in `DataTable` columns) is a justified entry in `apps/web/eslint.config.js`. One real finding fixed (`migrate.ts` lost the error `cause`) | `eslint.config.js`, `.github/workflows/platform-ci.yml` |

### Claim → command (every status claim in this entry)
| Claim | Command | Result on this commit |
|---|---|---|
| Probe fails before 0007, passes after | `npx vitest run db/test/account-update.test.ts` | before: 8 failed / 5 passed; after: 13 passed |
| Original audit probe is now rejected | `cp /home/ubuntu/audit/_audit_probe.ts db/test/ && APP_DB_PASSWORD=ios_app_test_only npx tsx db/test/_audit_probe.ts` (audit-session script, not in repo) | `UPDATE rejected: permission denied for table account` |
| Root suite | `pnpm test:db` | 191 passed, 16 files |
| Web suite | `pnpm test:web` | 64 passed, 10 files |
| Trust checklist | `pnpm trust:report` | proven 8 / failing 0 / unverified 5 |
| No hard-coded status | `grep -rn "status: 'passing'" apps packages db scripts` | no matches outside the guard test |
| Web hash == DB hash | `npx vitest run db/test/audit-web-parity.test.ts` | 4 passed |
| Lint fails on a deliberate error | add `export const x: any = 1;` to `apps/api/src/` then `pnpm lint:node` | 3 errors, exit non-zero (also proven in CI, see run linked in the report) |
| Dependencies | `pnpm audit --prod --audit-level high` | No known vulnerabilities found |

### Not done in this entry (on purpose)
- `db/migrations/0002_tenancy_identity_authz.sql:53` still says "(see 0005)"; the target is T-2.2 (classification). Editing an applied migration is a STOP-AND-ASK item in the brief, so it is recorded here instead. The `date_of_birth` column is classified `restricted` only by comment today.
- The audit ledger is still readable tenant-wide by any admin (open owner decision, `0006_audit_reader.sql:70-72`).
- Residual after 0007: nothing in the application can re-link an account to a person; that needs a reviewed, audited route (not built, deliberately).

## 0.5.0-web-http-adapter — 2026-11-27 — The console can talk to the real API (UI2)
### Method
`addyosmani/agent-skills`: `spec-driven-development` (`spec/SPEC-web-http-adapter.md`, threat rows UI2-1..UI2-7, written first), `api-and-interface-design` (one `PlatformApi` contract, two adapters), `security-and-hardening` (CORS, token handling, bounded paging), `test-driven-development` (16 adapter tests, then the e2e contract, both written before the code they exercise).
### Findings (fixed, each with a test)
1. **Auditors could not read the ledger.** The `audit_read` policy used `admin_reach()`, which excludes the `auditor` role, so the one role that exists to read the ledger could not. Migration `0006_audit_reader.sql` adds `app.can_read_audit()` (SECURITY DEFINER, owned by `ios_definer`; true for a valid admin or auditor grant). Test: `db/test/audit-reader.test.ts`, and the auditor case in the e2e test.
2. **Chain verification must not count itself.** `GET /v1/audit/verification` counts events first and audits after (`audit.chain_verified`). A mutation that dropped the audit write survived until a test was added for it.
3. **Demo data must never stand in for live data.** A configured but invalid `VITE_API_URL` throws at start-up instead of falling back to the demo tenant (`select.test.ts`).
### Built
| Area | Files | What it does |
|---|---|---|
| Spec | `spec/SPEC-web-http-adapter.md` | endpoints, adapter rules, CORS, threat rows UI2-1..UI2-7 |
| Migration | `db/migrations/0006_audit_reader.sql` | `app.can_read_audit()`; new `audit_read` policy |
| API reads | `src/accounts/accounts.controller.ts`, `src/audit/audit.controller.ts`, `authz.controller.ts` | `GET /v1/accounts`, `GET /v1/audit-events?limit&before`, `GET /v1/audit/verification`, `GET /v1/relationships`; `/v1/me` now returns `displayName` |
| CORS | `src/http/cors.ts`, `CORS_ORIGINS` | off by default; exact-origin allow-list; never credentials; GET/POST and `Authorization`/`Content-Type` only; `Vary: Origin` |
| Web adapter | `apps/web/src/data-access/http.ts` | `createHttpApi({baseUrl,getToken,fetch?})`; bearer header only, `credentials:'omit'`, `redirect:'error'`; no token gives 401 with no network call; errors never echo raw bodies; paging capped at 100 pages; malformed 200 gives `BAD_RESPONSE`; `dateOfBirth` always null |
| Contract | `platform-api.ts`, `contract.ts` | React-free interface plus a plain-throw shape contract run against the demo adapter and against the live adapter |
| Selection | `select.ts`, `vite-env.d.ts`, `scripts/adapt-spike-core.py` | `VITE_API_URL` set gives the live adapter, unset gives demo; `App.tsx` changed only through the adapt script |
| Tests | `apps/web/src/data-access/{http,select,contract}.test.ts`, `apps/api/test/{audit-http,cors,web-adapter.e2e}.test.ts`, `db/test/audit-reader.test.ts` | the e2e test runs the real adapter against the real API on a real socket |
### Verified
- Gate: `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint` (0 errors, 4 known web warnings), `pnpm test` (root **166**: db 37 + api 129; web **61**), `pnpm build`, `pnpm audit --prod --audit-level high` all clean.
- Mutation checks on `http.ts`, all killed: `credentials:'include'`, `redirect:'follow'`, no-token guard removed, page cap raised, page cap removed, wrong auth scheme. On the API: verification not audited (fixed by a new test); all others killed.
- e2e roles: group admin (full contract plus ledger), auditor (ledger and verification), guardian (own child only; ledger list empty, verification 403), tenant-B admin (sees nothing of tenant A), no token and rogue-issuer token (401), CORS allowed origin versus foreign origin.
### Decisions and residual risks
- **Audit scope (owner decision):** today any admin or auditor, even at campus level, reads the tenant-wide ledger. Narrowing it to the grant's scope is a policy choice for the owner.
- **(Superseded by 0.7.0 / T-1.1.)** *Browser sign-in is not built.* The live adapter reads a bearer token from `sessionStorage['ios.token']` (development only). OIDC authorization code with PKCE, and token refresh, are a separate task and the only place to change is `select.ts`.
- **No email column** in the schema yet, so `account.email` is `''` and person email is null (Gate 1 contacts).
- Open from T4: private-address SSRF filter for issuer URLs (before Gate 2), shared-store rate limiting (before Gate 1 exit), ESLint for `apps/api`.
- The `0002` comment "classified restricted (see 0005)" is stale; T7 will use migration `0007`.
- `apps/api/tsconfig.json` now has `allowImportingTsExtensions` so API tests can import the React-free web adapter files.
### Next
UI3 design-system docs, then T6 config versioning.
---
## 0.4.0-authz-http — 2026-11-27 — Grants, relationships and person access over HTTP (T5)
### Method
`addyosmani/agent-skills`: `spec-driven-development` (`spec/SPEC-authz-http.md`, with a STRIDE table of 13 rows, written before code), `security-and-hardening` + `test-driven-development` (the red-team suite and two SQL tests were seen **failing first**; the suite was red until the controllers existed), `api-and-interface-design` (uniform 404 for not-found/not-allowed, one error shape, strict bodies, keyset pagination), `incremental-implementation`, `documentation-and-adrs`, `git-workflow-and-versioning`.
Mutation checks on the finished suite, each killed by a named test: shared error object (details leak), no audit on grant create, non-strict body, missing person-visibility check on relationships, revoke ignoring already-ended grants (this one **survived at first**; the double-revoke test was added), RLS refusal not mapped to 403.
### Findings from the red team (written as failing tests before they were fixed)
1. **Cross-tenant references.** `role_grant.account_id`, `relationship.*_person_id` and `account.person_id` were plain foreign keys; FK checks bypass RLS, so a tenant-A admin could insert a row that points at tenant B's account or person (a cross-tenant link and an existence oracle). Fixed in migration `0005`: composite `(tenant_id, id)` foreign keys. `db/test/crosstenant.test.ts` (5).
2. **Co-guardian leak.** `relationship_read` showed every link whose object person was visible, so a guardian saw every *other* guardian of their child (custody / safeguarding risk). Tightened in `0005`: a link is visible to staff whose reach contains the object person, or to the person who is the subject of the link. `db/test/relationship-visibility.test.ts` (4) and an HTTP test.
3. **Error-filter bug (from T4).** `ErrorFilter` attached `details` to the shared `CODES` entry, so validation details from one request could appear on a later 422. Fixed (fresh object per response), with a regression test.
### Approach
No new authorisation logic in the API: row-level security decides, the controller validates (zod `strictObject`), runs inside `TenantDb.run()`, shapes the output, and audits writes in the **same transaction** (`app.audit()`), so a write without its audit row cannot commit. PostgreSQL refusals map to HTTP in one place: `42501` to 403, `23505` to 409, `23503`/`23502`/`23514`/`22xxx` to 422; the driver message is never sent. Foreign and absent ids give identical responses. `date_of_birth` is **not selected** until classification (T7) exists, so it is omitted for everyone (fail closed).
### Built
| Area | Files | What it does |
|---|---|---|
| Spec | `spec/SPEC-authz-http.md` | endpoints, rules, threat table T5-1..T5-13, success criteria |
| Migration | `db/migrations/0005_tenant_scoped_references.sql` | composite same-tenant FKs; tighter `relationship_read` |
| Reads | `src/people/people.controller.ts` | `GET /v1/org-units`, `/v1/persons` (keyset, limit 1..100), `/v1/persons/:id`, `/v1/persons/:id/relationships` |
| Writes | `src/authz/authz.controller.ts` | `GET /v1/role-grants`, `POST /v1/role-grants`, `POST /v1/role-grants/:id/revoke` (never deletes), `POST /v1/relationships`; audit actions `authz.grant.create`, `authz.grant.revoke`, `authz.relationship.create` |
| HTTP | `src/http/validation.ts`, `src/http/error.filter.ts` | `parse()` to 422 with `details.issues`; pg error mapping; 409 added |
| Tests | `apps/api/test/isolation.redteam.test.ts` (44), `db/test/crosstenant.test.ts` (5), `db/test/relationship-visibility.test.ts` (4) | see Verified |
### Verified
- `pnpm typecheck` clean · `pnpm lint` 0 errors (4 known warnings, web only) · `pnpm build` OK · `pnpm audit --prod --audit-level high` clean.
- `pnpm test`: **118** in one Vitest run (db 32, api 86) then web **38**.
- Red-team suite, over HTTP, on a **single-connection pool** (no context bleed): campus bursar reads own campus only; teacher reads own campus only; group admin reads all four people; guardian reads own child and gets 404 for a classmate and for another campus (identical body to a missing id); tenant B reads 0 rows of tenant A (lists, ids, relationships, grants, org tree); a support account with no grant sees nothing and cannot write; campus admin cannot grant above their campus; non-admins cannot grant; a guardian cannot link themselves to another child; tenant/field smuggling is 422; a revoked admin loses power on the next request; every write has exactly one audit row, the chain verifies, refused writes leave none.
### Decisions and residual risks
- Any staff member with the child's campus in reach can currently **create** a relationship (the Gate 0 policy `relationship_insert`). Role-specific write permissions arrive with Gate 1 People & Households; recorded, not widened.
- A grant or relationship that references an account/person of the **same** tenant but outside the caller's visibility is accepted (FK checks ignore RLS); this reveals only same-tenant existence to an admin. Accepted.
- Revoking your own last admin grant is allowed (no lock-out protection yet).
- Lists of grants and org units are capped (500 / 1000), not paginated; people are keyset-paginated.
- Still open from T4: issuer private-address (SSRF) filter before Gate 2; rate limiting before Gate 1 exit; ESLint for `apps/api`.
### Next
**UI2** `createHttpApi()` implementing `PlatformApi` against these endpoints (the web types need `orgName`, `kinds` and `email` on directory rows; the API returns `orgPath` only, so UI2 either joins org units client-side or the API gains a directory view). Next migration number: **0006**.

---
## 0.3.0-api-skeleton — 2026-11-27 — API skeleton and request identity (T4)
### Method
`addyosmani/agent-skills`: `spec-driven-development` (`spec/SPEC-api-skeleton.md`, written before code), `security-and-hardening` (a STRIDE table over the one trust boundary, the bearer token; every abuse case became a test), `test-driven-development` (the db test was seen failing before migration 0004 existed, then green; the API suite was red until `src/app.ts` existed), `source-driven-development` (NestJS and jose behaviour read from official docs, URLs in ADR-0003/0004 and in `jwks.ts`), `api-and-interface-design` (one error shape, default-deny routes, no verbs in URLs), `incremental-implementation` and `git-workflow-and-versioning` (small commits).
Mutation check on the finished suite: removing the audience check, the `exp` requirement, the clock tolerance or the algorithm allowlist each makes a named test fail. The first mutation (allowlist) initially survived, because `jose` also binds a key's own `alg`; that exposed a missing case, now covered by an RSA key with no published `alg` and an RS512 token.
### Approach
1. **One door to identity.** `identity/identity.service.ts` turns an `Authorization` header into a `RequestContext` in four steps: parse the bearer token (length-capped); read the *unverified* `iss` only to pick the registered issuer; get that issuer's audience from `app.idp_audience()` (new migration 0004; unknown issuer → no audience → 401); verify signature, `iss`, `aud`, `exp`, `nbf` with `jose` against the issuer's JWKS (RS256/PS256/ES256/EdDSA only, `sub` and `exp` required, 30 s tolerance); then `app.resolve_account(iss, sub)` returns tenant and account. No claim can set either.
2. **Default deny.** `AuthGuard` is registered as `APP_GUARD`; only `@Public()` routes (`/health`, `/health/ready`) skip it. Every failure is the same `401 UNAUTHENTICATED` with `WWW-Authenticate: Bearer`; the reason code (never the token, subject or issuer) goes to the server log.
3. **One door to data.** `DatabaseModule` keeps the pg pool private and exports only `TenantDb.run(ctx, fn)` (wraps `withTenant()`) and `PreAuthDb` (the three context-free lookups). A handler cannot be injected with a raw connection.
4. **Fail closed at start-up.** `createApp()` refuses to start if the database role is a superuser, has BYPASSRLS, or owns tables; configuration is validated with zod and errors never echo the connection string.
5. **One assembly point.** `createApp()` builds the app for both `main.ts` and the tests, so tests exercise what runs in production. Security headers (nosniff, no-store, no-referrer, CSP `default-src 'none'`, HSTS) are added on every response including 401/404.
### Built
| Area | Files | What it does |
|---|---|---|
| Spec | `spec/SPEC-api-skeleton.md` | objective, request-identity flow, endpoints, STRIDE table with the test for each row, success criteria |
| Migration | `db/migrations/0004_idp_lookup.sql` | `app.idp_audience(issuer)` SECURITY DEFINER, owned by `ios_definer`, execute granted to `ios_app` only |
| API package | `apps/api/package.json`, `tsconfig.json`, `.env.example`, `README.md` | NestJS 12.6.2 on Fastify 5, jose 6, zod 4; scripts `start`, `dev`, `typecheck`; included in root `pnpm typecheck` and `pnpm test` |
| Identity | `src/identity/{identity.service,auth.guard,jwks,public.decorator,request-context}.ts` | flow above; `RemoteJwksProvider` does OIDC discovery (issuer must match, redirects refused, https unless `OIDC_ALLOW_INSECURE_HTTP`, 1 h cache) |
| Data access | `src/db/database.module.ts` | `TenantDb`, `PreAuthDb`, `assertLeastPrivilege()` |
| HTTP | `src/http/error.filter.ts`, `src/app.ts`, `src/app.module.ts`, `src/main.ts` | `{error:{code,message,details?}}` everywhere; headers; start-up |
| Routes | `src/health/health.controller.ts`, `src/me/me.controller.ts` | `GET /health`, `GET /health/ready`, `GET /v1/me` (tenant, account, valid role grants read under RLS) |
| Tests | `db/test/idp.test.ts` (4), `apps/api/test/auth.test.ts` (29), `jwks-remote.test.ts` (6), `startup.test.ts` (7), `helpers.ts` | see Verified |
| Docs | ADR-0003 and ADR-0004 amendments, `tasks/todo.md`, `tasks/plan.md`, `README.md` | decisions below |
### Verified
`pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm audit --prod --audit-level high` all pass: typecheck clean (db, api, web); lint 0 errors / 4 known warnings; **db 23/23, api 42/42** (65 in the root Vitest run) and **web 38/38**; build OK; audit "No known vulnerabilities".
`auth.test.ts` covers: health public; no header, wrong scheme, malformed, empty bearer, oversized token (all 401); `alg:none`; HS256 signed with the public key as secret; right issuer and kid but attacker's key; wrong audience; unregistered issuer; expired; `nbf` in the future; missing `sub`; missing `exp`; unknown subject; disabled account; RS512 refused while RS256 from the same RSA key is accepted; forged `tenant_id`/`account_id`/`roles` claims ignored; an issuer-B token with a tenant-A subject → 401; 40 interleaved A/B requests on a **one-connection pool** each see only their own tenant and the connection holds no context afterwards; logs contain neither token nor subject; all failure causes give an identical body; security headers on 200/401/404.
`jwks-remote.test.ts` runs a real local OIDC discovery server: valid token, http refused unless allowed, issuer mismatch, redirect refused, IdP unreachable → 401 (not 500), cache hit while the IdP is down. `startup.test.ts`: superuser and table-owner roles are refused, config defaults and failures, and the real entrypoint (`node --import tsx src/main.ts`) answers `/health` and 401s `/v1/me`.
### Decisions and deviations (surfaced, not silent)
- **NestJS 12, not 11** as ADR-0003 said; **Fastify kept** although Nest's docs now recommend `NodeAdapter` (about 5%); both recorded as an ADR-0003 amendment.
- **12.6.2 pinned instead of 12.6.3**: 12.6.3 was 14 hours old, inside pnpm's release-age gate. pnpm offered to add a `minimumReleaseAgeExclude` entry; it was reverted, the supply-chain policy is unchanged.
- **Migration numbering:** the idp lookup took `0004`; T5's migration (if any) is `0005`.
- **Runtime via `tsx`, not a compiled `dist/`**, because `@ios/db` is TypeScript source. Revisit in the deployment task.
- **Open (owner/next agent):** SSRF residual risk on issuer URLs (private-address filtering) before Gate 2; rate limiting on auth failures before Gate 1 exit with a shared store; the API package is not linted yet (`pnpm lint` covers web only), add a root ESLint config when T5 grows the code.
### Lessons / gotchas (keep)
- Guards run only for matched routes, so an unknown path is a 404, not a 401. Both use the standard error shape.
- `jose` also binds a key's own `alg`; the allowlist only bites for JWKS keys that publish no `alg` (common for RSA). Test with such a key.
- WebCrypto RSA keys are bound to one hash; to sign RS512 in a test, re-import the same private key (`exportPKCS8` → `importPKCS8(…, 'RS512')`).
- Fastify 5 deprecates top-level `maxParamLength`; use `routerOptions: { maxParamLength }`.
- `pnpm install` may append `minimumReleaseAgeExclude` to `pnpm-workspace.yaml` for packages younger than a day: revert it and pin the previous version instead.
- esbuild/tsx does not emit decorator metadata: use explicit `@Inject(Token)` on every Nest constructor parameter.
---
## 0.2.0-web-shell — 2026-11-27 — Web shell on the Spike Admin UI System (UI1)

### Method
Same `addyosmani/agent-skills` lifecycle: `incremental-implementation` (vendor → adapt → shared blocks → one module at a time) with `test-driven-development` for the data rules (filters, grant status, chain verification) and `frontend-ui-engineering` for the screens; each step was checked with typecheck, lint, tests and light/dark/RTL screenshots before the next. The UI source of truth is the owner's **Spike Admin UI System** (https://github.com/ssrauf/spike-admin-ui-system, commit `9d6b5f2c7c1ab5e6d0972e9e7199aa3c38473f6d`), **Spike Admin group only**, following its `AGENT_GUIDE.md` §3 and `docs/CONVENTIONS.md`. Full audit trail: `apps/web/SPIKE-PROVENANCE.md`.

### Approach (why it is built this way)
1. **Vendor verbatim, adapt by script.** `scripts/sync-spike-core.sh` copies the Spike core (theme, layouts, shared components, icons, i18n, routes, assets registry, tooling) and nothing else. Commit `1664565` holds the 67 upstream files unmodified, so any diff against upstream is visible. All local changes are 39 exact-match, idempotent edits in `scripts/adapt-spike-core.py` (brand, storage keys, logo, header without cart, sign-out route, menu and header data from `src/config/`, module and image registries listing only `ios-*` modules, `ApiProvider` in `App.tsx`, scoped lint override, trimmed `optimizeDeps`). A future Spike update is: sync → adapt (stops at the first drifted anchor) → test.
2. **Excluded groups:** `src/modules/materialm`, `src/modules/hugeicons-animated`, `src/modules/extras`, `src/components/animated`, `src/lib`, `vendor/`. Spike demo modules are not shipped; their patterns are re-implemented in `src/modules/ios-*` with a `Spike source:` header line in every file. Template raster images are not copied; all art is original SVG behind `<ImageSlot id>`.
3. **One data contract.** `src/data-access/types.ts` defines `PlatformApi`; `createMockApi()` (`api.ts`, `fixtures.ts`) serves a demo tenant (Sunrise Education Trust: 2 institutions, 3 campuses, 10 org nodes, 26 people, 13 role grants, 15 relationships, 14 audit events) with the SHA-256 hash rule of migration 0003 (`src/data-access/audit-hash.ts`, computed with WebCrypto; equality with the database is proven by `db/test/audit-web-parity.test.ts`; live HTTP events carry millisecond timestamps and are verified by the server, not re-hashed in the browser). Pages only call `useApi()`/`useResource()`, so T4/T5 swap in an HTTP adapter without touching screens.
4. **Data rules are pure functions with tests** in each module's `data/` folder: org-path scope (`withinScope`, the ltree descendant rule), people/relationship filters, grant status (active / expiring within 120 days / expired / future), reach counts, audit event families and sensitivity.

### Built
| Area | Files | What it does |
|---|---|---|
| Vendored core | `apps/web/src/{theme,layouts,components/shared,components/forms,icons,i18n,routes,assets,context,pages}`, tooling | Spike Admin shell: vertical/horizontal layouts, header (search, language, light/dark, notifications, profile), customizer, RTL via `stylis-plugin-rtl`, offline Solar icon subset |
| Adaptation | `apps/web/scripts/adapt-spike-core.py`, `src/config/navigation.ts`, `src/config/header.ts` | 39 edits; product menu (Overview · Organisation: Structure, People, Relationships · Trust & Security: Roles & Access, Audit Ledger · Coming in Gate 1: Attendance, Classes as disabled roadmap entries) |
| Brand art | `src/icons/custom/IosLogoMark.tsx`, `public/favicon.svg`, `public/images/shell/*.svg`, `public/images/ios-overview/welcome.svg`, `public/images/ios-auth/signin-hero.svg` | original, theme-tinted mark and illustrations; initials avatars |
| Shared blocks | `src/components/ios/{index.tsx,labels.ts,DataTable.tsx,Toolbar.tsx}` | TonePill, InitialsAvatar, PersonCell, IconTile, PathChip, EmptyState, LoadingRows, ErrorState, KpiCard, `Ltr` (bidi isolate), generic TanStack `DataTable` in the Spike TableVisuals pattern (sorting, pagination, row count, RTL chevrons), search and filter toolbar |
| `ios-overview` `/` | `src/modules/ios-overview/` | welcome card, 3 KPI cards, people-by-role donut (ApexCharts from theme palette), people-by-campus bars, Gate 0 trust-spine checklist, recent audit events |
| `ios-org` `/org/structure` | `src/modules/ios-org/` | MUI X tree of the org hierarchy with selection; node detail (path, people in scope, children) and the role grants that reach the node |
| `ios-people` `/people`, `/relationships` | `src/modules/ios-people/` | directory with search, account-kind and scope filters, restricted date of birth shown as "Restricted"; relationship register (guardian/teacher/…), current vs ended, source |
| `ios-access` `/access` | `src/modules/ios-access/` | KPIs (live grants, admin grants, time-boxed, accounts without a grant), vendor-support alert (no standing access), grants table with reach and validity status |
| `ios-audit` `/audit` | `src/modules/ios-audit/` | chain-integrity card with **Verify chain** (re-hashes every event, names the first broken one), event table with family filter, purpose, hash link |
| `ios-auth` `/auth/sign-in`, `/auth/callback` | `src/modules/ios-auth/`, `src/auth/` | blank-layout sign-in on the Spike AuthShell pattern. **Live mode:** "Sign in with your institution" starts OIDC authorisation code + PKCE (`oidc-client-ts`); the email lookup passes `login_hint`; `/auth/callback` exchanges the code; every route in the full layout sits behind `RequireAuth`. **Demo mode** (no `VITE_API_URL`): an info notice and the demo console link. The old `navigate('/')` pseudo-buttons are deleted. No passwords are handled |
| Tests | `apps/web/vitest.config.ts`, `src/test/{setup.ts,render.tsx,jest-dom.d.ts,pages.test.tsx}`, `src/data-access/api.test.ts`, `src/modules/ios-people/data/filters.test.ts`, `src/modules/ios-access/data/access.test.ts`, `src/config/navigation.test.ts`, `src/config/conformance.test.ts` | 38 web tests: chain tamper detection (7), scope/filters (8), grant status (4), menu ↔ routes, no demo routes, discovery (8), pages rendered in the real theme (4: search filters to "3 Rows", RTL date isolation, intact chain, tampered chain at event #10), **Spike conformance (7)**: every ImageSlot id registered, own images are existing SVGs, no raster refs, every Solar name bundled, icons only via `@/icons`, no colour literals, header comment in every file |
| Tooling | `apps/web/scripts/snap.py`, `apps/web/docs/screenshots/*.png` | Playwright screenshots of every route in light, dark and RTL, failing on console errors; 12 curated screenshots committed |
| Workspace | `platform/package.json`, `pnpm-lock.yaml`, `.github/workflows/platform-ci.yml`, `.gitignore` | `pnpm test` = db + web; `pnpm lint`, `pnpm build`, `pnpm dev:web`; CI now also runs lint and build |

### Verified
`pnpm typecheck` clean (all packages) · `pnpm lint` **0 errors** (4 warnings: 3 in two vendored Spike files, 1 expected TanStack `incompatible-library`) · `pnpm test` → db **19/19** + web **38/38** · `pnpm build` OK · `scripts/snap.py`: 8 routes × light/dark/RTL = 24 screenshots, **0 console errors**, visually reviewed.

### Lessons / gotchas (keep)
- **stylis must be pinned to 4.2.0.** `stylis-plugin-rtl` otherwise pulls stylis 4.4 while `@emotion/cache` bundles 4.2; the mix crashed RTL pages containing inputs with placeholders. Recorded as upstream debt #2 in `SPIKE-PROVENANCE.md`.
- Spike @9d6b5f2 fails `react-hooks/refs` and `react-hooks/set-state-in-effect` (plugin 7.1.1) in `HorizontalNav.tsx` and `NavItems.tsx`; the files stay verbatim and the rules are downgraded to warnings for those two files only.
- Latin dates in RTL reorder ("20 Nov 2026" shows as "Nov 2026 20"); wrap locale-fixed tokens in `<Ltr>` (`<bdi dir="ltr">`).
- The web workspace uses Vitest 4 while the root uses Vitest 3: register jest-dom with `expect.extend(matchers)` from `@testing-library/jest-dom/matchers`, not the `/vitest` entry (it binds to the root's Vitest).
- Under jsdom `import.meta.url` is not a `file:` URL; tests that read files resolve paths from `process.cwd()` (apps/web).
- An adapt script must be idempotent for insertions, removals and rewrites separately, or re-runs duplicate inserted lines.

---
## 0.1.0-gate0.1 — 2026-11-27 — Trust Spine foundation (T1–T3)

### Method
Followed `addyosmani/agent-skills` (https://github.com/addyosmani/agent-skills): `using-agent-skills` → `spec-driven-development` (Phase 0 capability map, then the Gate 0 spec) → `planning-and-task-breakdown` (`tasks/plan.md`, `tasks/todo.md`) → `incremental-implementation` + `test-driven-development` (tests written with each slice and run against a real PostgreSQL 17) → `documentation-and-adrs` (ADR-0001…0007) → `constraint-driven-development` (`CONSTRAINTS.md`) → `git-workflow-and-versioning`.
Deviation recorded: the spec skill asks to stop for human approval after the spec; the owner's instruction "start building … follow the blueprint" (27 Nov 2026) is taken as approval of the blueprint-derived spec.

### Built
| Area | Files | What it does |
|---|---|---|
| DEFINE/PLAN artefacts | `spec/capability-map.md`, `spec/SPEC-trust-spine.md`, `tasks/plan.md`, `tasks/todo.md` | 21 module ids with dependency direction and build order (Gate 0 → Gate 1); Gate 0 spec with objective, commands, structure, code style, tests, boundaries, 9 testable success criteria |
| Decisions | `docs/decisions/ADR-0001…0007` | monorepo + codename; RLS org-path tenancy; NestJS + plain SQL; OIDC identity; OpenFGA-compatible ReBAC in Postgres; hash-chained audit; effective-dated config |
| Rules | `AGENTS.md`, `CONSTRAINTS.md`, `authz/model.fga` | agent reading order and hard rules; quality floor and numeric gates; authorisation contract in OpenFGA DSL |
| Workspace (T1) | `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `vitest.config.ts`, `.github/workflows/platform-ci.yml` (repo root) | pnpm 11 workspace, TS strict, Vitest + SWC, install-script allowlist (`@swc/core`, `esbuild` only), CI with a `postgres:17` service running typecheck, tests and `pnpm audit` |
| Migrations runner | `packages/db/src/migrate.ts`, `migrate-cli.ts` | numbered `.sql` files, one transaction each, `schema_migrations` ledger; sets `ios_app` password from `APP_DB_PASSWORD` (never stored in SQL) |
| Tenant access helper | `packages/db/src/tenant.ts` | `withTenant(pool, {tenantId, accountId}, fn)`: validates UUIDs, opens a transaction, `set_config(...,true)` (= SET LOCAL), runs `fn`, commits; context cannot leak across pooled connections |
| Roles (T2) | `db/migrations/0001_roles_extensions.sql` | `ios_owner` (owns tables, still filtered by FORCE RLS), `ios_definer` (BYPASSRLS, owns only reach helpers), `ios_app` (LOGIN, NOBYPASSRLS, owns nothing); `ltree`, `pgcrypto`, `btree_gist` |
| Tenancy + identity + authz (T2) | `db/migrations/0002_tenancy_identity_authz.sql` | `tenant`, `org_unit` (ltree path group>institution>campus>unit), `tenant_idp` (trusted OIDC issuers), `person` (minimal), `account` (iss+sub), `role_grant` (role @ scope_path, validity window), `relationship` (guardian_of/teacher_of/warden_of/mentor_of/designated_lead_for). Reach computed **in the database** by `app.reach()`, `app.admin_reach()`, `app.related_persons()`; `app.resolve_account(iss, sub)` is the single login-time cross-tenant lookup. Policies on every table; no upward privilege escalation |
| Audit ledger (T3) | `db/migrations/0003_audit.sql` | `audit_event` per-tenant seq + SHA-256 chain via SECURITY DEFINER trigger with per-tenant advisory lock; tenant/actor/time forced from context; UPDATE/DELETE as `ios_owner` or `ios_app` match 0 rows (FORCE RLS, no UPDATE/DELETE policy), TRUNCATE raises (statement trigger); a superuser can still change rows and the chain then exposes it *unless the attacker recomputes every later hash* (head anchoring outside the database is task T-1.4, not built); `app.verify_audit_chain(tenant)` (own tenant only, unless superuser); `app.audit(...)` helper |
| Tests | `db/test/global-setup.ts`, `env.ts`, `seed.ts`, `rls.test.ts`, `audit.test.ts` | fresh DB per run, migrations from zero; two tenants with identical org labels; 19 integration tests |

### Verified
`pnpm typecheck` clean; `pnpm test` → **2 files, 19/19 passing** on PostgreSQL 17.7:
RLS enabled+forced on every `tenant_id` table (guard test) · app role is not superuser/BYPASSRLS and owns 0 tables · no context ⇒ 0 rows · tenant B sees 0 rows of A with identical labels · forged tenant context ⇒ 0 rows · group admin sees all campuses · campus bursar sees own campus only · guardian sees own child + self only · support account with no grant sees nothing · cross-campus insert rejected · upward grant escalation rejected · no context leak across a pooled connection · malformed context rejected · audit actor/tenant/seq unspoofable · audit UPDATE/DELETE match 0 rows for the app and owner roles and TRUNCATE raises (`db/test/audit.test.ts`) · tenant B cannot read A's ledger · app cannot verify another tenant's chain · superuser tampering detected at the exact sequence number.

### Lessons / gotchas (keep)
- `x = any((select f()))` is parsed as a sub-query comparison → `uuid = uuid[]` error. Use `any((select f())::uuid[])`.
- Under FORCE RLS with no UPDATE policy, an owner's UPDATE silently matches 0 rows *before* row triggers fire; the trigger only protects sessions that can see rows (superuser). Both layers are tested.
- pnpm 11 writes a placeholder `allowBuilds` block into `pnpm-workspace.yaml` on first install; keep exactly one `allowBuilds` key.
- `lsb_release` is absent in the sandbox; use `/etc/os-release` `VERSION_CODENAME` for the PGDG apt line.

S1 pre-second-push wiring proof: live-output metadata stabilization regression failed first (missing seed) then passed all 14 trust-report tests. The live output is seeded from the genuine committed report before regenerating: unchanged verdicts/evidence retain valid git metadata, changed or failing results still diff. This fixes a CI-output path issue without changing selectors or weakening metadata validation. The fixture correction commit 22c1bf7 passed all eight local gate steps.

## P1 — 2026-12-03 — Resume preserved transaction draft; genuine evidence refresh

Preserve current-main handoff and draft history through a non-rewriting documentation reconciliation. Fresh draft baseline306root/32files+78web/12files, failed0/pending0; static/DBbuild/APIbuild/webbuild checks exit0. Independently reviewed transaction findings remain remediated; no transaction rebuild. Import genuine run47057353033 envelope byte-identically and regenerate only through unchanged trust generator/exact-CI-root workaround:12/0/3, deterministic replay, valid stabilized e91metadata, no product trust diff. Adversarial digest/run/raw-evidence inputs refuse. Original run remains red/attempt1; no rerun, source/fingerprint/selector/migration/dependency/workflow/UI change. Strict verify, clean-clone and next-head CI are separately required before acceptance of this subgate. Full P1 remains partial/unmerged; idempotency/clamp/permissions/lint/typederrors/Spikevertical remain. Latest owner limits continuation to P1; no P2/real data. Raw proof and original independent reports are preserved under tasks/docs/P1/resume-0841Z; audit P1-EVIDENCE-REFRESH-2026-12-03.md.

Skills: Applied ios-step, github-integration, workflow-composer and repository trust-first rules. Other installed skills retain individual reasons in the fresh48-entry scan; no absent-skill loading claim.

### P1 refresh verification receipt — 2026-12-03T08:57Z

Non-rewriting merge0e74ccc has both preserved draft/current-main parents. Product strict verify and separate clean-clone frozen install/DB-before-API builds/strict verify both exit0,8steps, root306/web78, trust12/0/3, no known vulnerabilities, clean tree. Independent audit finds no source/provenance/history/metadata blocker. Lossless proof archive/index and fresh scan rationale correction accompany this evidence-only follow-up; original scan/reports/redCI remain preserved. Final-head local/clean-clone/new exact-head CI are still required; final SHA/run/jobs are appended through PR9 receipt without changing original body or fabricating self-hashes. No full P1/P2/production claim, runtime/test/migration/dependency/workflow/selector changes or incomplete merge.

Skills: Applied ios-step, github-integration, workflow-composer and repository trust-first rules; other45installed entries retain individual≤8word reasons in the fresh scan.
