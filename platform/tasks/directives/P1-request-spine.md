# P1 — Request spine — V1

## Objective

Make every existing request boundary explicitly permissioned, transaction-local, bounded and replay-safe through the existing PostgreSQL/NestJS/Spike architecture, proven by backend, API-contract and real CI browser evidence.

## Preconditions and authority

Owner authority: `/home/ubuntu/newrepo/platform/tasks/plans/24-MASTER-BUILD-PROMPT.md` §§2–6, with `/home/ubuntu/newrepo/platform/tasks/plans/25-TECHNICAL-ARCHITECTURE-GUIDE.md` and `/home/ubuntu/newrepo/platform/tasks/plans/21-OVERNIGHT-OPERATING-INSTRUCTIONS.md`. Continuous execution supersedes generic skill approval/one-step STOP menus; preserve test-first, independent review and green-only PR integration. No owner approval pause is needed for reversible choices.

Branch `step/P1-request-spine` starts at actual main `8c849f3344bbdadab781aa5a6a6e218946795089`. PR8 actual main push CI47053229874 completed SUCCESS: test144070110747 SUCCESS, compose-e2e144070111204 SUCCESS. Downloaded same-run JSON: root298/31files and web78/12files, zero failed or pending. PR8 original posted body is unchanged before/after append-only receipt7370450781. P0 accepted, widerGate0Partial; P1 not accepted.

The mandatory installed inventory is `/home/ubuntu/newrepo/platform/tasks/docs/P1/P1-SKILL-SCAN-2026-12-03.md`:128 individually classified skills,25APPLY loaded before P1 inspection,103NOTAPPLICABLE. Existing Spike provenance must be read before frontend inspection. No new stack, ORM, auth/state/UI/test framework, Python tooling, applied migration edit, immutable trust input edit, generated JSON hand-edit, PII logs or real-data load. Guide25's stale281baseline is not current; Zod `.max(100)` rejects, it does not clamp.

## Full-path inputs

- `/home/ubuntu/newrepo/platform/PROGRESS.md` and `/home/ubuntu/newrepo/platform/CHANGELOG.md`: authoritative current pointers and preserved history.
- `/home/ubuntu/newrepo/platform/packages/db/src/tenant.ts`, `index.ts`: current `withTenant(pool, ctx, fn)` and context-free wrapper.
- `/home/ubuntu/newrepo/platform/apps/api/src/db/database.module.ts`, `pool.ts`: private pool, tenant wrapper and narrowly scoped pre-auth reads.
- `/home/ubuntu/newrepo/platform/apps/api/src/http/error.filter.ts`, `validation.ts`: error envelope and Zod boundary.
- `/home/ubuntu/newrepo/platform/apps/api/src/identity/{auth.guard,identity.service,request-context,public.decorator}.ts`: DB-derived identity and auth guard.
- `/home/ubuntu/newrepo/platform/apps/api/src/{authz,people,accounts,audit,me,health}/*controller.ts`: existing protected/public routes, bounded-but-not-cursor lists and writes.
- `/home/ubuntu/newrepo/platform/eslint.config.js`, `package.json`, `tsconfig.base.json`, `vitest.config.ts`: existing checks.
- `/home/ubuntu/newrepo/platform/db/test/{env,seed,global-setup}.ts`, `/home/ubuntu/newrepo/platform/apps/api/test/{helpers,auth,isolation.redteam,audit-http}.test.ts` (helpers is `.ts`, not `.test.ts`): synthetic real PG fixtures and HTTP tests.
- `/home/ubuntu/newrepo/platform/db/migrations/0001_roles_extensions.sql` through `0013_schema_fingerprint_v2.sql`: immutable applied schema. P2 retains planned0014–0016 unless a separately recorded necessity changes allocation before implementation.
- `/home/ubuntu/newrepo/platform/apps/web/SPIKE-PROVENANCE.md`, `/home/ubuntu/newrepo/platform/apps/web/src/data-access/`, `/home/ubuntu/newrepo/platform/apps/web/src/components/ios/`, `/home/ubuntu/newrepo/platform/apps/web/src/modules/`: existing Spike extension contracts; no vendored file hand-edits.
- `/home/ubuntu/newrepo/.github/workflows/platform-ci.yml`, `/home/ubuntu/newrepo/platform/ops/e2e/browser-signin.spec.ts`, `/home/ubuntu/newrepo/platform/scripts/{browser-evidence,trust-report}.ts`: real CI evidence, fingerprint includes platform-ci, unchanged generator protocol.

## Contracts declared before code

1. Export `withTenantTx<T>(pool: pg.Pool, ctx: DbContext, fn: (tx: pg.PoolClient) => Promise<T>): Promise<T>` through `@ios/db`. Keep `withTenant` compatibility. Validate UUID context before checkout; one pool client runs BEGIN, both `set_config(...,true)`, callback, COMMIT or ROLLBACK and release. Real pool `max:1` must prove PID reuse plus absence of both context settings after commit and rollback; alternate A/B requests, RLS and actor attribution remain correct. A broken transaction must never return an unsafe connection to the pool.
2. Keep `{error:{code:string,message:string,details?}}` and all existing stable uppercase machine codes. New domain-specific codes may be additive, explicit and allowlisted; arbitrary exception messages/PG details never become code or leak. Future `consent_missing`/`custody_restricted` are separate P2/P3 contracts, not implemented now.
3. A shared actual clamp accepts a positive safe integer100000 and returns at most the stated server max100 (audit max200 retained unless explicitly revised). Nonpositive/fractional/nonfinite/malformed limits refuse422 `VALIDATION_ERROR`. Lists use deterministic keyset ordering, limit+1 and next cursor; following produces no repeated or missing existing rows. Never source tenant from query/body/header. Unpaginated accounts/org/grants/person-relationship lists must be addressed without silently breaking UI consumers.
4. Every registered route has explicit permission metadata; public health has explicit public policy, not fake authentication. Missing protected policy fails closed. Permission decisions derive only from DB identity/current live grants and retain RLS as final row-level authority; existing guardian/self/read semantics must not be removed. Exact permission catalogue/guard contracts are recorded in findings before that implementation.
5. Every existing write accepts a bounded `Idempotency-Key`, isolates its namespace by verified tenant/account/method/route and request identity, returns the identical successful body on replay, and creates exactly one domain row and one trigger event. Same key/different body refuses409 with an additive stable code; failed/refused writes do not reserve successful replay. Current controllers manually add semantic audit events alongside triggers: verify exact count before correcting; never suppress trigger evidence. A role-grant write is the candidate non-person gate; no person creation or new person-data fixture is permitted. Durable replay storage design and migration impact must be recorded before implementation; in-memory-only replay is not production-safe acceptance.
6. Execute ESLint to forbid direct pool queries in runtime API code outside allowed pool/health/transaction paths; aliases/computed access must not trivially bypass it. Narrow pre-auth/security-definer reads use context-free checked-client wrappers, not a broad database.module exemption. Test the actual lint result on allowed/denied fixtures rather than grep source.
7. Vertical slice: extend existing `PlatformApi` and both live/demo adapters, preserve Spike shell/tokens/owned-component conventions, expose cursor navigation/replay-safe write/error-code feedback and prove real Chromium → API → PG path in compose-e2e. Keep existing7signin assertions/bothcontrols. No frontend/backend half-phase is accepted.

## Tools with arguments and raw outputs

All shell commands run with cwd `/home/ubuntu/newrepo/platform`, except explicitly repository-root Git commands. Environment variables supply DB credentials; never print values.

- Baseline BEFORE source/tests/config changes: `pnpm exec vitest run --reporter=default --reporter=json --outputFile=/home/ubuntu/institutionos-review/p1/baseline/root.json`; `pnpm --filter @ios/web exec vitest run --reporter=default --reporter=json --outputFile=/home/ubuntu/institutionos-review/p1/baseline/web.json`; then `pnpm typecheck`, `pnpm lint`, `pnpm build`. Capture each command/log/exit separately, web even if root fails. Fresh baseline failure stops new source work for diagnosis.
- Focused red-first: `pnpm exec vitest run db/test/tenant-tx.test.ts` followed by each newly specified HTTP/lint test; capture full original output and genuine cause. A missing export/fixture error is not called a behavioral non-leak failure. Already working behavior earns characterization evidence, not a fabricated red.
- Final local: full root+web commands with fresh external reports; `pnpm typecheck`, `pnpm lint`, `pnpm build`; strict relevant NodeNext script checks and `git diff --check`. Use unchanged `scripts/trust-report.ts` with external `--out`, never overwrite genuine CI cache with local browser evidence. Before source evidence import, stale browser digest is an expected unverified boundary, not an acceptance success.
- CI: `gh pr create --repo S4syedRauf/institutional-os-research-and-blueprint --base main --head step/P1-request-spine --body-file <posted-acceptance-path>`; `/home/ubuntu/institutionos-review/p0/watch-ci-event.sh <exactSHA> pull_request <NEWexternalcapture>`; `gh run download <actualrunID> --repo S4syedRauf/institutional-os-research-and-blueprint --dir <NEWartifactdir>`. Inspect actual run/job conclusions, not watcher exit. No rerun for luck. If source changes stale fingerprint, preserve genuine first-run rejection and generator-only same-run artifact cycle, never narrow the fingerprint.
- Merge only fully accepted exact head with both actual CI jobs SUCCESS using `gh pr merge <number> --repo S4syedRauf/institutional-os-research-and-blueprint --merge --match-head-commit <exactSHA>`; then verify actual main push CI before phase acceptance/next phase. Preserve original PR body before append-only comments. Partial reversible substeps may be pushed for preservation but are never falsely merged/accepted as P1.

## Full-path intended outputs

- This directive: `/home/ubuntu/newrepo/platform/tasks/directives/P1-request-spine.md`.
- Plan/spec/skill scan/evidence archive: `/home/ubuntu/newrepo/platform/tasks/docs/P1/` with external working raw evidence `/home/ubuntu/institutionos-review/p1/`; independent read-only `BACKEND-DISCOVERY.md`, `FRONTEND-DISCOVERY.md`, design/source reviews and their unaltered verdicts.
- First contract implementation/tests: `/home/ubuntu/newrepo/platform/packages/db/src/{tenant,index}.ts`, `/home/ubuntu/newrepo/platform/apps/api/src/db/database.module.ts`, `/home/ubuntu/newrepo/platform/db/test/tenant-tx.test.ts`.
- Remaining request contracts: `/home/ubuntu/newrepo/platform/apps/api/src/http/`, `/home/ubuntu/newrepo/platform/apps/api/src/authz/`, affected existing controller/service/repo/DTO paths and `/home/ubuntu/newrepo/platform/apps/api/test/`; exact additional names chosen in the plan before those edits.
- Lint: `/home/ubuntu/newrepo/platform/eslint.config.js` and a tested owned rule under `/home/ubuntu/newrepo/platform/scripts/` if native selectors cannot enforce the alias boundary.
- Frontend: existing owned `/home/ubuntu/newrepo/platform/apps/web/src/data-access/` and Spike module paths only after matching tool route is available; `/home/ubuntu/newrepo/platform/ops/e2e/` for genuine CI proof.
- Append-only audit: `/home/ubuntu/newrepo/platform/tasks/audits/P1-REQUEST-SPINE-2026-12-03.md`; decisions `/home/ubuntu/newrepo/platform/tasks/decisions/DECISIONS-2026-12-03.md`; current ledger/changelog pointers accurately distinguish partial branch vs accepted main.

## Refusals and error codes

Existing codes remain immutable API contracts:401 `UNAUTHENTICATED`,403 `FORBIDDEN`,404 `NOT_FOUND`,409 `CONFLICT`,422 `VALIDATION_ERROR`,503 `UNAVAILABLE`,500 `INTERNAL`. Invalid transaction context refuses before callback/checkout (`invalid tenant context`, internal helper error, never an HTTP leaked message). Invalid cursor/limit yields422. Missing permission refuses closed403; no bearer remains401. Key mismatch is409 `IDEMPOTENCY_CONFLICT`; malformed supplied key422 `VALIDATION_ERROR`; absent-key behavior must be decided before implementation with compatibility/security rationale. Cross-tenant writes raise real PG RLS/foreign-reference refusals with no existence oracle. No person creation before consent. Missing genuine browser/CI proof means UNVERIFIED/P1notaccepted, not a successful fallback.

## Acceptance

P1 requires ALL contracts1–7 proven, exact full root/web reports with zero failed/skipped, genuine CI e2e and exact-head all-jobs green, green-only merge and actual main CI, with pasted raw gate lines. Specifically:100000 request clamped and cursor follow correct; idempotency exact body/one domain row/one trigger event. No invented overall feature percentage. Accepted-phase count stays1/14 until P1 is integrated and accepted.

## Append-only findings

- 2026-12-03 preflight: managed web tools are bound to fictional demo `/home/ubuntu/institutionos`, resourcewdp_48c4c2daa5d369fa95b8ed9d, auto_publish=true; this is NOT the product repo. `tool.get webdev.attach_project` returned notfound; search/list confirmed only active-project tools. Current webdev exceptional guidance explains active Cloud bindings withdraw entry tools and attach is not a cross-site switch. PARKED P1-F01: matching frontend tool context/attachment is unavailable here; do not edit/rebind/publish the unrelated demo or claim its screenshots as P1proof. Workaround: continue independent backend tests/contracts now; frontend implementation and full P1 acceptance remain blocked until a correctly bound product context is supplied. No user secret/business decision is missing for current backend work.
- Existing `withTenant` already uses transaction-local settings and private pool; genuine existing behavior will be preserved, not misrepresented as newly discovered leak. New explicit name and stronger failed-transaction reuse contract need test-first proof. Existing error filter already has stable uppercase codes. Several list limits reject oversize and several lists lack cursors. Existing permission decorators and replay storage are absent in inspected controllers; discovery review continues read-only.

**Skills:** Applied all25APPLY skill disciplines listed individually in the complete P1 scan, with specific continuous-owner/architecture/Spike precedence recorded above;103NOTAPPLICABLE skills retain individual reasons and will be reevaluated when triggered.
