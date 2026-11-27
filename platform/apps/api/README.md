# @ios/api — institution-os HTTP API

NestJS 12 on Fastify (ADR-0003). Spec: `../../spec/SPEC-api-skeleton.md`. Decisions: ADR-0003, ADR-0004.

## Run
```bash
# 1. a migrated database and the ios_app role (see ../../CHANGELOG.md "Local environment recipe")
export APP_DB_PASSWORD=...           # used by `pnpm db:migrate` to set the ios_app password
pnpm db:migrate                      # needs a superuser DATABASE_URL, run from platform/
# 2. start the API as ios_app (never as a superuser or table owner)
cp apps/api/.env.example apps/api/.env   # then edit; load it however you run services
DATABASE_URL=postgres://ios_app:...@localhost:5432/ios pnpm --filter @ios/api start
curl localhost:3000/health           # {"status":"ok"}
```
Configuration is validated at start-up (`src/config.ts`); the API refuses to start if the database role could bypass row-level security (`assertLeastPrivilege`).

## Endpoints
| Route | Auth | Purpose |
|---|---|---|
| `GET /health` | public | liveness |
| `GET /health/ready` | public | readiness (database answers) |
| `GET /v1/me` | bearer | caller's tenant, account and valid role grants, read under RLS |
| `GET /v1/org-units` | bearer | org tree in the caller's reach (plus ancestors) |
| `GET /v1/persons?limit&cursor` | bearer | people the caller may see; keyset pagination, limit 1..100 |
| `GET /v1/persons/:id` | bearer | one person; **404 whether missing or not allowed** |
| `GET /v1/persons/:id/relationships` | bearer | links onto that person that the caller may see (a guardian sees only their own) |
| `GET /v1/role-grants` | bearer | own grants plus grants inside the caller's admin reach |
| `POST /v1/role-grants` | bearer, admin reach | grant a role at a scope; audited; 403 above own scope |
| `POST /v1/role-grants/:id/revoke` | bearer, admin reach | end a grant now (never deleted); audited |
| `POST /v1/relationships` | bearer, object in reach | link two people; audited |
| `GET /v1/relationships?limit&cursor` | bearer | links the caller may see (a guardian sees only their own) |
| `GET /v1/accounts` | bearer | accounts holding grants inside the caller's reach (a guardian sees only their own) |
| `GET /v1/audit-events?limit&before` | bearer, admin or auditor | audit ledger, newest first, limit 1..200, hex hashes, `nextBefore` cursor |
| `GET /v1/audit/verification` | bearer, admin or auditor (else 403) | re-checks the hash chain; the check is itself audited (`audit.chain_verified`) |

`date_of_birth` is not returned by any endpoint until classification (T7). Full rules and the threat table: `spec/SPEC-authz-http.md`.

### Browser access (CORS)
Off by default. Set `CORS_ORIGINS` to a comma-separated list of exact origins (for example `https://console.example.org`) to let the web console call the API from a browser. Credentials are never enabled (the console sends a bearer header), preflight allows only `GET`/`POST` with `Authorization` and `Content-Type`, and any other origin gets no CORS headers. Contract and threat rows: `spec/SPEC-web-http-adapter.md`.

Errors always have the shape `{ "error": { "code", "message", "details"? } }`. Every authentication failure is the same `401 UNAUTHENTICATED`.

## How identity works
`src/identity/identity.service.ts` is the only place a `RequestContext` is created: token → registered issuer (`app.idp_audience`) → signature, `iss`, `aud`, `exp`, `nbf` verified against that issuer's JWKS (asymmetric algorithms only) → `(iss, sub)` resolved to tenant and account by `app.resolve_account`. No claim can set the tenant or account.

## Rules for adding a route
1. Write the failing test first (`test/`).
2. Protected by default. Use `@Public()` only for health-style routes.
3. Take `@Ctx() ctx: RequestContext` and read data only through `TenantDb.run(ctx, fn)`. The raw pool is private to `DatabaseModule` on purpose.
4. Validate request input with zod at the controller; return the standard error shape.
5. Writes audit in the **same transaction** (`select app.audit(...)`). Map database refusals through `ErrorFilter` (never send driver text). Unknown and not-allowed ids are both 404.
6. Constructor parameters use explicit `@Inject(...)`: the app runs under `tsx`, which does not emit decorator metadata.

## Tests
`pnpm test` from `platform/` (needs PostgreSQL 17, see CHANGELOG). Files: `test/auth.test.ts` (threat-model abuse cases), `test/jwks-remote.test.ts` (real discovery over HTTP), `test/startup.test.ts` (start-up guards, config, the real entrypoint), `test/isolation.redteam.test.ts` (Gate 0 red team over HTTP: reach, guardian IDOR, tenant isolation, escalation, audit).
