# Feature Catalogue v3 — What to build, in what order, and why
### 11 new signature features, tiered by evidence, with the mechanism, the role it serves and the metric that proves it

**How this document relates to v2 §6.** v2 §6 is an excellent, comprehensive feature catalogue (19 modules, three tiers, coverage index per feature). **It is the reference and I am not rewriting it.** This document does three things v2 does not:

1. **Adds 11 new signature features** (§1) — features absent from v1, v2 *and* all 40 competitor dossiers, with a mechanism each.
2. **Gives the full must-have core in one place** (§2) with build sequencing, so an engineer can start.
3. **Defines the walk-away list** (§4) — what *not* to build, which is the single most valuable page in the document.

Tier key: **P** = parity (coverage > 0.60, mandatory) · **B** = better (0.35–0.60, or widely complained about) · **N** = new (white space < 0.35, or nobody has it).

---

## §1 — The 11 new signature features

These are the features that make the platform *irreplaceable* rather than merely *complete*. Each is scored for defensibility (how hard for an incumbent to copy) and evidence (how strongly the research supports it).

### W1 — Scheme & Reimbursement Ledger  ★ the strongest differentiator in this document

**Tier: N · Defensibility: very high · Evidence: strong (India-specific pain, verified today, absent from the repo)**

**What it is.** A first-class ledger for **government scheme money flowing to and through the institution**: fee reimbursement, scholarship, and grant schemes where the institution is the claimant or the conduit.

India-specific schemes it must model from day one:

| Scheme family | Examples | What the institution must track |
|---|---|---|
| **Higher-ed fee reimbursement** | AP: Jnanabhumi RTF (Reimbursement of Tuition Fee) + MTF (Maintenance); Telangana ePASS; Karnataka, Tamil Nadu, Maharashtra equivalents | Student eligibility + category + income proof; fee fixed by regulator (APHERMC-type caps); claim lodged → verified → sanctioned → released → **received**; arrears by academic year |
| **RTE 25% quota reimbursement** | State RTE reimbursement for private unaided schools | Admitted RTE students → claim proposal → lock/verify deadline → reimbursement at state cap (whichever is *lower*: cap or actual fee) → arrears |
| **Post-matric scholarships** | SC/ST/BC/EBC/minority/OBC, state + national portals | Application status, disbursement to student vs institution, reconciliation |
| **Institutional grants** | SSA/PM-SHRI-type, CSR-funded, trust grants | Milestones, utilisation certificates, audited spend |

**Why it is a differentiator no incumbent has.** This is not "fees". It is **receivables risk from a government payer**, and it is the difference between a solvent and an insolvent institution:
- Reported in February 2026: parents' associations in Andhra Pradesh cited **₹7,000 crore in pending RTF/MTF arrears** across ~12 lakh students, with colleges allegedly withholding original certificates and denying hall tickets over unpaid dues. *(Reported demand by a parents' association — cite as "reported", not as an audited state figure.)*
- RTE 25% reimbursement arrears have run **two academic sessions behind**, with claim-lock deadlines and permanent disqualification for late filers.
- An earlier audit of the AP RTF scheme recorded **enormous disbursement delays** and verification errors in the state portal.

Every private college in AP/Telangana and every private unaided school with RTE students runs this on spreadsheets, WhatsApp and paper files. MasterSoft, Camu, Fedena, Entab, NextOS — none model it. **A bursar will switch systems for this alone.**

**Mechanism.**
1. **Scheme registry** — a versioned catalogue per state: eligibility rules, document checklists, fee caps, claim windows, verification portals, sanction/release cadence.
2. **Claim object** — one claim per student per scheme per academic year, with status machine: `draft → lodged → verified → sanctioned → partially released → released → closed / rejected / lapsed`.
3. **Arrears ageing** — the killer view: outstanding scheme receivables by academic year, scheme, category and **age in days**, with escalation prompts before a claim window closes.
4. **Document vault** with expiry (income certificate, caste certificate, Aadhaar-linked verification) and reuse across years.
5. **Portal reconciliation** — import the state portal's sanction/release file and reconcile against claims; auto-flag mismatches, short-payments and missing students.
6. **Cash-flow coupling** — scheme receivables feed the 13-week cash forecast (v2 §7.4), so the owner sees *"₹1.4 crore of scheme money is > 180 days outstanding"* next to payroll.
7. **Student-ledger bridge** — a scheme pending amount must not become a student "due". The ledger distinguishes *institutional receivable* from *student payable*, which is precisely the confusion that causes colleges to withhold certificates.
8. **Compliance trail** — lock deadlines, submission receipts, sanction orders and utilisation certificates retained and exportable for audit.

**Who it serves.** Owner/trustee (54 weaknesses), bursar (cash flow), registrar/office (claim filing), student (fairness), auditor (evidence).

**Proof metric.** 100% of scheme receivables traceable to a claim with an ageing bucket; **zero** students incorrectly shown as fee defaulters because of a pending scheme; claim-lock deadline missed **zero times**.

**Extension (sellable separately later):** the same engine generalises to any third-party payer — CSR sponsorships, employer fee benefits, embassy/Government-of-India-overseas scholarships, and insurance-style claims.

---

### W2 — The Parent Trust Ledger ("what do you know about my child?")

**Tier: N · Defensibility: high · Evidence: strong (DPDP child rules ~May 2027; security cluster 23 issues/21 platforms)**

**What it is.** A parent-facing view — inside the Family app, not a separate portal — showing **exactly what the institution holds about their child**: which data fields, which purpose, who accessed it and when, what was shared with which third party, what consent they gave and when, and one-tap rights actions (correct / export / withdraw consent / ask a question).

**Why it wins.** DPDP requires notice, verifiable parental consent, purpose limitation and grievance redressal; the Rules 2025 phase in detailed child-consent and security mechanisms around **May 2027**. Every school will need this and none of the 40 ships it. But the deeper reason is emotional: trust is the third budget, and this is the only feature that *shows* a parent their trust is being honoured. It also removes the owner's fear — the same view proves the school is compliant.

**Mechanism.** Consent ledger (purpose-bound, versioned notices in the parent's language) → access log projection (read-only, from the immutable audit ledger) → rights-request workflow with statutory timers → grievance ticket in the Case Desk. Parents see counts and purposes, never other families' data. Institutions see an aggregate: "consent gaps: 43 families", "3 rights requests open, 1 breaching SLA".

**Proof metric.** Parent can answer "who looked at my child's records this term?" in **< 30 seconds**. Rights requests resolved within statutory window: **100%**.

---

### W3 — Cover Autopilot with fairness and lesson handoff

**Tier: N · Defensibility: medium · Evidence: white space (cover & substitution 0.30; 10 full of 40) + teacher workload**

**What it is.** Overnight, the system builds tomorrow's cover plan: who is absent, which periods need cover, which staff are free and qualified, and — crucially — **a fair allocation across the term**, not just today. By 6:30 a.m. the principal gets one screen: *"3 absences · 7 periods to cover · proposed: 4 staff, none over their fairness threshold · approve all."*

**Why it is a signature feature.** It is the highest priority score in v2's own model (Impact 4 × Frequency 5 × Gap 5 ÷ Effort 2 = **50.0**, ranked #1), it happens **every single day**, it is currently done by phone calls at 7 a.m., and an unfair cover rota is one of the most common staff grievances — so it also serves retention, which is the teacher's real pain.

**Mechanism.** Absence sources (staff leave approved, staff attendance not marked by cut-off, ad-hoc call) → demand model (timetable + duties) → solver (OR-Tools CP-SAT with constraints: qualification, max periods/day, fairness debt across term, part-time contracts, exam duty) → **lesson handoff pack** (the covering teacher gets the lesson plan, the class list, the flagged SEN learners) → WhatsApp/push notification with one-tap accept → auto-escalation if unaccepted by 7:00.

**Proof metric.** Cover published by **06:30** on ≥ 95% of days; fairness variance between staff reduced by ≥ 40% over a term; zero unqualified covers.

---

### W4 — The Deadline Engine (results-hour load engineering as a product promise)

**Tier: N · Defensibility: medium · Evidence: performance/reliability is the #1 cluster (43 issues, 32 platforms)**

**What it is.** Not a feature the user sees — a **guaranteed capability** with a user-visible control panel. Any operation with a known, scheduled, high-load moment (result publication, fee due-date, admission opening, board registration, UDISE+ window) is pre-computed, pre-rendered, load-tested, and released on a schedule, with a **public countdown, a pre-flight check and a rollback**.

**Why.** The most damaging failures in the research are not slow pages; they are the portal crashing *at results hour* and the fee reminder batch dying *on the due date*. Institutions forgive ugly; they never forgive "the site went down at 9 a.m. when 4,000 parents were refreshing".

**Mechanism.** Pre-render result PDFs and cache at the edge → queue-based fan-out with idempotency → staged ramp (10% → 50% → 100% of families) → live health panel → one-click pause/rollback → post-event report ("peak 4,100 req/min, p95 240 ms, 0 errors").

**Proof metric.** **Zero** failed publication windows. p95 < 300 ms at 10× normal peak. Post-event report published within 24 hours.

---

### W5 — The Office Desk: bulk work as a first-class surface

**Tier: B/N · Defensibility: medium · Evidence: front office bears 26 weaknesses (8.0%); reporting rigidity 20/20; "bulk workflows" a repeated review request**

**What it is.** A keyboard-first, dense, spreadsheet-grade surface for the people who do 400 transactions a day: bulk admission entry, bulk fee adjustments, bulk TC issuance, bulk promotion/rollover with preview, bulk document generation (300 certificates → one ZIP with QR verification), bulk photo/record updates, and **saved views** of any list.

**Why.** Enterprise ERPs fail the office quietly: every bulk task becomes CSV export → Excel → CSV import → error. Reviewers explicitly ask for "bulk workflows" and "simpler reporting". The office is also where a migration lives or dies.

**Mechanism.** Every list is a **saved view** (filters + columns + sort, shareable); every view supports inline edit, multi-select and **bulk action with a mandatory preview diff** ("312 records will change; 4 will fail — download the failures"); every bulk job runs as a queued job with progress, a downloadable failure report and **undo within the window**.

**Proof metric.** Bulk task of 300 records completes in **< 2 minutes** with a full failure report; year-end rollover with preview runs in **< 1 hour** for a 2,000-learner school.

---

### W6 — Board & Trust Governance Secretary (the L2 layer)

**Tier: N · Defensibility: very high · Evidence: no competitor; L1/L2 entirely unserved**

**What it is.** The legal and governance layer above the principal — for the **Society / Trust / Section 8 company / University Syndicate** that actually owns the institution.

- **Statutory register**: members, directors/trustees, DIN/DPIN, tenure, PAN, related-party links, registers under the applicable Act.
- **Meeting object**: notice, agenda, papers, quorum calculation, attendance, resolutions, dissent, action items, minutes, approval and e-signature, with a numbered resolution register.
- **Compliance obligations** that belong to the *entity* not the school: annual filings, 12A/80G, FCRA, audit, AGM/EGM dates, statutory registers, return deadlines — each with an owner, evidence and escalation.
- **Mandate-to-execution link**: a board resolution ("approve ₹2 crore lab upgrade") creates tracked actions, a budget line and an approval trail inside the operational modules. **This is the feature no ERP can copy, because no ERP knows what a resolution is.**
- **Board pack generator**: one click assembles the pack from live operational data (enrolment, fee realisation, scheme arrears, staff attrition, inspection readiness, risk register).
- **Succession and risk register**: key-person dependency, related-party transactions, conflict-of-interest declarations.

**Why it wins.** In India *every* school and college is run by a trust or society; the secretary's file is the legal object of the institution, and it lives in Word and a filing cabinet. Serving the board makes you infrastructure at the L1/L2 level — exactly where the market is empty — and it turns the owner from a *buyer* into a *user*.

**Proof metric.** A board meeting fully prepared, minuted, signed and action-tracked inside the product; **zero** missed statutory entity filings.

---

### W7 — Exam Integrity Chain

**Tier: N/B · Defensibility: medium · Evidence: exams 0.68 but paper security/leakage unaddressed**

**What it is.** End-to-end, tamper-evident chain for examinations: encrypted question-paper release at a timed window with per-hall keys; barcoded answer sheets with dummy numbering; blind examiner allocation; on-screen marking with double-marking and moderation; and a full provenance trail from question → blueprint → paper → hall → script → mark → result.

**Why.** Public exams leak and re-evaluation disputes are expensive in reputation. v2 lists "encrypted paper release" and "answer-sheet barcoding" as separate features; v3 makes **provenance** the product: any result can be reconstructed and defended to a parent, a board or a court.

**Proof metric.** 100% of published results reconstructable from source artefacts; zero papers exposed before their window (verified by access-log audit).

---

### W8 — Digital Front Door with automatic statutory disclosure

**Tier: N · Defensibility: medium · Evidence: marketing/CMS 0.30 — **zero** full implementations among 40**

**What it is.** A built-in, accessible, multilingual website whose pages are **bound to live data**: fee structure from the fee module, events from the calendar, results with consent, transport routes, admission forms, and the **mandatory public-disclosure page generated automatically** (CBSE and similar) with change detection.

**Why.** 40 platforms: **not one** has a full CMS. Schools pay a web agency, and public information goes stale — which is a compliance exposure, not just a marketing problem. The automatic disclosure page is a *compliance* argument, which is how you sell it to a principal who does not care about websites.

**Proof metric.** Disclosure page always current (diff-checked weekly); site Lighthouse ≥ 95 accessibility/performance; admissions enquiries attributed to source.

---

### W9 — Continuity Passport (vendor-death insurance)

**Tier: N · Defensibility: high (as a *promise*) · Evidence: product uncertainty 16 issues/14 platforms — Teachmint discontinuing modules, MyClassCampus redirect, Blackbaud ON API EOL 2027, SIMS 7→Next Gen, Ellucian absorbing Anthology**

**What it is.** A one-page, always-current, downloadable artefact — and a contractual commitment — containing: complete data export in open formats; the schema with documentation; a **runnable single-node restore bundle** (container + seed); a supported-version matrix; an escrow arrangement for the hosted service; and the foundation's continuity undertaking (LTS releases every 12 months, 3 years of security fixes, 12 months' notice before any customer-facing feature removal).

**Why.** "We don't know if our vendor will still be here" is a named root problem (P12). No competitor can offer this credibly, because their business model depends on the opposite. It converts your *openness* from an ideology into a purchasable assurance — which is how you sell open source to a cautious trustee.

**Proof metric.** A restore performed by an independent party, from the passport alone, within **4 hours**, with a published result.

---

### W10 — Micro-learning at the point of need ("the 40-second rule")

**Tier: N · Defensibility: medium (compounding) · Evidence: complexity #2 cluster; support 28/24; onboarding friction**

**What it is.** Every screen can generate a **40-second, in-language, captioned screen-recording** of the exact task the user is stuck on — generated from a scripted walkthrough of the live UI, in the user's language, attached to the help panel and shareable on WhatsApp. Plus a **Sandbox Twin** (a safe copy of the institution) for practice and a **"what changed"** panel after every release.

**Why.** Support is a top-5 pain cluster and 54% support satisfaction. Traditional help docs rot the moment the UI changes. Auto-generated walkthroughs from the live UI never rot, cost almost nothing to produce, and — critically — are **shareable on WhatsApp**, which is how Indian school staff actually help each other.

**Proof metric.** Support tickets per 100 active users down ≥ 30% after 2 releases; ≥ 60% of help opens resolve without a ticket.

---

### W11 — Data Quality Engine as infrastructure (promoted from v2 §7.14)

**Tier: N · Defensibility: medium · Evidence: IT/data manager = 29.9% of all pain**

v2 has this as a "beyond-ERP" feature at position 14. **v3 moves it into Gate 2 as core infrastructure**, because:
- it is the precondition for every statutory return,
- it is the precondition for a safe migration (the 150-rule report in Promise 1),
- it is the only thing that makes the IT manager — your most-in-pain user and your biggest veto risk — a champion.

150+ rules across identity, households, enrolment continuity, money reconciliation, consent coverage, staff compliance and identifier integrity. Every issue: severity, owner, one-click safe fix, and an institutional score trend. **Blocks submission of any statutory return until critical issues are resolved.**

**Proof metric.** Data-quality score ≥ 95 before any UDISE+/AISHE submission; duplicate-person rate < 0.5%.

---

### Summary: the 11 new features

| # | Feature | Tier | Defensibility | Primary role served | Gate |
|---|---|---|---|---|---|
| **W1** | Scheme & Reimbursement Ledger | N | ★★★ | Owner, bursar | **3** |
| **W2** | Parent Trust Ledger | N | ★★★ | Parent, DPO | 2 |
| **W3** | Cover Autopilot | N | ★★ | Principal, teacher | **1** |
| **W4** | Deadline Engine | N | ★★ | Everyone at peak | 1 |
| **W5** | Office Desk (bulk work) | B/N | ★★ | Front office | 1 |
| **W6** | Board & Trust Governance Secretary | N | ★★★ | Trustee/secretary | 5 |
| **W7** | Exam Integrity Chain | N/B | ★★ | Exam controller | 4 |
| **W8** | Digital Front Door | N | ★★ | Principal/admissions | 3 |
| **W9** | Continuity Passport | N | ★★★ | Owner, IT | **1** (promise) |
| **W10** | Micro-learning at point of need | N | ★★ | All staff | 2 |
| **W11** | Data Quality Engine | N | ★★ | IT/data manager | **2** (core) |

---

## §2 — The must-have core, with sequencing

v2 §6.1–6.19 is the full catalogue; use it as the checklist. This is the **build order** with the minimum viable shape of each item, grouped by gate (gates defined in `05-EXECUTION-ROADMAP.md`).

### Gate 0 — Trust Spine (no user-facing features)
Tenancy (group→institution→campus→unit) with RLS **and CI negative tests** · identity (OIDC/SAML/passkeys) · relationship authorisation (guardian-of, teacher-of, warden-of) · audit ledger · configuration versioning · consent record · data classification · backup/restore drill · public status page · design system with accessibility gates.

### Gate 1 — Replace the register (the switch trigger)
| Feature | Tier | Notes |
|---|---|---|
| People & households with custody rules | P | The base of everything; get this right or nothing else works |
| Classes, sections, enrolment, academic year + rollover **with preview** | P | Rollover is a documented pain point; the preview is the differentiator |
| Attendance: daily/period/session, offline, **"all present" + exception tapping < 3s** | P/N | The single most important screen in the product |
| Timetable viewer | P | Read-only at first; solver comes later |
| **Cover Autopilot (W3)** | N | Ranked #1 by v2's own priority model |
| Gradebook + report card designer (2 board presets to start) | P | Do not ship 8 boards; ship 2 excellently |
| Fees: structures, invoices, UPI AutoPay, receipts, **family wallet across siblings** | P/N | Wallet is the parent's delight moment |
| **Family app**: one login, all children, Today timeline | P | Target ≥ 4.6 stars or do not ship |
| **Staff app**: Today screen + command bar | P | Offline-eligible only |
| **Channel waterfall** push→WhatsApp→SMS→IVR + auto-translation | N | 0.19 coverage; the reach promise |
| **Deadline Engine (W4)** | N | Results and fee due-dates |
| **Office Desk (W5)** | B/N | Bulk + saved views |
| **Continuity Passport (W9)** | N | Publishable at Gate 1 as a trust promise |
| Document desk: TC, bonafide, certificates with QR verification | B | High-frequency, high-delight |

### Gate 2 — Win the office and the IT manager
Admissions CRM + one-tap enrolment handoff · **Data Quality Engine (W11)** as blocking infrastructure · UDISE+/APAAR adapters (or UK census / US state extracts, per wedge) · **Parent Trust Ledger (W2)** · DPDP/GDPR consent + rights workflow · Trust Center (institution view + parent view) · Safeguarding case management with sealed notes and break-glass · SEN support plans flowing into exams and timetables · Visitor/gate with pickup OTP · Transport (phone-as-GPS, ETA, boarding scans) · Hostel (out-pass with parent approval, offline roll call) · Library (phone circulation, Koha connector) · **Admin Console** (integration health, tokens, DLQ, data quality, audit search) · **Micro-learning (W10)** · Switch importers for your 3 wedge formats.

### Gate 3 — Win the money
**Scheme & Reimbursement Ledger (W1)** · Owner Pulse + 13-week cash forecast + leakage alerts · double-entry ledger, GST invoices, Tally sync · Indian payroll (PF/ESI/PT/TDS) + staff compliance wallet · Admissions Growth Engine (source → fee paid → day-1 attendance → retention) · **Digital Front Door (W8)** · Compliance Calendar & Risk Register (with W6 hooks) · PARAKH HPC + competency tracking · constraint timetabler (OR-Tools).

### Gate 4 — Win the college
HE academic core (programmes, regulations, CBCS baskets, registration with add/drop) · degree audit + what-if planner · OBE engine (CO-PO-PSO, attainment) · **Exam Integrity Chain (W7)** · accreditation readiness (NAAC legacy + binary/maturity, NBA SAR, NIRF data mart, AISHE DCF) · verifiable credentials (W3C VC, Open Badges 3.0, CLR, ABC, DigiLocker/NAD) · placements + alumni.

### Gate 5 — Win the group and the board
**Board & Trust Governance Secretary (W6)** · Group Control Tower (template inheritance, drift report, consolidation, campus clone) · explainable early warning · Benchmark Commons (opt-in, differentially private) · School Improvement Loop · Ask-<NAME> copilot with citations and local-model option · marketplace + plugin SDK · ISO 27001 / SOC 2 Type II.

---

## §3 — AI that earns its place (v3 revises v2 §8)

v2's guardrails are correct and should be kept verbatim (permission-aware, cited, human-approved, local-model option, audited, child-safe, measured). What v2 lacks is **AI that creates a moat**. A cited chatbot is table stakes by 2027. Three AI products do compound, because each requires data no competitor holds:

| AI product | What it does | Why it compounds |
|---|---|---|
| **A1 · Scheme Claim Copilot** | Drafts scheme claims from student records, flags missing documents before the window closes, predicts likely rejection reasons from historic patterns, and reconciles sanction files | Requires a multi-year corpus of scheme claims and outcomes — which only exists if you own W1. Value rises with every institution and every scheme cycle. |
| **A2 · Institutional Benchmark Intelligence** | Natural-language questions *across* the anonymised Benchmark Commons: "how does our Class 8 maths mastery compare to CBSE schools of 1,200–1,800 learners in our fee band?" | Requires an opt-in peer network. First-mover data advantage that a closed vendor cannot assemble (institutions will not pool data with a vendor that might become their competitor). |
| **A3 · Attendance & Attrition Early Warning, explainable** | Flags likely chronic absence / dropout / fee-default / wellbeing risk, **with the reasons and the records** | Requires longitudinal attendance + fee + assessment + pastoral data in one record — exactly what fragmentation prevents competitors from having. |

Everything else (comment drafting, lesson drafting, translation, summarisation, form-from-paper) is **table stakes**: build it, ship it, do not differentiate on it.

**Non-negotiable:** zero autonomous consequential actions on admissions, discipline, safeguarding, grades, aid or staff decisions. Every AI answer carries citations; every feature has a per-tenant kill switch; every prompt/retrieval/output/approval is logged; a local-model mode means no student data leaves the campus; monthly sampled accuracy audit published internally.

---

## §4 — The walk-away list (the most important page)

Scope is the #1 way this platform dies. These are **explicit refusals for the first 18 months**, with the reason. Revisit only after all six promise metrics are green.

| Refuse | Why | Do instead |
|---|---|---|
| **Native iOS/Android apps** (before PWA excellence) | App-store latency + maintenance for zero competitive gain at Gate 1 | Best-in-class offline PWA + Expo shell only when push/camera/biometrics genuinely demand it |
| **A general-purpose LMS / course authoring** | 0.74 coverage; Moodle/Canvas/Classroom own it | Light assignments + **LTI 1.3** to the LMS the school already loves |
| **Video conferencing** | Commodity, expensive, fragile | Jitsi/BigBlueButton link-out |
| **A marketplace / plugin SDK** | An ecosystem with no customers is a maintenance tax | Out-of-process plugin *architecture* at Gate 0; marketplace only at Gate 5 |
| **Payroll for countries outside your wedge** | Every country is a compliance project | One country done perfectly (India) or UK/US; partner elsewhere |
| **A website builder** (before Gate 3) | 0.30 coverage but low urgency vs. money and attendance | Gate 3 (W8), sold as compliance |
| **Research management** | 0.03 coverage — but only universities need it and they are Gate 4+ | Gate 5 |
| **A general BI platform / custom SQL for customers** | Security and support nightmare | Governed metric layer + report builder + Superset read replica |
| **Kubernetes / microservices** | Operational burden a small team cannot carry | Modular monolith on Coolify/Hetzner |
| **Blockchain credentials** | W3C Verifiable Credentials already solve it without the baggage | VC + Open Badges 3.0 + CLR |
| **Face recognition attendance** | Legal risk (DPDP children), ethical risk, weak accuracy | QR/NFC/RFID/biometric adapters, consented, with a strong default of teacher-marked registers |
| **"AI that decides"** | Named root problem P11; regulatory exposure | Propose, cite, human approves |
| **Custom builds for single customers** | Destroys the core model | Configuration, packs, plugins — or decline the deal |
| **Free tier without limits** | Unbounded WhatsApp/SMS/AI costs are pass-through, not free | Free core + free hosted ≤ 100 learners + metered messaging at cost + small margin |

---

## §5 — Feature → pain → proof: the traceability table for the top 20

Every shipped feature must trace to a documented pain and a measurable proof. This is the table to put in front of an investor or a school board.

| Feature | Documented pain it removes | Evidence | Role | Proof metric |
|---|---|---|---|---|
| Offline attendance register | Network failure destroys the daily record | offline 0.09; performance 43/32 | Teacher | 0 lost records, 5-day test |
| Cover Autopilot (W3) | 7 a.m. phone calls; unfair cover | cover 0.30; teacher 36 weaknesses | Principal | Cover by 06:30 on 95% of days |
| Family app, one login | Multiple logins, poor apps | Parent app 1.9/5 (Arbor); parent 27 | Parent | ≥ 4.6 stars; ≥ 60% WAU |
| Today screen + command bar | Steep learning curve | complexity 38/30; 47% intuitive | Teacher, office | First register < 10 min untrained |
| Channel waterfall | Parents unreached; SMS cost | WhatsApp 0.19; multilingual 0.31 | Office, parent | ≥ 95% delivered in 15 min |
| Scheme Ledger (W1) | Unpaid scheme arrears; wrong defaulters | India-specific, verified | Owner, bursar | 100% receivables aged; 0 false defaulters |
| Data Quality Engine (W11) | Garbage data; failed returns | IT manager 97/324 | IT manager | Score ≥ 95 pre-submission |
| Trust Center + Parent Ledger (W2) | Fear of breach; no proof | security 23/21; DPDP ₹250 cr | Owner, DPO, parent | 0 cross-tenant; rights 100% on time |
| Continuity Passport (W9) | Vendor disappears; data hostage | product uncertainty 16/14 | Owner, IT | Independent restore < 4 h |
| Switch engine | 3–7 month migrations | support 28/24; lock-in 3/3 | IT, owner | < 2 days median |
| Report builder + metric layer | "Can't get answers"; CSV workarounds | reporting 20/20; predictive 0.31 | Principal, IQAC | Top-20 questions < 30 s each |
| Safeguarding + Safe Voice | Statutory duty on paper | safeguarding 0.19 (1 of 40) | Counsellor/SENCO | 100% cases with sealed chronology |
| Hostel out-pass + offline roll call | Paper registers; parent anxiety | hostel 0.28; warden 23/40 | Warden | Roll call completed offline 100% |
| Transport boarding + ETA | No visibility; safety | transport 0.33; transport mgr 24/40 | Transport, parent | Boarding scan completion ≥ 98% |
| Library on phone | Library outside the system | library 0.35; librarian 24/40 | Librarian | Circulation inside product ≥ 90% |
| UDISE+/APAAR pack | Weeks of manual compilation | statutory 0.55; compliance 23/19 | Principal, office | Cycle with 0 spreadsheet work |
| OBE + accreditation autopilot | Weeks of evidence hunting | accreditation 0.29 | IQAC, dean | Submission pack in hours |
| Board Governance (W6) | Trust register in a filing cabinet | no competitor | Trustee/secretary | Board pack in 1 click; 0 missed filings |
| Deadline Engine (W4) | Portal crashes at results hour | performance 43/32 | Everyone | 0 failed publication windows |
| Office Desk (W5) | Bulk work via CSV round-trips | front office 26/334; reporting 20/20 | Office | 300 records < 2 min with failure report |

---

## §6 — What "better than all 40" means, feature by feature (the honest bar)

For each of the ten most common modules, here is the *bar* — the specific thing that must be true for the claim "better than the market leader" to be defensible. Use this as a QA checklist, not marketing.

| Module | Market leader today | The bar you must clear |
|---|---|---|
| **Attendance** | PowerSchool / Arbor (0.95 coverage) | Offline-first, 3-second register, exception tapping, auto absence by voice note in the parent's language, chronic-absence warning with reasons |
| **Gradebook** | PowerSchool (0.93) | Any scale (marks, GPA, standards, IB 1–7, CBSE scholastic + co-scholastic) with a report-card designer that previews live and prints perfectly |
| **Fees** | FACTS / Bromcom (0.91) | Family wallet across siblings **+ UPI AutoPay + automatic gateway reconciliation + scheme receivables (W1)** |
| **Communication** | Arbor/Compass (0.89) | Waterfall with delivery proof and cost preview + translation into the guardian's language + emergency broadcast with roll call |
| **Timetable** | Arbor (0.61) | Solver that finishes in hours + **partial re-solve mid-year** + auto-cover (W3) |
| **Admissions** | Veracross/FACTS (0.81) | Source → fee-paid → day-1-attendance → retention attribution; quota/seat-matrix engine with auditable lottery |
| **Reporting** | Veracross VC Studio | Natural-language questions **with citations**, governed metric definitions, scheduled delivery by WhatsApp |
| **Parent app** | (nobody: 1.9–2.5 stars) | **≥ 4.6 stars**, one login, all children, offline, 22 languages |
| **Safeguarding** | Synergy (1 of 40) | Sealed chronology, break-glass with stated purpose, referral guidance, wellbeing check-ins, case desk integration |
| **Standards** | (2 of 40 certified) | OneRoster 1.2 + LTI 1.3 certification, Ed-Fi adapters, published conformance tests, durable webhooks with replay |

**The rule:** if you cannot state the bar in one sentence and test it, you are not better — you are merely present.
