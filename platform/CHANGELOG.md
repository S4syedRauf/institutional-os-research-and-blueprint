# CHANGELOG — institution-os platform

This file is the **handoff record**. Anyone (human or agent) continuing the build starts here, then follows `AGENTS.md`.
Format: newest entry first. Each entry says what was built, how (technical approach), how it was verified, and what comes next.

---

## Resume here (always kept current)

| Item | State |
|---|---|
| Current gate | **Gate 0 — Trust Spine** (`spec/SPEC-trust-spine.md`) |
| Done | T1 workspace scaffold · T2 tenancy schema + RLS · T3 audit ledger |
| Next task | **T4 API skeleton** (`tasks/todo.md`): NestJS on Fastify, `GET /health`, OIDC bearer guard (jose + JWKS), `RequestContext` → `withTenant()` |
| Then | T5 grants/relationships over HTTP + `apps/api/test/isolation.redteam.test.ts` · T6 config versioning · T7 classification · T8 consent · T9 backup/restore drill |
| Blocked | **UI** (`design-system`, `web-app`): the Spike Admin UI System repo `github.com/ssrauf/spike-admin-ui-system` is private and the Manus GitHub-app token used by the build agent cannot read repositories owned by `ssrauf` (collaborator access alone is not enough for an app token). Needs a ZIP upload, temporary public visibility, the app installed on `ssrauf`, or a mirror under `S4syedRauf`. Only the **Spike Admin** group of that repository may be used. |
| Open decisions (owner) | name (v3 §2, codename until cleared) · licence AGPL vs open-core (v3 Q4) · wedge/state (v3 Q2–Q3) |
| Verify the baseline | `cd platform && pnpm install && pnpm typecheck && pnpm test` (needs PostgreSQL 17 superuser at `TEST_ADMIN_URL`, default `postgres://postgres:postgres@localhost:5432/postgres`) — expected **19/19 passing** |

### Local environment recipe (Ubuntu 24.04, no Docker)
```bash
# PostgreSQL 17 from PGDG
sudo install -d /usr/share/postgresql-common/pgdg
sudo curl -s -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc https://www.postgresql.org/media/keys/ACCC4CF8.asc
. /etc/os-release
echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt ${VERSION_CODENAME}-pgdg main" | sudo tee /etc/apt/sources.list.d/pgdg.list
sudo apt-get update && sudo apt-get install -y postgresql-17
sudo pg_ctlcluster 17 main start
sudo -u postgres psql -c "alter user postgres password 'postgres'"
# workspace
cd platform && pnpm install && pnpm test
```

---

## 0.1.0-gate0.1 — 2026-11-27 — Trust Spine foundation (T1–T3)

### Method
Followed `addyosmani/agent-skills` (https://github.com/addyosmani/agent-skills): `using-agent-skills` → `spec-driven-development` (Phase 0 capability map, then the Gate 0 spec) → `planning-and-task-breakdown` (`tasks/plan.md`, `tasks/todo.md`) → `incremental-implementation` + `test-driven-development` (tests written with each slice and run against a real PostgreSQL 17) → `documentation-and-adrs` (ADR-0001…0007) → `constraint-driven-development` (`CONSTRAINTS.md`) → `git-workflow-and-versioning`.
Deviation recorded: the spec skill asks to stop for human approval after the spec; the owner's instruction "start building … follow the blueprint" (27 Nov 2026) is taken as approval of the blueprint-derived spec.

### Built
| Area | Files | What it does |
|---|---|---|
| DEFINE/PLAN artefacts | `spec/capability-map.md`, `spec/SPEC-trust-spine.md`, `tasks/plan.md`, `tasks/todo.md` | 21 module ids with dependency direction and build order (Gate 0 → Gate 1); Gate 0 spec with objective, commands, structure, code style, tests, boundaries, 9 testable success criteria |
| Decisions | `docs/decisions/ADR-0001…0007` | monorepo + codename; RLS org-path tenancy; NestJS + plain SQL; OIDC identity; OpenFGA-compatible ReBAC in Postgres; hash-chained audit; effective-dated config |
| Rules | `AGENTS.md`, `CONSTRAINTS.md`, `authz/model.fga` | agent reading order and hard rules; quality floor and numeric gates; authorisation contract in OpenFGA DSL |
| Workspace (T1) | `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `vitest.config.ts`, `.github/workflows/platform-ci.yml` (repo root) | pnpm 11 workspace, TS strict, Vitest + SWC, install-script allowlist (`@swc/core`, `esbuild` only), CI with a `postgres:17` service running typecheck, tests and `pnpm audit` |
| Migrations runner | `packages/db/src/migrate.ts`, `migrate-cli.ts` | numbered `.sql` files, one transaction each, `schema_migrations` ledger; sets `ios_app` password from `APP_DB_PASSWORD` (never stored in SQL) |
| Tenant access helper | `packages/db/src/tenant.ts` | `withTenant(pool, {tenantId, accountId}, fn)`: validates UUIDs, opens a transaction, `set_config(...,true)` (= SET LOCAL), runs `fn`, commits; context cannot leak across pooled connections |
| Roles (T2) | `db/migrations/0001_roles_extensions.sql` | `ios_owner` (owns tables, still filtered by FORCE RLS), `ios_definer` (BYPASSRLS, owns only reach helpers), `ios_app` (LOGIN, NOBYPASSRLS, owns nothing); `ltree`, `pgcrypto`, `btree_gist` |
| Tenancy + identity + authz (T2) | `db/migrations/0002_tenancy_identity_authz.sql` | `tenant`, `org_unit` (ltree path group>institution>campus>unit), `tenant_idp` (trusted OIDC issuers), `person` (minimal), `account` (iss+sub), `role_grant` (role @ scope_path, validity window), `relationship` (guardian_of/teacher_of/warden_of/mentor_of/designated_lead_for). Reach computed **in the database** by `app.reach()`, `app.admin_reach()`, `app.related_persons()`; `app.resolve_account(iss, sub)` is the single login-time cross-tenant lookup. Policies on every table; no upward privilege escalation |
| Audit ledger (T3) | `db/migrations/0003_audit.sql` | `audit_event` per-tenant seq + SHA-256 chain via SECURITY DEFINER trigger with per-tenant advisory lock; tenant/actor/time forced from context; UPDATE/DELETE/TRUNCATE blocked in three layers; `app.verify_audit_chain(tenant)` (own tenant only, unless superuser); `app.audit(...)` helper |
| Tests | `db/test/global-setup.ts`, `env.ts`, `seed.ts`, `rls.test.ts`, `audit.test.ts` | fresh DB per run, migrations from zero; two tenants with identical org labels; 19 integration tests |

### Verified
`pnpm typecheck` clean; `pnpm test` → **2 files, 19/19 passing** on PostgreSQL 17.7:
RLS enabled+forced on every `tenant_id` table (guard test) · app role is not superuser/BYPASSRLS and owns 0 tables · no context ⇒ 0 rows · tenant B sees 0 rows of A with identical labels · forged tenant context ⇒ 0 rows · group admin sees all campuses · campus bursar sees own campus only · guardian sees own child + self only · support account with no grant sees nothing · cross-campus insert rejected · upward grant escalation rejected · no context leak across a pooled connection · malformed context rejected · audit actor/tenant/seq unspoofable · audit UPDATE/DELETE/TRUNCATE blocked (app, owner, superuser) · tenant B cannot read A's ledger · app cannot verify another tenant's chain · superuser tampering detected at the exact sequence number.

### Lessons / gotchas (keep)
- `x = any((select f()))` is parsed as a sub-query comparison → `uuid = uuid[]` error. Use `any((select f())::uuid[])`.
- Under FORCE RLS with no UPDATE policy, an owner's UPDATE silently matches 0 rows *before* row triggers fire; the trigger only protects sessions that can see rows (superuser). Both layers are tested.
- pnpm 11 writes a placeholder `allowBuilds` block into `pnpm-workspace.yaml` on first install; keep exactly one `allowBuilds` key.
- `lsb_release` is absent in the sandbox; use `/etc/os-release` `VERSION_CODENAME` for the PGDG apt line.
