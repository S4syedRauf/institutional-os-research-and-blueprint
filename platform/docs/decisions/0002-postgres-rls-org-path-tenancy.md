# ADR-0002: Shared-schema tenancy with PostgreSQL RLS and an ltree org path

## Status
Accepted

## Date
2026-11-27

## Context
Every major breach in the research (PowerSchool 2024, Blackbaud, Illuminate) was an access-plane failure. v3 §6.1 makes tenant isolation with CI negative tests release zero. Institutions are hierarchical: group > institution > campus > unit.

## Decision
One database, shared schema. Every tenant table has `tenant_id` and (where meaningful) an `ltree` org path. RLS is ENABLED and FORCED on every such table. The API connects as `ios_app` (NOBYPASSRLS, owns nothing). Tables are owned by `ios_owner`. Request context (`app.tenant_id`, `app.account_id`) is set with `set_config(..., true)` inside a transaction by `withTenant()`, so it cannot leak across pooled connections. The caller's **reach** (set of org paths) is computed in the database from `role_grant` by SECURITY DEFINER helpers owned by `ios_definer` (BYPASSRLS), so a request cannot widen its own scope. A test asserts that every table with a `tenant_id` column has RLS enabled and forced.

## Alternatives Considered
Database per tenant: strongest isolation but heavy operations at 10,000 schools and hard cross-campus group reporting; kept as an option for large contracts. Schema per tenant: migration fan-out problems. Application-only filtering: one missed WHERE clause is a breach; rejected.

## Consequences
Migrations need a superuser or CREATEROLE+BYPASSRLS role (managed Postgres such as RDS supports this via rds_superuser). RLS helper functions must stay small and STABLE; policies call them through `(select ...)` so they are evaluated once per statement.

## Amendment — 2026-11-27 (T5): references must be tenant-scoped
Foreign-key checks run without row-level security, so a plain `references person(id)` allowed a row of tenant A to point at tenant B's person or account. Found by the T5 red team; migration `0005` replaces every reference between tenant-owned tables with a composite `(tenant_id, id)` key (`role_grant`, `relationship`, `account.person_id`). **Rule for every future table:** a foreign key to another tenant-owned table includes `tenant_id`. Test: `db/test/crosstenant.test.ts`.
