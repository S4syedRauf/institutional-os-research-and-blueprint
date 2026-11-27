# HANDOFF — continuing the institution-os build

Repository: **S4syedRauf/institutional-os-research-and-blueprint** (private) — https://github.com/S4syedRauf/institutional-os-research-and-blueprint
Handoff date: 27 Nov 2026 · Updated after the P0 hardening (CHANGELOG `0.6.0-hardening-p0`). **The governing brief is `platform/tasks/HARDENING-BRIEF.md` (Phases 0–4, no new features).** Check `gh run list --limit 1` for the current CI state.

---

## 1. The prompt (copy this to the next agent)

> You are continuing an open-source build in the GitHub repository **S4syedRauf/institutional-os-research-and-blueprint**. Read before you write.
>
> **Read, in this order:** `platform/HANDOFF.md` (this file) → `platform/CHANGELOG.md` ("Resume here" block) → `platform/AGENTS.md` → `platform/CONSTRAINTS.md` → `platform/spec/capability-map.md` and `platform/spec/SPEC-trust-spine.md` → `platform/tasks/todo.md` → `platform/docs/decisions/` → `platform/apps/web/SPIKE-PROVENANCE.md`. The product source of truth is `11-blueprint-v3/` (start with `01-BLUEPRINT.md`, Gate 1 scope in `02-FEATURE-CATALOGUE.md` §2, gates in `05-EXECUTION-ROADMAP.md`).
>
> **Method:** follow https://github.com/addyosmani/agent-skills: `using-agent-skills`, `spec-driven-development`, `planning-and-task-breakdown`, `incremental-implementation`, `test-driven-development`, plus `api-and-interface-design` and `security-and-hardening` for the API, `frontend-ui-engineering` and `accessibility-engineering` for screens, `documentation-and-adrs` and `git-workflow-and-versioning` for every change.
>
> **What exists:** Gate 0 tasks T1–T3 (PostgreSQL 17 row-level-security tenancy and a hash-chained audit ledger), T4 (NestJS API: health, OIDC bearer guard, `GET /v1/me`), T5 (org units, persons, relationships, role grants over HTTP; red-team suite), UI2 (the web HTTP adapter, audit and account reads, CORS, an end-to-end contract test; root 166 tests) and UI1 (a web console on the Spike Admin UI System with six screens, 61 web tests; runs on demo data unless `VITE_API_URL` is set). Details and file locations are in section 3 of `platform/HANDOFF.md`.
>
> **Continue at T-1.1 (browser login)** per `platform/tasks/HARDENING-BRIEF.md`; Phase 0 (T-0.1–T-0.3) is done. UI3 (design-system docs) is deferred. Status is generated: run `pnpm trust:report`; do not trust any number in prose without re-running its command.
>
> **Rules that do not bend:** write the test first; never weaken `CONSTRAINTS.md`; tenant data only through `withTenant()`; every screen only from the **Spike Admin UI System** (github.com/ssrauf/spike-admin-ui-system, the Spike Admin group only), never hand-edit vendored files; after each task, add a CHANGELOG entry (what was built, the approach, how it was verified, what is next), update "Resume here", tick `tasks/todo.md`, commit in small conventional commits, push, and confirm CI is green and `git status` is clean.

---

## 2. Access you need

| What | How |
|---|---|
| This repository | GitHub connector or `gh` authenticated with access to `S4syedRauf/institutional-os-research-and-blueprint` |
| Spike Admin UI System (reference only) | `gh repo clone ssrauf/spike-admin-ui-system ref/spike && git -C ref/spike checkout 9d6b5f2c7c1ab5e6d0972e9e7199aa3c38473f6d`. Private repo; `S4syedRauf` is a collaborator. A GitHub **app** token reaches it only if the app is installed on the `ssrauf` account; if you get a 404, ask the owner (ZIP upload, temporary public, app install, or a mirror under `S4syedRauf`). The core you need is already vendored in `platform/apps/web`, so you can build T4–T9 without it; you need it only to copy a new Spike pattern for a new screen. |
| PostgreSQL 17 | recipe in `platform/CHANGELOG.md` ("Local environment recipe"); tests expect a superuser at `TEST_ADMIN_URL` (default `postgres://postgres:postgres@localhost:5432/postgres`) |

## 3. What has been built, and where it is documented

| Built | Where the code is | Where it is documented |
|---|---|---|
| Research, rankings, dossiers, blueprints v1–v3 | `01-report/` … `11-blueprint-v3/` | `README.md`, `FILE-INDEX.md` (repo root) |
| Build rules, quality bar, reading order | `platform/AGENTS.md`, `platform/CONSTRAINTS.md` | same files |
| Capability map (21 module ids, build order) and Gate 0 spec (9 success criteria) | — | `platform/spec/capability-map.md`, `platform/spec/SPEC-trust-spine.md` |
| Plan and task list (T1–T9, UI1–UI3) | — | `platform/tasks/plan.md`, `platform/tasks/todo.md` |
| Architecture decisions ADR-0001…0007 | — | `platform/docs/decisions/` (index in its `README.md`) |
| T1 workspace (pnpm 11, TS strict, Vitest, CI) | `platform/package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `vitest.config.ts`, `.github/workflows/platform-ci.yml` | CHANGELOG `0.1.0-gate0.1` |
| T2 tenancy, identity, authorisation in PostgreSQL with RLS (`app.reach()`, `app.admin_reach()`, `app.related_persons()`, `app.resolve_account()`) | `platform/db/migrations/0001_*.sql`, `0002_*.sql`, `platform/packages/db/src/{migrate.ts,tenant.ts}`, `platform/authz/model.fga` | CHANGELOG `0.1.0-gate0.1`, ADR-0002, 0004, 0005 |
| T3 append-only, hash-chained audit ledger (`app.verify_audit_chain()`) | `platform/db/migrations/0003_audit.sql` | CHANGELOG `0.1.0-gate0.1`, ADR-0006 |
| Gate 0 db tests (23: isolation, scoping, guardian-only, forged context, escalation, tamper detection, issuer lookup) | `platform/db/test/*.test.ts` | CHANGELOG `0.1.0-gate0.1` "Verified", `0.3.0-api-skeleton` |
| T4 API: bearer guard, `RequestContext`, `TenantDb`, `/health`, `/v1/me`, start-up guards | `platform/apps/api/src/`, `db/migrations/0004_idp_lookup.sql` | `spec/SPEC-api-skeleton.md` (threat model), `apps/api/README.md`, ADR-0003/0004 amendments, CHANGELOG `0.3.0-api-skeleton` |
| API tests (129: abuse cases, real OIDC discovery, start-up, real entrypoint, HTTP red team, audit, CORS, web-adapter e2e) | `platform/apps/api/test/*.test.ts` | CHANGELOG `0.3.0-api-skeleton`, `0.4.0-authz-http` "Verified" |
| T5 people/grants/relationships endpoints; migration 0005 (same-tenant FKs, tighter relationship visibility) | `platform/apps/api/src/{people,authz}/`, `db/migrations/0005_*.sql` | `spec/SPEC-authz-http.md` (threat model), CHANGELOG `0.4.0-authz-http` |
| UI1 web console on Spike Admin (Overview, Structure, People, Relationships, Roles & Access, Audit Ledger, Sign-in) | `platform/apps/web/src/modules/ios-*/`, shared blocks `src/components/ios/`, API contract and mock `src/data-access/` | CHANGELOG `0.2.0-web-shell`; `platform/apps/web/SPIKE-PROVENANCE.md` (what was copied, excluded, the 39 adaptations, which Spike pattern each file reuses, upstream debt) |
| Web tests (38, including 7 Spike conformance tests) | `platform/apps/web/src/**/*.test.ts(x)`, `src/config/conformance.test.ts` | CHANGELOG `0.2.0-web-shell` |
| Screenshots (light, dark, RTL) | `platform/apps/web/docs/screenshots/`, generator `apps/web/scripts/snap.py` | CHANGELOG `0.2.0-web-shell` |

## 4. Where to continue (in order)

1. ~~T4 API skeleton~~ done (CHANGELOG `0.3.0-api-skeleton`). Open follow-ups from it: private-address SSRF filter for issuer URLs (before Gate 2), shared-store rate limiting (before Gate 1 exit), ESLint for `apps/api`.
2. ~~T5 grants, relationships and person access over HTTP~~ done (CHANGELOG `0.4.0-authz-http`; spec `spec/SPEC-authz-http.md`). Migration `0007` (account lockdown) is applied; next is `0008`.
3. ~~UI2 web HTTP adapter~~ done (CHANGELOG `0.5.0-web-http-adapter`; spec `spec/SPEC-web-http-adapter.md`). Follow-ups: ~~browser OIDC sign-in~~ shipped in 0.7.0 / T-1.1 (ADR-0010); audit-scope decision recorded as ADR-0011 (implementation T-2.6).
4. UI3 (deferred by the hardening brief) `spec/SPEC-design-system.md`, `docs/decisions/0009-frontend-spike-admin.md` (+ ADR index), `apps/web/README.md`.
5. **T6** config versioning (ADR-0007), **T7** classification, **T8** consent, **T9** backup/restore drill (`ops/`).
6. Checkpoint C: all Gate 0 success criteria in `SPEC-trust-spine.md` green → write the Gate 1 spec from `02-FEATURE-CATALOGUE.md` §2 and `capability-map.md` build order (people → academic-structure → attendance → web screens → …).

## 5. How work is recorded and pushed (keep the repository in sync)

- One task = spec/acceptance check → failing test → code → green → docs → commit → push → CI green.
- CHANGELOG entry per slice, newest first, with **Method, Approach, Built (table with files), Verified (exact commands and counts), Lessons**; keep "Resume here" current.
- Conventional commits (`feat(api): …`, `test(api): …`, `docs(platform): …`, `ci(platform): …`). Earlier commits used the identity `S4syedRauf <S4syedRauf@users.noreply.github.com>`.
- Before you stop: `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build`, push, check the run (`gh run list --limit 1`), `git status` clean and `main...origin/main` equal.

## 6. Standing requirements from the owner

- Open source, largely free to run (avoid paid deployment), secure, simple, clean and classic UI; one platform for schools, colleges and universities.
- Build from blueprint v3 with the addyosmani/agent-skills method.
- A CHANGELOG precise enough that anyone can resume from it.
- Everything pushed to GitHub, organised, fully in sync.
- UI built very accurately and only on the **Spike Admin UI System**, using its Spike Admin group, not its other component groups.
- Product codename `institution-os`, display name "Institution OS" until the naming gate (blueprint v3 Part 2) clears.

## 7. Gotchas already paid for (do not relearn them)

All are listed under "Lessons / gotchas" in both CHANGELOG entries. The ones most likely to bite next:
- Guards run only on matched routes: an unknown path is 404, not 401.
- Pin a package one version back if pnpm wants a `minimumReleaseAgeExclude` entry for it; do not accept the exclusion.
- Every Nest constructor parameter needs an explicit `@Inject(Token)` (the API runs under `tsx`).
- In SQL, `x = any((select f())::uuid[])`, not `any((select f()))`.
- Under FORCE RLS without an UPDATE policy, an owner's UPDATE silently matches 0 rows.
- `stylis` must stay pinned to `4.2.0` in `apps/web` (RTL crash otherwise).
- The web package uses Vitest 4 and the root uses Vitest 3; register jest-dom via `expect.extend(matchers)`.
- Quote any GitHub Actions step `name:` that contains `: ` (a plain YAML scalar with a colon made the workflow invalid once).
- Validate a new Solar icon name in the Spike checkout: `node scripts/dev/solar.cjs check solar:NAME`; the conformance test also fails on unknown names.

## 8. Open decisions for the owner (do not decide silently)

Final product name (v3 Part 2) · licence AGPL-3.0 vs open-core (v3 roadmap §8, Q4) · first wedge and state (Q2–Q3). Current provisional licence: AGPL-3.0-only (ADR-0001).
