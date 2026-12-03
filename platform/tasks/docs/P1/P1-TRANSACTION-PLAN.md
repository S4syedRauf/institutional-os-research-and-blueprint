# P1 transaction boundary implementation plan

**Goal:** Promote the existing tenant transaction to canonical `withTenantTx` and reject an apparently successful callback whose aborted PostgreSQL transaction is actually rolled back at COMMIT.

**Architecture:** One existing pg pool/client transaction implementation; compatibility `withTenant` remains an alias. `TenantDb.run` calls the canonical helper. PostgreSQL transaction-local settings and RLS are unchanged. This is a bounded P1 backend increment, not full phase acceptance.

**Tech stack:** Existing TypeScript/pg/PostgreSQL17/Vitest3/NestJS; no migration/dependency/UI/workflow changes.

**Spec:** `tasks/directives/P1-request-spine.md` contracts1/2 and master24P1.

## Global constraints

Keep immutable trust input and genuine cached outputs unchanged until generator-only real-CI refresh. No person creation, PII logs, new tooling or applied migration edit. Keep full baseline298root/78web and every existing assertion. Preserve original failed proof. Parent alone executes DB tests; independent reviewer is read-only. No merge or P1acceptance until all P1contracts, Spike UI and e2e are proven; P1-F01currentlyblocksfrontend.

## Review focus

| Condition | Consumer-visible behavior/test |
|---|---|
| Callback swallows a PG error | COMMIT returns ROLLBACK, helper must reject not return success. |
| Callback throws | ROLLBACK clears both settings and original error remains. |
| Context changes between checkouts | Same real backend PID, no tenant/account leftovers. |
| Callback recovers with SAVEPOINT | Valid commit must succeed; don't reject based on earlier recovered error. |
| Connection terminated during transaction | Preserve refusal, discard broken client, next checkout works and is clean. |

## Task1 — transaction contract and hardening

Files: modify `packages/db/src/tenant.ts`, `packages/db/src/index.ts`, `apps/api/src/db/database.module.ts`; create `db/test/tenant-tx.test.ts`.

Interface: `withTenantTx<T>(pool:pg.Pool,ctx:DbContext,fn:(tx:pg.PoolClient)=>Promise<T>):Promise<T>`; `withTenant = withTenantTx` compatibility alias. Invalid context keeps existing helper error. Aborted commit throws stable internal `tenant transaction did not commit`; successful commit only when PG command tag is COMMIT. On rollback failure, release the pooled client with an error so pg discards it rather than allowing reuse; original callback/commit error stays the thrown cause.

- [ ] Write real-PG tests for explicit export, commit/settings/PID reuse, rollback/settings/PID reuse, swallowed division-by-zero refusing success, recovered SAVEPOINT success, invalid context-beforecheckout, and backend termination/replacement. No person or other domain-row fixture is added.
- [ ] Run `pnpm exec vitest run db/test/tenant-tx.test.ts --reporter=default --reporter=json --outputFile=/home/ubuntu/institutionos-review/p1/tx-red/root.json`. Expect missing canonical export assertion and genuine swallowed-error behavior failure; already-working isolation tests should pass and are characterization, not invented red.
- [ ] Implement canonical export/alias, checked COMMIT tag and discarded rollback-failure client in the existing helper. Switch TenantDb only; retain all other callers through alias.
- [ ] Re-run the same focused tests to `/home/ubuntu/institutionos-review/p1/tx-green/root.json`; require allpass/failed0/pending0. Run full root/web/typecheck/lint/build, independent read-only source review and capture all raw outcomes before commit/push.
- [ ] Commit this bounded increment with CHANGELOG/audit/current ledger status honestly marked P1partial; push PR for preservation and observe realCI. Source fingerprint changes require genuine CI artifact/regeneration cycle; never claim P1Done or merge this as the complete phase.

## Decisions and deferred contracts

The backend discovery proposed storing exact replay responses in manually added application audit events. This is NOT adopted: master24 requires exactly one trigger-chained event per mutation and explicitly forbids application audit insertion, whereas that proposal relies on an extra application event. Preserve the original recommendation losslessly and record the rejected design. Durable replay storage/migration allocation needs a reviewed design before implementation; don't call metadata-only decorators enforcement or a JSON audit workaround production-safe. Existing oversized101/201 negative tests conflict with the newly authorized clamp behavior; any later change must be an explicit contract transition retaining malformed/noninteger/nonpositive refusal coverage, not silent deletion for green. No pagination/permission/idempotency implementation in this transaction increment.

**Skills:** Applied test-driven-development, writing-plans, spec-driven-development, refactor, SQL, debugging, review, verification and Git disciplines from the25APPLYscan; the103NOTAPPLICABLEskills retain their individual reasons and no UI implementation is performed while P1-F01 is parked.
