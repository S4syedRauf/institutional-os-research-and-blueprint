# ADR-0003: NestJS modular monolith on Fastify, plain SQL migrations

## Status
Accepted

## Date
2026-11-27

## Context
v2 §10 names a NestJS modular monolith. The trust layer must be reviewable SQL, not ORM-generated.

## Decision
NestJS 11 with the Fastify adapter. One Nest module per capability-map module id. Data access through `pg` and `withTenant()`; migrations are numbered `.sql` files applied by `@ios/db` migrate. zod validates at controllers only.

## Alternatives Considered
Express adapter: slower, no benefit. Prisma/TypeORM: hide RLS-relevant SQL and session handling; may be reconsidered for read models later.

## Consequences
More hand-written SQL; mitigated by integration tests against real PostgreSQL.
