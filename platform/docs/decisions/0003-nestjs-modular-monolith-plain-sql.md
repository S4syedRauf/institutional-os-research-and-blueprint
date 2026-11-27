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

## Amendment 2026-11-27 (T4)
- **NestJS 12, not 11.** v12 is current (12.6.2 pinned; 12.6.3 was inside pnpm's one-day release-age gate and was not allowed in). Its packages are ESM-only and need Node 20.19+/22.12+, which matches this `"type": "module"` workspace. Source: https://docs.nestjs.com/migration-guide
- **Fastify adapter kept.** Nest's performance page now recommends `NodeAdapter` (about 5% faster than Fastify in their benchmark, https://docs.nestjs.com/techniques/performance). That gap is small next to database time on every route here, and this ADR chose Fastify for its plugin ecosystem and `inject()` testing, so the decision stands. Revisit if a benchmark of our own shows a difference.
- **Run with `tsx`, explicit `@Inject`.** `@ios/db` is consumed as TypeScript source, so the API runs with `node --import tsx` and every constructor parameter uses an explicit `@Inject()` (esbuild does not emit decorator metadata). Tests run through SWC. A compiled `dist/` build is deferred to the deployment task.

