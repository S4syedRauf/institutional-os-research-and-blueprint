# Institution OS — The Backend Production Build
## The Final Execution Document

**Prepared as:** Principal Engineer & Prompt Architect review
**Date:** 1 December 2026
**Subject repository:** `S4syedRauf/institutional-os-research-and-blueprint`, path `platform/`
**Verified against:** `main @ 66c8f8d`, PR #4 `@ 9fea9c3`, live Actions API, live migration and controller inventory.

---

# §0 — Read this before anything else

## 0.1 The premise needs correcting, and it changes the plan

The brief says *"the frontend has been built, now build the remaining backend."* I verified the repository rather than accepting that, and the gap is larger than "remaining."

**What actually exists in the backend today — counted, not estimated:**

| Item | Reality |
|---|---|
| API endpoints | **17 total**: 14 `GET`, **3 `POST`** — and those three are `role-grants`, `role-grants/:id/revoke`, `relationships` |
| Domain tables | **8**: `tenant`, `org_unit`, `tenant_idp`, `person`, `account`, `role_grant`, `relationship`, `audit_event` |
| Migrations | `0001`–`0013`, all infrastructure and security. **Not one student-facing business table.** |
| Write paths touching domain data | **1 file** (`authz.controller.ts`) |
| Student, attendance, fees, exams, consent, classification tables | **none** |

**What actually exists in the frontend:**

| Item | Reality |
|---|---|
| Consoles | **6 modules**: overview, org, people, access, audit, auth |
| Pages | **7**: Overview, OrgStructure, People, Relationships, RolesAccess, AuditLedger, SignIn |
| Data source | `select.ts`: `VITE_API_URL` unset → `createMockApi()` demo; set → `createHttpApi()` |
| The contract it speaks | `PlatformApi` — **8 methods**, all **read-only** |

So the accurate statement is:

> **Gate 0 produced a trust spine and a read-only console. There is no school in this system yet.** There is no student, no admission, no register, no fee, no result, no guardian consent. The backend is roughly **5% built against the Gate 1 feature set**, and the frontend is a **read-only viewer of eight demo arrays**.

This is not a criticism of the work — the trust spine is genuinely strong, and building it first was correct. It is a correction of scope so that the plan below is honest about distance.

**Consequence for this document:** the job is not "build the remaining backend." It is **build the domain backend from a proven spine**, in thirteen gated steps, each independently verifiable, each with a copy-paste verification prompt. That is what follows.

## 0.2 Two blocking facts you must resolve first

**Fact 1 — `main` has not moved since S0.** `main` is `66c8f8d`. PR #4 (the entire S1 browser-auth implementation, 7 commits, +1655/−72) is **open and unmerged**. Any backend work branched from `main` inherits a `main` that cannot prove browser sign-in. **Merge PR #4 before step B1.** Instructions are in `17-S1-CLOSEOUT-PROMPT.md`; the one-line version: add a `concurrency:` block keyed on commit SHA to `platform-ci.yml` (there is none today, so every commit runs the whole stack twice and the drill's wall-clock assertions fail under contention), then merge.

**Fact 2 — the hosted demo is not an asset and must not become one.** `institutiono-xj39dusv.manus.space` is a static build of commit `9fea9c3` with `VITE_API_URL` deliberately unset. It runs `createMockApi()` against fictional arrays. It is owner-only, so even its HTTP behaviour is unverified. Treat it as **a stakeholder demo**, nothing else. It has no bearing on production readiness and must never be pointed at a real API until the Gate 1 vertical passes — otherwise you will have a demo-shaped deployment carrying real children's records.

## 0.3 What "production ready" means in this domain — and why it is not a normal definition

Institution OS handles **children's personal data under India's DPDP Act**. That makes the definition of production-ready stricter than uptime and features:

1. **Consent precedes collection.** No student row may exist without a recorded, verifiable guardian consent for the purpose it serves.
2. **Classification precedes access.** Every field carrying personal data must carry a classification label that the access layer reads.
3. **Every mutation is auditable and the audit is tamper-evident.** The chain exists; it must be anchored off-host.
4. **Tenant isolation is proven negatively.** The Gate 0 tests do this. Every new table inherits it or the step fails.
5. **A restore is proven, on synthetic data, before it is ever needed.**

A backend that does all five and has three features is production-ready. A backend with fifty features and none of these is a liability. The step order below is built on that judgement, and it is why **consent and classification come before people** — not after.

---

# §1 — The architecture: exactly what gets built and where it connects

## 1.1 The layer map

Every backend capability in this document is built as one **vertical module slice** through these layers. Nothing crosses layers. Nothing bypasses the spine.

```
┌─────────────────────────────────────────────────────────────────────┐
│  L6  HTTP surface        apps/api/src/<module>/<module>.controller.ts│
│      DTO validation, authz decorator, no business logic             │
├─────────────────────────────────────────────────────────────────────┤
│  L5  Application service apps/api/src/<module>/<module>.service.ts  │
│      Transactions, invariants, audit emission, consent gates        │
├─────────────────────────────────────────────────────────────────────┤
│  L4  Repository          apps/api/src/<module>/<module>.repo.ts     │
│      Parameterised SQL only. Tenant from context, never from input  │
├─────────────────────────────────────────────────────────────────────┤
│  L3  Database (RLS)      platform/db/migrations/00NN_<name>.sql     │
│      PostgreSQL 17. FORCE ROW LEVEL SECURITY on every table         │
├─────────────────────────────────────────────────────────────────────┤
│  L2  Identity & authz    apps/api/src/identity/*, authz/*  [EXISTS] │
│      Keycloak JWT → (issuer,subject) → tenant+account from DB       │
├─────────────────────────────────────────────────────────────────────┤
│  L1  Audit               audit_event + trigger + anchor  [EXISTS]   │
└─────────────────────────────────────────────────────────────────────┘
                       ▲
                       │  consumed by
     apps/web/src/data-access/http.ts  →  PlatformApi (8 methods today)
```

## 1.2 The connection points — precisely "from where to where"

This is the part most build plans leave vague. These are the six real seams:

| # | Seam | From | To | Mechanism |
|---|---|---|---|---|
| 1 | **Browser → API** | `apps/web` (static, nginx) | `apps/api` (Fastify) | `VITE_API_URL` at build time; `Authorization: Bearer <JWT>`; CORS exact-origin allowlist via `registerCors` |
| 2 | **API → Keycloak** | `identity/jwks.ts` | `idp.localhost:8081/realms/ios` | Remote JWKS fetch, cached, `iss`+`aud`+`exp` validated |
| 3 | **JWT → tenant** | `identity/identity.service.ts` | `tenant_idp` → `account` | **Database lookup keyed by `(issuer, subject)`.** Never a tenant claim from the token. This is the security property the whole design rests on. |
| 4 | **Tenant → RLS** | `pool.ts` | every SQL transaction | `set_config('app.tenant_id', …, true)` at transaction start; policies read `current_setting` |
| 5 | **Mutation → audit** | every service | `audit_event` | DB trigger, hash-chained. **Application code never writes audit rows.** |
| 6 | **Audit → external anchor** | `scripts/anchor-*.ts` | off-host store | Daily head-hash commit. **Not yet built (T-1.4).** |

If a new module connects to the system any other way than through these six seams, the step is wrong. That is the rule.

## 1.3 The module anatomy — every step produces exactly this shape

```
apps/api/src/<module>/
├── <module>.controller.ts   L6 — routes, DTOs, @RequirePermission decorators
├── <module>.service.ts      L5 — invariants, consent gate, transaction boundary
├── <module>.repo.ts         L4 — SQL. Tenant-scoped. No string interpolation.
├── <module>.dto.ts          Zod schemas; the single source of request/response types
├── <module>.test.ts         L5 unit tests — invariants and refusals
└── <module>.e2e.test.ts     through createApp(), real Postgres, two tenants

platform/db/migrations/00NN_<module>.sql
platform/db/test/<module>-isolation.test.ts   ← negative test: tenant A cannot see B
platform/db/test/<module>-audit.test.ts       ← every mutation emitted one chained event
```

**Definition of a complete module:** all eight files, all tests green, isolation negative test proving a cross-tenant read returns zero rows **and** a cross-tenant write raises, trust report includes the module, `PROGRESS.md` updated, `CHANGELOG.md` updated.

---

# §2 — Engineering standards (binding, not advisory)

These go into the prompt of every step. They are the difference between a codebase that survives 24 months and one that does not.

## 2.1 Commenting standard

**Rule: comments explain *why*, never *what*.** The code already says what.

```ts
// ❌ REJECTED — restates the code
// increment the counter
counter++;

// ❌ REJECTED — narrates the author's process
// I first tried a JOIN here but it didn't work so I used a subquery

// ✅ ACCEPTED — records a decision that will otherwise be re-litigated
// Consent is checked here and not in the controller because a bulk admission
// creates 400 students in one transaction: the check must run once per student
// inside the transaction, and a controller-level check would let the 400th
// student through on the strength of the first student's consent.
```

Mandatory comment sites — a reviewer must reject the PR if any is missing:
1. **Every database migration**: a header block stating what, why, and the rollback plan.
2. **Every RLS policy**: why this predicate and not a simpler one.
3. **Every non-obvious index**: the query it serves and its estimated cardinality.
4. **Every `set_config` / transaction boundary**: what happens if it is missing.
5. **Every DPDP-related decision**: which purpose, which retention rule, which lawful basis.
6. **Every `TODO`**: must carry an owner and a step ID. `// TODO(B7): ...` — bare TODOs are rejected.

Public functions get TSDoc with a `@throws` list. That is how the next engineer learns the refusal contract without reading the implementation.

## 2.2 Changelog discipline

`platform/CHANGELOG.md` follows Keep-a-Changelog, updated **in the same commit as the code**, never afterwards.

```
## [0.9.0] — 2026-12-08
### Added
- B3: person, household, guardianship, custody tables (migrations 0014-0017)
- B3: POST /v1/persons, PATCH /v1/persons/:id, GET /v1/households
### Changed
- B3: /v1/persons now returns custody-ordered guardians (contract additive)
### Security
- B3: 12 negative isolation tests; cross-tenant write raises 42501
### Deferred
- B3: person search is exact-match only until B10 adds trigram index
```

Every entry traces to a step ID. A changelog entry without an ID is rejected.

## 2.3 The seven invariants that apply to every step

1. **Tenant never comes from input.** Not a header, not a body field, not a query param. Only from `RequestContext`.
2. **Every SQL statement is parameterised.** `pg` `$1` placeholders, no exceptions, including `ORDER BY` column names (allowlist them).
3. **Every table has `tenant_id`, a policy, and `FORCE ROW LEVEL SECURITY`.** Without `FORCE`, the table owner bypasses RLS — a real vulnerability that has bitten this class of system before.
4. **Every mutation emits exactly one audit event**, via trigger, inside the same transaction.
5. **Every list endpoint is paginated** (cursor-based, `next` token) with a hard server-side max.
6. **Every write endpoint accepts an `Idempotency-Key`** and is safe to retry.
7. **No PII in logs.** Names, phones, addresses, and health data never appear in a log line — `me.controller.ts` and `error.filter.ts` already model this.

---

# §3 — The prompt method (why these prompts work)

You asked for prompts that extract maximum capability. Six techniques do the work, and every build and verify prompt below uses all six.

| # | Technique | How it appears | Why it works |
|---|---|---|---|
| 1 | **Role + stakes priming** | "You are the backend engineer of record for a children's-data platform under DPDP." | Loads the risk frame; measurably reduces shortcut-taking |
| 2 | **Evidence contract** | "Paste raw output. Prose is not evidence." | Makes claims falsifiable; the single highest-leverage instruction |
| 3 | **Negative controls** | "Prove tenant A *cannot* read tenant B." | A test that only proves success proves almost nothing |
| 4 | **Explicit refusal list** | "Do not touch `trust/checks.json`. Do not re-run red CI. Do not mark Done." | Pre-empts the specific shortcuts models take under step pressure |
| 5 | **Stop condition** | "Report 8 sections, ask one question, STOP." | Prevents scope creep across steps — the failure mode that already cost 42 commits |
| 6 | **Capability directives** | Browser/vision/research/connector used *where they change the answer* | Uses the tools you paid for, only where they matter |

**The anti-pattern to avoid, stated plainly:** a prompt that says "build the backend, make it production ready" will produce a plausible-looking `src/` tree that fails its first negative test. Every prompt in this document exists to make that outcome impossible to hide.

---

# §4 — The build: thirteen gated steps

Each step below contains: **Objective → Files → Data → Contract → Invariants → Acceptance → VERIFY PROMPT.**

The VERIFY PROMPT is copy-paste, self-contained, and must be run **in a fresh session** so the verifier has no memory of writing the code. That separation is deliberate — an author grading its own work finds its own work correct.

---

## B0 — Gate 0 closure (precondition, not optional)

**Objective:** Close S1–S5 so `main` is a trustworthy base. `main` at `66c8f8d` with PR #4 unmerged is not one.

**Do:** Merge PR #4 via the S1b prompt. Then S2 (drill isolation, 10 consecutive green runs), S3 (supply chain pins + SBOM), S4 (doc-count truth), S5 (Gate 0 exit declaration).

**Acceptance:** `PROGRESS.md` on `main` shows Gate 0 = Done with CI run IDs. `main` CI green. `Next step` = B1.

### VERIFY PROMPT — B0

```
VERIFY GATE 0 CLOSURE. Read-only. Change no files.

Repository: S4syedRauf/institutional-os-research-and-blueprint, path platform/.

Prove or disprove each line. Paste raw command output for each. If a line cannot
be proven, mark UNVERIFIED — never infer.

1. main HEAD SHA and its CI conclusion:
   git log origin/main --oneline -1 ; query the Actions API for that SHA
2. PR #4 state: merged or not, and the merge commit SHA.
3. Run `git diff --stat 66c8f8d..origin/main`. Classify every changed file as
   code / test / migration / docs. If a migration changed, FAIL.
4. Concurrency fix present in .github/workflows/platform-ci.yml? grep -n
   "concurrency" and paste it. Absent = FAIL.
5. Drill stability: list the last 10 CI runs and their conclusions. Count green.
   Fewer than 10 consecutive green = S2 not closed.
6. Trust report on main: 0 failing? Paste the counts.
7. PROGRESS.md: paste the Gate 0 row and the "Next step" line.
8. Migration count and highest number: ls platform/db/migrations. Confirm
   whether any student-facing table exists (grep "create table").

Output a table: CLAIM | VERDICT (PROVEN/FAILED/UNVERIFIED) | EVIDENCE.
End with: "Gate 0 is [closed/open]. Backend work may [begin/not begin] at B1."
```

---

## B1 — The request spine: conventions every later module inherits

**Objective:** Turn the existing skeleton into a reusable vertical slice. Nothing user-visible ships here. This step is what makes steps B2–B12 fast, uniform, and auditable.

**Why first:** if pagination, idempotency, permission decorators, error envelopes, and the transaction-with-RLS helper are not established once, each of the twelve later modules invents its own. That is how a codebase becomes twelve codebases.

**Files to create:**

```
apps/api/src/http/pagination.ts        cursor encode/decode, max page size
apps/api/src/http/idempotency.ts       Idempotency-Key store + replay
apps/api/src/http/errors.ts            the ONE error envelope
apps/api/src/authz/require.decorator.ts  @RequirePermission('person:write')
apps/api/src/authz/permissions.ts      the permission catalogue (single source)
apps/api/src/db/tx.ts                  withTenantTx(): BEGIN + set_config + COMMIT
apps/api/src/audit/emit.ts             read-side helpers only (writes stay triggers)
apps/api/src/common/base.repo.ts       tenant-scoped query helpers
```

**The error envelope — every endpoint, forever:**

```json
{ "error": { "code": "forbidden_relationship_scope",
             "message": "Not permitted to read this student",
             "requestId": "01J...", "details": {} } }
```

`code` is a **stable machine string**, never reworded. Clients switch on it; re-wording is a breaking change.

**The transaction helper — the single most important 20 lines in the codebase:**

```ts
export async function withTenantTx<T>(
  pool: pg.Pool, ctx: RequestContext, fn: (c: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // true = transaction-local. Without argument 3 the setting leaks to the next
    // borrower of this pooled connection and one request reads another tenant's
    // rows. This is the bug that ends the company.
    await client.query('SELECT set_config($1, $2, true)', ['app.tenant_id', ctx.tenantId]);
    await client.query('SELECT set_config($1, $2, true)', ['app.account_id', ctx.accountId]);
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (e) { await client.query('ROLLBACK'); throw e; }
  finally { client.release(); }
}
```

**Invariants:** no module may `pool.query` directly — lint rule enforces it. Every route declares a permission. Every list endpoint paginates. Every write accepts `Idempotency-Key`.

**Acceptance:** lint rule `no-raw-pool-query` passes. A deliberately unpaginated test endpoint fails the test suite. Idempotency replay test returns the identical body and creates exactly one row. `withTenantTx` has a test proving the setting does not leak between checkouts of the same pooled client.

### VERIFY PROMPT — B1

```
VERIFY B1 REQUEST SPINE. Read-only, except where a test command is needed.
You are an independent auditor. You did not write this code. Assume it is wrong
until output proves otherwise.

Paste raw output for every item. If a file is absent, say ABSENT — do not
speculate about intent.

1. ls the eight B1 files listed in the brief. For each: present/absent, line count.
2. withTenantTx: paste the function. Confirm set_config is called with a literal
   third argument `true`. Then find its test that proves the setting does not
   leak across pooled checkouts, and paste that test's passing output.
   Absent test = FAIL.
3. Grep the whole API for direct pool usage outside withTenantTx:
     grep -rn "pool.query" apps/api/src
   Every hit must be in db/pool.ts, health, or withTenantTx itself. Any hit in a
   domain module = FAIL.
4. Error envelope: paste http/errors.ts. Confirm `code` is a stable string and
   that error.filter.ts emits this exact shape. Force one error and paste the
   real HTTP response body.
5. Pagination: pick any list endpoint. Request page size 100000 and paste the
   response — it must clamp, not honour. Then follow the `next` cursor and paste
   the second page, proving no overlap and no gap.
6. Idempotency: send the same POST twice with one Idempotency-Key. Paste both
   responses and a `select count(*)` proving exactly ONE row was created.
7. Permissions: paste permissions.ts. Confirm every controller route carries
   @RequirePermission. List any route without one = FAIL.
8. Lint rule: paste the rule and its passing output. Add a raw pool.query to a
   scratch file and paste the lint failure, then remove it.
9. Trust report: paste the counts. Failing must be 0.
10. CHANGELOG.md and PROGRESS.md: paste the B1 entries.

Output table: ITEM | VERDICT | EVIDENCE. Then one sentence: "B1 is complete /
incomplete because <the single blocking item>."
```

---

## B2 — Consent, classification, and retention (before any person data)

**Objective:** Build the three tables that every later table references. **No student row may exist before this step is Done.**

**Why here and not later:** DPDP requires a lawful basis before processing. If people are built first, every subsequent step must be re-opened to add consent, and historical rows will have no lawful basis. Retrofitting consent into a populated table is the single most expensive mistake available in this domain.

**Files:** `apps/api/src/consent/*`, `apps/api/src/classification/*`, migrations `0014_consent.sql`, `0015_classification.sql`, `0016_retention.sql`.

**Data:**

```sql
create table consent_purpose (          -- the catalogue of purposes, versioned
  id uuid primary key, tenant_id uuid not null references tenant(id),
  code text not null,                   -- 'core_education', 'photo_publish', 'health_record'
  lawful_basis text not null,           -- 'consent' | 'legitimate_use' | 'legal_obligation'
  requires_guardian boolean not null,   -- a minor's data needs the guardian
  retention_days int not null,
  version int not null, active boolean not null default true,
  unique (tenant_id, code, version));

create table consent_record (           -- an immutable grant or withdrawal
  id uuid primary key, tenant_id uuid not null,
  subject_person_id uuid not null references person(id),
  purpose_code text not null, purpose_version int not null,
  granted_by_person_id uuid not null,   -- guardian or adult student
  granted_at timestamptz not null, withdrawn_at timestamptz,
  evidence_ref text not null,           -- form id, scan hash, or channel
  constraint consent_withdrawn_after_granted
    check (withdrawn_at is null or withdrawn_at >= granted_at));

create table field_classification (     -- one row per classified field
  tenant_id uuid not null, table_name text not null, column_name text not null,
  class text not null,                  -- 'public'|'internal'|'personal'|'sensitive'|'health'
  primary key (tenant_id, table_name, column_name));
```

**Contract:**
- `GET /v1/consent-purposes` — catalogue
- `POST /v1/consent-records` — requires `RequirePermission('consent:write')` and **guardian relationship proof**
- `POST /v1/consent-records/:id/withdraw` — sets `withdrawn_at`, never deletes
- `GET /v1/persons/:id/consent-status?purpose=…` — the boolean that gates everything
- `GET /v1/classification` — for the access layer and for audit

**Invariants:**
1. `consent_record` is **append-only**: no `UPDATE` except setting `withdrawn_at` once; no `DELETE`. Enforced by trigger.
2. A withdrawal is a **new state, never a deletion** — the audit trail must show it happened.
3. `assertConsent(tenantId, personId, purpose)` is the **only** legal way to check consent, and it throws `consent_missing` — never returns a boolean for a caller to ignore.
4. Every table added in every later step must insert its PII columns into `field_classification` **in the same migration**. A later step that adds an unclassified column fails review.

**Acceptance:** a `POST /v1/persons` attempt for a minor without guardian consent returns `409 consent_missing` (built in B3, proven here by a stub). Withdrawal is visible in `audit_event`. `field_classification` has a row for every column of every existing table that holds personal data.

### VERIFY PROMPT — B2

```
VERIFY B2 CONSENT AND CLASSIFICATION. Independent auditor. Read-only.

1. Paste migrations 0014-0016. For EACH table confirm: tenant_id present,
   RLS policy present, FORCE ROW LEVEL SECURITY present. Any table missing
   FORCE = FAIL. Paste the exact policy predicates.
2. Append-only proof: paste the trigger definition on consent_record. Then
   attempt, as the app role, an UPDATE of granted_at and a DELETE of a row.
   Paste both errors. If either succeeds = FAIL.
3. Withdrawal is a state, not a deletion: grant consent, withdraw it, then
   paste (a) the row still present with withdrawn_at set, (b) the two
   audit_event rows. If the row is gone = FAIL.
4. assertConsent: paste the function. Confirm it THROWS on missing consent and
   returns nothing. Grep for any caller that ignores it. Any boolean-returning
   consent check outside this function = FAIL.
5. Guardian proof: POST a consent record naming a guardian who has no
   relationship to the child. Paste the refusal (must be 403/409, must name
   relationship_scope). Success = FAIL.
6. Classification coverage: run a query joining information_schema.columns to
   field_classification for every table containing PII. List any unclassified
   column. Any unclassified PII column = FAIL, and name the column.
7. Negative isolation: tenant A attempts to read tenant B's consent records and
   user_version list. Paste zero rows and the RLS policy that caused it.
8. Trust report counts, CHANGELOG entry, PROGRESS.md B2 row.

Table: ITEM | VERDICT | EVIDENCE. Then: "B2 is complete/incomplete because …".
If B2 is incomplete, state clearly: "No person data may be created yet."
```

---

## B3 — People: person, household, guardianship, custody

**Objective:** The Gate 1 core. Students and guardians, with the custody model that makes this product materially different from the 40 surveyed.

**Data:** migrations `0017_person_extend.sql`, `0018_household.sql`, `0019_guardianship.sql`, `0020_custody.sql`.

```sql
create table household (
  id uuid primary key, tenant_id uuid not null,
  label text not null,
  address_line text, city text, state text, pin_code text,  -- all 'personal'
  created_at timestamptz not null default now());

create table guardianship (
  id uuid primary key, tenant_id uuid not null,
  student_person_id uuid not null references person(id),
  guardian_person_id uuid not null references person(id),
  relation text not null,            -- 'mother','father','legal_guardian','other'
  is_primary boolean not null default false,
  constraint no_self_guardianship check (student_person_id <> guardian_person_id));

create table custody_arrangement (   -- the differentiator: WHO may be told WHAT
  id uuid primary key, tenant_id uuid not null,
  student_person_id uuid not null references person(id),
  guardian_person_id uuid not null references person(id),
  may_receive_reports boolean not null default true,
  may_collect_child boolean not null default true,
  may_view_health boolean not null default false,
  court_order_ref text,
  effective_from date not null, effective_to date);
```

**Why custody is a first-class table, not a boolean:** in the surveyed market, custody disputes are handled by office staff remembering things. That is both a safeguarding failure and a legal exposure. This is also a **W2 (Parent Trust Ledger)** dependency — "what do you know about my child?" cannot be answered if the system does not know who is entitled to know.

**Contract:** `POST /v1/persons` · `PATCH /v1/persons/:id` · `GET /v1/persons` (cursor, filter) · `GET /v1/households` · `POST /v1/households` · `POST /v1/guardianships` · `POST /v1/custody-arrangements` · `GET /v1/persons/:id/guardians`

**Invariants:**
1. Creating a **minor** (`age < 18`) without an active consent record for purpose `core_education` → `409 consent_missing`. No override exists.
2. `PATCH /v1/persons/:id` cannot change `tenant_id`, `id`, or `created_at`. Attempting → `400 immutable_field`.
3. A person may have at most one **active primary** guardian (partial unique index).
4. Custody flags are checked by every read path that serves a guardian — not just by the UI.
5. Merge (duplicate students) is a distinct, audited operation, never a delete. **Deferred to B10**; creating a duplicate must not be silently possible (name+DOB+guardian-phone unique heuristic, warn-only).

**Acceptance:** cross-tenant reads return zero rows. Minor-without-consent refused. Custody flag enforcement proven by a guardian whose `may_receive_reports=false` receiving `403 custody_restricted` from the reports endpoint. Every mutation produced exactly one chained audit event.

### VERIFY PROMPT — B3

```
VERIFY B3 PEOPLE. Independent auditor, read-only. The domain here is children's
personal data. Be adversarial.

1. Migrations 0017-0020: paste each. For every table confirm tenant_id, policy,
   FORCE RLS, and the column comments. Confirm every PII column has a
   field_classification row. Name any that do not = FAIL.
2. Consent gate: create a person aged 12 with no consent. Paste the exact
   refusal and its HTTP status. Must be 409 consent_missing. If the person was
   created = CRITICAL FAIL, say so first.
3. Now grant consent, create the same person, and paste the 201 plus the
   consent_record id it is linked to.
4. Immutability: PATCH a person trying to change tenant_id, id, created_at.
   Paste three refusals.
5. Primary guardian uniqueness: create two guardians both is_primary=true for
   one student. Paste the database error. Success = FAIL.
6. Custody enforcement (the important one): create a guardian with
   may_receive_reports=false, obtain a valid token for them, and call the
   reports/read path. Paste the refusal. Then confirm the same call succeeds
   for a guardian with the flag true. If custody is enforced only in the UI,
   say: "CUSTODY IS UI-ONLY — SAFEGUARDING DEFECT" and stop.
7. Negative isolation: tenant A lists persons, households, guardianships. Paste
   row counts from tenant B's perspective = 0. Then attempt a cross-tenant
   INSERT naming tenant B's ids. Paste the error.
8. Audit: for one create, one update, one custody change, paste the three
   audit_event rows and their hash-chain linkage. Confirm a tampering UPDATE on
   audit_event fails the chain check.
9. Full suite: paste pnpm test summary. Trust report: 0 failing.
10. CHANGELOG + PROGRESS.md entries for B3.

Table: ITEM | VERDICT | EVIDENCE. End with either
"B3 PASSED — people data may be created" or "B3 FAILED at <item> — stop."
```

---

## B4 — Academic structure and enrolment

**Objective:** The calendar and the org chart a school actually runs on: academic year, term, class, section, subject, and the enrolment that binds a student to a section for a year.

**Data:** `0021_academic_year.sql`, `0022_class_section.sql`, `0023_subject.sql`, `0024_enrolment.sql`.

Key modelling decision to state explicitly in the prompt: **enrolment is a period, not a flag.** A student has `enrolments` with `from_date`/`to_date` and a status (`active`, `transferred`, `withdrawn`, `completed`). This is what makes a school transfer, a mid-year admission, and a historical report all correct. A `student.current_class` column is the mistake that forces a rewrite in month nine.

Invariants: no section over capacity (soft warn, hard block at 120% configurable); one active enrolment per student per academic year (partial unique index); class deletion is forbidden once enrolment exists; academic year rollover is an explicit audited operation.

**Contract:** `GET/POST /v1/academic-years` · `GET/POST /v1/classes` · `GET/POST /v1/sections` · `GET/POST /v1/subjects` · `POST /v1/enrolments` · `POST /v1/enrolments/:id/transfer` · `GET /v1/sections/:id/students`

### VERIFY PROMPT — B4

```
VERIFY B4 ACADEMIC STRUCTURE. Independent auditor, read-only.

1. Paste migrations 0021-0024. Confirm enrolment is a PERIOD (from_date,
   to_date, status) and that there is NO denormalised current_class column on
   person. A current_class column = FAIL (it makes historical reports wrong).
2. Paste the partial unique index enforcing one active enrolment per student
   per academic year. Then attempt two active enrolments and paste the error.
3. Capacity: create a section at capacity and attempt one more enrolment. Paste
   the refusal or warning per the configured policy. State which policy is
   actually implemented.
4. Historical correctness (the reason for the period model): enrol a student in
   section A, transfer to section B mid-year, then query "which students were in
   section A on <date>". Paste the result showing the student in A. If the
   transfer retroactively removed them from A = FAIL.
5. Deletion guards: attempt to delete a class with enrolments. Paste the error.
6. Rollover: run the academic-year rollover on a scratch tenant. Paste the
   audit_event rows and confirm no enrolment was silently closed.
7. Negative isolation across all five new tables, as in B3 item 7.
8. Full suite + trust counts + CHANGELOG + PROGRESS.

Table: ITEM | VERDICT | EVIDENCE. End state: "B4 PASSED/FAILED at <item>".
```

---

## B5 — Attendance and timetable (with the offline contract)

**Objective:** The feature that actually replaces the register — the Gate 1 switch trigger.

**This is the hardest step in the document**, and the prompt must say so. Attendance is taken **offline on a teacher's phone in a classroom with no signal**, then synced. That means the backend must accept out-of-order, duplicated, and conflicting writes from devices that were offline for days.

**Data:** `0025_timetable.sql`, `0026_attendance.sql`.

```sql
create table attendance_register (
  id uuid primary key, tenant_id uuid not null,
  section_id uuid not null references section(id),
  session_date date not null, session_slot int not null,  -- 1..8
  marked_by_account_id uuid not null, marked_at timestamptz not null,
  device_id text not null, client_seq bigint not null,
  unique (tenant_id, section_id, session_date, session_slot));

create table attendance_mark (
  id uuid primary key, tenant_id uuid not null,
  register_id uuid not null references attendance_register(id),
  student_person_id uuid not null references person(id),
  status text not null,   -- 'present','absent','late','excused','holiday'
  note text,
  unique (register_id, student_person_id));
```

**The sync contract — the piece to get right:**
- `POST /v1/attendance/sync` accepts a **batch** with `device_id`, `client_seq`, and per-register `client_updated_at`.
- **Conflict rule, stated and tested:** last-writer-wins **by `client_updated_at`**, but a server-side mark made by a *different* account always outranks a device mark, and the loser is preserved in `attendance_conflict` for the office to resolve. Silently dropping a conflict is a data-integrity failure.
- **Idempotency:** replaying a batch is a no-op. Proven by test.
- Registers older than the tenant's `backdate_limit` (default 14 days) require `attendance:backdate` permission and emit a distinct audit event.

**Acceptance:** two devices sync conflicting marks → both stored in `attendance_conflict`, the winning mark deterministic, replay produces no duplicates. A 30-day-old register from a device syncs correctly. Marking a student not enrolled on that date → `409 not_enrolled`.

### VERIFY PROMPT — B5

```
VERIFY B5 ATTENDANCE AND OFFLINE SYNC. Independent auditor. This step is the
hardest in the project: offline-first sync. Be adversarial and do not accept
description in place of demonstration.

1. Paste migrations 0025-0026. Confirm the unique constraints that make replay
   safe. Paste them verbatim.
2. Replay idempotency: send the same sync batch three times. Paste all three
   responses and `select count(*) from attendance_mark`. Count must be
   unchanged after the first. Growth = FAIL.
3. Conflict determinism: simulate device A and device B marking the same
   student differently. Paste both conflict rows, the winning status, and prove
   the rule (device_updated_at ordering) is the one implemented. Then repeat
   with a server-side mark by a different account — confirm the server mark
   outranks the device mark and the loser is preserved. Any silent drop = FAIL.
4. Out-of-order arrival: deliver device B's older batch AFTER device A's newer
   batch. Paste the final state, proving the newer mark survived.
5. Backdating: sync a register dated 30 days ago. Paste the refusal without the
   permission and the success with it, plus the distinct audit event.
6. Not-enrolled guard: mark a student who was not enrolled that date. Paste the
   409.
7. Load sanity: paste the result of inserting 1,000 marks in one batch, with
   duration. State the observed p95. If the endpoint has no batch size clamp,
   FAIL.
8. Negative isolation and audit chain checks as in B3.
9. Full suite + trust + CHANGELOG + PROGRESS.

Table: ITEM | VERDICT | EVIDENCE. End: "B5 PASSED/FAILED at <item>."
Explicitly answer: "If two teachers mark the same register offline, what
happens?" — in one sentence, based on the code, not the docs.
```

---

## B6 — Fees, payments, and the Scheme & Reimbursement Ledger (W1)

**Objective:** Money in, money recognised correctly, and the strongest differentiator in the blueprint: **W1, the scheme and reimbursement ledger.**

**Why this is not a CRUD step:** Indian schools collect fees and then chase government reimbursements (RTE, scholarships, state schemes) across months. The market's failure is not invoicing — it is **reimbursement receivables that nobody tracks**, which is a cash-flow wound. W1 makes that a first-class ledger.

**Data:** `0027_fee_structure.sql`, `0028_invoice.sql`, `0029_payment.sql`, `0030_ledger.sql`, `0031_scheme_claim.sql`.

**Money rules — non-negotiable, and the prompt must state each:**
1. **Never use floating point.** All amounts `numeric(14,2)`; JS-side `bigint` minor units. No `Number` arithmetic on money, ever.
2. **Every financial mutation writes a double-entry ledger row.** Invoice → debit receivable, credit income. Payment → debit cash, credit receivable. The ledger is append-only; corrections are reversing entries, never edits.
3. **Payments are idempotent by gateway reference.** Two webhooks for one payment create one payment and one ledger entry.
4. **A cancelled invoice is a status change plus a reversing entry**, never a `DELETE`.
5. **Reconciliation is a first-class endpoint**, not a report: `GET /v1/ledger/reconcile?as_of=` proves `sum(debits) == sum(credits)` and returns the imbalance if any.

**W1 claim lifecycle:** `identified → documented → submitted → acknowledged → received | rejected`. Each transition has a required evidence field (claim reference, submission date, sanction order number). `GET /v1/scheme-claims/ageing` returns days-outstanding buckets — the number that makes this feature worth paying for.

### VERIFY PROMPT — B6

```
VERIFY B6 FINANCE AND W1. Independent auditor. Money bugs are permanent.
Be adversarial about arithmetic and about idempotency.

1. Money type: grep the whole repo for `number` or `Number(` or `parseFloat`
   near any amount, fee, invoice, payment or ledger identifier. Paste every hit.
   Any float arithmetic on money = FAIL.
2. Paste migrations 0027-0031. Confirm numeric(14,2), append-only ledger, and
   the absence of any DELETE on ledger rows (paste the trigger or revocation).
3. Double entry: create one invoice and one payment. Paste the four ledger rows.
   Then call /v1/ledger/reconcile and paste the result proving debits == credits.
4. Reversal, not edit: cancel the invoice. Paste the reversing entries and the
   original rows still present and unchanged. A mutated original = FAIL.
5. Idempotency by gateway ref: POST the same payment webhook twice. Paste both
   responses and count(payments) and count(ledger rows). Any duplicate = FAIL.
6. Imbalance detection: force an imbalance with a scratch insert. Paste the
   reconcile endpoint FAILING loudly with the exact imbalance. Silent pass = FAIL.
7. W1: create a claim, advance it through all six states. Paste the audit trail,
   the required evidence at each transition, and the ageing buckets. Attempt a
   transition skipping a state — paste the refusal.
8. Rounding: create an invoice that splits a 3-way split of 100.00. Paste the
   allocation proving no cent is lost or invented.
9. Negative isolation, audit chain, full suite, trust, CHANGELOG, PROGRESS.

Table: ITEM | VERDICT | EVIDENCE. End: "B6 PASSED/FAILED at <item>."
Answer explicitly: "Is it possible for a payment to exist with no ledger entry?"
based on the code, not on intent.
```

---

## B7 — Assessment, results, and the Deadline Engine (W4)

**Objective:** Marks, grade boundaries, report cards — plus **W4**, the results-hour load engineering promise.

**The engineering point:** the hardest hour of a school's year is results publication. Every parent logs in at once. The backend must survive it, and the promise must be an explicit SLO, not an aspiration.

**Data:** `0032_assessment.sql`, `0033_marks.sql`, `0034_grade_boundary.sql`.

**Rules:**
1. **Grade boundaries are versioned per academic year and per assessment type.** Changing a boundary after publication requires a new version and reissue; it never mutates published results.
2. **Marks are void, never deleted.** A correction is a new `marks_history` row; the audit shows both.
3. **Results have a publication state machine:** `draft → moderated → approved → published → locked`. Only `published` is visible to guardians.
4. **W4 SLO:** `GET /v1/results/:studentId` must serve at p95 < 300 ms under 50× normal concurrency. The step must include the load test and its output, not a claim.

### VERIFY PROMPT — B7

```
VERIFY B7 ASSESSMENT AND W4. Independent auditor.

1. Paste migrations 0032-0034. Confirm grade boundaries are versioned and that
   no published result can be mutated.
2. Boundary versioning: publish results, then attempt to change a grade
   boundary. Paste the refusal or the required reissue flow. Silent mutation of
   a published result = FAIL.
3. Mark correction: correct a mark. Paste marks_history with both rows, the
   audit chain, and confirm the original is still readable.
4. Visibility: as a guardian, request results in draft/moderated/approved/
   published. Paste the four responses. Anything visible before published = FAIL.
5. W4 SLO: paste the load test command and output. State the measured p95 at
   50x concurrency. Compare to the 300 ms target and give PASS/FAIL on the SLO,
   with the number, not an adjective.
6. Negative isolation, audit chain, full suite, trust, CHANGELOG, PROGRESS.

Table: ITEM | VERDICT | EVIDENCE. End: "B7 PASSED/FAILED at <item>" and
"W4 SLO: p95 = <number> ms — PASS/FAIL".
```

---

## B8 — Audit anchor and verification (T-1.4)

**Objective:** Move the audit chain from *tamper-evident within the database* to *tamper-evident against the database's own operator*. This is **HARD GATE 2** in the project's own todo file and it is a genuine blocker for real data.

**The point:** today a superuser who edits `audit_event` and recomputes the local chain passes the chain check — the drill tests prove the chain, not the operator. An off-host anchor fixes that.

**Files:** `apps/api/src/audit/anchor.service.ts`, `scripts/anchor-produce.ts` / `anchor-verify.ts` (exist as stubs), migrations `0035_anchor.sql`.

**Design:** append-only `audit_anchor` table (period head hash, count, period end); the head hash is committed daily to an **external append-only store** (S3 object-lock, or a signed git commit to a separate repo — the prompt must require the agent to research and state which, with a cost figure). `GET /v1/audit/verification` extends to report `anchored_through` and `unanchored_count`.

**Acceptance:** an edit to a historical audit row is detected even when the local chain is recomputed, because the anchor no longer matches. Proven by exactly that attack.

### VERIFY PROMPT — B8

```
VERIFY B8 AUDIT ANCHOR — HARD GATE 2. Independent auditor. This gate exists
because a compromised operator can rewrite history today.

1. Research first, then report: which external append-only store is used, at
   what cost, and why chosen over the alternatives? Cite sources with dates.
   An answer with no source = UNVERIFIED.
2. Paste migration 0035 and the anchor produce/verify scripts. Confirm the
   anchor store is genuinely EXTERNAL to the Postgres instance (a table in the
   same database is not an anchor).
3. THE ATTACK TEST — the whole point of this step: as superuser, edit a
   historical audit_event row AND recompute the local chain so the local check
   passes. Then run /v1/audit/verification. Paste the FAILURE and the reason
   (anchor mismatch). If verification passes, B8 has failed at its purpose —
   say "ANCHOR PROVIDES NO ADDITIONAL GUARANTEE" and stop.
4. Anchor gap: stop the anchor job for 3 days. Paste verification reporting
   unanchored_count > 0 and the correct anchored_through date. Silent success
   = FAIL.
5. Paste the daily automated run and its schedule.
6. Full suite, trust, CHANGELOG, PROGRESS. Trust must show audit-anchor proven.

Table: ITEM | VERDICT | EVIDENCE. End: "B8 PASSED/FAILED" and
"Would a superuser editing history be detected: YES/NO" with evidence.
```

---

## B9 — Communication and the Parent Trust Ledger (W2)

**Objective:** Outbound messaging with consent enforcement, and **W2** — "what do you know about my child?", answered from real data.

**Rules:** every outbound message checks consent for its purpose; a guardian with `may_receive_reports=false` receives nothing, and the suppression is logged with a reason; every message is templated and versioned; sends are idempotent per `(recipient, template, subject_ref)`.

**W2 endpoint:** `GET /v1/parent/trust-view/:studentId` returns every field held, its classification, who accessed it and when, and which third parties received it. This is a **DPDP data-subject-access response**, and it must be generated from `audit_event` + `field_classification`, never hand-maintained.

### VERIFY PROMPT — B9

```
VERIFY B9 COMMS AND W2 PARENT TRUST LEDGER. Independent auditor.

1. Paste the consent gate on the send path. Then send a report message to a
   guardian with may_receive_reports=false. Paste the suppression and its audit
   reason. A delivered message = CRITICAL SAFEGUARDING FAIL.
2. Idempotency: send the same notification twice. Paste one delivery and the
   dedupe evidence.
3. W2 completeness: call the trust-view endpoint for a student with one
   guardian, some attendance and one consent. Paste the response. Then verify
   each item in it against audit_event — every access listed must exist in the
   audit table, and every audit access must appear. Mismatch either way = FAIL.
4. W2 as a DPDP access request: paste the full output and judge whether it would
   satisfy a data-subject access request. Say YES/NO with reasons.
5. Negative isolation and audit chain, full suite, trust, CHANGELOG, PROGRESS.

Table: ITEM | VERDICT | EVIDENCE. End: "B9 PASSED/FAILED at <item>."
```

---

## B10 — Data Quality Engine (W11), reporting, and bulk operations (W5)

**Objective:** The three capabilities that win the office: bulk work as a first-class surface, deterministic data-quality scoring, and reporting that does not fall over.

**Rules:** bulk operations are transactional **per row with a full result manifest** (partial success is normal and must be reported honestly — 380 succeeded, 20 failed with reasons); W11 runs as scheduled checks with a stored score history; every report has a p95 budget and a hard row cap with explicit truncation signalling.

**Also here:** person deduplication/merge (deferred from B3), as an audited operation with a merge manifest and full reversibility via history.

### VERIFY PROMPT — B10

```
VERIFY B10 BULK, W11, REPORTING. Independent auditor.

1. Bulk partial success: submit 400 rows with 20 deliberately invalid. Paste the
   manifest showing 380 created, 20 failed with per-row reasons and row numbers.
   An all-or-nothing rollback OR a silent success = FAIL.
2. Bulk idempotency: resubmit the identical batch. Paste that no duplicates were
   created.
3. Merge: merge two duplicate students. Paste the manifest of what moved, the
   audit events, and prove the merge is reversible from history. Unrecoverable
   merge = FAIL.
4. W11: paste the data-quality checks and a score run. Confirm the score is
   computed, versioned and stored over time — not recomputed-and-lost.
5. Reporting: paste a report at p95 under load with its duration and compare to
   its stated budget. Then request a report exceeding the row cap and paste the
   explicit truncation signal. Silent truncation = FAIL.
6. Negative isolation, audit chain, full suite, trust, CHANGELOG, PROGRESS.

Table: ITEM | VERDICT | EVIDENCE. End: "B10 PASSED/FAILED at <item>."
```

---

## B11 — Integrations: UDISE+, payments, messaging

**Objective:** The seams to the outside world, built as **anti-corruption layers** so an external schema change never reaches the domain.

**Rules:**
1. Every integration sits behind an interface with a **recorded-fixture test** — the suite runs offline against fixtures and never calls a live sandbox in CI.
2. Every external call has a timeout, a retry with backoff, and a circuit breaker.
3. Every inbound webhook is **signature-verified** and replay-protected.
4. Research directive: the agent **must** look up the current UDISE+ data-capture format, the payment gateway's current API version, and the messaging provider's DLT requirements for India — and cite each source with a date. These are facts that change; inventing them is the failure mode this directive exists to prevent.

### VERIFY PROMPT — B11

```
VERIFY B11 INTEGRATIONS. Independent auditor. Assume every external schema in
this codebase was invented until cited.

1. For EACH integration (UDISE+, payment gateway, messaging), paste the official
   source URL and date the agent used, and state whether the implemented field
   names match that source. Any uncited field = UNVERIFIED, listed explicitly.
2. Offline testability: run the full suite with the network disabled. Paste the
   green result. Any test requiring live network = FAIL.
3. Resilience: simulate a 10-second upstream timeout and a 500. Paste the
   timeout behaviour, the retry with backoff, and the circuit breaker opening.
   A hung request = FAIL.
4. Webhook security: send a webhook with a bad signature, then replay a valid
   one. Paste both refusals. Acceptance of either = FAIL.
5. DLT/signature compliance for India messaging: cite the regulation and show
   the template registration fields implemented. Uncited = UNVERIFIED.
6. Negative isolation, audit chain, full suite, trust, CHANGELOG, PROGRESS.

Table: ITEM | VERDICT | EVIDENCE | SOURCE. End: "B11 PASSED/FAILED."
List every claim in this step that could not be sourced.
```

---

## B12 — Production hardening and go-live

**Objective:** The step that makes "production ready" true rather than claimed.

**Must include:**
1. **Observability:** structured logs with a `requestId` on every line and **zero PII**; RED metrics per endpoint; one alert per SLO.
2. **Backup drill B:** an off-host, encrypted, versioned backup with a separate credential, **restored and verified** — not just taken. HARD GATE in the project's todo file before real data.
3. **Disaster recovery:** a documented, **rehearsed** restore with a measured RTO/RPO. Numbers, not intentions.
4. **Security:** ASVS L2 self-assessment, dependency audit at zero high, secret scanning, and a red-team session with findings fixed.
5. **Load:** the W4 results-hour scenario plus a 10× headroom run, with numbers.
6. **Runbook:** what to do at 2 a.m. — one page, per failure mode.
7. **Deployment:** Coolify/compose to a real host with TLS, and a rollback that has been **executed once**.

### VERIFY PROMPT — B12

```
VERIFY B12 PRODUCTION READINESS. Independent auditor. This determines whether
real children's data may be loaded. Default to NO.

Score each, with evidence. Any UNVERIFIED counts as NO.

1. PII in logs: grep logs from a full test run for every guardian name, phone
   and address used in fixtures. Paste any hit. One hit = FAIL.
2. Metrics and alerts: paste a live metrics sample and the alert definitions.
   Confirm each SLO has one alert that has been TRIGGERED at least once in test.
3. Backup drill B: paste the backup location (must be off-host), the encryption
   proof, and a full restore with verification. A backup never restored = FAIL.
4. DR: paste the rehearsed run, the measured RTO and RPO in minutes.
5. Security: paste pnpm audit (0 high), secret scan result, ASVS L2 checklist
   with each item marked and evidenced, and the red-team findings list with the
   fix commits.
6. Load: paste the results-hour run and the 10x headroom run with p95/p99 and
   error rates.
7. Runbook: paste it. Confirm a rollback was EXECUTED once and paste that log.
8. Final gate: re-run every negative isolation test across all tables. Paste the
   full list with counts. One failure = system does not ship.

Then output exactly one of:
  "PRODUCTION READY — real data may be loaded" (only if every item is PROVEN)
  "NOT PRODUCTION READY — blockers: <numbered list>"

Do not soften the verdict. Do not average. One unproven critical item is NOT
READY.
```

---

# §5 — Feature coverage: where every discussed feature lands

Every feature from the blueprint has a home. Nothing discussed is dropped.

| Feature | Description | Backend step | Status after B12 |
|---|---|---|---|
| Trust spine | tenancy, RLS, audit chain, authz | Gate 0 ✅ | Built |
| **B1 spine** | conventions, idempotency, pagination | B1 | Built |
| **Consent / classification / retention** | DPDP lawful basis | B2 | Built |
| **People, household, guardianship, custody** | core records | B3 | Built |
| **Academic structure + enrolment** | year, class, section | B4 | Built |
| **Attendance + offline sync** | the register | B5 | Built |
| **Fees, payments, ledger** | money | B6 | Built |
| **W1 Scheme & Reimbursement Ledger** | ★ strongest differentiator | B6 | Built |
| **Assessment, results** | marks, boundaries | B7 | Built |
| **W4 Deadline Engine** | results-hour SLO | B7 | Built |
| **Audit anchor** | off-host tamper evidence | B8 | Built |
| **W2 Parent Trust Ledger** | "what do you know about my child?" | B9 | Built |
| **W5 Office Desk (bulk)** | bulk as a surface | B10 | Built |
| **W11 Data Quality Engine** | infra-level scoring | B10 | Built |
| **UDISE+ / payments / messaging** | external seams | B11 | Built |
| **Observability, DR, security** | production | B12 | Built |
| W3 Cover Autopilot | staff absence cover | B5 (extension) | Partial — after pilot |
| W6 Board Governance Secretary | L2 layer | post-pilot | Not in this document |
| W7 Exam Integrity Chain | exam security | B7 (extension) | Partial |
| W8 Digital Front Door | statutory disclosure | B9 (extension) | Partial |
| W9 Continuity Passport | vendor-death insurance | post-pilot | Not in this document |
| W10 Micro-learning | 40-second rule | frontend | Out of backend scope |

**Honest note on W3, W6, W7, W8, W9:** they are real market differentiators and they are deliberately **after** the pilot vertical. Building them before a school can take a register is how the previous 42 commits happened. B1–B12 makes the platform pilot-capable and production-hardened. W6 and W9 are the next document.

## 5.1 The frontend consequence — stated plainly so it is not a surprise

The console has **7 pages and a read-only contract**. Each backend step above requires corresponding frontend work that is **not in scope here** and is **not built**:

| Backend step | Frontend work required (not built) |
|---|---|
| B2 | Consent capture UI, classification viewer |
| B3 | Person/household create-edit forms, custody editor |
| B4 | Academic setup wizard |
| B5 | **Offline attendance register PWA** — the largest frontend build in the programme |
| B6 | Fee structure, invoice, payment, W1 claim ageing dashboard |
| B7 | Marks entry grid, results publication console |
| B9 | Trust Ledger view for parents, comms composer |
| B10 | Bulk import wizard, quality dashboard |

So: **the frontend is not "built" either — it is a strong shell with two working screens and a proven design system.** A separate frontend document is required, and B5's offline PWA is its own project. This document builds the backend that the frontend will call; saying otherwise would set up a failure.

---

# §6 — Definition of Done

The platform is production ready when **all** of the following are true, each with pasted evidence:

- [ ] 20+ migrations, every table with `tenant_id`, policy, `FORCE ROW LEVEL SECURITY`
- [ ] Every PII column classified; a query proves zero unclassified
- [ ] Consent precedes collection; a minor without consent cannot exist
- [ ] Custody enforced server-side, proven by a negative test
- [ ] Every mutation emits exactly one chained audit event
- [ ] The anchor detects a superuser rewriting history **with the local chain recomputed**
- [ ] Ledger reconciles; no payment exists without a ledger entry
- [ ] Offline sync is idempotent, conflict-deterministic, and preserves losers
- [ ] Results-hour p95 measured under 50× concurrency and within budget
- [ ] Backup restored and verified from off-host; RTO/RPO measured
- [ ] `pnpm audit` zero high; secret scan clean; ASVS L2 evidenced
- [ ] Zero PII in logs, proven by grep over a full run
- [ ] Rollback executed once
- [ ] `CHANGELOG.md` and `PROGRESS.md` trace every step to a commit and a CI run

**Roughly: 12 steps × 1–3 sessions each, with B5 the outlier at 3–5.** Not 12 sessions of typing — 12 gated units of proven work.

---

# §7 — What to do in the next sixty minutes

1. **Merge PR #4.** Use `17-S1-CLOSEOUT-PROMPT.md`. Without this, nothing below has a trustworthy base.
2. **Run the B0 verify prompt** in a fresh session. If it returns "Gate 0 open," stop and close it. Do not start B1 on an open gate.
3. **Then run B1.** One step. Then its verify prompt in a fresh session. Then B2.

Three habits make the difference between this document working and not:

- **Fresh-session verification.** The author never grades its own work.
- **Raw output or it did not happen.** Prose is not evidence, and this codebase has already produced trust reports that were too kind once before.
- **One step per session.** The failure mode is not slowness; it is breadth.

---

*The spine this project already has is genuinely good work — hash-chained audit, RLS that is actually forced, a Postgres connection that survives its server dying, and negative isolation tests. Most systems at this stage have none of those. The distance to production is not a rewrite; it is twelve gated steps taken in the right order, with consent and classification ahead of the people they protect.*
