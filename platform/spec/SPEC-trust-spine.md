# Spec: Trust Spine (Gate 0) — V1

Status: approved for build (user instruction "start building … follow the blueprint", 27 Nov 2026)
Modules: `tenancy`, `audit`, `identity`, `authz`, `config-versioning`, `classification`, `people` (minimal), `consent`, `ops-trust` (see `capability-map.md`). `design-system` has its own spec once the Spike Admin UI System repo is accessible.
Blueprint trace: `11-blueprint-v3/01-BLUEPRINT.md` §5.2 (seven rules of the core), §6.1 (Trust Spine); `05-EXECUTION-ROADMAP.md` §2 Gate 0.

## Objective

Build the substrate every later feature stands on, before any user-facing feature, so that:

1. a user of one tenant can never read another tenant's data, and a test proves it on every commit;
2. inside a tenant, access follows the org path (group → institution → campus → unit): a group CEO reads across campuses, a campus bursar cannot read another campus;
3. a guardian can read their own child and no other child, even by calling the API directly;
4. every restricted read, export, support session and configuration change leaves an immutable, tamper-evident, tenant-visible audit event;
5. changing configuration for year N+1 never alters year N;
6. consent is purpose-bound, and withdrawal is recorded and evidenced;
7. data classes (public / internal / restricted / sealed) are enforced at the API boundary;
8. a backup can be restored and verified by a script.

Users of this gate are engineers, the IT/data manager (who will later get the Admin Console) and auditors. There is no end-user UI in Gate 0.

## Assumptions (stated per `using-agent-skills` §1)

1. Codename `institution-os`; no brand name in code (naming gate open, `01-BLUEPRINT.md` §2).
2. Licence AGPL-3.0 for the server, Apache-2.0 for SDKs (v2 §13; v3 open question 4 is unresolved, so the licence file can be swapped before the first external release).
3. First market India (CBSE + Andhra Pradesh/Telangana), so identifiers APAAR/PEN/UDISE are modelled first; the model is jurisdiction-neutral.
4. The sandbox has no Docker, so Keycloak and OpenFGA are not run in tests. Identity is standard OIDC (any compliant IdP); relationship authorisation uses an OpenFGA-compatible model stored in PostgreSQL behind an interface (ADR-0005).
5. One PostgreSQL database, shared schema, tenant isolation by RLS (ADR-0002).

## Tech Stack

- Node.js 22, TypeScript 5 (strict), pnpm 11 workspaces
- NestJS 11 (modular monolith, Fastify adapter)
- PostgreSQL 17 with `ltree`, `pgcrypto`, `btree_gist`; plain SQL migrations (no ORM in the trust layer, so RLS policies are explicit and reviewable)
- `pg` (node-postgres), `jose` (JWT/JWKS), `zod` (boundary validation)
- Vitest for unit and integration tests

## Commands

```
pnpm install                         # install workspace
pnpm db:migrate                      # apply SQL migrations to $DATABASE_URL
pnpm test                            # all tests (unit + integration; needs $DATABASE_URL as owner and $APP_DATABASE_URL as app role)
pnpm -r typecheck                    # tsc --noEmit in every package
pnpm --filter @ios/api dev           # run API locally on :3000
bash ops/backup-restore-drill.sh     # backup → restore into scratch DB → verify row counts and audit chain
```

## Project Structure

```
platform/
├── AGENTS.md, CONSTRAINTS.md, CHANGELOG.md, README.md
├── spec/                 capability map + one spec per module/gate
├── tasks/                plan.md, todo.md (agent-skills convention)
├── docs/decisions/       ADRs (ADR-0001 …)
├── db/migrations/        numbered SQL migrations (0001_*.sql …)
├── packages/db/          migration runner + tenant-scoped transaction helper
├── apps/api/             NestJS API (modules: tenancy, identity, authz, audit, config, people, consent, health)
├── apps/web/             (Gate 1) Spike Admin UI System based web app
└── ops/                  backup/restore drill, local setup scripts
```

## Code Style

```ts
// Every data access goes through withTenant(): it opens a transaction,
// sets the request context with SET LOCAL (transaction-scoped, so a pooled
// connection can never leak one tenant's context to the next request),
// and runs the callback as the non-owner app role that RLS applies to.
export async function listPeople(ctx: RequestContext): Promise<Person[]> {
  return withTenant(ctx, async (tx) => {
    const { rows } = await tx.query<Person>(
      'select id, given_name, family_name from person order by family_name',
    );
    return rows;
  });
}
```

Conventions: named exports; snake_case in SQL, camelCase in TypeScript; validation with zod at controllers only; one error shape `{ error: { code, message, details? } }`; no `any`, no `@ts-ignore`.

## Testing Strategy

- **Unit (small):** pure logic — hash chain, org-path helpers, effective-date resolution, classification filter.
- **Integration (medium):** against a real PostgreSQL 17 with the app role (NOBYPASSRLS): isolation negative tests, audit immutability, config overlap rejection, consent withdrawal, guardian-of checks through HTTP.
- **The Gate 0 red-team test** lives in `apps/api/test/isolation.redteam.test.ts`; it must fail to reach another tenant's student data from: a normal staff token, a support token, a forged org path, a missing context, direct SQL as the app role.
- CI runs everything on every push with a PostgreSQL 17 service container.

## Boundaries

- Always: run `pnpm test` and `pnpm -r typecheck` before commit; access data only through `withTenant`; add a negative test with every new table holding tenant data; update `CHANGELOG.md` with every change.
- Ask first: weakening any RLS policy; adding a table without RLS; adding a new external service; changing the licence.
- Never: connect the API as the table owner or a BYPASSRLS role; log tokens or personal data; commit secrets; delete or skip an isolation test.

## Success Criteria

1. `isolation.redteam.test.ts` passes: tenant B reads 0 rows of tenant A in every table holding tenant data, through SQL and through HTTP.
2. A campus-scoped grant reads only its campus; a group-scoped grant reads all campuses beneath it (test).
3. A guardian token reads its linked child (200) and gets 404 for another child in the same institution (test).
4. `UPDATE` and `DELETE` on `audit_event` match 0 rows for the app role and the owner role (FORCE RLS, no policy) and `TRUNCATE` raises; only a superuser can alter rows, and a re-hashed chain is undetectable until the head is anchored outside the database (T-1.4); `verify_audit_chain(tenant)` detects a tampered row (test, using a superuser to tamper).
5. Inserting an overlapping effective-dated config version fails; resolving config "as of" a date in year N returns year N's version after year N+1 is added (test).
6. Withdrawing consent closes the active record, writes an audit event, and `has_consent(person, purpose)` returns false (test).
7. A `restricted` field is omitted for a caller without the restricted grant, and reading it with the grant writes an audit event (test).
8. `ops/backup-restore-drill.sh` exits 0 and reports matching counts and a valid audit chain.
9. CI is green on GitHub Actions.

## Out of Scope (Deferred)

- Running Keycloak/OpenFGA servers (compose file provided, not in CI) — needs Docker.
- SAML, SCIM provisioning — Gate 2 (Admin Console).
- Public status page UI — needs `web-app`; the `/health` endpoint ships now.
- External pen test, ASVS L2 full checklist — before Gate 1 exit.
- Offline sync contract — written on paper first (v3 hardening note 1) during Gate 1 `attendance`.

## Open Questions

1. Spike Admin UI System repository access (asked 27 Nov 2026).
2. Licence: AGPL-3.0 vs open-core (v3 open question 4).
3. Name (v3 open question 1).
