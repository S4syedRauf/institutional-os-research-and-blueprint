# P0 — Restore probe correction implementation plan

**Goal:** Correct the proven projected-text ordering defect and prove ten consecutive unchanged-code full-suite greens before integrating the prerequisite trust spine into main.

**Architecture:** Preserve the existing PostgreSQL17 forced-RLS checker, manifest input, ios_app actor path, expected numeric head and every original assertion. Qualify only the original ORDER BY with its numeric table column; no migration or ORM change.

**Tech stack:** Existing Node22, pnpm11.25.0, TypeScript, pg, Vitest and CI-only Chromium/compose.

**Spec and authorization:** `/home/ubuntu/newrepo/platform/tasks/plans/24-MASTER-BUILD-PROMPT.md` (owner upload24), `/home/ubuntu/newrepo/platform/tasks/plans/25-TECHNICAL-ARCHITECTURE-GUIDE.md` (upload25). The continuous P0–P13 authorization supersedes the prior diagnosis-only/ask/merge-hold scope; merge still requires every job green. Preserve all historical verdicts and diagnosis red evidence unchanged.

## Preconditions and verified facts

Current main66c8f8d is an ancestor of prerequisite branch00c6720. Create step/P0-restore-probe from main, fast-forward-import that already-pushed history without rewriting it, then review P0 as the explicit integration successor to PR4. Do not touch PR3. Migrations end0013; P0 adds none. Actual diagnostic baseline is root282pass/1fail of283, web78pass, not the stale281 claimed by the master prompt. P0 specifically authorizes repairing that named red regression: the generic red-baseline stop applies to any other unexplained failure, not permission to hide or skip this one.

## Global constraints and refusals

Immutable `platform/trust/checks.json`; no applied migration edits; no weakened/skipped/deleted tests; no secret/real-data commits; no forced push; no red merge. Browser/Docker only in actual CI. No new Python tooling, UI kit, ORM or auth library. No person creation except existing synthetic test fixtures. Refusals retained: `audit_probe_failed` for a noncontinuing probe, `verify_audit_chain` failures, manifest/content/dump/role/readiness failures; none may be caught as expected-pass. Specific S2 restore_implausibly_fast/no-op control is absent at baseline, not claimed preserved; record it separately rather than bundling an unrelated timing heuristic into the one-line fix. P0's new explicit gate is ten full-suite greens; wider B0/S2/P12 integrity claims stay incomplete until their own evidence exists.

## Inputs, tools and outputs

Inputs: original checker `/home/ubuntu/newrepo/platform/scripts/restore-drill-check.ts`, genuine regression `/home/ubuntu/newrepo/platform/db/test/restore-probe-ordering.test.ts`, diagnosis `/home/ubuntu/newrepo/platform/tasks/audits/B0-F02-DIAGNOSIS-REPORT-2026-12-03.md`, preserved raw bundles under `/home/ubuntu/newrepo/platform/tasks/docs/B0-F02/`.

Tools: `pnpm typecheck`; `pnpm lint`; `pnpm exec vitest run --reporter=verbose --reporter=json --outputFile.json=<external-root.json>`; `pnpm --filter @ios/web exec vitest run --reporter=verbose --reporter=json --outputFile.json=<external-web.json>`; genuine new PR CI and existing browser/trust generators only. Save all raw commands/reports/exits under `/home/ubuntu/institutionos-review/p0/`; publish evidence under `/home/ubuntu/newrepo/platform/tasks/docs/P0/`, report under `/home/ubuntu/newrepo/platform/tasks/audits/P0-RESTORE-CLOSURE-2026-12-03.md`.

## Review focus

The staff actor must see full ledger, not a substituted privileged probe. Numeric seq output remains text for pg precision compatibility. Manifest/restored head231/expected232 must stay unchanged. Existing student/rollback/tamper/RLS paths must still run. Stale browser/cache evidence must be rejected until a genuine new digest re-stamp. The archived diagnosis verdict remains historical, never rewritten as a past green.

## Task 1 — Test-first correction

- [x] Run full baseline (including existing focused regression) before any source change; preserve root/web results independently even if root red. Actual root282pass/1fail283, web78pass; only target regression red.
- [x] Independent read-only reviewer approves qualifying original ORDER BY to `audit_event.seq DESC` with unchanged projection, expectation, RLS and assertions.
- [x] Change that one query line only; run focused regression and full root/web suites, typecheck and lint. Actual regression1/1, root283/web78, static0/0; decisions/changelog in code commit. This is not the ten-run gate.

## Task 2 — Genuine re-stamp and unchanged-code stability

- [x] Push/open new P0 PR; inspect actual fresh CI conclusions, never retry red CI. PR6/source26f35b8/run47039584685: test fails only stale-output equality; full root283/web78 pass, compose success7/7.
- [x] Preserve stale-digest rejection if emitted. Obtain genuine new-source Chromium artifact, import envelope byte-for-byte and regenerate trust output with unchanged generator and same-run reports; do not hand-edit either output. Genuine envelope SHA7228b4b8…; generator/replay identical12/0/3/browser proven11matches, metadata source26f35b8/date05:01:26Z.
- [x] Commit generated outputs and verify new-head CI both jobs green. df42e39/run47040641810 and harness-only8a22a54/run47040839525 both SUCCESS/test SUCCESS/compose SUCCESS; exact raw artifacts preserved.
- [x] With all source/test/config/cache files unchanged, run ten serial root+web full-suite pairs, no gaps; emit every command/exit/count and generate external trust report12/0/3/browser proven for each using genuine matching-digest CI evidence. Abort the streak on any failure; diagnose, never omit it. Runs1–10 at8a22a54 all283/78/0failed/0skipped, exits0/0/0, trust12/0/3/browserproven11;323non-doc hashes unchanged and harness SHA unchanged. Original preflight failed before tests, preserved and corrected before counted run1.

## Task 3 — Integrate and continue

- [ ] Package raw evidence losslessly and append a new P0 audit report, not an edit to the diagnosis verdict. Push and verify final source-fingerprint-equivalent docs head CI.
- [ ] Merge only when every required job is green; preserve PR4 history and mark it superseded only after successful P0 integration. Record merge SHA/run IDs in main's PROGRESS/CHANGELOG, verify main CI, then begin P1 without another owner-approval stop.

## Append-only findings

2026-12-03: New owner master prompt explicitly authorizes smallest P0 fix and continuous phase execution. Existing diagnosis source and docs CI both genuinely fail only the new restored regression while compose passes. Guide's `.max(100)` describes rejection, not clamping; P1 must implement actual clamping as required rather than copy this inaccurate explanation. No production claim is made.

2026-12-03T05:09Z: Preserved genuine source CI rejection `browser evidence code digest is stale`; no rerun. Authentic matching-digest envelope imported, unchanged generator used with same-run passing reports at their recorded CI root; replay identical. Post-import full verification root283/29files, web78/12files, typecheck0/lint0 (four existing web warnings). Raw source-CI/restamp archive is losslessly verified. Ten-run streak and integration remain pending.

2026-12-03T05:25Z: Counted gate completed10/10 at8a22a54 with unchanged code/cache and all raw results. New audit/evidence archive records actual two fresh green CI runs, not inferred from watcher exit. New observed readiness elapsed-432ms is invalid timing evidence, causeUNKNOWN, parkedP0-F03 for production hardening; later same-code run records positive137ms. No fingerprinted workflow change or wider production claim. Final docs CI/integration/main remain next.

**Skills:**20APPLY skills are loaded and individually recorded in tasks/docs/P0/SKILL-SCAN-2026-12-03.md and govern this phase. The108NOTAPPLICABLE dispositions retain individual reasons, with recorded precedence choices and mandatory re-evaluation before new triggers.
