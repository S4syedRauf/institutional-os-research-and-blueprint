# SPEC — T5: grants, relationships and person access over HTTP

Status: accepted for T5 · Blueprint: `11-blueprint-v3/05-EXECUTION-ROADMAP.md` Gate 0
("A parent can see their child and no other child, even through the API") ·
Builds on: `SPEC-trust-spine.md` (SQL level), `SPEC-api-skeleton.md` (identity).

## 1. Objective

Expose the Gate 0 authorisation model through the API **without adding any new
authorisation logic to the API**. Row-level security already decides what a
caller may see; the HTTP layer only (a) validates input, (b) runs queries inside
`TenantDb.run()`, (c) maps database refusals to the standard error shape and
(d) audits writes. The deliverable is the red-team suite that proves the
isolation properties survive the HTTP layer.

## 2. Endpoints (all bearer-protected, all under `/v1`)

| Method and path | Purpose | Notes |
|---|---|---|
| `GET /org-units` | Org tree the caller can reach (plus ancestors for breadcrumbs) | RLS `org_unit_read` |
| `GET /persons?limit&cursor` | Persons the caller may see | keyset by `id`, `limit` 1..100 (default 50) |
| `GET /persons/:id` | One person | **404 for "not found" and "not allowed" alike** |
| `GET /persons/:id/relationships` | Relationships whose object is that person | 404 if the person is not visible |
| `GET /role-grants` | Own grants plus grants inside the caller's admin reach | RLS `role_grant_read` |
| `POST /role-grants` | Grant a role at a scope | admin reach only; audited `authz.grant.create` |
| `POST /role-grants/:id/revoke` | End a grant now (`valid_to = now()`) | audited `authz.grant.revoke`; grants are never deleted |
| `POST /relationships` | Record guardian_of / teacher_of / … | object person must be in reach; audited `authz.relationship.create` |

`person.date_of_birth` is **not returned** in T5. Classification (T7) decides who
may see restricted fields; until it exists the field is omitted for everyone
(fail closed).

## 3. Rules

1. Every handler reads `RequestContext` through `@Ctx()` and touches data only via `TenantDb.run()`.
2. Request bodies, params and queries are parsed by zod at the controller; failures are `422 VALIDATION_ERROR`.
3. Database refusals map to the standard error body, never to a driver message:
   `42501` (RLS / privilege) → 403 · `23503` (bad reference) → 422 · `23505` → 409 · `23514`, `22P02`, `22007` → 422.
4. Unknown, invisible and cross-tenant ids are indistinguishable (404).
5. Write and audit are in the same transaction: a write without its audit row cannot commit.
6. A row may only reference rows of its **own tenant** (new in migration 0005, see §4).

## 4. Finding that shaped the schema (red-team, written before code)

`role_grant.account_id`, `relationship.*_person_id` and `account.person_id` were
plain foreign keys. Foreign-key checks bypass RLS, so tenant A's admin could insert
a grant (or relationship) in tenant A that **points at tenant B's account or
person**. It does not widen B's reach today (the reach helpers filter on
`tenant_id`), but it is a cross-tenant reference, an existence oracle for B's ids,
and one future query away from a leak. Migration `0005_tenant_scoped_references.sql`
adds `unique (tenant_id, id)` on `person` and `account` and replaces those
references with composite `(tenant_id, …)` foreign keys. Existing rows are
validated by the migration (it fails loudly if any cross-tenant reference exists).

## 5. Threat model (STRIDE, additions to SPEC-api-skeleton §5)

| # | Threat | Control | Test |
|---|---|---|---|
| T5-1 | Campus staff reads another campus | RLS reach on `person`, `org_unit` | campus bursar lists only c1; GET of a c2 person is 404 |
| T5-2 | Group admin cannot see all campuses | RLS reach is a prefix match | group admin lists all four persons, both campuses |
| T5-3 | Guardian reads a child that is not theirs (IDOR) | `related_persons('guardian_of')` | own child 200; classmate and other-campus child 404 |
| T5-4 | Tenant B reads tenant A by id or by list | `tenant_id = app.tenant_id()` | B admin: A's person ids are 404, list holds only B rows |
| T5-5 | Support account with no grant sees data | no reach, no relationship | every read returns empty or 404 |
| T5-6 | Privilege escalation: campus admin grants `group_admin` at the group | `role_grant_insert` check on `admin_reach` | 403, no row written |
| T5-7 | Non-admin (bursar, teacher, guardian) creates a grant | empty `admin_reach` | 403 |
| T5-8 | Grant or relationship pointing across tenants | composite FKs (0005) | 422, no row; same answer for "absent" and "foreign" |
| T5-9 | Tenant or account smuggled in the body | zod `.strict()` rejects unknown keys; tenant comes only from context | 422 |
| T5-10 | Guardian creates a relationship to gain a child | `relationship_insert` requires object in reach | 403 |
| T5-11 | Revoked grant still works | reach helper filters `valid_to` | revoked admin gets 403 on the next request |
| T5-12 | Write without a trace | audit in the same transaction | each write has exactly one audit row; chain verifies |
| T5-13 | Malformed ids / ltree / oversize limit | zod | 422 or 404, never 500 |

## 6. Success criteria

- `apps/api/test/isolation.redteam.test.ts` green, run on a **single-connection pool** (no context bleed).
- `db/test/crosstenant.test.ts` proves 0005 at SQL level.
- Mutation checks: removing the composite FK, the audit call or the strict body parse each fails a named test.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` and `pnpm audit --prod --audit-level high` clean; CI green.

## 7. Out of scope (recorded, not forgotten)

Classification and restricted-field audit (T7) · consent (T8) · person writes/imports
(Gate 1 People & Households) · pagination of grants and org units (small sets) ·
rate limiting (before Gate 1 exit).
