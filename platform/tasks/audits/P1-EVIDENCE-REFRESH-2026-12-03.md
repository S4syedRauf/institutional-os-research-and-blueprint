# P1 — genuine evidence refresh and preserved main reconciliation

## Scope and authority

Latest owner authorization resumes P1 only; no P2 or real data. Continue the preserved transaction sub-item instead of rebuilding it. This audit records a bounded evidence gate, NOT full P1 acceptance. PR9 remains draft/unmerged. Independent transaction review finds original Request Changes remediated; its original bytes and original rollback mutation are preserved, not rewritten into a new author approval.

## Verified live state and preserved work

```text
main 2b4d4d903320a4704f7f2151014d185b01bc18e4
main CI47059597580 completed/success
PR9 OPEN/draft c33be09a23fa7c022c5615f5e8924eb39e24534d
original CI47057353033 completed/failure run_attempt=1
account syedr313: pull=true push=true admin=false
```

Existing uncommitted merge of current main into the partial draft was preserved. Only CHANGELOG, PROGRESS and decisions had overlapping documentation sections; both complete histories remain ordered-line subsequences after resolution. No unresolved conflict markers. No runtime/test/DB/workflow change versus original draft. Original reconciliation finding, initial staged diff and independent review are archived losslessly under tasks/docs/P1/resume-0841Z.

## Fresh baseline before import

Command: external run-baseline.sh, cwd product platform, synthetic PostgreSQL17 only. Full raw commands/logs/exits/JSON are archived. The earlier main baseline298/78 is separate from this draft baseline.

```text
root: success=true tests=306 passed=306 failed=0 pending=0 files=32
web: success=true tests=78 passed=78 failed=0 pending=0 files=12
typecheck EXIT=0
lint EXIT=0
db-build EXIT=0
api-build EXIT=0
web-build EXIT=0
diffcheck EXIT=0
```

Four known web lint warnings, zero errors. No test rerun for luck or concurrent test DB writers. Full strict pnpm verify and clean-clone verification are still pending at this audit's initial commit; later append-only receipts supply actual results.

## Genuine-source refusal, import and generator proof

Same-run CI47057353033 artifacts: unit15695707747, browser15695516396, compose15694404376. Original test job failed only stale-cache equality; its passing306/78reports and compose genuine7/7 envelope are verified. The original red run and raw logs are preserved, not rerun or relabeled.

```text
P1 DIGEST d2820613072c2b2d92c53c50b269f06cc74ad78947082a06d3966bb62ddb85de
ORIGINAL CACHE: unverified / browser evidence code digest is stale
GENUINE ENVELOPE: proven / 7 live Chromium proofs passed
sourceCommit=c33be09a23fa7c022c5615f5e8924eb39e24534d
runId=47057353033
browser failed=0 skipped=0 retries=0 flaky=0 errors=[]
GENERATOR REPLAY: BYTE IDENTICAL
BROWSER IMPORT: BYTE IDENTICAL
PRODUCT TRUST e91aa1b834268404ca6ce34069bdf5b162e91d2b 2026-12-03T05:57:59.000Z
proven 12 / failing 0 / unverified 3
```

Unchanged trust-report.ts ran at the exact retained CI root on original c33be09, consuming byte-identical genuine root/web JSON and browser evidence. Two fresh external generations were identical; generator wrote product output. Existing generator stabilization legitimately retains valid e91 commit/date because all verdicts/evidence are unchanged; the fresh envelope carries c33/run identity. Product trust JSON has no diff. No manually invented metadata, selector change, raw-path rewrite, fake local browser stamp or portability repair.

## Negative controls and mutation boundary

```text
NEGATIVE CONTROL digest altered: unverified / browser evidence code digest is stale
NEGATIVE CONTROL missing CI run: unverified / browser evidence has no CI run id
NEGATIVE CONTROL raw report removed: unverified / browser evidence raw report does not match its stamped outcomes
```

These are in-memory adversarial inputs to the unchanged assessor, never stored as live envelopes. No protection changed. Original transaction test-first/red and rollback-discard mutation1failed/7passed followed by restored8passed remain in the historical archive and were independently reviewed; no new product fix or test is claimed in this evidence-only gate.

## Micro-audit and integration boundary

M1: retained current-main docs, scope directive, resume documentation/archive and genuine browser cache only; no new runtime. M2: original red refusal, genuine proven envelope, deterministic replay and adversarial refusals pasted above; transaction regression/mutation remain preserved. M3: no runtime/test/assertion removals or bypass introduced. M4: no migrations changed. M5: no dependency changes. M6: no secrets or real data added; archived CI masks remain intact. M7: pending strict clean-tree verify before push. M8: counts remain306/78draft versus298/78main; full P1 remains incomplete.

Exact-head new CI and clean-clone proof remain required. Do not merge this partial increment. Future complete P1 requires all request contracts, Spike UI/contract/e2e, exact-head green and actual merge-main CI. Green refresh does not authorize P2.

## Remaining P1 work and blockers

Typed stable-error contracts, all-list cursor clamp/follow, live permissions/every-route metadata, raw-pool lint and durable identical-response one-row replay remain unimplemented. Replay design still needs a recorded allocation resolution preserving P2planned0014–16, safe classified/erasable response retention, tenant/account RLS and restore coverage. Application-audit-detail replay remains rejected; exactly-one trigger versus existing semantic-event tests needs an explicit authorized contract transition. Existing oversize422 expectations must transition deliberately without weakening malformed/nonpositive/fractional/nonfinite refusals.

Matching product-bound frontend execution remains unverified; historical unrelated-demo binding is not assumed fixed by new GitHub access. No UI edit or publication occurs in this refresh. No full P1 gate/production readiness is claimed. No real student data may be loaded.

Skills: Applied ios-step for P1-only evidence-first execution, github-integration for live provenance and safe integration, and workflow-composer for independent-review/serial-state boundaries; repository trust-first-builder was read and followed. Other45installed entries retain individual non-applicability reasons in the fresh48-entry scan; absent historical custom skills are not claimed loaded.

## Local and clean-clone receipt — 2026-12-03T08:57Z

Non-rewriting local merge commit `0e74ccc308d357b2a90cf8cd58611e7f490277cb` has parents c33be09a23fa7c022c5615f5e8924eb39e24534d and 2b4d4d903320a4704f7f2151014d185b01bc18e4. Original branch histories and evidence remain intact. Strict product `pnpm verify` exited0; separate `git clone --no-local --branch step/P1-request-spine` into `/home/ubuntu/p1-refresh-clean-clone-0e74ccc`, frozen install, DB-before-API builds and strict `pnpm verify` also exited0. No simultaneous DB suites. Both actual tails:

```text
Test Files 32 passed (32)
Tests 306 passed (306)
Test Files 12 passed (12)
Tests 78 passed (78)
proven 12 / failing 0 / unverified 3
No known vulnerabilities found
--- ok: working tree clean
VERIFY OK: 8 steps, 0e74ccc
```

Independent read-only refresh audit conditionally approves pushing after these two gates, with no source/provenance/preservation/metadata blocker. Its original bytes are gzip-preserved, alongside its separate complete scan. Micro-audit raw output: M1 only declared inherited-main docs/new docs/evidence cache; M2 original refusal/proven/replay/negative controls retained; M3 unchanged source/tests/workflow, no removed assertion/skip/bypass; M4 no migration diff; M5 no dependency diff; M6 high-signal changed-text credential matches0, genuine envelope byte identity, original masked evidence retained (not a production secret certification); M7 both strict gates0; M8 actual306/78 and trust12/0/3. Immutable selector/generator/envelope SHAs match initial audit. The fresh scan's git-attribution explanation is corrected to the explicit false Device-only condition, not the now-false no-commit rationale; original scan bytes remain archived. Historical scans and past verdicts are unchanged.

These proof receipts, index and scan clarification are an evidence-only follow-up. Final receipt-head local/clean-clone verification and exact-head new CI remain required before declaring this bounded gate closed. They are not inferred from 0e74ccc. Final exact SHA/CI jobs and raw acceptance belong in the append-only PR9 receipt to avoid impossible self-hashes or endless evidence-only commits. PR9 remains draft, full P1 incomplete/unmergeable; no P2/real data.

Skills: Applied ios-step, github-integration and workflow-composer plus repository trust-first-builder. All48installed entries were re-enumerated at08:48Z before resumed repository work; three applied bodies and git-attribution applicability body were reloaded. The45non-applicable entries retain individual≤8word reasons in the fresh scan; no skill creation, UI development, external research or persistent service deployment occurred.
