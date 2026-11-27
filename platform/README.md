# platform/ — institution-os (codename)

The open-source institutional operating system described in `11-blueprint-v3/` (with `10-deep-blueprint/` as the feature reference). Codename until the naming gate clears.

| Start here | Purpose |
|---|---|
| `CHANGELOG.md` | What has been built, how, how it was verified, and **where to resume** |
| `AGENTS.md` | Rules and reading order for engineers and AI agents |
| `CONSTRAINTS.md` | The quality bar (types, tests, tenant isolation, dependencies) |
| `spec/` | Capability map and module specs |
| `tasks/` | Implementation plan and task list |
| `docs/decisions/` | Architecture Decision Records |
| `db/migrations/` | PostgreSQL 17 schema with row-level security |
| `packages/db/` | Migration runner and `withTenant()` |

Quick start: install PostgreSQL 17, then `pnpm install && pnpm test` (see the recipe in `CHANGELOG.md`).
Licence: AGPL-3.0-only (provisional, see ADR-0001).
