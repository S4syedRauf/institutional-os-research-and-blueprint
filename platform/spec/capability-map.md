# Capability Map: institution-os (codename)

Source blueprint: `11-blueprint-v3/01-BLUEPRINT.md` (Parts 5 and 6), `11-blueprint-v3/02-FEATURE-CATALOGUE.md` (§2), `11-blueprint-v3/05-EXECUTION-ROADMAP.md` (§1 and §2).
Method: `addyosmani/agent-skills` → `spec-driven-development` Phase 0 (scope check). The request "build the platform" bundles many independently testable capabilities, so it is decomposed into modules first. Module ids are stable and never renamed.

Codename rule: the product ships as **institution-os** until the naming gate in `01-BLUEPRINT.md` §2.3 clears. Rule: no brand string outside one config file. **Not yet true:** `packages/config/brand.ts` does not exist; the codename currently appears in `apps/web/src/config/theme.config.ts` and `apps/web/index.html` (tracked as a known gap).

## Modules

| Module id | Gate | Responsibility | Depends on |
|---|---|---|---|
| `tenancy` | 0 | Group → Institution → Campus → Unit hierarchy, org-path, PostgreSQL RLS, CI negative isolation tests | — |
| `identity` | 0 | OIDC token verification (Keycloak/ZITADEL/any IdP), accounts, sessions, institution IdP federation, passkeys at the IdP | tenancy |
| `authz` | 0 | Relationship authorisation (guardian-of, teacher-of, warden-of, member-of, designated-lead-for) + role grants scoped to an org-path; today enforced only by PostgreSQL RLS and the reach functions (`app.reach()`, `app.admin_reach()`, `app.related_persons()`); no shared `check()` function exists, and `authz/model.fga` is a contract that nothing executes yet (T-2.4 adds a model test) | tenancy, identity |
| `audit` | 0 | Append-only, hash-chained, tenant-visible audit ledger for restricted reads, exports, support sessions, config changes | tenancy |
| `config-versioning` | 0 | Typed, effective-dated, non-overlapping configuration (grading schemes, fee rules, forms) inheritable by org-path | tenancy, audit |
| `consent` | 0 | Purpose-bound consent records, withdrawal propagation, evidence | tenancy, audit, people |
| `classification` | 0 | Data classes (public / internal / restricted / sealed) enforced at the API boundary | authz, audit |
| `ops-trust` | 0 | Backup + restore drill script, health and status endpoint | tenancy |
| `design-system` | 0 | Spike Admin UI System based component layer, accessibility gates. **Started (UI1):** core vendored at 9d6b5f2 in `apps/web`, shared blocks in `apps/web/src/components/ios`, conformance tests | — |
| `people` | 1 | Person, Household, Relationship, ExternalIdentifier (APAAR/PEN/UDISE/UPN) with provenance, custody rules | tenancy, authz, audit |
| `academic-structure` | 1 | AcademicYear, Term, Programme, Class, Section, Enrolment, rollover with preview | people, config-versioning |
| `attendance` | 1 | Register, codes, daily/period sessions, offline-first "all present + exceptions" | academic-structure |
| `cover` | 1 | Cover Autopilot (W3) with fairness ledger and lesson handoff | academic-structure, attendance |
| `assessment` | 1 | Gradebook, report-card designer (2 board presets) | academic-structure, config-versioning |
| `fees` | 1 | Fee structures, invoices, UPI AutoPay, receipts, family wallet | people, config-versioning |
| `messaging` | 1 | Channel waterfall push → WhatsApp → SMS → IVR, translation | people |
| `deadlines` | 1 | Deadline Engine (W4) | messaging |
| `office-desk` | 1 | Bulk work surface, saved views (W5) | people, academic-structure |
| `documents` | 1 | TC, bonafide, certificates with QR verification | people, audit |
| `continuity` | 1 | Continuity Passport (W9): one-click full export in open formats | all Gate 1 modules |
| `web-app` | 1 | Staff/Command/Admin web surfaces built on `design-system` | identity, all APIs |

Gates 2 to 5 (admissions, data-quality engine, scheme ledger W1, HE core, governance W6 …) are added to this table when Gate 1 exit criteria are green, per the capital rule in `05-EXECUTION-ROADMAP.md` §1.

## Dependency direction

```
tenancy ─┬─ identity ── authz ── classification
         ├─ audit ─┬─ config-versioning
         │         └─ consent (needs people)
         └─ ops-trust
people ── academic-structure ─┬─ attendance ── cover
                              ├─ assessment
                              └─ office-desk
people ─┬─ fees
        ├─ messaging ── deadlines
        └─ documents
```

## Build order

Gate 0: `tenancy` → `audit` → `identity` → `authz` → `config-versioning` → `classification` → `people` (minimal Person, needed by consent) → `consent` → `ops-trust` → `design-system` (UI1 shell done, see CHANGELOG 0.2.0-web-shell).
Gate 1: `people` (full) → `academic-structure` → `attendance` → `web-app` first screens → `cover` → `assessment` → `fees` → `messaging` → `deadlines` → `office-desk` → `documents` → `continuity`.
