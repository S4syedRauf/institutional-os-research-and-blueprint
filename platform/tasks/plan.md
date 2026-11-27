# Implementation Plan: Trust Spine (Gate 0)

Source spec: `spec/SPEC-trust-spine.md`
Task list target: `tasks/todo.md`

## Overview

Build the trust substrate as thin vertical slices: each slice adds a migration, the API path that uses it, and the negative tests that prove its guarantee. Tenancy and RLS come first because every other table depends on them and they cannot be retrofitted (v3 §6.1).

## Architecture Decisions

- ADR-0001 pnpm + TypeScript monorepo under `platform/`, codename `institution-os`.
- ADR-0002 Shared schema + PostgreSQL RLS keyed on `tenant_id` and an `ltree` org path, request context via `SET LOCAL` in a transaction; API connects as a NOBYPASSRLS role that owns nothing.
- ADR-0003 NestJS modular monolith on Fastify; plain SQL migrations.
- ADR-0004 Identity = OIDC bearer tokens verified against the IdP's JWKS (Keycloak/ZITADEL); tests use a local JWKS.
- ADR-0005 Relationship authorisation: OpenFGA-compatible model (`authz/model.fga`) with tuples stored in PostgreSQL behind an `Authorizer` interface; the same relations are read by RLS.
- ADR-0006 Audit ledger: append-only table, per-tenant SHA-256 hash chain computed in the database, UPDATE/DELETE blocked by trigger.
- ADR-0007 Configuration versioning: effective-dated rows with a `btree_gist` exclusion constraint against overlap.

## Task List

### Phase 1: Foundation
- [x] T1 Workspace scaffold, tooling, CI skeleton
- [x] T2 Migration runner + roles + tenancy schema + RLS + negative SQL tests
### Checkpoint A: isolation proven at SQL level
### Phase 2: Spine services
- [x] T3 Audit ledger with hash chain + immutability tests
- [x] T4 API skeleton: health, OIDC auth guard, request context, withTenant
- [x] T5 Role grants on org paths + relationship tuples + guardian-of person access over HTTP
### Checkpoint B: red-team test over HTTP green
- [ ] T6 Configuration versioning (effective dates)
- [ ] T7 Data classification at the API boundary + audited restricted reads
- [ ] T8 Consent records with withdrawal
- [ ] T9 Backup/restore drill script
### Checkpoint C: all Gate 0 success criteria green, CHANGELOG updated, pushed

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Pooled connection leaks tenant context | High | `SET LOCAL` only, inside a transaction; test that a second request with another tenant on the same pool sees nothing |
| App role accidentally owns tables (owners bypass RLS) | High | Tables owned by `ios_owner`; app role `ios_app` granted DML only; `FORCE ROW LEVEL SECURITY` on all tables; test asserts `relforcerowsecurity` for every tenant table |
| Hash chain races under concurrent inserts | Medium | Per-tenant advisory transaction lock in the insert trigger |
| No Docker for Keycloak/OpenFGA | Medium | Standards-based interfaces (OIDC, FGA DSL); compose file for local use |
| Spike UI repo inaccessible | Resolved | Access granted 27 Nov 2026; core vendored at 9d6b5f2 (UI1, CHANGELOG 0.2.0-web-shell) |

## Open Questions

See spec.
