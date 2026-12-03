# P1 Backend Discovery — Request Spine

**Date:** 2026-12-03  
**Repository inspected:** `/home/ubuntu/newrepo/platform`  
**Authority:** owner-supplied master24 P1; guide25; P1 skill scan at `/home/ubuntu/institutionos-review/p1/P1-SKILL-SCAN-2026-12-03.md`  
**Scope:** read-only backend discovery. No repository source, migration, test, database, browser, commit, or push was performed.

## Executive finding

The existing API already has the core transaction-local RLS behavior required by P1: `packages/db/src/tenant.ts:19-43` opens a transaction, calls `set_config(..., true)` for both tenant and account, commits/rolls back, and releases the pooled client. `apps/api/src/db/database.module.ts:15-19` exposes that behavior through `TenantDb.run()`, and `apps/api/test/auth.test.ts:184-195` already proves interleaved tenant requests do not leak context on a one-connection pool. P1 should promote this existing helper to the canonical `withTenantTx` name without introducing a second transaction implementation.

The request-spine gaps are real and bounded: there is no permission metadata/decorator; several list routes silently truncate at fixed limits; existing Zod `.max()` validation rejects `100000` rather than clamping it; no write accepts `Idempotency-Key`; the error filter has a stable baseline envelope but no typed application-error contract for new machine codes; and direct `pool.query` exists in the database boundary while domain routes correctly use `tx.query`. A migration is not strictly required for the P1 replay proof: the existing append-only `audit_event` ledger can durably store a route-scoped idempotency record in the existing application audit event, provided the role-grant write is serialized by a transaction advisory lock and the replay record contains a request hash plus the exact response. This must use `POST /v1/role-grants`, not a relationship/person write, so P1 creates no person data and carries no person fields before consent.

## Governing requirements and one document defect

Master24 P1 at `tasks/plans/24-MASTER-BUILD-PROMPT.md:48-52` requires:

- canonical `withTenantTx`, with a pooled-client context non-leak proof;
- one error envelope with stable machine-code strings;
- cursor pagination with an absurd page-size request clamped and correct follow-up behavior;
- `Idempotency-Key` replay with an identical body and exactly one row;
- a permission decorator on every route;
- a lint rule forbidding direct `pool.query` outside the explicitly allowed database/health/transaction boundary.

Guide25 §3.4 at `tasks/plans/25-TECHNICAL-ARCHITECTURE-GUIDE.md:110-120` shows `z.coerce.number().int().min(1).max(100).default(50)` and calls `.max(100)` “the clamp.” That is incorrect: Zod `.max(100)` rejects `100000`; it does not clamp. The implementation must use a post-parse transform/preprocess or equivalent explicit `Math.min`, while retaining rejection for malformed, non-integer, zero, negative, and unknown query fields. The guide’s baseline at lines 26 and 175 says 281 root / 78 web, while the current owner ledger and requested P1 baseline say 298 root / 78 web. Use the owner’s current 298/78 baseline for P1 evidence; do not copy the stale guide count into a new report.

## Current backend behavior by exact file

### Request transaction and pool boundary

- `packages/db/src/tenant.ts:19-43` exports `withTenant(pool, ctx, fn)`. It validates UUID-shaped tenant/account ids, connects, runs `begin`, sets both settings in one query with literal `true` for transaction-local scope, invokes the callback, commits, rolls back on error, and releases in `finally`.
- `packages/db/src/index.ts:1-3` exports `withTenant`, `withoutTenant`, and `DbContext`; there is no `withTenantTx` symbol yet.
- `apps/api/src/db/database.module.ts:15-19` wraps the package helper as `TenantDb.run(ctx, fn)`. The raw `PG_POOL` token is deliberately not exported (`:59-67`). This is a good existing boundary.
- `apps/api/src/db/database.module.ts:29-53` has four context-free `this.pool.query` calls for issuer lookup, account resolution, health ping, and migration-ledger readiness. These are pre-auth/health/database-boundary operations, not tenant-domain route queries. They need to remain in the explicit lint allowlist or be moved behind a named database-boundary helper; moving them into controllers would be a regression.
- `apps/api/src/db/pool.ts:16-21` only constructs the pool; it does not execute queries.
- `apps/api/src/app.ts:34-70` installs least-privilege startup checks and the idle-client error guard. Preserve the private pool injection and `ios_app`/NOBYPASSRLS architecture.

### Error envelope and validation

- `apps/api/src/http/error.filter.ts:4-18,20-41` already emits `{ error: { code, message, details? } }`, has stable status-to-code mappings (`UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `VALIDATION_ERROR`, etc.), suppresses driver messages, and adds `WWW-Authenticate: Bearer` for 401.
- `apps/api/src/http/error.filter.ts:45-68` maps PostgreSQL SQLSTATEs to stable HTTP categories: `42501`→403, `23505`→409, and reference/not-null/check/data errors→422. It does not expose SQL text.
- `apps/api/src/http/validation.ts:9-15` maps Zod issues to `422` with path/code/message only. Existing tests confirm details do not persist into a later error (`apps/api/test/isolation.redteam.test.ts:412-423`).
- Existing behavior is therefore a safe baseline, but there is no typed error class/helper for route-specific P1 codes such as idempotency-key-required or key-reused. New code should not invent a second envelope or pass arbitrary `HttpException` response objects through the filter.
- P1 master24 does not require a request id in the body. Plan18’s example includes `requestId`, but adding it is additive scope and would break current exact-body assertions unless all contracts are deliberately revised. Recommendation: keep the existing envelope for P1; defer request-id fields to the separately scoped request-logging work.

### Routes and current permission coverage

There are 15 HTTP route methods and zero `@RequirePermission` decorators or permission catalogue entries. The global `AuthGuard` at `apps/api/src/identity/auth.guard.ts:7-29` authenticates by default and `@Public()` exempts health, but it does not declare or enforce route permission metadata.

| Controller/file and line | Method/path | Current list/write behavior | Proposed P1 permission metadata |
|---|---|---|---|
| `apps/api/src/health/health.controller.ts:19-21` | `GET /health` | public liveness | `health:read` |
| `apps/api/src/health/health.controller.ts:29-58` | `GET /health/ready` | public DB/migration readiness | `health:read` |
| `apps/api/src/me/me.controller.ts:18-45` | `GET /v1/me` | tenant read through `TenantDb.run` | `me:read` |
| `apps/api/src/people/people.controller.ts:49-55` | `GET /v1/org-units` | fixed `limit 1000`, no cursor | `org_unit:read` |
| `apps/api/src/people/people.controller.ts:59-69` | `GET /v1/persons` | UUID keyset; `.max(100)` rejects >100 | `person:read` |
| `apps/api/src/people/people.controller.ts:72-81` | `GET /v1/persons/:id` | one-row read/404 | `person:read` |
| `apps/api/src/people/people.controller.ts:85-95` | `GET /v1/persons/:id/relationships` | fixed `limit 500`, no cursor | `relationship:read` |
| `apps/api/src/authz/authz.controller.ts:60-65` | `GET /v1/role-grants` | fixed `limit 500`, no cursor | `role_grant:read` |
| `apps/api/src/authz/authz.controller.ts:68-81` | `POST /v1/role-grants` | insert plus explicit app audit in same `TenantDb.run` transaction | `role_grant:write` |
| `apps/api/src/authz/authz.controller.ts:84-100` | `POST /v1/role-grants/:id/revoke` | update plus explicit app audit; 404 if no visible active row | `role_grant:revoke` |
| `apps/api/src/authz/authz.controller.ts:103-113` | `GET /v1/relationships` | UUID keyset; `.max(100)` rejects >100 | `relationship:read` |
| `apps/api/src/authz/authz.controller.ts:115-129` | `POST /v1/relationships` | person-bearing write plus explicit app audit | `relationship:write` |
| `apps/api/src/accounts/accounts.controller.ts:18-31` | `GET /v1/accounts` | fixed `limit 1000`, no cursor | `account:read` |
| `apps/api/src/audit/audit.controller.ts:28-48` | `GET /v1/audit-events` | descending `seq` with `before`; `.max(200)` rejects >200 | `audit:read` |
| `apps/api/src/audit/audit.controller.ts:51-65` | `GET /v1/audit/verification` | permission is currently checked dynamically by `app.can_read_audit()`; verification app-audits itself | `audit:verify` |

The decorator is metadata, not a replacement for PostgreSQL RLS. Existing authorization specifications explicitly keep authorization in RLS (`spec/SPEC-authz-http.md:7-14,33-41`). P1 should statically require declarations on every matched route while preserving RLS as the decision point.

## Exact proposed file contracts

### 1. Canonical tenant transaction helper

**Modify:** `packages/db/src/tenant.ts`, `packages/db/src/index.ts`, `apps/api/src/db/database.module.ts`.

Promote the current implementation without duplicating it:

```ts
export async function withTenantTx<T>(
  pool: pg.Pool,
  ctx: DbContext,
  fn: (tx: pg.PoolClient) => Promise<T>,
): Promise<T>;

/** Backward-compatible alias for existing callers. */
export const withTenant = withTenantTx;
```

The body must retain the existing transaction order and literal transaction-local setting semantics:

1. `pool.connect()`;
2. `BEGIN`;
3. `select set_config('app.tenant_id', $1, true), set_config('app.account_id', $2, true)`;
4. callback;
5. `COMMIT`;
6. on callback failure, `ROLLBACK`, rethrow, and always release.

`TenantDb.run()` should call `withTenantTx`, keeping its current callback shape. Do not add an ORM, a new pool, an API-level transaction implementation, or a migration. A separate `apps/api/src/db/tx.ts` would duplicate the already-correct package helper and is not the smallest design.

### 2. Stable errors

**Add:** `apps/api/src/http/errors.ts`.  
**Modify:** `apps/api/src/http/error.filter.ts`.

Keep `ErrorBody` as the one public shape and preserve existing uppercase baseline codes. Add a typed constructor for only new application errors:

```ts
export interface ApiErrorOptions {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  constructor(options: ApiErrorOptions);
}
```

The filter should recognize `ApiError` before generic status mapping and emit exactly `{ error: { code, message, details? } }`. Codes are constants, not caller-provided strings. Recommended P1 additions are `IDEMPOTENCY_KEY_REQUIRED`, `IDEMPOTENCY_KEY_REUSED`, and `IDEMPOTENCY_REPLAY_INVALID`; no request payload, SQL text, token, person value, or stack is returned. Existing 401/404/422 exact-body tests must remain unchanged.

### 3. Cursor parsing and binding

**Add:** `apps/api/src/http/pagination.ts`.  
**Use from:** every list route above.

Recommended contract:

```ts
export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;

export interface PageQuery { limit: number; cursor: string | null }
export interface CursorScope { tenantId: string; resource: string }

export function parsePageQuery(input: unknown, scope: CursorScope): PageQuery;
export function encodeCursor(scope: CursorScope, sortValues: readonly string[]): string;
export function decodeCursor(raw: string, scope: CursorScope): readonly string[];
```

`parsePageQuery` must reject unknown keys, malformed/non-numeric/non-integer/zero/negative limits, and malformed cursors with 422. A valid limit above 100 must be clamped to 100; it must not be rejected and must never reach SQL as 100000. The opaque cursor should include a tenant id and resource/sort discriminator so a cursor copied from another tenant or endpoint returns a stable validation error before a query. RLS remains the final isolation control. The cursor payload need not carry person fields.

Queries should over-fetch `limit + 1`, return only `limit`, and set `nextCursor` from the last returned row. All keyset predicates remain parameterized. Use:

- persons/relationships/person-relationships: `(id)` ascending;
- role-grants: `(created_at, id)` descending to preserve current order;
- accounts: `(created_at, id)` ascending to preserve current order;
- org-units: `(path, id)` ascending to preserve breadcrumb order and tie safety;
- audit events: `(seq)` descending; retain a compatibility `before` decoder only if the web contract cannot change in the same slice, but the P1 canonical response should be `nextCursor`.

This is migration-free: all sort columns already exist. Do not preserve fixed `500`/`1000` truncation as an undocumented cap.

### 4. Idempotency, migration-free for P1

**Add:** `apps/api/src/http/idempotency.ts`.  
**Modify:** `apps/api/src/authz/authz.controller.ts` and all write route call sites.

Use `POST /v1/role-grants` as the P1 replay proof. It is the existing non-person write at `authz.controller.ts:68-81`; it has no person columns and its current audit detail contains only account/role/scope identifiers. Do not use `POST /v1/relationships` because its request, response, and audit detail carry person identifiers before the consent phase.

A minimal helper contract using the existing append-only ledger, with no migration, is:

```ts
export interface IdempotencyScope {
  method: string;
  route: string;
  key: string;
  requestHash: string;
  actorId: string;
}

export interface IdempotencyRecord<T> {
  requestHash: string;
  status: number;
  responseJson: string;
}

export function validateIdempotencyKey(value: unknown): string;
export async function lockIdempotencyKey(tx: pg.PoolClient, scope: IdempotencyScope): Promise<void>;
export async function findIdempotencyRecord<T>(
  tx: pg.PoolClient,
  scope: IdempotencyScope,
  action: string,
): Promise<IdempotencyRecord<T> | null>;
```

The route flow must be inside the same `TenantDb.run()` transaction as the insert and audit:

1. Require `Idempotency-Key`; missing/invalid key returns a stable 4xx before the insert.
2. Validate the strict Zod body first and hash the parsed, canonical request (`node:crypto` SHA-256; no dependency).
3. Lock a parameterized, route-scoped key such as `idempotency:${tenantId}:${actorId}:POST:/v1/role-grants:${key}` using `pg_advisory_xact_lock(hashtextextended($1, 0))`.
4. Search the caller’s own existing `authz.grant.create` application audit event for matching route/key. The query must be tenant- and actor-scoped and read `detail->>'idempotencyKey'`, `detail->>'idempotencyRoute'`, and `detail->>'requestHash'`.
5. If the request hash matches, parse the stored `responseJson` and return the stored status/body without inserting or auditing another write.
6. If the key exists with a different hash, throw `ApiError({status: 409, code: 'IDEMPOTENCY_KEY_REUSED', ...})` and do not write.
7. On a new request, insert the role grant, construct the response, and include only `idempotencyKey`, `idempotencyRoute`, `requestHash`, `status`, and `responseJson` alongside the existing non-person audit detail in the one existing `authz.grant.create` app audit event.
8. If the transaction fails, neither the row nor the audit record commits, so the key is reusable.

This is durable across process restarts and serializes concurrent same-key requests at the database transaction level. It is intentionally a P1 bridge: JSONB audit-detail lookup has no dedicated index/TTL and should be reconsidered before high-volume domain writes. A separate `idempotency_key` table would be appropriate later, but it is not required for this gate and would add a migration before consent/classification.

Exact-body replay requires storing the serialized response (`responseJson`) and status, not reconstructing a possibly changed row after a later revoke. Test semantic JSON equality and, if “identical body” is interpreted byte-for-byte, compare the serialized response bytes before and after replay.

### 5. Route permission metadata

**Add:** `apps/api/src/authz/permissions.ts`, `apps/api/src/authz/require.decorator.ts`.  
**Modify:** all six controllers listed in the route table.

```ts
export const PERMISSIONS = {
  healthRead: 'health:read', meRead: 'me:read',
  orgUnitRead: 'org_unit:read', personRead: 'person:read',
  relationshipRead: 'relationship:read', relationshipWrite: 'relationship:write',
  roleGrantRead: 'role_grant:read', roleGrantWrite: 'role_grant:write',
  roleGrantRevoke: 'role_grant:revoke', accountRead: 'account:read',
  auditRead: 'audit:read', auditVerify: 'audit:verify',
} as const;
export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];
```

```ts
export const REQUIRED_PERMISSION = Symbol('required_permission');
export function RequirePermission(permission: Permission): MethodDecorator;
```

Every method route receives exactly one method-level `@RequirePermission(...)`, including the two public health methods. The decorator is a declaration/static contract in P1; it must not bypass or duplicate RLS. A reflection test should enumerate Nest controller prototypes and fail if any `@Get/@Post/...` method lacks metadata or uses a string outside `PERMISSIONS`.

### 6. Raw-pool lint boundary

**Modify:** `eslint.config.js` or add a small repository-local ESLint rule under the existing root configuration; no package dependency.

The rule should reject `pool.query(...)`/`this.pool.query(...)` in controllers, services, repositories, and other domain files. Allow only the named database boundary (`apps/api/src/db/database.module.ts` for pre-auth/health/migration-ledger access), the health/transaction boundary if one is introduced, and `packages/db/src/tenant.ts` where the pooled client transaction is implemented. Existing domain code uses `tx.query`, which is correct and must not be globally banned. A scratch fixture containing a raw pool query must fail lint, then be removed; this is a test of the rule, not a committed production route.

## Current-vs-required pagination matrix

| Route | Current cap/cursor | P1 result |
|---|---|---|
| `/v1/org-units` | `limit 1000`, no cursor (`people.controller.ts:49-55`) | cursor `(path,id)`, default 50, clamp 100 |
| `/v1/persons` | id cursor, `.max(100)` rejects oversize (`people.controller.ts:25-28,59-69`) | retain id keyset, clamp oversize |
| `/v1/persons/:id/relationships` | `limit 500`, no cursor (`people.controller.ts:85-93`) | id cursor, clamp 100 |
| `/v1/role-grants` | `limit 500`, no cursor (`authz.controller.ts:60-65`) | `(created_at,id)` cursor, clamp 100 |
| `/v1/relationships` | id cursor, `.max(100)` rejects oversize (`authz.controller.ts:32,103-113`) | retain id keyset, clamp oversize |
| `/v1/accounts` | `limit 1000`, no cursor (`accounts.controller.ts:18-29`) | `(created_at,id)` cursor, clamp 100 |
| `/v1/audit-events` | `before` seq cursor, `.max(200)` rejects oversize (`audit.controller.ts:18-46`) | canonical opaque seq cursor, clamp 100 for common spine; preserve explicit audit compatibility only if required by web contract |

## Negative-test contract to implement test-first later

No tests were run in this discovery. The following are the minimum named red/green cases for the parent’s implementation:

1. **Transaction non-leak:** call `withTenantTx` twice on a pool of one; first tenant reads its own context, second reads another, and a post-commit checkout has empty `current_setting('app.tenant_id', true)` and `current_setting('app.account_id', true)`. Also cover callback failure/rollback.
2. **Tenant input rejection:** tenant id in body/query/header is ignored or rejected; `withTenantTx` accepts only verified `RequestContext`.
3. **Error stability:** malformed input, absent resource, RLS refusal, duplicate/idempotency conflict, and an unexpected exception each return the single envelope; no driver text, SQL identifier, body value, token, or stack appears. Existing exact 401/404/422 assertions remain green.
4. **Clamp:** `limit=100000` on persons, relationships, role-grants, accounts, org-units, nested person relationships, and audit returns at most 100 items and a followable cursor; `limit=0`, negative, decimal, NaN/text, malformed cursor, unknown query key, and cross-resource/cross-tenant cursor return 422 without a query result.
5. **Cursor walk:** for every list route, seed more than one page, follow cursors to exhaustion, assert no overlap, no gap, exact visible-row count, stable ordering, and no tenant-B row in tenant-A output.
6. **Permission coverage:** reflection enumerates all 15 current route methods and fails for a missing decorator, invalid catalogue value, or a decorator placed only on a controller class rather than the route method.
7. **Idempotent role grant:** same authenticated caller, same route/body/key twice returns the same status and serialized body; owner-side count proves exactly one `role_grant` row, exactly one `authz.grant.create` application event, and one row-change trigger event. This uses account/role/scope only, never person data.
8. **Idempotency mismatch:** same key with different parsed body returns 409 `IDEMPOTENCY_KEY_REUSED`, identical to no new write; same key under another account or tenant does not replay the first caller’s response.
9. **Concurrent replay:** two concurrent same-key requests serialize; exactly one insert commits and both responses replay the same body. A failed transaction leaves no idempotency record and permits retry.
10. **Write header enforcement:** every write route, including grant create, grant revoke, and relationship create, rejects missing/invalid `Idempotency-Key` before SQL mutation. Existing tests that currently POST without a key must be updated as part of the P1 contract, not silently exempted.
11. **Direct pool lint:** a temporary controller/domain file containing `pool.query` fails the rule; the existing pre-auth/health database boundary remains allowed; `tx.query` inside `TenantDb.run` remains allowed.
12. **Audit/RLS preservation:** replay does not create a person row, relationship row, or personal-value audit detail; role-grant success remains in one tenant transaction; the existing `auditSplit` assertions in `apps/api/test/isolation.redteam.test.ts:253-269` remain valid after adding idempotency metadata.

## Recommended implementation order

1. Add the typed error module and preserve the existing filter contract.
2. Promote `withTenant` to `withTenantTx` and add the direct helper non-leak test; retain the alias so existing callers/tests do not need a broad rename.
3. Add route permission catalogue/decorator and reflection coverage for all 15 routes.
4. Add pagination parser/cursor binding, then convert fixed-cap lists one route at a time; begin with persons/relationships to prove clamp/follow behavior, then org-units, grants, accounts, nested relationships, and audit.
5. Add the ledger-backed idempotency helper and apply it first to `POST /v1/role-grants`; only after the exact replay/one-row proof is green, require the header on the other writes.
6. Add the raw-pool lint rule and its scratch negative proof, then run the full 298/78 baseline gate and parent-owned DB/CI verification.

## What is deliberately not proposed

No new database table or migration is needed for this P1 discovery design; no applied migration is edited. No person/relationship write is used as the replay fixture before consent. No ORM, query builder, framework, auth library, new dependency, second pool, or API-side replacement for PostgreSQL RLS is proposed. No direct SQL was executed, and no test or database was touched during discovery.

**Skills:** Applied the complete P1 inventory in `P1-SKILL-SCAN-2026-12-03.md`; loaded and applied `code-reviewer` checklist/spec-compliance guidance, `test-driven-development`, and `sql-queries`. The report follows spec-first then code-quality review, test-first negative-proof requirements, parameterized PostgreSQL/RLS transaction boundaries, and the stated read-only/no-DB/no-test/no-browser/no-repo-edit boundary.
