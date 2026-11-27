# CHANGELOG — institution-os platform

This file is the **handoff record**. Anyone (human or agent) continuing the build starts here, then follows `AGENTS.md`.
Format: newest entry first. Each entry says what was built, how (technical approach), how it was verified, and what comes next.

---

## Resume here (always kept current)

| Item | State |
|---|---|
| Handoff | `HANDOFF.md` — continuation prompt, access, built-vs-documented map, next tasks (27 Nov 2026) |
| Current gate | **Gate 0 — Trust Spine** (`spec/SPEC-trust-spine.md`) |
| Done | T1 workspace scaffold · T2 tenancy schema + RLS · T3 audit ledger · **W1 web shell on Spike Admin** (`apps/web`, 6 screens on a mock `PlatformApi`) |
| Next task | **T4 API skeleton** (`tasks/todo.md`): NestJS on Fastify in `apps/api`, `GET /health`, OIDC bearer guard (jose + JWKS), `RequestContext` → `withTenant()`, `resolve_account` at login |
| Then | T5 grants/relationships over HTTP + `apps/api/test/isolation.redteam.test.ts` · HTTP adapter for `PlatformApi` (swap `createMockApi()` in `apps/web/src/App.tsx`) · T6 config versioning · T7 classification · T8 consent · T9 backup/restore drill · then the Gate 1 screens |
| Docs still to write (not blocking) | `spec/SPEC-design-system.md`, `docs/decisions/0008-frontend-spike-admin.md`, `apps/web/README.md`. The authoritative UI record today is `apps/web/SPIKE-PROVENANCE.md` |
| UI rule | Every screen is built on the **Spike Admin UI System**, Spike Admin group only, upstream commit `9d6b5f2`. Read `apps/web/SPIKE-PROVENANCE.md` before touching `apps/web`; never hand-edit vendored files, change `scripts/adapt-spike-core.py` instead |
| Open decisions (owner) | name (v3 §2, codename until cleared) · licence AGPL vs open-core (v3 Q4) · wedge/state (v3 Q2–Q3) |
| Verify the baseline | `cd platform && pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build`. `pnpm test` runs **db 19/19** (needs PostgreSQL 17 superuser at `TEST_ADMIN_URL`, default `postgres://postgres:postgres@localhost:5432/postgres`) then **web 38/38**. Lint: 0 errors, 4 known warnings |
| Run the UI | `cd platform && pnpm dev:web` → http://localhost:5173 (sign-in at `/auth/sign-in`). Screenshots: `cd apps/web && python3 scripts/snap.py --out .cache/snaps` (needs `pip install playwright && playwright install chromium`) |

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

## 0.2.0-web-shell — 2026-11-27 — Web shell on the Spike Admin UI System (W1)

### Method
Same `addyosmani/agent-skills` lifecycle: `incremental-implementation` (vendor → adapt → shared blocks → one module at a time) with `test-driven-development` for the data rules (filters, grant status, chain verification) and `frontend-ui-engineering` for the screens; each step was checked with typecheck, lint, tests and light/dark/RTL screenshots before the next. The UI source of truth is the owner's **Spike Admin UI System** (https://github.com/ssrauf/spike-admin-ui-system, commit `9d6b5f2c7c1ab5e6d0972e9e7199aa3c38473f6d`), **Spike Admin group only**, following its `AGENT_GUIDE.md` §3 and `docs/CONVENTIONS.md`. Full audit trail: `apps/web/SPIKE-PROVENANCE.md`.

### Approach (why it is built this way)
1. **Vendor verbatim, adapt by script.** `scripts/sync-spike-core.sh` copies the Spike core (theme, layouts, shared components, icons, i18n, routes, assets registry, tooling) and nothing else. Commit `1664565` holds the 67 upstream files unmodified, so any diff against upstream is visible. All local changes are 39 exact-match, idempotent edits in `scripts/adapt-spike-core.py` (brand, storage keys, logo, header without cart, sign-out route, menu and header data from `src/config/`, module and image registries listing only `ios-*` modules, `ApiProvider` in `App.tsx`, scoped lint override, trimmed `optimizeDeps`). A future Spike update is: sync → adapt (stops at the first drifted anchor) → test.
2. **Excluded groups:** `src/modules/materialm`, `src/modules/hugeicons-animated`, `src/modules/extras`, `src/components/animated`, `src/lib`, `vendor/`. Spike demo modules are not shipped; their patterns are re-implemented in `src/modules/ios-*` with a `Spike source:` header line in every file. Template raster images are not copied; all art is original SVG behind `<ImageSlot id>`.
3. **One data contract.** `src/data-access/types.ts` defines `PlatformApi`; `createMockApi()` (`api.ts`, `fixtures.ts`) serves a demo tenant (Sunrise Education Trust: 2 institutions, 3 campuses, 10 org nodes, 26 people, 13 role grants, 15 relationships, 14 audit events) with the **same SHA-256 hash chain rule as migration 0003**, computed with WebCrypto. Pages only call `useApi()`/`useResource()`, so T4/T5 swap in an HTTP adapter without touching screens.
4. **Data rules are pure functions with tests** in each module's `data/` folder: org-path scope (`withinScope`, the ltree descendant rule), people/relationship filters, grant status (active / expiring within 120 days / expired / future), reach counts, audit event families and sensitivity.

### Built
| Area | Files | What it does |
|---|---|---|
| Vendored core | `apps/web/src/{theme,layouts,components/shared,components/forms,icons,i18n,routes,assets,context,pages}`, tooling | Spike Admin shell: vertical/horizontal layouts, header (search, language, light/dark, notifications, profile), customizer, RTL via `stylis-plugin-rtl`, offline Solar icon subset |
| Adaptation | `apps/web/scripts/adapt-spike-core.py`, `src/config/navigation.ts`, `src/config/header.ts` | 39 edits; product menu (Overview · Organisation: Structure, People, Relationships · Trust & Security: Roles & Access, Audit Ledger · Coming in Gate 1: Attendance, Classes as disabled roadmap entries) |
| Brand art | `src/icons/custom/IosLogoMark.tsx`, `public/favicon.svg`, `public/images/shell/*.svg`, `public/images/ios-overview/welcome.svg`, `public/images/ios-auth/signin-hero.svg` | original, theme-tinted mark and illustrations; initials avatars |
| Shared blocks | `src/components/ios/{index.tsx,labels.ts,DataTable.tsx,Toolbar.tsx}` | TonePill, InitialsAvatar, PersonCell, IconTile, PathChip, EmptyState, LoadingRows, ErrorState, KpiCard, `Ltr` (bidi isolate), generic TanStack `DataTable` in the Spike TableVisuals pattern (sorting, pagination, row count, RTL chevrons), search and filter toolbar |
| `ios-overview` `/` | `src/modules/ios-overview/` | welcome card, 3 KPI cards, people-by-role donut (ApexCharts from theme palette), people-by-campus bars, Gate 0 trust-spine checklist, recent audit events |
| `ios-org` `/org/structure` | `src/modules/ios-org/` | MUI X tree of the org hierarchy with selection; node detail (path, people in scope, children) and the role grants that reach the node |
| `ios-people` `/people`, `/relationships` | `src/modules/ios-people/` | directory with search, account-kind and scope filters, restricted date of birth shown as "Restricted"; relationship register (guardian/teacher/…), current vs ended, source |
| `ios-access` `/access` | `src/modules/ios-access/` | KPIs (live grants, admin grants, time-boxed, accounts without a grant), vendor-support alert (no standing access), grants table with reach and validity status |
| `ios-audit` `/audit` | `src/modules/ios-audit/` | chain-integrity card with **Verify chain** (re-hashes every event, names the first broken one), event table with family filter, purpose, hash link |
| `ios-auth` `/auth/sign-in` | `src/modules/ios-auth/` | blank-layout sign-in on the Spike AuthShell pattern: institution SSO (OIDC) button and "Find my institution" email-domain discovery; no passwords are ever handled |
| Tests | `apps/web/vitest.config.ts`, `src/test/{setup.ts,render.tsx,jest-dom.d.ts,pages.test.tsx}`, `src/data-access/api.test.ts`, `src/modules/ios-people/data/filters.test.ts`, `src/modules/ios-access/data/access.test.ts`, `src/config/navigation.test.ts`, `src/config/conformance.test.ts` | 38 web tests: chain tamper detection (7), scope/filters (8), grant status (4), menu ↔ routes, no demo routes, discovery (8), pages rendered in the real theme (4: search filters to "3 Rows", RTL date isolation, intact chain, tampered chain at event #10), **Spike conformance (7)**: every ImageSlot id registered, own images are existing SVGs, no raster refs, every Solar name bundled, icons only via `@/icons`, no colour literals, header comment in every file |
| Tooling | `apps/web/scripts/snap.py`, `apps/web/docs/screenshots/*.png` | Playwright screenshots of every route in light, dark and RTL, failing on console errors; 12 curated screenshots committed |
| Workspace | `platform/package.json`, `pnpm-lock.yaml`, `.github/workflows/platform-ci.yml`, `.gitignore` | `pnpm test` = db + web; `pnpm lint`, `pnpm build`, `pnpm dev:web`; CI now also runs lint and build |

### Verified
`pnpm typecheck` clean (all packages) · `pnpm lint` **0 errors** (4 warnings: 3 in two vendored Spike files, 1 expected TanStack `incompatible-library`) · `pnpm test` → db **19/19** + web **38/38** · `pnpm build` OK · `scripts/snap.py`: 8 routes × light/dark/RTL = 24 screenshots, **0 console errors**, visually reviewed.

### Lessons / gotchas (keep)
- **stylis must be pinned to 4.2.0.** `stylis-plugin-rtl` otherwise pulls stylis 4.4 while `@emotion/cache` bundles 4.2; the mix crashed RTL pages containing inputs with placeholders. Recorded as upstream debt #2 in `SPIKE-PROVENANCE.md`.
- Spike @9d6b5f2 fails `react-hooks/refs` and `react-hooks/set-state-in-effect` (plugin 7.1.1) in `HorizontalNav.tsx` and `NavItems.tsx`; the files stay verbatim and the rules are downgraded to warnings for those two files only.
- Latin dates in RTL reorder ("20 Nov 2026" shows as "Nov 2026 20"); wrap locale-fixed tokens in `<Ltr>` (`<bdi dir="ltr">`).
- The web workspace uses Vitest 4 while the root uses Vitest 3: register jest-dom with `expect.extend(matchers)` from `@testing-library/jest-dom/matchers`, not the `/vitest` entry (it binds to the root's Vitest).
- Under jsdom `import.meta.url` is not a `file:` URL; tests that read files resolve paths from `process.cwd()` (apps/web).
- An adapt script must be idempotent for insertions, removals and rewrites separately, or re-runs duplicate inserted lines.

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
