# Institution OS — Technical Architecture & Verified Development Guide
### Extracted from the working codebase. Serve with `26-MASTER-BUILD-PROMPT.md`.

Every version, pattern, and path below was read from the repository, not chosen. The purpose of this document is to make **invention impossible** — the agent extends what exists instead of reaching for a familiar alternative.

---

# §1 — The stack, pinned

**Runtime:** Node **≥22**, pnpm **11.25.0** (`packageManager` field enforces it).

| Layer | Technology | Verified version | Notes |
|---|---|---|---|
| API framework | **NestJS** on **Fastify** | `@nestjs/core` ^12.6.2, `fastify` ^5.12.8 | `@nestjs/platform-fastify`. **Not Express.** |
| Language | TypeScript | ^5.7.2 root, ^5.9.3 web | `tsc -p tsconfig.build.json` for API; `tsc -b` + vite for web |
| Database | **PostgreSQL 17** | service container `postgres:17` | RLS is the tenancy mechanism |
| DB access | **`pg` ^8.13.1 — raw parameterised SQL** | — | **There is no ORM. Do not add one.** |
| Migrations | Hand-rolled runner in `packages/db` | sha256 checksums | `loadMigrationFiles`, `migrateDetailed` |
| Validation | **zod ^4.6.7** | — | DTOs are zod schemas; no `class-validator` |
| Auth | **jose ^6.2.18** | — | Remote JWKS, `iss`/`aud`/`exp` validated |
| Identity UI | **oidc-client-ts 3.5.0** | exact pin | Authorization Code + PKCE |
| Frontend | **React ^19.3.1** + **Vite ^8.3.8** | — | SPA, static build |
| UI kit | **MUI ^7.3.11** + Emotion ^11.14 | — | Theme tokens in `@mui/system` |
| Tables | `@tanstack/react-table` ^8.21.3 | — | Wrapped in `components/ios/DataTable.tsx` |
| Routing | `react-router` ^7.18.7 | — | Module route files |
| Charts | `apexcharts` ^8.9.1 | — | |
| i18n | `i18next` ^27.2.7 | — | `src/i18n/locales` |
| Unit tests | **vitest** — root ^3.2.4, web ^4.0.0 | different majors, both working | Root runs db+api; web runs its own config |
| E2E | Playwright (CI only) | `ops/e2e/*.spec.ts` | Chromium in `compose-e2e` |
| Containers | **node:22-bookworm-slim** → targets `api` + `web` | `nginxinc/nginx-unprivileged:1.27-alpine` | API runs `USER node`, port 3000; web port 8080 |

**Do not introduce:** an ORM (Prisma, Drizzle, TypeORM, Knex), Express, class-validator, a second UI kit (Chakra, Tailwind, shadcn), a state library (Redux, Zustand — React context is used), a second test runner, Python for tooling, or a different auth library. Each would fork the type system, duplicate the DB plumbing, or break the CI task graph.

---

# §2 — The layer map, with real paths

```
apps/api/src/<module>/          L6/L5/L4 — HTTP → service → repo
  <module>.controller.ts          @Controller('v1'), zod DTOs, @RequirePermission
  <module>.service.ts             invariants, consent gate, transaction boundary
  <module>.repo.ts                parameterised SQL only
  <module>.dto.ts                 zod schemas, single source of types

packages/db/src/                L3 — schema tooling
  migrate.ts                      loadMigrationFiles, migrate, migrateDetailed, sha256
  privilege.ts                    assertLeastPrivilege(pool) — startup guard
  tenant.ts                       withTenant / withoutTenant  ← use these
  index.ts

platform/db/migrations/         L3 — NNNN_snake_name.sql, next free = 0014
platform/db/test/               negative tests: *-isolation, *-audit

apps/api/src/identity/          L2 — auth.guard, identity.service, jwks, public.decorator
apps/api/src/authz/             L2 — permissions, role grants, relationships
apps/api/src/audit/             L1 — audit events, chain verification

apps/web/src/
  data-access/                  PlatformApi, http.ts (live), api.ts (demo), select.ts, types.ts
  modules/ios-<name>/           <name>/pages/*.tsx, data/, routes.tsx
  components/ios/               DataTable, Toolbar, labels — REUSE these
  layouts/full/                 shell, sidebar, header
  i18n/locales/                 en, and others

platform/scripts/               deterministic tooling (14 files) — extend, don't duplicate
platform/ops/keycloak/          realm-export.json
platform/ops/nginx/             SPA config + CSP
platform/Dockerfile             multi-stage, targets `api` and `web`
platform/compose.yaml           full stack for compose-e2e
.github/workflows/platform-ci.yml   test + compose-e2e; restore-drill.yml weekly
```

---

# §3 — The module recipe (backend)

Copy this shape exactly. An example module (`people`) already does.

**3.1 Migration** — `platform/db/migrations/0014_<name>.sql`. Header comment stating what, why, and the rollback. Then:

```sql
create table <name> (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenant(id),
  -- ... columns. Every personal-data column gets a field_classification row
  --     IN THIS SAME MIGRATION.
  created_at timestamptz not null default now()
);

alter table <name> enable row level security;
alter table <name> force row level security;   -- NOT optional

create policy <name>_tenant_isolation on <name>
  using (tenant_id = current_setting('app.tenant_id')::uuid)
  with check (tenant_id = current_setting('app.tenant_id')::uuid);
```

Then classify, in the same file:

```sql
insert into field_classification (tenant_id, table_name, column_name, class) values ...
```

Without `force`, the table owner (`ios_owner`) bypasses the policy — the exact vulnerability class already identified in this project.

**3.2 Repo** — `apps/api/src/<module>/<module>.repo.ts`. Parameterised SQL only, `$1` style. Tenant comes from context, never from a body, query, or header.

**3.3 Service** — transaction through `withTenant` from `@ios/db` (or `withTenantTx` once P1 adds it), which sets `app.tenant_id` transaction-locally. Invariants live here, including the consent gate. Audit rows are written by the **database trigger**, never by application code.

**3.4 Controller** — `@Controller('v1')`, zod-validated DTOs, one `@RequirePermission` decorator per route. Pagination copies the existing pattern in `people.controller.ts`:

```ts
limit: z.coerce.number().int().min(1).max(100).default(50),
cursor: Uuid.optional(),
// query: where ($1::uuid is null or id > $1::uuid) order by id limit $2
// params: [q.cursor ?? null, q.limit + 1]   ← limit+1 to detect a next page
// nextCursor: rows.length > q.limit ? page.at(-1).id : null
```

The `.max(100)` is the clamp. Never remove it; a client asking for 100000 must be clamped, not obeyed.

**3.5 DTO** — zod schemas in `<module>.dto.ts`; infer TS types from them. No duplicate type declarations.

**3.6 Tests** — two files minimum, in `platform/db/test/`:
- `<module>-isolation.test.ts` — tenant A reads zero rows of B; cross-tenant insert **raises**.
- `<module>-audit.test.ts` — each mutation emits exactly one chained event; a tampering update fails verification.

---

# §4 — The frontend recipe

**4.1 Data access, not fetch calls in components.** Every backend module extends the `PlatformApi` interface in `apps/web/src/data-access/platform-api.ts`, implemented twice:

| Adapter | File | When |
|---|---|---|
| Demo | `api.ts` → `createMockApi()` | `VITE_API_URL` unset |
| Live | `http.ts` → `createHttpApi()` | `VITE_API_URL` set |

`select.ts` chooses between them and rejects a non-absolute URL. If you add an endpoint, you add it to **both** adapters and to `contract.test.ts` — that test is what keeps demo and live from diverging.

**4.2 Pages** — `apps/web/src/modules/ios-<name>/pages/<Name>Page.tsx`, plus `routes.tsx` declaring the route. Register the route in `routes/moduleRoutes.ts`. Navigation is data-driven in `config/navigation`.

**4.3 Components** — use `components/ios/DataTable.tsx` and `Toolbar.tsx`. Do not import `@tanstack/react-table` directly in a page. Do not add a second table library.

**4.4 Styling** — MUI `sx` with theme tokens (`th.tokens.*`). The design system is "Spike Admin UI System"; a new screen that does not look like the existing six is a defect.

**4.5 Auth** — `oidc-client-ts` with PKCE. Tokens live in memory only: **never** `localStorage`, **never** `sessionStorage`. Seven Playwright assertions in `ops/e2e/browser-signin.spec.ts` enforce this, including two negative controls. Any new auth path must keep all seven green.

---

# §5 — Configuration

Environment variables the API reads today (`apps/api/src/config.ts`):

`DATABASE_URL` · `DB_POOL_MAX` · `DB_CONNECT_TIMEOUT_MS` · `CORS_ORIGINS` · `HOST` · `PORT` · `MIGRATIONS_DIR` · `OIDC_ALLOW_INSECURE_HTTP` · `NOBYPASSRLS`

Frontend: `VITE_API_URL` only.

**Rules.** Secrets come from the environment, never an argument. `platform/.env.example` is the committed shape; `platform/.env` is gitignored and never printed. New config is a new variable added to the example file **and** to `config.ts` with a default that fails closed.

---

# §6 — Testing strategy

| Type | Runner | Location | Proves |
|---|---|---|---|
| Unit / integration | vitest (root) | `db/test`, `apps/api/test` | RLS, audit chain, migration safety, pool resilience |
| Component | vitest (web) | `apps/web/src/**/*.test.tsx` | pages render, guards, filters |
| Contract | vitest (web) | `data-access/contract.test.ts` | demo and live adapters agree |
| E2E browser | Playwright | `ops/e2e/*.spec.ts` | real Chromium against real Keycloak |
| Trust | `scripts/trust-report.ts` | generated | every claim traceable to a passing test |

**Two vitest majors coexist** (root ^3, web ^4). That is intentional and working — do not "fix" it by upgrading one.

**Baseline that must never regress: 281 root tests / 27 files, 78 web / 12 files.** Typecheck exit 0. Root lint with `--max-warnings 0` exit 0. Four web lint warnings are known and tolerated because the web lint script does not use that flag.

---

# §7 — CI and deployment

`platform-ci.yml` triggers on `pull_request` and on `push` to `main` only, with SHA-keyed concurrency. Two jobs:

- **`test`** — services: `postgres:17`. Typecheck, lint, PG17 client, tests, trust checklist, trust-diff equality gate, build, `pnpm audit --prod --audit-level high`.
- **`compose-e2e`** — docker compose config, image build, image size, non-root check, cold start with readiness, migration idempotency, CSP header, real Keycloak sign-in, **7 Chromium assertions + 2 negative controls**, browser-evidence stamping, live trust report, DB-down 503 + recovery, edited-history 503, teardown.

`restore-drill.yml` runs weekly on synthetic data. It never touches a production dump — artifacts in a public repo's CI are not a secure store.

Image targets: `docker build --target api` (compiled, `USER node`, port 3000, `CMD node dist/main.js` — **not** `tsx`) and `--target web` (static, unprivileged nginx, port 8080).

---

# §8 — The anti-invention table

When you need something, use what exists. This table is the fastest way to avoid a wrong turn.

| You need | Use | Not |
|---|---|---|
| Query the database | `pg` with `$1` placeholders | Prisma, Drizzle, Knex, query builder |
| Transaction with tenant | `withTenant` / `withTenantTx` | a new helper, or `pool.query` |
| Validate a request | `zod` schema | class-validator, joi, manual checks |
| Verify a JWT | `jose` + `RemoteJwksProvider` | jsonwebtoken, passport |
| Login in the SPA | `oidc-client-ts` + PKCE | a hand-rolled flow, MSAL, Auth0 SDK |
| Table in the UI | `components/ios/DataTable.tsx` | a new grid, AG Grid, MUI DataGrid |
| Layout / nav | `layouts/full`, `config/navigation` | a new shell |
| Styles | MUI `sx` + `th.tokens` | Tailwind, CSS modules, styled-components |
| Chart | `apexcharts` via `react-apexcharts` | chart.js, recharts |
| Test | vitest / Playwright | jest, mocha, cypress |
| Tooling script | `platform/scripts/*.ts` via `pnpm` | a new Python script |
| Migration | `platform/db/migrations/00NN_*.sql` | an ORM migration, a schema push |
| Decimal money | `numeric(14,2)` + integer minor units | `number`, float, `parseFloat` |

---

# §9 — What must be researched, never assumed

These change over time and an invented value ships as a defect. Verify live, cite the URL and date, and mark anything uncited `UNVERIFIED`.

- Current **Keycloak** release and realm-export schema compatibility.
- **UDISE+** data-capture fields and the current reporting year's format.
- **DPDP Rules** commencement status and any notified retention periods.
- The payment gateway's **current API version** and webhook signature scheme.
- India **DLT** template registration requirements for SMS.
- Any dependency whose version is not already pinned above.

Everything else in this document is already decided. Do not research the architecture; implement it.

---

# §10 — The five rules that prevent most defects

1. **`FORCE ROW LEVEL SECURITY` on every table.** Without it the owner bypasses its own policy.
2. **`set_config('app.tenant_id', $1, true)`** — the third argument is transaction-local and not optional. Without it, one request reads another tenant's rows.
3. **Raw parameterised SQL only.** Every identifier that is not a value gets an allowlist, never interpolation.
4. **Audit is a trigger, not a call.** Application code never inserts audit rows; a mutation that forgets to log cannot exist.
5. **Money is never a float.** `numeric(14,2)` in the database, integer minor units in code.
