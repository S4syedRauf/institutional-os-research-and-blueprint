# Task list — Trust Spine (Gate 0)

Plan: `tasks/plan.md` · Spec: `spec/SPEC-trust-spine.md` · Status legend: [ ] open, [x] done (commit hash in CHANGELOG)

## T1 Workspace scaffold
- Acceptance: `pnpm install`, `pnpm -r typecheck` and `pnpm test` succeed on an empty suite; CI workflow exists.
- Verify: commands exit 0.
- Files: package.json, pnpm-workspace.yaml, tsconfig.base.json, vitest config, .github/workflows/platform-ci.yml

## T2 Tenancy schema + RLS
- Acceptance: tables `tenant`, `org_unit` (ltree path), `person` (minimal) with RLS forced; app role cannot see rows without context, sees only own tenant with context, and only its subtree when scoped.
- Verify: `db/test/rls.test.ts` passes.
- Files: db/migrations/0001_roles_extensions.sql, 0002_tenancy.sql, packages/db/src/*, db/test/rls.test.ts

## T3 Audit ledger
- Acceptance: append-only; hash chain per tenant; tamper detected by `verify_audit_chain`; RLS applies.
- Verify: `db/test/audit.test.ts`.
- Files: db/migrations/0003_audit.sql, db/test/audit.test.ts

## T4 API skeleton
- Acceptance: `GET /health` 200; protected routes 401 without a valid OIDC token; context derived only from verified claims.
- Verify: `apps/api/test/auth.test.ts`.
- Files: apps/api/src/main.ts, app.module.ts, identity/*, apps/api/test/*

## T5 Grants + relationships + person access
- Acceptance: campus grant reads own campus only; group grant reads all; guardian reads own child only (404 otherwise); red-team suite green.
- Verify: `apps/api/test/isolation.redteam.test.ts`.
- Files: db/migrations/0004_authz.sql, apps/api/src/authz/*, people/*

## T6 Config versioning
- Acceptance: overlap rejected; as-of resolution correct; inherited by org path; change audited.
- Verify: `db/test/config.test.ts`, `apps/api/test/config.test.ts`.

## T7 Classification
- Acceptance: restricted fields omitted without grant; restricted read audited.
- Verify: `apps/api/test/classification.test.ts`.

## T8 Consent
- Acceptance: grant/withdraw; `has_consent` false after withdrawal; audited.
- Verify: `apps/api/test/consent.test.ts`.

## T9 Backup/restore drill
- Acceptance: script restores into scratch DB, counts match, audit chain valid.
- Verify: `bash ops/backup-restore-drill.sh` exits 0.
