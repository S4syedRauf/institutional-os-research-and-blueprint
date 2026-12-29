# platform/ — institution-os (codename)

The open-source institutional operating system described in `11-blueprint-v3/` (with `10-deep-blueprint/` as the feature reference). Codename until the naming gate clears.

| Start here | Purpose |
|---|---|
| `HANDOFF.md` | **Start here if you are a new agent or engineer:** the continuation prompt, access, what is built and where, next tasks |
| `CHANGELOG.md` | What has been built, how, how it was verified, and **where to resume** |
| `AGENTS.md` | Rules and reading order for engineers and AI agents |
| `CONSTRAINTS.md` | The quality bar (types, tests, tenant isolation, dependencies) |
| `spec/` | Capability map and module specs |
| `tasks/` | Implementation plan and task list |
| `docs/decisions/` | Architecture Decision Records |
| `db/migrations/` | PostgreSQL 17 schema with row-level security |
| `packages/db/` | Migration runner and `withTenant()` |
| `apps/api/` | HTTP API (NestJS on Fastify): health, OIDC bearer guard, `GET /v1/me`, people / org units / relationships / role grants (T5); see `apps/api/README.md` |
| `apps/web/` | Web console on the Spike Admin UI System (read `apps/web/SPIKE-PROVENANCE.md`); screenshots in `apps/web/docs/screenshots/` |

Quick start: install PostgreSQL 17, then `pnpm install && pnpm test` (see the recipe in `CHANGELOG.md`). Web console: `pnpm dev:web` → http://localhost:5173.
Licence: AGPL-3.0-only — see [`../LICENSE`](../LICENSE) (decision recorded in ADR-0001).
