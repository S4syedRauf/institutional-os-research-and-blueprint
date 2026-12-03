# P1 Transaction Source Review — Static Read-Only

## Summary

The bounded diff promotes the existing tenant transaction helper to `withTenantTx`, retains `withTenant` as an identity alias, switches `TenantDb` to the canonical name, rejects a non-`COMMIT` command tag, and preserves the original callback/commit error while marking a client for discard when rollback cleanup fails. The source logic is directionally consistent with the P1 transaction plan. This review was static-only: no tests, SQL, browser work, builds, Git writes, or execution claims were made.

**Verdict: Request Changes** — the implementation is plausible, but the new tests do not prove the most important new discard/error-preservation behavior, and the API build has a concrete stale-declaration compatibility risk that must be reconciled.

## Critical issues

None found in the bounded source diff.

## Major issues

### 1. The regression suite does not distinguish the new rollback-discard guarantee from the old helper

**Files:** `platform/db/test/tenant-tx.test.ts:10-11,86-103`; `platform/packages/db/src/tenant.ts:40-48`

The behavior tests select the old compatibility helper when the new export is absent:

```ts
const transaction = 'withTenantTx' in db ? db.withTenantTx as typeof db.withTenant : db.withTenant;
```

The termination test therefore can execute the pre-change `withTenant` implementation. More importantly, with installed `pg-pool@3.14.0`, `release()` already removes a client whose `_queryable` flag is false (`pg-pool/index.js:391-398`), so terminating the backend and observing that the next checkout has a different PID does not prove that this change passed `true` to `release()` after rollback failure. It also does not assert that the original callback/commit error survives a rollback failure.

**Action:** run the behavioral cases directly through `db.withTenantTx` (keep the export/alias assertion separate), and add a deterministic rollback-failure test seam that asserts all three contract points: original error is thrown, the client is released for discard, and the next checkout is clean. A fake `PoolClient`/pool is appropriate for this narrow lifecycle branch; the existing real-PG tests can remain characterization tests for server termination and settings cleanup.

### 2. The termination test’s one-shot error listener can make the test process-sensitive

**File:** `platform/db/test/tenant-tx.test.ts:93-99`

The test installs `tx.once('error', ...)`, removes that listener as soon as the first transport error arrives, and then relies on the helper to clean up. Node-postgres marks the client non-queryable and emits client errors during socket failure; its connection end path can also report an unexpected termination. If another error arrives before the helper’s `finally` reattaches the pool’s idle listener, an `EventEmitter` with no `error` listener can turn an otherwise expected termination into an uncaught test-process failure. The test comment acknowledges listener ownership, but the listener lifetime is not synchronized with client cleanup.

**Action:** keep a client error listener installed until the helper has completed release/discard, or use a test-owned listener that records all expected transport errors and is removed only after the rejection and cleanup boundary. Do not rely on a single `once` event as the cleanup barrier.

### 3. The new API import is incompatible with the checked-in build-resolution contract unless the DB package is rebuilt first

**Files:** `platform/apps/api/src/db/database.module.ts:3`; `platform/apps/api/tsconfig.build.json:7`; current generated declaration `platform/packages/db/dist/index.d.ts:2`

The API now imports `withTenantTx`, but the API production build resolves `@ios/db` through `../../packages/db/dist/index.d.ts`. The currently present declaration exports only `withTenant`, not `withTenantTx`. The package build scripts do not establish an API-to-DB build ordering. A build using an existing/stale DB declaration can therefore fail even though source-based Vitest/typecheck resolution sees the new source export.

**Action:** confirm and enforce the supported build order (`@ios/db` declaration build before `@ios/api`), or change the workspace build contract so the API cannot resolve stale declarations. This is an integration/build reproducibility question, not a request to hand-edit generated output.

## Minor issues

- `platform/db/test/tenant-tx.test.ts:28-30` verifies alias identity, which is useful for compatibility, but the test name says “same implementation” while the remaining behavior tests can still use the fallback. Keeping the alias identity test and direct canonical behavior tests separate would make failures more diagnostic.
- `platform/packages/db/src/tenant.ts:37-38` correctly checks PostgreSQL’s command tag rather than trusting a resolved query promise. The stable error text is consistent with the plan; no style change is requested.

## Positive feedback

- `withTenantTx` validates both UUIDs before `pool.connect()` (`tenant.ts:25-28`), preserving the no-checkout invalid-context contract.
- Transaction-local `set_config(..., true)` remains unchanged (`tenant.ts:31-35`), so the tenant and account settings retain commit/rollback cleanup semantics.
- The helper now rejects an apparently successful aborted transaction by checking `committed.command === 'COMMIT'` (`tenant.ts:36-39`), directly addressing the swallowed-error case.
- The catch path preserves the original callback/commit error (`tenant.ts:40-46`) while marking rollback-cleanup failure for discard (`tenant.ts:41-48`), rather than replacing the causal error with cleanup noise.
- `withTenant` is an identity alias of the canonical helper (`tenant.ts:52-53`), and `TenantDb.run` is the only bounded consumer changed to the explicit name (`database.module.ts:15-19`).
- The real-PG tests use a pool of `max: 1`, verify PID reuse and both local settings, cover savepoint recovery, invalid context, and avoid adding domain/person fixtures.

## Questions for the author

1. Is every API production build guaranteed to run the DB package declaration build before `apps/api`? If so, where is that ordering enforced; if not, should the build contract be corrected in a follow-up before this import lands?
2. Can the rollback-failure path be tested with a deterministic client double that records `release(true)` and verifies the original error object, rather than relying on backend termination that the old helper already handled through pg-pool’s `_queryable` safeguard?
3. Should the transaction helper or test retain an error listener through the full termination cleanup boundary to make expected transport failures race-safe?

## Exact reviewed-file scope

The tracked source scope was captured with:

```text
$ git diff --name-status 8c849f3344bbdadab781aa5a6a6e218946795089 -- platform/packages/db/src/tenant.ts platform/packages/db/src/index.ts platform/apps/api/src/db/database.module.ts
M	platform/apps/api/src/db/database.module.ts
M	platform/packages/db/src/index.ts
M	platform/packages/db/src/tenant.ts
```

The new test file was untracked, so it was separately confirmed with:

```text
$ git diff --no-index --name-status /dev/null platform/db/test/tenant-tx.test.ts
A	platform/db/test/tenant-tx.test.ts
```

No other source or test file was reviewed for this transaction verdict. Full P1 acceptance remains explicitly out of scope and unaccepted; this is not a phase-completion claim.

Skills: code-reviewer, test-driven-development, refactor, verification-before-completion, specification-compliance review.
