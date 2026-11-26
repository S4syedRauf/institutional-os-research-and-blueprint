# Blueprint v3 — The Institutional Operating System
### Strategy, name, positioning, architecture and design for the platform that should beat all 40

**Companion to v2 `Acadyne-Complete-Platform-Blueprint-v2.md`.**
v3 does not repeat v2. It **corrects, cuts and adds**. Where v2 is right, v3 says so and cites it. Where v2 is wrong, v3 says why and replaces it.

---

## Part 1 — Two mental models that make the rest obvious

Before any feature list, two frames. Both are missing from v1 and v2, and both explain why the incumbents are beatable.

### 1.1 The Five-Layer Institutional Stack

Every institution — a 300-child primary school or a 40,000-student university — is five layers stacked. Each layer has a different owner, a different rhythm, and a different legal character.

| Layer | Who owns it | Rhythm | What they actually decide | Do the 40 platforms cover it? |
|---|---|---|---|---|
| **L1 Legal** | Society / Trust / Section 8 company / University Act | Annual filings, occasional resolutions | Existence: registration, 12A/80G, FCRA, affiliation, land, auditor | **Almost never.** No ERP models the trust itself. |
| **L2 Governance** | Board / Trust / Syndicate / Management committee | Quarterly meetings | Strategy, budget approval, appointments, risk | **Never.** Board packs are made in Word and email. |
| **L3 Management** | Principal / Dean / Group CEO | Daily + weekly | Performance, staffing, compliance, exceptions | **Partially.** Dashboards exist; decisions do not. |
| **L4 Operations** | Office / bursar / registrar / wardens / transport | Hourly | Records, money, logistics, statutory returns | **Yes — this is where all 40 compete.** |
| **L5 Delivery** | Teacher / student / parent | Every period | Teaching, learning, feedback, communication | **Yes but badly** — the weakest app ratings in the market. |

**The structural insight:** the entire competitive market is crowded into **L4 and L5**. L1 and L2 are empty. That is why every ERP demo looks the same, and why owners — the people who actually buy — are served by a *finance dashboard* and nothing else.

> **Product consequence:** owning L1 + L2 is a moat that cannot be copied by adding modules, because it requires a legal/document/workflow substrate that no SIS has. Owning L5 *well* (not adequately) is the retention engine. L4 is the price of entry, and must be complete but not necessarily first.

### 1.2 The Three Budgets

An institution does not optimise features. It manages three scarce resources, and every software decision spends one of them:

| Budget | Who guards it | What "spending" it looks like | How software usually makes it worse |
|---|---|---|---|
| **Money** | Owner / bursar | Fee leakage, scheme arrears, staff cost, unbudgeted licences | Opaque pricing, per-module add-ons, payment MDR, SMS costs, implementation fees |
| **Staff time** | Principal / head of department | Minutes per register, per report, per data re-entry, per parent call | 12 screens to do one thing; duplicate entry across systems; manual statutory compilation |
| **Trust** | Board / parents / regulator | Data safety, fairness, transparency, continuity of the vendor | Breaches; unexplained decisions; vendor change of ownership; data held hostage |

> **Product consequence — the Four-Budget Test.** Any proposed feature must name *which budget it saves, for which role, in what unit, and how we will measure it*. "Analytics" is not a feature. "The principal answers 'which 20 students are at risk of failing Class 10 Maths' in under 30 seconds without asking the IT manager" is a feature. This test is the discipline that prevents 120-feature scope creep.

---

## Part 2 — The name: a decision gate, not a paragraph

### 2.1 What is wrong with "Acadyne"

v2 §3 recommends **Acadyne** and reports that "web searches found no education software product named Acadyne". That statement is probably true and still not good enough. I checked today:

| Check | Result |
|---|---|
| `acadyne.com` | **Live, HTTP 200.** Title: "Acadyne — Empresa acapulqueña de desarrollo de software: frontend, backend, cloud, apps, automatización y sistemas digitales." A software development firm in Acapulco, Guerrero, Mexico, selling web, APIs, dashboards, automation, apps and production infrastructure. |
| `acadyne.io` / `.app` / `.org` / `.in` / `.ai` | No DNS — apparently available, but the primary `.com` is not. |
| Backup names offered by v2 | `academeone.com` — DNS-free. **`kampusa.com` — taken. `vidyanta.com` — taken.** |

The risk is not "a school product named Acadyne". It is a **same-class, same-goods conflict**: a software development company already trading on the exact string, in the classes where you would file (9, 42) and adjacent to 41. That is the expensive kind of conflict — not impossible to clear, but slow, jurisdictional, and it can force a rebrand after you have printed signage.

### 2.2 The naming criteria that actually matter (v3 replaces v2's)

| Criterion | Why | Test |
|---|---|---|
| **No same-class conflict** | Trademark reality, not vibes | Screened searches in classes 9, 41, 42 across IN, US, EU, UK; at minimum no *software* company on the exact string |
| **`.com` + `.org` + `.app` free** | `.com` for the company, `.org` for the foundation, `.app` for the product | DNS + registrar check, then a formal availability purchase |
| **Pronounceable by a Hindi, Telugu, Arabic, Spanish and English speaker** | Your first three markets | Read it aloud to five people who do not speak your language |
| **Says "institution", not "school"** | You sell to schools *and* colleges *and* groups | The name must not exclude a university dean |
| **Two syllables, ≤ 4 syllables, ≤ 8 letters** | Icon, app store, WhatsApp forward | Fits a 40 px avatar |
| **No negative meaning in Hindi/Telugu/Arabic** | Obvious, often missed | Native-speaker check on all three |
| **Searchable** | You must own your own brand query | Google the string; you want zero dominant results, not a crowded one |

### 2.3 Screen result and recommendation

Screened by DNS availability (`.com`) and quick conflict search — treat this as **preliminary screening, not clearance**:

| Candidate | `.com` status | Notes |
|---|---|---|
| **Acadyne** | **TAKEN — active software company** | v2's choice. Not recommended without formal clearance. |
| **Academos** | DNS-free | Conflict: Academos (Montreal, careers app) + Academos Edutech (India, school kits). Crowded. |
| **Campusora** | `.com` DNS-free, but **`campusora.app` is live**: "premium, multi-tenant institute ERP for schools, colleges and universities" | Direct competitor on essentially your vision. **Reject.** |
| **Vidyanta** | TAKEN | Reject |
| **Kampusa** | TAKEN | Reject |
| **Vidyatva** | `.com` DNS-free; "VIDYATVA LIMITED" exists as a UK IT-services company | Weak but plausible; check classes |
| **Prashasaka** | `.com` DNS-free | Sanskrit *administrator*. Strong meaning, harder for non-Indians. |
| **Shikshanos** | DNS-free | "Shiksha" + "OS". Good in India, opaque elsewhere. |
| **Campusyne** | DNS-free | Follows the Acadyne pattern (force/suffix). Slightly synthetic. |
| **Acadmesh** | DNS-free | "Mesh" suggests connection; short; but sounds like a component, not a company. |
| **Sansthaos** | DNS-free | *Sanstha* = institution. Very Indian, excludes global. |

**Recommendation: treat naming as a two-week parallel workstream with a gate, not a blocker.**

1. Run the shortlist (plus your own five) through: IP India class 9/41/42 search, USPTO TESS, EUIPO, UKIPO, then a native-speaker panel in Hindi, Telugu and Arabic.
2. **Ship the code under an internal codename** (`institution-os`) so no product decision waits on marketing.
3. **Decision gate:** do not print anything, register any social handle or buy any domain bundle until step 1 clears. A rebrand at 20 schools costs weeks; at 2,000 schools it costs a year.

**My pick if forced to choose today:** a coined two-syllable name with a **"dyne" or "ora"/"os" pattern and a free `.com`**, verified against class 9/42. `Campusyne` and `Vidyatva` are the two strongest survivors of this screen — but this is a starting shortlist, not a verdict. **Do not adopt "Acadyne" as-is.**

Brand architecture from v2 §3.4 is otherwise excellent and should be kept verbatim (Core / Cloud / Staff / Family / Command / Ask / Switch / Trust Center / Packs / Marketplace).

---

## Part 3 — Category and positioning

### 3.1 Do not enter the category "school ERP". Create a different one.

| Frame | Who uses it | What it implies | Verdict |
|---|---|---|---|
| "School ERP" / "SIS" | Everyone | Compete with 40 incumbents on modules; buyer compares checklists | **Lose** |
| "School management software" | India | Per-student pricing race to ₹5/student | **Lose** |
| "Campus ERP" | India HE | Beat MasterSoft/Camu on accreditation | **Lose slowly** |
| **"The institutional operating system"** | Owners, boards, group CEOs | You are infrastructure, not a tool. Priced on institutional value, not per seat. Comparable set becomes *your trust and continuity*, not features. | **Win** |

### 3.2 The positioning statement

> **For** institutions and groups that run schools *and* colleges — the segment every incumbent splits in two —
> **[NAME]** is the open, offline-first **operating system for the whole institution**:
> from the trust's board minutes and the fee ledger to the register taken at 8:40 a.m. on a phone with no signal.
> **Unlike** closed ERPs that charge for exits and leave half your staff on paper,
> **[NAME]** proves its security inside the product, hands you your data whenever you ask, and treats the librarian, the warden and the counsellor as first-class users.

### 3.3 The three sentences that must appear on the homepage

1. "**One system for the nursery, the school, the college and the group that owns both.**"
2. "**Works with no internet. Attendance is never lost.**"
3. "**Your data leaves with you — one click, signed, free, forever.**"

Each is falsifiable, each is a documented gap in the 40, and each is a reason to take a meeting.

---

## Part 4 — The six promises and their mechanisms

A promise without a mechanism is marketing. Each promise below has: the market gap it exploits, the mechanism that delivers it, the metric that proves it, and the test that must pass before release.

### Promise 1 — "Switch in days, leave in one click"

| | |
|---|---|
| **Gap** | Lock-in appears as an explicit weakness only 3 times, but it is the *invisible* cost behind 28 support/implementation complaints: 3–7 month implementations, paid SQL copies at exit (Bromcom), CMA scrutiny of SIMS transfers, Skyward Qmlativ rebuilds. |
| **Mechanism** | **Switch engine**: (a) importers with published field maps for the formats Indian and UK schools actually have (Excel, Fedena, Teachmint, Entab, SIMS CTF, PowerSchool exports); (b) AI-assisted mapping into a **150-rule data-quality report** the school signs off *before* migration; (c) **Shadow Switch** — one full term of parallel run with a drift dashboard comparing both systems daily; (d) **exit guarantee** — signed, complete, documented export (JSON + CSV + OneRoster + Ed-Fi) at any time, free, no ticket required. |
| **Proof metric** | Median migration: **< 2 working days** (school), **< 6 weeks** (university). Exit export generated **< 15 minutes** from request, with zero vendor contact. |
| **Release test** | A fresh engineer, given only the exported archive and the public schema docs, can restore a working instance. If not, the promise is false. |

### Promise 2 — "It never loses a record"

| | |
|---|---|
| **Gap** | Offline coverage **0.09 — no platform has full offline.** Performance/reliability is the single largest weakness cluster (43 issues, 32 platforms). Aeries has only an emergency cache. UNESCO: only 50% of primary schools worldwide had internet for teaching in 2025. |
| **Mechanism** | **Nine offline-eligible aggregates only** — no more: (1) attendance register, (2) mark drafts, (3) behaviour/pastoral notes, (4) hostel night roll call, (5) out-pass requests, (6) transport boarding scans, (7) timetable view, (8) message drafts, (9) document/consent acknowledgements. Each operation carries a client ID + idempotency key. Conflicts resolve by **documented per-field policy** (e.g. `absent` beats `present` for safety; latest teacher edit wins on marks) and **every resolution is written to an audit trail the school can read**. Money, results publication, identity changes and destructive admin **always** require online confirmation. |
| **Proof metric** | **Zero lost records** in a 5-day airplane-mode test across all nine aggregates, with 3 conflicting devices. Sync backlog visible but never alarming; a queued action shows a clock, not an error. |
| **Release test** | Simulated 5-day outage with 200 devices, forced conflicts, and a mid-sync app kill. If one attendance row is missing, the release does not ship. |

### Promise 3 — "Three taps, no training"

| | |
|---|---|
| **Gap** | Complexity is the #2 cluster (38 issues, 30 platforms); only 47% of UK users call their system intuitive. PowerSchool and Blackbaud G2 themes: learning difficulty, complex yearly tasks, unintuitive queries. |
| **Mechanism** | **Today screen per role** (what needs doing now, ranked), a **command bar** (Ctrl/⌘+K accepts a name, a page or an action), **undo over confirm** (10-second reversal, confirmations only for irreversible acts), and a **zero-training target** for the ten highest-frequency tasks. Plus a **Familiarity layer**: menu presets and terminology that mirror the system the user came from (SIMS users see "Students → Registers"; PowerSchool users see "Gradebook → Assignments"). |
| **Proof metric** | A new teacher, **untrained**, takes their first register in **< 10 minutes** including login. **95%** of the top-20 daily tasks complete in ≤ 3 taps from Today. |
| **Release test** | Five teachers who have never seen the product, filmed, no help from us. If more than one fails the register, redesign before shipping. |

### Promise 4 — "Compliance is a by-product"

| | |
|---|---|
| **Gap** | Local-compliance gaps appear for 19 platforms; statutory reporting coverage 0.55, and India-specific end-to-end coverage is rare. 20 reporting-rigidity complaints. Meanwhile India adds DPDP child rules (~May 2027), APAAR, PARAKH HPC. |
| **Mechanism** | **Dated, versioned country/state packs.** Each obligation is an object with an owner, a window, an evidence source and an escalation path. India first: UDISE+ adapter, APAAR/PEN with consent + mismatch resolution, ABC, DigiLocker/NAD, PARAKH HPC, board-adapter registry (CBSE/ICSE/state — *never* hard-coded as universal fields), AISHE DCF, NIRF data mart, NAAC (legacy **and** binary/maturity), NBA SAR, Samarth interchange, GST, Indian payroll (PF/ESI/PT/TDS), DPDP consent ledger. **Every pack carries its commencement date and a public change log**, so nothing future is labelled as in force. |
| **Proof metric** | **100%** of enabled statutory returns generated inside the product with source lineage. A UDISE+ cycle completed with **zero manual spreadsheet work**. |
| **Release test** | An external accountant and an external compliance consultant each attempt a full submission using only the product. Both succeed, unassisted. |

### Promise 5 — "You can prove your data is safe"

| | |
|---|---|
| **Gap** | 23 security/privacy issues across 21 platforms. PowerSchool (PowerSource portal, single compromised credential → bulk SIS extraction), Blackbaud 2020, Illuminate 10.1M students + FTC 2025, Frontline 2026, alleged Infinite Campus 2026. DPDP maximum penalty **₹250 crore** for security failures. |
| **Mechanism** | The **teardown's lesson, implemented**: treat support, community, registration and production as **separate trust zones**. Concretely: database-enforced tenant isolation via PostgreSQL RLS on **tenant + org-path**, with negative tests in CI; per-tenant keys for sensitive fields; **passkeys/MFA free for everyone** (Veracross charges extra for 2FA — a differentiator by itself); **just-in-time, institution-approved, time-boxed, recorded** support access; bulk export impossible without dual approval; export anomaly detection; a **Trust Center inside every tenant** showing every access, export, token and support session, plus a **parent-facing view** of what the school holds about their child. |
| **Proof metric** | **Zero** cross-tenant incidents. Critical vulnerability patched **< 72 hours**. An external pen-test summary published annually. SOC 2 Type II + ISO 27001 for the hosted service by year 3. |
| **Release test** | A red-team exercise whose only goal is: from a support credential, reach another tenant's student data. It must fail, and the failure must be documented. |

### Promise 6 — "Nobody is left out"

| | |
|---|---|
| **Gap** | Librarian 24/40, transport 24/40, warden 23/40, counsellor/SENCO 22/40 served *poorly*. Safeguarding 0.19 (one platform full). WhatsApp 0.19. Multilingual UI 0.31. Hostel 0.28. |
| **Mechanism** | A **first-class module for each forgotten role**, on the same record and permission model — so the counsellor's sealed note, the warden's out-pass and the driver's boarding scan are one institution, not five apps. **22 scheduled Indian languages + global languages** with self-hosted translation; **channel waterfall** push → WhatsApp → SMS → IVR with delivery proof and cost preview; WCAG 2.2 AA as a *release gate*, not a backlog item; first screen **< 200 KB**, usable on a 2 GB Android over 3G. |
| **Proof metric** | **≥ 95%** of messages delivered within 15 minutes via the waterfall. **≥ 80%** of institutions have at least one weekly-active user in **every** role module they enable. Both app stores **≥ 4.6**. |
| **Release test** | Test on a real ₹7,000–8,000 Android device on a throttled 3G profile, in Telugu. Every release. |

---

## Part 5 — The operating model: one record, seven modules, packs

v2's 19-module catalogue (§6) is comprehensive and I am not rewriting it — it is genuinely good and should be used as the feature reference. What v3 adds is the **structural discipline** that stops those 19 modules from becoming 19 products.

### 5.1 The canonical core (the only thing that is "the product")

Seven domain clusters. Everything else is configuration, a pack, or a projection.

| # | Cluster | Core aggregates | Why it is core |
|---|---|---|---|
| **1** | **People & Relationships** | Person, Account, Relationship (guardian-of, teacher-of, mentor-of, warden-of, designated-lead-for), Household, Consent, ExternalIdentifier (APAAR/PEN/UDISE/UPN with provenance) | One identity from nursery to alumni. Kills duplicate re-registration and is the base of every permission decision. |
| **2** | **Organisation & Time** | Group → Institution → Campus → Unit, AcademicYear, Term, Calendar, Programme, Regulation, Course, Section, Enrolment | The org path is both the tenancy key and the report dimension. Versioned regulations let year N keep its rules. |
| **3** | **Academics & Delivery** | TimetableSlot, LessonPlan, Outcome/Competency, Assignment, Resource | The teacher's daily surface. |
| **4** | **Assessment & Credentials** | AssessmentScheme, Assessment, Mark, Grade, ReportCard, HPC, Exam, Seat, Result, Credential (W3C VC / Open Badges 3.0 / CLR) | Where fairness and auditability matter most; where results-hour load spikes. |
| **5** | **Money** | FeeStructure, Invoice, Payment, Concession, LedgerEntry, Budget, PurchaseOrder, **SchemeClaim** (new — see W1) | The owner's budget. Must reconcile to the rupee and to the gateway. |
| **6** | **Presence & Safety** | Register, AttendanceCode, Incident, SupportPlan (IEP/504), SafeguardingCase (sealed), HealthRecord, BoardingScan, RollCall | Attendance + safeguarding + health. Safety-critical, offline-critical. |
| **7** | **Trust & Evidence** | AuditEvent, AccessGrant, ExportRecord, ConsentRecord, Obligation (compliance calendar item), DataQualityIssue | The layer that makes promises 4 and 5 true and auditable. |

**Everything else** — library, transport, hostel, canteen, visitor, inventory, placements, alumni, research, recruitment — is a **module over these seven**, never a separate database. That single discipline is what makes breadth feel like simplicity instead of fragmentation (the #6 weakness cluster, 28 issues).

### 5.2 The seven rules of the core

1. **One person record.** A learner is never re-registered. Siblings, staff-parents and alumni-parents link automatically.
2. **One permission engine.** Relationship-based (OpenFGA-style) + RBAC, evaluated once, pushed into RLS *and* into AI retrieval. No second "mobile API" with weaker rules (teardown lesson 10).
3. **One audit log.** Every read of restricted data, every export, every support session, every AI answer. Immutable, tenant-visible.
4. **One workflow engine.** Approvals, escalations, SLAs, leave, concessions, TC issuance, purchase orders. Durable, replayable, versioned.
5. **One form engine.** Admissions, consents, surveys, requests — built by the school in minutes, versioned, e-signable.
6. **One notification system** with user preferences, quiet hours and the channel waterfall.
7. **Configuration is versioned data, not code.** Grading schemes, fee structures, forms, workflows, report templates, compliance packs: typed, effective-dated, inheritable by group with recorded overrides.

### 5.3 The segment packs (same core, different shape)

Early Years · K-12 · International/IB/Cambridge · Higher Education · Coaching & Tuition · Vocational/ITI/Polytechnic · Group/Multi-campus · Government.

Each pack is **configuration + a small number of unique features**, never a fork. If a pack needs a fork, the core model is wrong — fix the core.

---

## Part 6 — Architecture: what to keep, and the four additions

v2 §10 (and v1 §V.9) already implement the teardown's 12 lessons well. Keep: canonical model + standards projections; modular monolith first; PostgreSQL + RLS with org-path tenancy; transactional outbox; capability-scoped out-of-process plugins; separated operational/integration/analytical/support planes; one policy-aware API; reconciliation as a first-class operation; evidence by default.

**v3 adds four things v2 does not have:**

### 6.1 An explicit "Trust Spine" as release zero

Not a module — a **substrate** that ships before any feature. Gate 0 exit criteria:

- RLS on tenant + org-path with **negative tests in CI** (a test that *proves* tenant B cannot read tenant A, run on every commit)
- Identity via OIDC/SAML/passkeys; relationship authorisation (OpenFGA)
- Audit ledger with append-only guarantees and tamper evidence
- Configuration versioning with effective dates
- Data classification tags (public / internal / restricted / sealed) enforced at the API boundary
- Consent record as a first-class entity with purpose binding
- A working, tested **restore-from-backup** drill and a public status page

**Why this is release zero and not "later":** every one of the four biggest breaches in the research was an access/plane problem, not a feature problem. And retrofitting tenancy into a working schema is the single most expensive refactor in software.

### 6.2 A data-quality engine as infrastructure, not a screen

150+ continuously running rules (duplicate households, missing APAAR/PEN, impossible dates, orphan enrolments, unreconciled fee balances, bounced guardian numbers, missing consent for active purposes, expired staff verifications). Each issue has an owner, a one-click safe fix, and a per-institution score. **It runs as a precondition to every statutory return and every migration.**

The IT/data manager bears 29.9% of all documented pain. This is that person's product. Build it in Gate 2, not Gate 5.

### 6.3 An Admin Console as a first-class surface

v2's surfaces are Command (leaders), Staff, Family. Missing: the **IT/data manager's console** — the person with 97 of 324 problems. It must show, in one place: integration health (last sync, failures, drift) per connector; API token inventory with scopes and last use; failed jobs and dead-letter queue with replay; data-quality score with drill-down; storage/quota usage; user provisioning status (SCIM); scheduled exports; audit search; and feature flags. This is unglamorous and it is the difference between an IT manager who champions you and one who blocks you.

### 6.4 A cost-and-scale guardrail from day one

Every module must publish its **cost per institution per month** at three scales (300 / 3,000 / 30,000 learners): compute, storage, WhatsApp/SMS per message, IVR per minute, gateway MDR, AI tokens. If a feature's unit economics do not survive the free tier, it is mis-designed. This is the discipline that keeps promise 1 ("free forever" self-hosted) honest.

### 6.5 Stack (keep v2's, with two hardening notes)

TypeScript/SvelteKit or Next.js PWA · Expo/React Native for Staff & Family · PostgreSQL 17 + RLS · Keycloak (or ZITADEL) at the institution boundary · OpenFGA for relationships · Temporal for durable workflows · OR-Tools CP-SAT for timetabling · ClickHouse or a columnar PG extension for the analytics plane · Superset for governed BI · Ollama/llama.cpp/vLLM for local models · OpenTelemetry → Grafana stack · Coolify on Hetzner for small production, Kubernetes only when a customer's contract demands it.

**Hardening note 1:** do not adopt a sync library (Electric/PowerSync/Zero/Replicache/RxDB) until you have written the **nine-aggregate sync contract and the conflict policy** by hand on paper. The library choice follows the contract; the reverse is how offline projects fail.

**Hardening note 2:** the free tiers in the research (Cloudflare, Supabase, Neon, Render, Fly, Oracle, Railway, Vercel) are correctly labelled as unsuitable for production, and Vercel Hobby in particular as not for commercial SaaS. Budget real money for production from institution #1. "Free to self-host" and "free for us to run" are different claims — make only the first.

---

## Part 7 — UX and design: the ten laws, plus three

v2 §9.2's ten design laws are good and should be adopted verbatim. v3 adds three that fall directly out of the data:

11. **The Forgotten Role Rule.** Every module ships with a designed *first day* for its forgotten role — the librarian's issue desk, the warden's 9 p.m. roll call, the driver's first stop. No module ships without one. (Reason: 4 of the 5 most-abandoned roles are operational staff, and they are your word-of-mouth engine.)
12. **The Bad-Network Default.** Design every screen at 3G and 2 GB RAM *first*, then relax. Not the reverse. (Reason: offline 0.09, connectivity/language is the last cluster only because it is the *least documented*, not the least felt.)
13. **The Two-Audience Rule for every number.** Every metric shown to a leader must, on one tap, show the records behind it and the definition used. (Reason: 20 reporting-rigidity complaints and a market where "the number is wrong" destroys trust in the whole system.)

Information architecture (keep v2 §9.3): role-based **Today** screen, ≤ 6 top-level areas per role, command bar, consistent object pages (header + timeline + tabs + related + actions), one-tap role switching for teacher-plus-parent users.

---

## Part 8 — What winning actually requires (the honest version)

The rubric weights features 30%, adoption 30%, advanced features 20%, UX/mobile 10%, interoperability 10%.

- **70% is product work you control.** Feature breadth, advanced features, UX, interoperability. You can reach 9–10 on each. That is 7.0 out of 10 *before* a single institution signs.
- **30% is adoption, and it is not a product problem.** v2's plan ("20 lighthouse schools, then partners") is a start, not a plan. This is where the platform will actually fail if it fails.

Adoption requires four machines, and only one of them is software:

| Machine | What it is | First 12 months |
|---|---|---|
| **Switch machine** | Migration as a repeatable, cheap, low-risk service | 3 board-specific importers (CBSE school, state-board school, AP/Telangana affiliated college) |
| **Channel machine** | Distribution you do not pay per lead for | Sahodaya clusters, principals' associations, private-school associations, district partner implementers, university affiliation networks |
| **Trust machine** | Evidence that removes the owner's fear | Published pen-test summary, Trust Center demo, DPDP readiness pack, reference calls with named schools |
| **Free machine** | A genuinely useful free tier that spreads itself | Free self-hosted core + free hosted tier ≤ 100 learners + a **free parent app that works even for schools not on the platform** (the wedge that gets the app onto phones before the sale) |

And the honest constraint: **an open-source platform's biggest risk is not a competitor, it is breadth outrunning trust.** The mitigation is a public roadmap with a **walk-away list** (see `05-EXECUTION-ROADMAP.md`), and a founder-level rule that no new module ships while any promise metric is red.

---

## Part 9 — What v3 says that v1 and v2 did not

For the record, the substantive additions:

1. **The Five-Layer Institutional Stack** — L1/L2 (legal + governance) are empty market; that is the moat.
2. **The Three Budgets and the Four-Budget Test** — a scope discipline that kills unbounded feature requests.
3. **The name is not clean** — `acadyne.com` is an active software company; two of three v2 backups are taken. Naming becomes a gated workstream.
4. **The Scheme & Reimbursement Ledger (W1)** — the strongest India-specific differentiator, absent from all of v1, v2 and all 40 dossiers.
5. **The Board & Trust Governance Secretary (W6)** — the L2 layer, unserved by everyone.
6. **The Admin Console** — the IT/data manager is 29.9% of the pain and has no product surface in v2.
7. **The Zero-Loss Guarantee with a named test protocol** — offline becomes falsifiable.
8. **Release-0 "Trust Spine"** — security and tenancy as a substrate before features, with CI negative tests.
9. **The Data Quality Engine moved early** (Gate 2, not Gate 5).
10. **Unit economics per module** — cost per institution per month at three scales.
11. **The adoption machine** — four named machines, and the honest statement that 30% of the score is not a product problem.
12. **Three additional design laws**, including the Forgotten Role Rule and the Bad-Network Default.
