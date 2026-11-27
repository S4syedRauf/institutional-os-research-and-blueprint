# ADR-0001: Monorepo, TypeScript, codename institution-os

## Status
Accepted

## Date
2026-11-27

## Context
The blueprint (v2 §10, v3 §6.5) calls for one modular monolith plus web and mobile clients that share types. The product name is not cleared (v3 §2), so nothing may wait on branding.

## Decision
One pnpm workspace under `platform/` in the research repository: `packages/*` (shared libraries), `apps/*` (api, web, later mobile), `db/` (SQL migrations and SQL-level tests). TypeScript strict everywhere. The codename `institution-os` is used for packages (`@ios/*`), database roles (`ios_*`) and docs. Licence AGPL-3.0-only for the server (v2 §13), revisitable before first external release (v3 open question 4).

## Alternatives Considered
Separate repositories per service: more overhead for a one-team modular monolith; rejected. Nx/Turborepo: unnecessary until build times hurt; pnpm workspaces are enough.

## Consequences
Renaming the product later should touch docs and one brand config file; today it is also in `apps/web/src/config/theme.config.ts` and `apps/web/index.html` (`packages/config/brand.ts` was planned and does not exist). Moving `platform/` into its own repository later is a `git filter-repo` away.
