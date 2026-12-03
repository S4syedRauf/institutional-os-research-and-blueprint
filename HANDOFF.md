# HANDOFF — Institution OS

## 1. WHAT THIS PROJECT IS

Institution OS is an open-source school, college and university management platform, initially intended for India and children's personal data under DPDP requirements. It is being built from the competitor research and blueprint already in this repository: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/README.md . The repository currently contains a tested trust foundation and a separate incomplete P1 transaction draft, not a school-operable or production-ready product.

## 2. START HERE

Read in this order; each reading-list URL returned HTTP200 in A-R4 and the parent's independent check before assembly. Post-merge verification is recorded in the handoff PR receipt; root HANDOFF.md itself is newly created by this PR, not a pre-existing200 link.

1. Repository: https://github.com/S4syedRauf/institutional-os-research-and-blueprint
2. Authoritative append-only programme ledger: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/PROGRESS.md
3. Changelog/current receipt (older resume snapshots remain history): https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/CHANGELOG.md
4. Authoritative trust-first rules: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/tasks/SKILL.md
5. Actual available master plan24: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/tasks/plans/24-MASTER-BUILD-PROMPT.md
6. Actual available technical guide25, with corrections below: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/tasks/plans/25-TECHNICAL-ARCHITECTURE-GUIDE.md
7. Deeper backend specification18: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/tasks/plans/18-BACKEND-PRODUCTION-BUILD.md
8. Platform setup: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/README.md
9. Hard gates: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/tasks/todo.md
10. Preserved directives: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/platform/tasks/directives
11. Plans, including this owner's exact P0-HANDOFF.md copy after merge: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/platform/tasks/plans
12. Follow-ups: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/platform/tasks/follow-ups
13. Audits and immutable past verdicts: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/platform/tasks/audits
14. Blueprint reading order: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/README.md
15. Roadmap: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/05-EXECUTION-ROADMAP.md
16. Feature catalogue: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/02-FEATURE-CATALOGUE.md
17. Gap register: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/04-GAP-REGISTER.md
18. Live CI: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions
19. Live PRs, including the draft: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pulls

**Genuinely unavailable requested originals — owner must supply each exact file:** `platform/tasks/plans/20-BUILD-PROMPT.md`; `platform/tasks/plans/26-MASTER-BUILD-PROMPT.md`; `platform/tasks/plans/27-TECHNICAL-ARCHITECTURE-GUIDE.md`; `platform/tasks/plans/28-SKILL-FIRST-RULE.md`. They were absent from the repository and available uploads; no reconstruction, renaming24→26 or25→27, or invented original is supplied. Existing18/24/25 and historical plans are kept. The full current instruction set is copied byte-identically to `platform/tasks/plans/P0-HANDOFF.md`.

**All non-200 candidates are explicit:** root `blob/main/HANDOFF.md` was404 before this PR creates it; final acceptance requires its post-merge200. `commits/main` returned429 in both recon and parent checks, so it is not in the reading list; use Git/GitHub API for commit provenance. No other candidate failed. Recon evidence is preserved under `platform/tasks/docs/P0-handoff/`.

```text
Resume Institution OS from HANDOFF.md. Read it first, then
platform/PROGRESS.md. Continue at P1. One gate proven before the next
begins. Confirm the current state against the live repository before
starting any work. Do not trust any status not backed by pasted output.
```

## 3. EXACT CURRENT STATE

Verified assembly snapshot: 2026-12-03T07:18:16Z, refreshed for the pushed draft below. A document cannot contain the hash of its own future merge: this is the last fully verified main snapshot, not a claim that the handoff docs were already merged. The handoff PR's append-only final receipt records the new docs merge SHA, exact main CI run/jobs, and merged-main HTTP results; check live main before work.

| Field | Verified value |
|---|---|
| Accepted main SHA | `8c849f3344bbdadab781aa5a6a6e218946795089` |
| Last merge | PR8, `Merge pull request #8 from S4syedRauf/step/P0-ledger-reconciliation`; commit2026-12-03T06:51:11Z, PR merged06:51:12Z |
| Actual main platform-ci | `47053229874`, head8c849f3344bbdadab781aa5a6a6e218946795089, conclusion`success` |
| Actual main jobs | test144070110747`success`; compose-e2e144070111204`success` |
| Main root suite | 298 tests /31 files, failed0/pending0 |
| Main web suite | 78 tests /12 files, failed0/pending0 |
| Main browser | Chromium7/7; failed/skipped/retry/flaky0; both token-contamination and genuine-expiry negative controls; browser-signin proven/11 covering tests |
| Main trust | proven12 / failing0 / unverified3: config-versioning, consent, classification |
| Migrations | 13 SQL files; highest`0013_schema_fingerprint_v2.sql`; next free0014 |
| Open PRs | Initial recon0; after preservation1: PR9, OPEN and draft. During handoff PR review there are2; after its merge PR9 remains open unless live state changes. |
| Partial P1 branch | `step/P1-request-spine`, pushed head`c33be09a23fa7c022c5615f5e8924eb39e24534d`; implementation`f8b3dbc05c3725ddf74f87c8d50d66c96edb2e0b` |
| Partial P1 actual CI |47057353033 overallfailure; test144083960058 failure only at stale-evidence equality; compose144083960464 success, genuineChromium7/7/bothcontrols. No rerun/import/merge. |
| Partial P1 local proof | root306/32files; web78/12files; failed0/pending0; typecheck/lint/DBbuild/APIbuild/webbuild/diffcheck0. Four existing web lint warnings. Not main counts. |
| Formal master phases accepted | P0 only:1/14=7.14%. This is phase-count progress, not feature coverage, effort or production completion. |
| Data | Synthetic only;8 domain tables plus schema_migrations metadata; no real-data authorization |

Raw main CI contains:

```text
UNIT EXIT STATUS: root=0 web=0
NEGATIVE CONTROL: localStorage token contamination was rejected
NEGATIVE CONTROL: genuine expired signed token -> API 401
7 passed (2.1m)
ACCEPTANCE: browser-signin = proven; 11 covering tests
readiness with postgres stopped: 503 after 234ms
ASSERT OK: the API never restarted (RestartCount 0, StartedAt unchanged) and 503 arrived in 234ms
```

234ms is one credible synthetic observation, not a latency certification or closure of the earlier invalid negative timings. Main/final handoff proof is CI-only for Docker/Chromium; no local browser result is claimed.

NOT production ready. No real student data may be loaded.

## 4. COMPLETED

Only master24P0 is a closed formal phase. Wider blueprint Gate0 remains **Partial**; Gates1–5 are not started. The following API-reverified merged-PR history is exhaustive as of assembly; automatic shared-history PR states are not invented green merges.

| Gate / record | PR and exact title | Head branch | Merge SHA | Actual proving CI and caveat |
|---|---|---|---|---|
| S0 bootstrap |1 — docs(programme): S0 environment probe and programme bootstrap | step/S0-programme-bootstrap |11384e8dff3163d2a3a54588f223e10f1ee25ff2 |46693848641 PR success;46693830790 push success |
| S0 ledger closure |2 — docs(programme): record verified S0 ledger closure | step/S0-ledger-closure |66c8f8d1b81e16aa3f34c164daa0781f6fb4283c |46696355632 PR success;46696290202 push success |
| S1 authorization history |3 — docs(programme): authorize S1 and record the baseline blocker | step/S1-authorize-browser-auth |b443bb185f4e3603758cf6ffd4a60cc25bb1e11b |46701770453 push success;46701782925 PR failure. Automatically integrated through later shared history; do not call its PR green. |
| S1 real browser / re-stamp history |4 — fix(auth): require real browser sign-in and expiry evidence in compose CI | step/S1-real-browser-auth |00c67201ef5179f85696c55d9dadbf2a7b69e0db |47038046106 overall failure: test failure, compose success. Automatically integrated via PR6; direct final-head green absent. Later accepted main47053229874 proves integrated browser7/7. |
| P0 numeric repair, not yet whole P0 |6 — P0: correct restored audit numeric ordering; prove stability and restamp | step/P0-restore-probe |f926c5c304e017d2feca0690ea0030bfdb7c06f0 |47042851289 success. Actual main47043501543 then failed distinct restoreMs0; original red retained. |
| P0 timing repair and NEW ten-run acceptance |7 — P0: repair restore-drill elapsed timing without weakening integrity | step/P0-restore-timing |9ffbc58fcf308ec73deee72a7ea4f24cabcc3ab1 |47050650203 exact-head success; actual main47051398643 success; NEW ten298/78full greens on unchanged source. |
| P0 ledger reconciliation / accepted continuation |8 — P0: reconcile proven green-main closure and P1 continuation | step/P0-ledger-reconciliation |8c849f3344bbdadab781aa5a6a6e218946795089 |47052582877 exact-head success; actual main47053229874 success, both jobs. |

PR5 was a closed-unmerged trigger experiment, not omitted from the merged table. No P1 phase is completed by this handoff or PR9.

| Gate0 trust-spine component actually proven | Current evidence | Closure boundary |
|---|---|---|
| Tenant/campus/guardian isolation, forged context and privilege negatives; bearer/default deny | `platform/db/test/rls.test.ts`, `platform/apps/api/test/`; integrated main47053229874 root298/web78 | Mechanism proof, not consent or all future tables |
| Append-only chained audit / authz-state integrity / schema fingerprint | `platform/db/migrations/0003_audit.sql`,0010–0013; `platform/scripts/authz-state-lib.ts`; trust audit-tamper/audit-anchor/authz-state-integrity proven | Local/synthetic mechanism, not external immutable operational storage |
| Real OIDC browser sign-in | `platform/ops/e2e/browser-signin.spec.ts`, PR4 history integrated by6/7/8; main47053229874 Chromium7/7 | CI-only7proofs and both negative controls |
| Restore drill + local-directory anchor/rollback/reconciliation | `platform/ops/backup-restore-drill.sh`, `platform/db/test/restore-drill.test.ts`, `platform/db/test/anchor.test.ts`; PR6/7 repairs/main47053229874 | Synthetic restore/anchor mechanisms; off-host encrypted backup and separate append-only anchor gates remain OPEN |
| P0 stabilization | PR6 numeric repair plus PR7 monotonic timing correction; `platform/tasks/audits/P0-TIMING-ACCEPTANCE-2026-12-03.md` and P0 archives | NEWtenfull298/78greens/326non-doc hashes unchanged; P0 accepted, widerGate0 not accepted |

Pre-programme components predate the numbered PR history; no fictitious original component PR is assigned. Their current integrated evidence is the stated actual main CI. Original past failure/acceptance text remains unchanged.

## 5. IN PROGRESS

**P1 is partial, unmerged and unaccepted.** Draft PR9: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pull/9 . It is titled **DRAFT / NOT MERGEABLE**, never to be merged as a completed P1. Last locally completed sub-item: tenant transaction boundary with8tests; next attempt: verify the draft's actual CI and satisfy genuine-source evidence, then the remaining request-spine contracts. Actual CI47057353033 is FAILURE: test144083960058 fails only stale-evidence equality; compose144083960464 SUCCESS with7/7Chromium/bothcontrols. Exact record: `platform/tasks/docs/P0-handoff/P1-DRAFT-CI-RECEIPT.md`; original PR body/head unchanged, append-only receipt7371019923. It was not rerun and no output import occurred.

- FullP1 still missing: typed stable errors; actual cursor clamp/follow on all lists; durable exact-body one-row idempotency; live permission enforcement and every-route metadata; direct-pool lint; Spike UI/contract/real CI e2e. Existing error envelope and RLS are not substitutes for the missing P1 gate.
- New transaction source invalidates old browser digest. Original cache/input remain unchanged. Local preview11/0/4 with `browser evidence code digest is stale`; full strict pnpm verify/P1 acceptance is not claimed. Preserve first real CI refusal; no rerun for green. Only genuine same-run passing reports/envelope through unchanged generators can authorize a re-stamp.
- P1-F01 frontend environment: managed tools were bound to a different fictional demo at `/home/ubuntu/institutionos` with auto_publish=true; matching product attach capability was unavailable. Do not edit, rebind or publish that unrelated demo. Supply a matching product-bound development environment before UI execution. It is not a GitHub collaborator or backend code failure.
- P1-F02 durable replay design: no safe existing non-audit store. Independent proposed0014table/renumbering is **not adopted**. Resolve allocation conflict with P2fixed0014–16, classification-before-new-PII, response retention/erasure, RLS/account scoping and restore coverage first. Never store future personal-response bodies in append-only application-audit detail. Original rejected discovery/review remain gzip-preserved and in the96-file archive.
- Existing oversize contract conflict: relationship101/audit201 currently expects422, while master24 requires clamping100000. Record an intentional authorized contract transition without weakening malformed/nonpositive/fractional/nonfinite refusals. Existing semantic+trigger audit events also need explicit reconciliation with exactly-one invariant; do not silently delete red-team expectations.
- `B0-F01-trust-report-portability.md`: PARKED, genuine CI JSON embeds absolute paths. Existing unchanged-generator exact-CI-root replay is the workaround; original CI-root evidence worktrees are deliberately retained, not force-cleaned. Fix separately with a negative test/re-stamp.
- `B0-F02-restore-audit-probe.md` has historical DIAGNOSIS PROVEN / CLOSURE PARTIAL and old holds in its status line. These are retained snapshots, superseded by P0 numeric+timing repair/NEWten/main proof in the authoritative ledger, **not** a newly open numeric defect. The earlier causeUNKNOWN paragraph is historical; measured cause was text-sort alias99 versus numeric232. S2-specific no-op/plausibility negative control is still absent, not certified by other restore checks.
- `P0-F03-readiness-clock.md`: OPEN byP12; invalid -432/-125ms timing evidence, causeUNKNOWN. Later positive219/234ms observations do not close it. No owner decision needed; prove instrumentation before operational certification.
- Remote debris initially `batch-a-ledger-safety` only outside main/merged-PR heads; now add draft`step/P1-request-spine` and temporary docs`step/P0-handoff` until merged. No branch is deleted or blindly merged. The sole initial TODO/FIXME-without-recognized-step hit is plan18:158's rule/example `TODO(B7)`, not an unowned runtime TODO.
- Root `AGENTS.md` refers to `tasks/SKILL.md`, which is absent at root; actual tracked authoritative file is `platform/tasks/SKILL.md`. Historical platform/HANDOFF.md and old changelog resume snapshots are preserved but do not override this ROOT handoff/current ledger/owner plan.
- Four unavailable governing originals are listed in section2; owner must supply originals, not reconstructed substitutes.
- HARD GATES remain: genuinely off-host encrypted/versioned backup restored; separate append-only anchor store with PutObject-only credential and verification; reconciliation in operational workflows; consent/classification/config versioning; P12hardening/P13verdict. No real data.

Preserved P1 source, directive, plans, original reviews, response and raw evidence exist on the pushed draft. Handoff main also carries the P1 documentary evidence and original directive for cross-account continuity; it deliberately carries **no P1 runtime/test source**. Use `platform/tasks/docs/P1/EVIDENCE-INDEX.md` and `P1-partial-transaction-evidence.tar.gz` (96files, sha256`4fd66897ef197f7ee33e0def9dcff2a793230e6bb8caa0323b30b3ab502563ac`). P0/PR8/main receipts and five recon lanes are losslessly archived in `platform/tasks/docs/P0-handoff/`.

## 6. TO DO NEXT — START AT P1

The owner required completing the handoff before any next feature. The later 2k-credit note explicitly says not to rush, not that unproven gates can be skipped. Resume the phase sequence only after the handoff PR and its actual main CI are green.

- **P1 — Request spine:** one-row identical-response idempotency replay and real100000page clamp/follow, transaction-local non-leak, stable codes, permissions, pool lint; backend+contract+SpikeUI+real e2e.
- **P2 — Consent/classification/retention (planned0014–16):** append-only consent/withdrawal state, throwing assertConsent, unrelated guardian refused; every PII column classified, no person creation.
- **P3 — People/household/guardianship/custody (0017–20):** no minor before consent; immutable identity/tenant fields; server-side403custody restriction while permitted guardian succeeds.
- **P4 — Academics/enrolment (0021–24):** dated enrolment periods preserve sectionA membership before mid-year transfer toB.
- **P5 — Offline attendance/sync (0025–26):** triple replay unchanged, deterministic conflict winner with loser preserved, server priority, no older overwrite, backdate permission/audit, enrolment refusal and batch clamp.
- **P6 — Money/W1 (0027–31):** exact minor units/numeric, double-entry reconciliation, reversing cancellations, deduped gateway reference, exact100.00three-way split and evidenced claim-state transitions.
- **P7 — Assessment/results/W4 (0032–34):** versioned grading/reissue, void-not-delete marks, publication state machine, measured p95 at50× against300ms.
- **P8 — External audit anchor (0035):** superuser rewrite+rehash passes local chain but fails genuine external anchor; three-day outage surfacesunanchored_count, sourced store/cost.
- **P9 — Communications/W2:** custody-suppressed delivery, dedupe, exact bidirectional reconciliation of parent access view against audited access.
- **P10 — Office/W5/qualityW11/reporting/merge:** import400→380created/20row-reasonfailures, duplicate-free retry, reversible manifested merge, versioned quality, explicit report truncation.
- **P11 — Integrations:** cited/date-stamped external contracts, network-disabled suite, honoured10stimeout/retry/backoff/breaker, invalid and replayed webhook refusals.
- **P12 — Production hardening:** no PII logs, off-host encrypted/versioned restore+DR, measured RPO/RTO, zerohighaudit, secret scan, ASVSL2/red-team/load/rollback and every-table isolation evidence.
- **P13 — Exact production verdict:** one critical unproven item means `NOT PRODUCTION READY — blockers: <numbered>`; never average.

These are master24 planned numbers, not permission to renumber applied or future allocations silently to accommodate idempotency. No new migration was created by P1 draft or handoff.

## 7. HOW TO CONTINUE

First five commands, **literal owner text preserved**:

```sh
git fetch origin && git checkout main && git pull
read platform/PROGRESS.md
pnpm install --frozen-lockfile
pnpm typecheck && pnpm lint && pnpm test    # record the baseline first
write platform/tasks/directives/P1-request-spine.md BEFORE any code
```

Execution clarification, not replacement of the owner's block: `read`/`write` mean the agent's file tools, not Bash's input builtin or the Unix terminal-message utility. The workspace/package.json is under `platform`, not repository root: keep the repo root for Git/file operations, and use `cd platform` before the three pnpm operations (or equivalent pnpm --dir platform). Re-read/update the already preserved P1 directive; do not overwrite it as if no partial work exists. Read `platform/tasks/SKILL.md` and all relevant skills before planning/code; first confirm current live repository/PR9/main state.

Verified ground truth not to re-derive by guesswork:

- Highest migration0013/next free0014,13SQLfiles. Existing8domain tables: tenant, org_unit, tenant_idp, person, account, role_grant, relationship, audit_event; schema_migrations is metadata, not a ninth domain module.
- Every new tenant-data table needs tenant_id, ENABLE and FORCE ROW LEVEL SECURITY, USING/WITH CHECK policy on `current_setting('app.tenant_id')::uuid`, negative tests and per-column classification. Copy current migrations, never edit applied ones.
- `set_config` third argument is **true**, transaction-local. Tenant/account derive from DB identity `(issuer,subject)`, never token/body/header input. Main helper remains withTenant; draft adds canonicalwithTenantTx and same implementation alias.
- Main baseline298root/31files+78web/12files, no failed/pending; partial branch306root/32files+78web/12files. Never mix the counts or regress either. Main has four known web warnings/zero errors.
- Actual stack: Node22/pnpm11.25.0; NestJS/Fastify modular monolith, TypeScript/raw parameterizedpg, PostgreSQL17forcedRLS, jose/Keycloak; React19/Vite/MUI/Spike/oidc-client-ts in-memoryPKCE. No new ORM/UI/state/auth/test runner or product Python tooling. Handoff/evidence scripts outside product are provenance utilities, not runtime dependencies.
- Guide25 contains aspirational/incorrect claims: Zod.max rejects, not clamps; no live RequirePermission guard/decorator yet; cursor lists absent; field_classification table absent. It cannot override code/raw proof. Master24's281baseline is historical; actualmain298/78.
- Root pnpm build is web-only. Supported production compilation is `pnpm --filter @ios/db build && pnpm --filter @ios/api build`, already enforced by Dockerfile25. Do not resolve source exports against stale dist declarations or hand-edit generated dist.
- Root Vitest global setup recreates **synthetic ios_test only**. Never run two local DB suites simultaneously. Docker unavailable here; Playwright/compose proof runs in existing CI job, not a local claim.
- Do not hand-edit `trust/checks.json`, generated browser envelope or trust JSON. Fresh outputs must come only from genuine evidence/generators; the source fingerprint includes root platform-ci.yml, runtime/tests/config and excludes docs/generated/evidence. Tracked-file enumeration matters: stage/commit a new test before computing its definitive digest.
- **One gate proven before the next begins.** Green-but-unmerged or locally passing draft is not phase completion. Watch exact head CI, merge only every-job-green, then prove actual merge main CI before dependent work.

## 8. RULES THAT DO NOT CHANGE

Authoritative rules: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/tasks/SKILL.md . Current controlled-stop scope is copied to `platform/tasks/plans/P0-HANDOFF.md`; it supersedes older continuous-work/ask menus for this session. Future phase order/invariants remain in master24/guide25, with missing originals explicitly named.

Immutable hand-authored `platform/trust/checks.json` SHA256`a95262325d8c66e584ac7426132d65365adaf8b5cb965f602065a05f038eafc5`. Generated files may be written **only by generators from genuine CI evidence**, never manual edits, invented status/metadata, changed selectors or narrowed fingerprint. Preserve raw evidence, original PR body and past audit verdicts; append new receipts instead of changing them.

Never weaken, skip or delete tests for green; never rerun red CI for luck; never merge a red branch; never edit applied migrations, force-push or rewrite pushed history. Never commit .env, .tmp/, secrets or real data; never create person data before consent/classification; never claim Docker/browser results from an environment that lacks them. Keep tenant data behind DB-derived identity and forcedRLS; parameterize SQL; no PII in logs/audit values; no cross-project demo edits. Only Spike Admin UI System, Spike Admin group, existing vendored provenance.

The P1 draft-preservation exception is explicit owner E4 authority to keep incomplete work recoverable, **not** pnpm verify/P1 acceptance or permission for a red merge. Docs-only handoff follows the normal strict local/CI gates. No destructive cleanup or reset is part of handoff.

## 9. SKILLS TO APPLY

The following is **A-R5's table verbatim**,128installed skills, individually reasoned with≤8words. Its APPLY/NOT APPLICABLE dispositions describe that read-only recon lane. They do not override the parent's already-applied P1 scan or mean no commit/review/parallel work happened in this task; parent-specific additions follow the table.

| Skill | Disposition | Reason |
|---|---|---|
| accessibility | NOT APPLICABLE | No accessibility change requested |
| agent-development | NOT APPLICABLE | No agent definitions requested |
| agent-md-refactor | NOT APPLICABLE | No agent instruction refactor |
| agentic-eval | NOT APPLICABLE | No evaluator pipeline requested |
| ai-seo | NOT APPLICABLE | No search visibility work |
| automation-and-scheduling | NOT APPLICABLE | No recurring automation configured |
| azure-role-selector | NOT APPLICABLE | No Azure permissions work |
| backtesting-frameworks | NOT APPLICABLE | No trading backtesting |
| builtin-llm-models | NOT APPLICABLE | No bulk LLM calls |
| careful | APPLY | Preserve shared resources; no destructive commands |
| chrome-devtools | NOT APPLICABLE | No browser debugging required |
| ci-cd-and-automation | NOT APPLICABLE | No CI setup requested |
| claude-md-improver | NOT APPLICABLE | No CLAUDE maintenance requested |
| code-documenter | APPLY | Preserve reproducible evidence formatting |
| code-reviewer | NOT APPLICABLE | No code review requested |
| color-palette | NOT APPLICABLE | No color system work |
| content-modeling-best-practices | NOT APPLICABLE | No Sanity content model |
| cowork-plugin-customizer | NOT APPLICABLE | No Cowork plugin customization |
| data-analysis | NOT APPLICABLE | No analytical data deliverable |
| data-api | NOT APPLICABLE | No structured data retrieval |
| data-backup-restoration | NOT APPLICABLE | No backup restoration question |
| debugging-and-error-recovery | NOT APPLICABLE | No fix or debugging requested |
| deep-research | NOT APPLICABLE | No external research needed |
| dispatching-parallel-agents | NOT APPLICABLE | No parallel agents dispatched |
| edtech-platform-research | NOT APPLICABLE | No platform research requested |
| emil-design-eng | NOT APPLICABLE | No interface polish requested |
| example-skill | NOT APPLICABLE | No skill template requested |
| excalidraw | NOT APPLICABLE | No Excalidraw artifact |
| excalidraw-diagram-generator | NOT APPLICABLE | No editable diagram |
| excel-generator | NOT APPLICABLE | No spreadsheet deliverable |
| final-release-review | NOT APPLICABLE | No release review requested |
| finance-pro-playbooks | NOT APPLICABLE | No financial analysis |
| financial-analysis | NOT APPLICABLE | No financial data retrieval |
| finishing-a-development-branch | NOT APPLICABLE | No branch integration requested |
| game-asset-catalog | NOT APPLICABLE | No game asset work |
| gemini-api | NOT APPLICABLE | No Gemini integration |
| gemini-live-api-dev | NOT APPLICABLE | No Gemini realtime app |
| git-attribution | NOT APPLICABLE | No commit attribution needed |
| git-commit | NOT APPLICABLE | No commit requested |
| git-workflow-and-versioning | APPLY | Preserve branch and uncommitted work |
| github-gem-seeker | NOT APPLICABLE | No replacement tooling search |
| github-integration | APPLY | Use authorized GitHub read-only CLI |
| google-cloud-waf-cost-optimization | NOT APPLICABLE | No Google Cloud cost work |
| google-cloud-waf-operational-excellence | NOT APPLICABLE | No Google Cloud operations |
| google-workspace-integration | NOT APPLICABLE | No Workspace operation |
| gsap-core | NOT APPLICABLE | No animation implementation |
| gsap-plugins | NOT APPLICABLE | No GSAP plugins |
| gws-best-practices | NOT APPLICABLE | No gws CLI operation |
| handoff | NOT APPLICABLE | No device transfer requested |
| huggingface-datasets | NOT APPLICABLE | No dataset management |
| hyperframes-keyframes | NOT APPLICABLE | No HyperFrames composition |
| image-processing | NOT APPLICABLE | No image processing |
| imagegen | NOT APPLICABLE | No visual asset generation |
| internet-skill-finder | NOT APPLICABLE | No external skill discovery |
| ios-step | APPLY | Respect Institution OS ledger evidence |
| kkday | NOT APPLICABLE | No travel booking |
| knowledge-synthesis | NOT APPLICABLE | No multi-source synthesis |
| langchain-architecture | NOT APPLICABLE | No LangChain application |
| lesson-learned | NOT APPLICABLE | No retrospective requested |
| manus-api | NOT APPLICABLE | No Manus API integration |
| manus-config | NOT APPLICABLE | No Manus configuration |
| manus-tasks | NOT APPLICABLE | No task management operation |
| marketing-ideas | NOT APPLICABLE | No marketing work |
| memory-recall | NOT APPLICABLE | No historical memory search |
| mermaid-diagrams | NOT APPLICABLE | No diagram requested |
| microsoft-code-reference | NOT APPLICABLE | No Microsoft API work |
| microsoft-docs | NOT APPLICABLE | No Microsoft documentation needed |
| ml-pipeline | NOT APPLICABLE | No machine learning pipeline |
| mongodb-schema-design | NOT APPLICABLE | No MongoDB schema work |
| mongodb-search-and-ai | NOT APPLICABLE | No MongoDB search work |
| muapi-cinema-director | NOT APPLICABLE | No cinematic video work |
| music-prompter | NOT APPLICABLE | No music generation |
| n8n-mcp-tools-expert | NOT APPLICABLE | No n8n workflow operation |
| n8n-node-configuration | NOT APPLICABLE | No n8n node configuration |
| nothing-design | NOT APPLICABLE | No Nothing design request |
| office | NOT APPLICABLE | No Office document editing |
| office-documents | NOT APPLICABLE | No Office artifact |
| payment | NOT APPLICABLE | No payment operation |
| performance-optimization | NOT APPLICABLE | No performance regression |
| persistent-computing | NOT APPLICABLE | No persistent service deployment |
| plantuml-ascii | NOT APPLICABLE | No PlantUML conversion |
| prompt-engineer | NOT APPLICABLE | No prompt redesign |
| puppeteer-skill | NOT APPLICABLE | No Puppeteer automation |
| push-to-github | NOT APPLICABLE | No push requested |
| read-special-images | NOT APPLICABLE | No dense image reading |
| refactor | NOT APPLICABLE | No source refactor |
| remotion | NOT APPLICABLE | No video production |
| secops-hunt | NOT APPLICABLE | No security threat hunt |
| selenium-skill | NOT APPLICABLE | No Selenium automation |
| session-self-config | NOT APPLICABLE | Existing GitHub access works |
| similarity-search-patterns | NOT APPLICABLE | No vector similarity search |
| similarweb-analytics | NOT APPLICABLE | No traffic analytics |
| skill-creator | NOT APPLICABLE | No skill modification |
| slides | NOT APPLICABLE | No presentation deliverable |
| slo-implementation | NOT APPLICABLE | No SLO work |
| spark-optimization | NOT APPLICABLE | No Spark workload |
| spec-driven-development | NOT APPLICABLE | No feature specification |
| sql-optimization-patterns | NOT APPLICABLE | No SQL optimization |
| sql-queries | NOT APPLICABLE | No SQL execution |
| stable-baselines3 | NOT APPLICABLE | No reinforcement learning |
| supabase | NOT APPLICABLE | No Supabase operation |
| support-policy | NOT APPLICABLE | No product support request |
| sympy | NOT APPLICABLE | No symbolic mathematics |
| systematic-debugging | APPLY | Retain observed failures before hypotheses |
| tailscale-network | NOT APPLICABLE | No tailnet connection |
| tailwind-design-system | NOT APPLICABLE | No Tailwind work |
| test-driven-development | NOT APPLICABLE | No implementation or tests |
| ticketmaster | NOT APPLICABLE | No event discovery |
| torch-geometric | NOT APPLICABLE | No graph neural network |
| touchpoint-contacts | NOT APPLICABLE | No contact operation |
| triggers | NOT APPLICABLE | No condition monitoring |
| trip | NOT APPLICABLE | No travel planning |
| tts-prompter | NOT APPLICABLE | No speech generation |
| typst-pdf-maker | NOT APPLICABLE | No PDF deliverable |
| vector-index-tuning | NOT APPLICABLE | No vector index |
| verification-before-completion | APPLY | Require fresh evidence before claims |
| video-generation | NOT APPLICABLE | No video creation |
| vscode-ext-localization | NOT APPLICABLE | No extension localization |
| web-design-engineer | NOT APPLICABLE | No frontend implementation |
| web-design-reviewer | NOT APPLICABLE | No layout audit |
| web-perf | NOT APPLICABLE | No web performance audit |
| webdev | NOT APPLICABLE | No website development |
| webdev-seo | NOT APPLICABLE | No SEO changes |
| webdev-worklocally | NOT APPLICABLE | No Local First development |
| workflow | NOT APPLICABLE | No Workflow DevKit service |
| workflow-composer | NOT APPLICABLE | No workflow composition |
| writing-plans | NOT APPLICABLE | No implementation plan |
| writing-skills | NOT APPLICABLE | No skill editing |

A-R5 mapping verbatim:

| Programme mapping | Concern | Installed skills | Status |
|---|---|---|---|
| P1 | requesttx / pagination / idempotency / permission / error | code-documenter; ios-step; verification-before-completion | Mapping only; no implementation claim |
| P5 | offline / conflict | careful; git-workflow-and-versioning; systematic-debugging | Mapping only; no P5 execution claim |
| P8 | anchor / tamper | github-integration; git-workflow-and-versioning; verification-before-completion | Mapping only; no P8 execution claim |

**Parent continuation corrections/additions:** always redo the complete installed inventory before phase work and load relevant bodies before planning, not retroactively. P1 requires test-driven-development (including writing-good-tests), code-reviewer/spec-compliance/receiving-feedback, systematic-debugging, writing-plans and the Git/verification skills; the phase's full prior128/25APPLY/103NOTAPPLICABLE scan is `platform/tasks/docs/P1/P1-SKILL-SCAN-2026-12-03.md`. Pagination/error/idempotency/permission semantics come from master24 plus actual code, not generic ORM/framework examples. P5 particularly needs test-first replay/reorder/concurrency/loser-retention proof and careful shared-state orchestration; no installed skill substitutes for the distributed-systems gate. P8 needs test-first superuser-rehash attack, independent external verifier/storage/credential threat model, source-backed store research (deep-research), and exact Git/CI provenance; a local-directory publisher or finance/audit-named skill is not operational anchor closure.

For a P1 frontend slice load webdev and web-design-engineer/accessibility only in the correctly bound product environment, with Spike precedence. For parallel tasks load dispatching-parallel-agents/workflow-composer; independent read lanes may run together, shared-file writes and dependent work stay serial. Git-attribution's explicit Device-only condition was false in this Sandbox, so no false applicability claim. Generic approval menus yield to the owner's explicit phase/draft/docs-PR instructions. Different accounts may have different installed skills; source requirements and in-repo trust-first rules remain authoritative.

## 10. WHAT IS NOT BUILT

Still only **8 domain tables**. No student-facing module; no admissions, custody, attendance, fees, results or integrations. A school cannot yet run on this platform.

Existing person/account/authz reads and fictional shell screens are not these missing domain modules. The separately hosted fictional-data demo is not the production product, deployment proof, school system or authorization to load real data. Consent/classification/config versioning are unverified; external anchor/backup/DR and production-hardening/P13 remain unproven.

## 11. RESUME INSTRUCTION

```text
Resume Institution OS from HANDOFF.md. Read it first, then
platform/PROGRESS.md. Continue at P1. One gate proven before the next
begins. Confirm the current state against the live repository before
starting any work. Do not trust any status not backed by pasted output.
```

Skills: Applied in-repo trust-first rules, evidence documentation, test/review/debugging and verified Git integration to this handoff and bounded partial preservation. Not-applied skill dispositions are explicit in the verbatim recon inventory and phase-specific scan; no unrelated feature or production claim is implied.
