# P1 request spine — partial transaction evidence and controlled stop

Date: 2026-12-03. Base: main8c849f3344bbdadab781aa5a6a6e218946795089. Branch: `step/P1-request-spine`. **P1 NOT ACCEPTED; do not merge as a completed phase.** The owner's latest `pasted_content_26.txt` changes continuous execution to a controlled repository handoff. No new feature follows this transaction sub-item.

## Actual baseline

Fresh pre-source baseline at8c: root298/31files, web78/12files, success=true/failed0/pending0. Typecheck0, lint0, build0. Four known web lint warnings are unchanged. All command files/logs/exits/raw JSON are retained externally under `p1/baseline` and archived in the repository for cross-account continuation. This baseline did not change source, tests or configuration.

## Test-first causal proof

The seven new tests were written before production changes. Run:

```sh
pnpm exec vitest run db/test/tenant-tx.test.ts --reporter=default --reporter=json --outputFile=/home/ubuntu/institutionos-review/p1/tx-red/root.json
```

Original output, exit1:

```text
❯ db/test/tenant-tx.test.ts (7 tests | 2 failed) 97ms
× exports withTenantTx while retaining the same withTenant implementation
→ expected false to be true // Object.is equality
× does not report success when a swallowed PG error makes COMMIT roll back
→ promise resolved "{ status: 'success' }" instead of rejecting
Test Files 1 failed (1)
Tests 2 failed | 5 passed (7)
```

The missing export is an interface failure, not a behavioral isolation regression. The genuine defect is the second failure: callback catches PostgreSQL `select 1 / 0`, returns a success body, PostgreSQL accepts COMMIT by returning a ROLLBACK command tag, and the old helper returns success without checking the tag. Existing same-PID commit/rollback context clearing, recovered savepoint, invalid-context refusal and terminated-client replacement already pass against the old helper. They are characterization, not fabricated red evidence.

## Smallest implementation

`packages/db/src/tenant.ts`: canonical `withTenantTx`, one compatibility alias `withTenant`, unchanged UUID check before checkout/BEGIN/both transaction-local settings/callback order. Return callback result only after PostgreSQL returns COMMIT. Otherwise refuse with internal `tenant transaction did not commit`; error filter remains unchanged. Failed rollback cleanup sets discard=true and `client.release(discard)` destroys the pooled client, preserving the original exception rather than replacing it with cleanup text. `packages/db/src/index.ts` exports the canonical name and `TenantDb.run` uses it at the same private pool boundary. No other source, applied migration, dependency, error-code catalogue, controller, UI, workflow or trust input is changed.

The new `db/test/tenant-tx.test.ts` creates no person/domain row. Context tests use valid UUID-shaped settings and actual backend PID reuse; transport test terminates only the test-owned checked-out backend, awaits its real error event, then proves a different clean backend is usable. Owner connection is confined to this synthetic test. The terminated-client case passing old code means pg already defends that observed transport case; explicit discard is hardening, not a falsely claimed newly reproduced reuse leak.

## Actual focused and full verification

Same focused command after implementation, output redirected to `tx-green`:

```text
✓ db/test/tenant-tx.test.ts (7 tests) 83ms
Test Files 1 passed (1)
Tests 7 passed (7)
```

Full runner `run-tx-verification.sh` executed all root/web tests serially, then typecheck/lint/build/diffcheck. Raw output:

```text
P1_TX root exit=0
Test Files 32 passed (32)
Tests 305 passed (305)
P1_TX web exit=0
Test Files 12 passed (12)
Tests 78 passed (78)
P1_TX typecheck exit=0
P1_TX lint exit=0
✖ 4 problems (0 errors, 4 warnings)
P1_TX build exit=0
P1_TX diffcheck exit=0
P1_TX_VERIFIED root total=305 passed=305 failed=0 pending=0
P1_TX_VERIFIED web total=78 passed=78 failed=0 pending=0
```

Parent separately checked raw JSON and every exit. External unchanged-generator trust preview from these local reports is honest11proven/0failing/4unverified, with `browser evidence code digest is stale`. The prior genuine cached envelope/output is not edited/imported; no local browser/compose/Docker claim. This is not a green complete `pnpm verify` or P1 acceptance: the new fingerprint needs genuine CI evidence before an acceptance merge. Latest controlled-stop authority expressly requires preserving partial work as a draft/not-mergeable PR, rather than forging/omitting this boundary. Actual draft CI will be recorded append-only after conclusion; no rerun for green.

## Remaining P1 and exact blockers

The directive/plan/discovery/review reports travel with the partial branch. **START AT P1**, not P2. Transactions are a locally proven sub-item, not the phase. Stable baseline error envelope exists; new typed error path, actual cursor clamp/follow across every list, explicit live permission enforcement/decorators, durable exact-response idempotency and raw-pool lint are not implemented. Spike UI/contract/real CI e2e remain absent for P1.

P1-F01: managed frontend tools are bound to unrelated fictional demo `/home/ubuntu/institutionos`, auto_publish=true; matching attach tool was unavailable. Do not edit/rebind/publish that demo or treat it as product proof. Next environment must provide a matching product-bound frontend route.

P1-F02: original backend discovery's application-audit JSON replay proposal is rejected, not adopted. Independent design review finds no safe existing non-audit durable storage; proposed `0014_idempotency_replay.sql` would conflict with P2's fixed0014–16 allocation and needs an explicit migration-allocation decision, classification/retention and restore/RLS coverage before implementation. The proposal itself has NOT been adopted or created. Existing red-team tests intentionally count application plus trigger events, conflicting with master24 exactly-one; do not silently weaken/delete those tests.

Oversize contract transition is also explicit: existing relationship101/audit201 tests currently expect422; master24 requires actual clamping. Preserve malformed/nonpositive/fractional/nonfinite refusal evidence, record the deliberate authorized contract change before implementing clamp, and do not claim the old tests were broken merely to get green.

## Cross-account evidence and scope

Original red, green, baseline, full logs/JSON/commands/exits, pre-existing PR8/main receipt and independent reviews are archived losslessly under `tasks/docs/P1/`; originals are not rewritten. Root main remains accepted P0 only (1/14formal phases=7.14%), 298root/78web, 13migrations/highest0013. The source branch adds7tests, not an accepted production feature. No real student data is permitted.

**Skills:** Applied the25 P1 APPLY disciplines with current owner-controlled-stop precedence; all103 NOTAPPLICABLE dispositions remain individual in the complete scan. The repository's trust-first-builder rules were reread for this handoff; the draft preservation is an explicitly disclosed latest-owner exception to its green-local-complete gate, not an acceptance claim.

## Later review response — 07:20Z

Original static Request Changes review is preserved under `tasks/docs/P1/TRANSACTION-SOURCE-REVIEW.md`. Bounded remediation and exact proof: `tasks/docs/P1/REVIEW-RESPONSE-2026-12-03.md`. Direct canonical calls, real-pool rollback fault/discard assertion, persistent transport listener; mutation1fail/7pass then green8/8. Final full root306/32files and web78/12files, failed0/pending0; typecheck/lint/DBbuild/APIbuild/webbuild/diffcheck all0, four known web warnings. Earlier305/78 and focused7 remain historical snapshots. Existing Dockerfile enforces DB-before-API compilation; no package/Dockerfile changes were needed. P1 remains unaccepted; genuine new-source CI is required before any acceptance merge.

**Skills:** Applied test/review/verification and evidence-preserving Git rules to this response. Unrelated dispositions stay explicit; the parent response is not an independent Approve verdict.
