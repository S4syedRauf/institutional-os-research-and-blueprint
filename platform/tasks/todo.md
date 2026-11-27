# Task list — Trust Spine (Gate 0)

Plan: `tasks/plan.md` · Spec: `spec/SPEC-trust-spine.md` · Status legend: [ ] open, [x] done (commit hash in CHANGELOG)

## [x] T1 Workspace scaffold — done in 0.1.0-gate0.1 (b3cde54)
- Acceptance: `pnpm install`, `pnpm -r typecheck` and `pnpm test` succeed on an empty suite; CI workflow exists.
- Verify: commands exit 0.
- Files: package.json, pnpm-workspace.yaml, tsconfig.base.json, vitest config, .github/workflows/platform-ci.yml

## [x] T2 Tenancy schema + RLS — done in 0.1.0-gate0.1 (b3cde54)
- Acceptance: tables `tenant`, `org_unit` (ltree path), `person` (minimal) with RLS forced; app role cannot see rows without context, sees only own tenant with context, and only its subtree when scoped.
- Verify: `db/test/rls.test.ts` passes.
- Files: db/migrations/0001_roles_extensions.sql, 0002_tenancy_identity_authz.sql, packages/db/src/*, db/test/rls.test.ts

## [x] T3 Audit ledger — done in 0.1.0-gate0.1 (b3cde54)
- Acceptance: append-only; hash chain per tenant; tamper detected by `verify_audit_chain`; RLS applies.
- Verify: `db/test/audit.test.ts`.
- Files: db/migrations/0003_audit.sql, db/test/audit.test.ts

## [x] T4 API skeleton — done in 0.3.0-api-skeleton
- Acceptance: `GET /health` 200; protected routes 401 without a valid OIDC token; context derived only from verified claims; every handler through `withTenant()`.
- Verify: `apps/api/test/auth.test.ts`, `jwks-remote.test.ts`, `startup.test.ts` (42 tests); `db/test/idp.test.ts` (4 tests). Spec: `spec/SPEC-api-skeleton.md`.
- Files: apps/api/**, db/migrations/0004_idp_lookup.sql
## [x] T5 Grants + relationships + person access — done in 0.4.0-authz-http
- Acceptance: campus grant reads own campus only; group grant reads all; guardian reads own child only (404 otherwise); red-team suite green.
- Verify: `apps/api/test/isolation.redteam.test.ts` (44), `db/test/crosstenant.test.ts` (5), `db/test/relationship-visibility.test.ts` (4). Spec: `spec/SPEC-authz-http.md`.
- Files: db/migrations/0005_tenant_scoped_references.sql, apps/api/src/authz/*, apps/api/src/people/*

## [ ] T6 Config versioning
- Acceptance: overlap rejected; as-of resolution correct; inherited by org path; change audited.
- Verify: `db/test/config.test.ts`, `apps/api/test/config.test.ts`.

## [ ] T7 Classification
- Acceptance: restricted fields omitted without grant; restricted read audited.
- Verify: `apps/api/test/classification.test.ts`.

## [ ] T8 Consent
- Acceptance: grant/withdraw; `has_consent` false after withdrawal; audited.
- Verify: `apps/api/test/consent.test.ts`.

## [ ] T9 Backup/restore drill
- Acceptance: script restores into scratch DB, counts match, audit chain valid.
- Verify: `bash ops/backup-restore-drill.sh` exits 0.
## [x] UI1 Web shell on the Spike Admin UI System — done in 0.2.0-web-shell
- Acceptance: Spike Admin core vendored verbatim and adapted only by script; 6 screens (Overview, Structure, People, Relationships, Roles & Access, Audit Ledger) plus sign-in on a `PlatformApi` mock that uses the migration-0003 hash-chain rule; light, dark and RTL with 0 console errors; Spike conformance tests green.
- Verify: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`; `python3 apps/web/scripts/snap.py`.
- Files: apps/web/** (see apps/web/SPIKE-PROVENANCE.md)
## [x] UI2 HTTP adapter for PlatformApi — done in 0.5.0-web-http-adapter
- Acceptance: `createHttpApi()` implements `PlatformApi` against apps/api with the OIDC bearer token; `App.tsx` swaps the mock; page tests run against both adapters.
- Verify: `apps/web/src/data-access/http.test.ts`, `select.test.ts`, `contract.test.ts` and `apps/api/test/web-adapter.e2e.test.ts` (real adapter, real API, real database).
- Left for a separate task: browser OIDC sign-in (code + PKCE) and token refresh.
## [ ] UI3 Docs for the design system
- Files: spec/SPEC-design-system.md, docs/decisions/0009-frontend-spike-admin.md, apps/web/README.md

---

## Hardening brief (owner, 27 Nov 2026) — `tasks/HARDENING-BRIEF.md`
Done = the acceptance command passes and its output is recorded in CHANGELOG. Newest status lives in CHANGELOG "Resume here".
## [x] T-0.1 Close the account_update escalation — 0.6.0 (migration 0007)
## [x] T-0.2 Kill the false greens — 0.6.0 (generated trust checklist, hash parity, doc corrections)
## [x] T-0.3 Lint the API — 0.6.0
## [x] T-1.0 Trust-report freshness — 0.7.0 (committed, git-verified, diffed in CI)
## [x] T-1.1 Browser login (OIDC code + PKCE, Keycloak realm in ops/keycloak/) — 0.7.0, ADR-0010/0011
## [x] T-1.2 Deployment (Dockerfile, compose, health/ready) — 0.7.0. `compose-e2e` green in run 46019941553: build 63s, api 375MB / web 77.3MB, cold readiness 29.3s, real Keycloak PKCE sign-in, DB-down 503 + recovery, edited-history 503, teardown OK. Found and fixed two defects: missing `basic` client scope (`sub: null`) and the API dying when an idle pg client was reaped
## [x] T-1.3 Backup / restore drill — 0.7.0. `ops/backup-restore-drill.sh` + `scripts/restore-drill-check.ts`; 4 tests in `db/test/restore-drill.test.ts` (happy path, byte-corrupted dump, pre-dump audit edit, empty dump); weekly `restore-drill.yml` on synthetic data; trust check `restore-drill` proven
## [ ] T-1.4 Anchor the audit ledger
## [ ] Phase 0d carry-overs from the pool crash (crash behaviour was never designed)
## [ ]   - SIGTERM: close Fastify first, then the pool (today `main.ts` awaits `app.close()` then `pool.end()`; assert in-flight requests finish)
## [ ]   - a logged `unhandledRejection` handler (and `uncaughtException`): a crash must be a decision, not a default
## [ ] T-2.1 Consent · T-2.2 Classification · T-2.3 Config versioning · T-2.4 Relationship coverage + OpenFGA model test · T-2.5 Red-team session + ASVS L2
## [ ] T-3.1–T-3.4 Specs (sync contract, ADR-0008 PWA vs Expo, performance budgets, Gate 1 spec)
## [ ] T-4.1–T-4.4 Gate 1 vertical (only after Phases 0–2 pass)

## HARD GATE — real student data
No real student, guardian or staff record enters any database this project runs until BOTH are true:

1. An **off-host, encrypted, versioned backup** exists, with a **write-only credential** that is not the one the
   application server holds, at a different provider or account than the server, so the two cannot fail together.
   Client-side encryption (e.g. `age`) with a key held outside the bucket's credential chain, and the drill must
   prove the **decryption key is retrievable** — a perfect backup with a lost key is a total loss.
2. **One real drill has passed against that backup**, not against synthetic data: restored into a scratch
   instance, per-table counts matched, audit chain verified, measured duration recorded.

Until then, drill A (synthetic, weekly, `restore-drill.yml`) is the only drill that exists.
RPO with a nightly dump: **up to 24 hours**. PITR (WAL archiving) is a Gate 1 decision. Drill B's credential
decision is to be taken together with D4 (the audit anchor), with separate credentials and ideally separate
buckets.

**RTO: measured at 1,000,002 audit rows** (run 46056515810, 2026-11-28; `persons=100000`,
`audit_events=333334`, `tenants=3`, every audit row seeded through the trigger). Nothing more than that is
claimed — a CI runner is not the target host, and no tuning was applied to make the number look better.

| Stage | Time |
|---|---|
| Seed (1,000,002 audit events + 120,000 persons) | 38,902 ms |
| `pg_dump` | 11,895 ms |
| `pg_restore` into a fresh database | 15,057 ms |
| Per-table content digests | 6,358 ms |
| `verify_audit_chain` (all tenants) | 5,571 ms |
| Anchor producer, genesis walk (1,000,002 rows) | 5,682 ms |
| Anchor producer, incremental walk (0 new rows) | 4 ms |
| Drill, end to end | 68,158 ms |

The earlier 2026-11-27 run (`persons=1000000`, **1,000 audit events**) is superseded: it sized the person
table, not the ledger, and chain verification is O(audit rows).

## HARD GATE 2 — the audit anchor store
The anchor (T-1.4, ADR-0012) is only as good as where its manifests live. No real tenant data enters a database
this project runs until ALL of these are true:

1. The anchor store is an **append-only** store (object versioning + object lock, or equivalent) whose
   credential **can put an object and nothing else** — no delete, no overwrite, no list-and-replace.
2. That credential is **separate from the backup credential and from the database superuser**, and the store is
   separate from the backup location, so one compromised credential cannot rewrite both history and its witness.
3. **One verification has passed against the real store** (`anchor-verify.ts` against the real manifests, with
   the public key held outside the store), not against the local-directory publisher in CI.
4. The signing key lives outside the repository, outside the database and outside the backup, and a rotation has
   been rehearsed once (ADR-0012 §Key rotation).

Until then a **daily smoke-test workflow** anchors synthetic data with an ephemeral key and proves the mechanism
only. It is not an hourly anchoring service and does not claim to be: its synthetic ledger is re-created on every
run, so a store persisted between runs would anchor rows that no longer exist (the producer refuses that, as it
should). Cross-run manifest continuity is proven in `db/test/anchor.test.ts`, where the ledger does persist across
two separate producer processes. The hourly schedule is a production decision that waits on this gate.

## HARD GATE 3 — authorization state that matches its own ledger
The ledger (T-1.3/T-1.4) proves what was *written*. It does not, on its own, prove that the tables still say
what the ledger says they should: a superuser, a restored table from another source, or a migration with a bug
can produce a `role_grant` (or a `relationship`, an `account`, a `tenant_idp` row, an `org_unit`, a `person`)
that no event describes, or an event whose row has since been edited. T-1.5 (ADR-0013) makes that a finding.

No real tenant data enters a database this project runs until ALL of these are true:

1. **Reconciliation passes in CI** — `db/test/authz-state.test.ts` green on the commit being deployed, and the
   reconciler run against a seeded database with **zero** findings (`missing_event`, `missing_row`,
   `content_mismatch`, `shape_mismatch`, `unattributed_change` all empty).
2. **Reconciliation passes in the anchor workflow** — `audit-anchor.yml` reconciles *before* it produces a
   manifest, so a signed statement can never describe a state the ledger does not imply, and its negative
   control (a row inserted with the trigger off) fails as it should.
3. **The restore drill reconciles** — `ops/backup-restore-drill.sh` reports `authz_check` and fails the drill
   when a restored database's tables and ledger disagree, so a restore that "succeeds" into a lie is rejected.
4. **The schema fingerprint is checked** — policies, function bodies, trigger definitions (including their
   enabled state), table privileges and role attributes are published in manifest v2 and compared by the
   verifier, so disabling a trigger or loosening a grant is visible rather than silent.
5. **Rollback acknowledgements use the offline key** — a manifest with a `rollback` block signed by the
   producer key id fails `rollback_key_not_authorized`; only ids listed in the public-keys directory's
   `rollback-key-ids.txt` are accepted.

Until then: no real tenant. What is *not* detected is stated in ADR-0013 §"What is NOT detected" — notably a
superuser who disables the triggers, edits the tables **and** rewrites the affected events consistently is out
of scope for a same-database ledger; that is what the external anchor (HARD GATE 2) is for.
