# Execution Roadmap
### Gates, team, unit economics, go-to-market, metrics and risks

A roadmap in months is a wish. A roadmap in **gates with exit criteria** is a plan. This document uses six gates. You do not pass a gate by running out of calendar; you pass it by proving something.

---

## 1. The gate model

```
Gate 0  TRUST SPINE        proof: isolation survives a red team
Gate 1  REPLACE THE REGISTER  proof: 20 schools, one full term, 0 lost records
Gate 2  WIN THE OFFICE     proof: a statutory return done with no spreadsheets
Gate 3  WIN THE MONEY      proof: scheme receivables aged and reconciled
Gate 4  WIN THE COLLEGE    proof: an accreditation pack built in hours
Gate 5  WIN THE GROUP      proof: a board governs inside the product
```

**The capital rule:** you cannot start Gate *n+1* until every promise metric for Gate *n* is green. This single rule is the difference between a 36-month plan and a 6-year stall.

---

## 2. Gate detail

### Gate 0 — Trust Spine
**Duration:** the first ~3 months of engineering. **No user-facing features.**

| Deliverable | Done when |
|---|---|
| Tenancy: group → institution → campus → unit, with org-path | A group CEO can read across campuses; a campus bursar cannot read another campus |
| PostgreSQL RLS **with CI negative tests** | The suite contains a test that *proves* tenant B cannot read tenant A, and it runs on every commit |
| Identity: OIDC/SAML + passkeys | A staff user logs in without a password; an institution federates its own IdP |
| Relationship authorisation (guardian-of, teacher-of, warden-of) | A parent can see their child and no other child, even through the API |
| Audit ledger (append-only, tamper-evident) | Every restricted read, export and support session is recorded and tenant-visible |
| Configuration versioning with effective dates | Changing the grading scheme for year N+1 does not alter year N |
| Consent record (purpose-bound) | Withdrawing consent propagates and is evidenced |
| Backup + restore drill, public status page | An independent restore succeeds in < 4 hours |

**Exit criteria:** red-team exercise whose only goal is *"from a support credential, reach another tenant's student data"* **fails**, and the failure is documented. ASVS Level 2 foundation checklist passes.

**Why first:** all four major breaches in the research were access-plane problems, and tenancy cannot be retrofitted cheaply.

---

### Gate 1 — Replace the register (the switch trigger)
**Scope:** People & households · classes/enrolment/rollover with preview · **offline attendance (< 3s, exception tapping)** · timetable viewer · **Cover Autopilot (W3)** · gradebook + report-card designer (2 board presets) · fees with family wallet + UPI AutoPay · **Family app** · **Staff app** · **channel waterfall** with translation · **Deadline Engine (W4)** · **Office Desk (W5)** · document desk · **Continuity Passport (W9)** published as a promise.

| Metric | Target |
|---|---|
| Lighthouse schools live for one full term | **20** |
| Median migration time | **< 2 working days** |
| Lost attendance records (5-day offline test) | **0** |
| Family app rating (both stores) | **≥ 4.6** |
| New teacher's first register, untrained | **< 10 minutes** |
| Messages delivered < 15 min via waterfall | **≥ 95%** |
| External penetration test | **0 critical findings** |

**Exit criteria:** a school replaces its incumbent entirely — no parallel spreadsheet — for one full term, and says so on video.

---

### Gate 2 — Win the office and the IT manager
**Scope:** admissions CRM + one-tap enrolment · **Data Quality Engine (W11) as blocking infrastructure** · statutory adapter #1 (UDISE+ *or* UK census *or* US state extract, per wedge) · **Parent Trust Ledger (W2)** · DPDP/GDPR consent + rights workflow · Trust Center (institution + parent view) · safeguarding with sealed notes and break-glass · SEN support plans flowing into exams/timetables · visitor/gate with pickup OTP · transport (phone-as-GPS, ETA, boarding) · hostel (out-pass, offline roll call) · library (phone circulation, Koha) · **Admin Console** · **Micro-learning (W10)** · Switch importers for the 3 wedge formats.

| Metric | Target |
|---|---|
| Schools | **200** |
| Statutory return completed with zero spreadsheet work | **1 full cycle** |
| Data-quality score before submission | **≥ 95** |
| Rights requests resolved within statutory window | **100%** |
| Integration failures detected before user report | **≥ 90%** |
| DPDP evidence pack reviewed by external counsel | **Passed** |

---

### Gate 3 — Win the money
**Scope:** **Scheme & Reimbursement Ledger (W1)** · Owner Pulse + 13-week cash forecast + leakage alerts · double-entry ledger + GST + Tally sync · Indian payroll (PF/ESI/PT/TDS) + staff compliance wallet · Admissions Growth Engine · **Digital Front Door (W8)** · Compliance Calendar & Risk Register · PARAKH HPC + competencies · constraint timetabler (OR-Tools).

| Metric | Target |
|---|---|
| Scheme receivables aged and traceable to a claim | **100%** |
| Students wrongly shown as defaulters due to a pending scheme | **0** |
| Claim-lock deadlines missed | **0** |
| Month-end close time | **< 1 day** (from 3–4) |
| Owner weekly active | **≥ 70%** |
| Fee-revision scenarios run by owners | ≥ 1 per institution per cycle (usage proof) |

**This is the gate that wins the Indian market.** It is also the gate most likely to be skipped in favour of shinier features. Do not skip it.

---

### Gate 4 — Win the college
**Scope:** HE academic core (programmes, regulations, CBCS, registration with add/drop) · degree audit + what-if · OBE engine (CO-PO-PSO) · **Exam Integrity Chain (W7)** · accreditation readiness (NAAC legacy **and** binary/maturity, NBA SAR, NIRF data mart, AISHE DCF) · verifiable credentials (W3C VC, Open Badges 3.0, CLR, ABC, DigiLocker/NAD) · placements + alumni.

| Metric | Target |
|---|---|
| Colleges live · universities | **10 · 2** |
| Accreditation evidence pack assembled in | **< 1 day** (from weeks) |
| Failed result-publication windows | **0** |
| Results reconstructable from source artefacts | **100%** |
| 1EdTech certifications held | OneRoster + LTI 1.3 |

---

### Gate 5 — Win the group and the board
**Scope:** **Board & Trust Governance Secretary (W6)** · Group Control Tower (template inheritance, drift, consolidation, campus clone) · explainable early warning · Benchmark Commons (opt-in, differentially private) · School Improvement Loop · Ask-<NAME> with citations and local-model mode · marketplace + plugin SDK · ISO 27001 + SOC 2 Type II.

| Metric | Target |
|---|---|
| Institutions | **2,000+** |
| Campus onboarding time | **< 5 days** |
| Template drift closed within 30 days | **≥ 95%** |
| Missed statutory entity filings | **0** |
| Certification | SOC 2 Type II + ISO 27001 |

---

## 3. Team shape and the honest arithmetic

v2's 9.5-person team for R0–R2 is optimistic. Here is what each gate actually needs, and what to do about it.

| Role | Gate 0–1 | Gate 2–3 | Gate 4–5 | Note |
|---|---:|---:|---:|---|
| Product lead (education domain) | 1 | 1 | 1 | Non-negotiable. Not a generalist PM. |
| Product designer (systems + accessibility) | 1 | 1.5 | 2 | Accessibility is a release gate, not a review step |
| Backend engineers | 2 | 4 | 6 | Modular monolith; no microservices |
| Frontend / mobile engineers | 2 | 3 | 4 | PWA-first, Expo second |
| DevOps + security | 0.5 | 1 | 1.5 | Cannot be deferred past Gate 0 |
| Data/analytics engineer | 0 | 1 | 1.5 | Metric layer + DQ engine |
| Implementation & support | 1 | 3 | 5 | Grows with partners, not linearly |
| Domain experts (part-time): bursar, exam controller, IQAC, warden | 0.5 | 1 | 1 | Cheaper than getting it wrong |
| Community / open-source lead | 0.5 | 0.5 | 1 | Docs, contributors, RFCs |
| **Total** | **~8.5** | **~15.5** | **~23** | |

**The honest conclusion:** Gate 0–1 is achievable with a lean team. **Gate 2–3 is not** — and Gate 2–3 is where the Indian market is won. Either raise for it, or narrow the wedge further (one state, one board, one segment) and go deeper instead of wider. **Do not attempt Gate 4 with a Gate-2 team.**

---

## 4. Unit economics — the model v2 is missing

Free tiers are documented in the research (correctly, with production warnings). What is missing is the cost of running one institution. Build this model before promising "free forever".

| Cost line | Nature | Rough behaviour | Who pays |
|---|---|---|---|
| Compute + database (Hetzner/Coolify or managed PG) | Fixed-ish per tenant, sub-linear with size | ~€6–40/month per server; many small schools share | Absorbed on free tier; covered by hosted |
| Object storage + egress (R2/B2/Wasabi) | Grows with documents, photos, result PDFs | Small per learner; spikes at results | Absorbed |
| **WhatsApp Business API** | **Per conversation/message — pure pass-through** | The single largest variable cost at scale | **Institution, at cost + small margin** |
| SMS | Per message | Fallback only; keep it rare by design | Institution |
| IVR | Per minute | Feature-phone segment; expensive | Institution |
| Payment gateway MDR | ~1.5–2% of volume | Material at scale | Institution (never absorb) |
| AI tokens / local inference | Per call, or GPU time if self-hosted | Local mode trades cost for hardware | Institution chooses |
| Support labour | Per institution per month | The real cost driver; partners absorb it | Hosted price / partner |
| Certifications (1EdTech, SOC 2, ISO) | Annual fixed | Must be amortised across institutions | Hosted margin |

**Rules that follow:**
1. **Never promise free metered channels.** "Free core" is software; WhatsApp, SMS, IVR, gateway and AI are utilities.
2. **Publish the price card** (v2 §13.2's Indian ranges — free ≤ 100 learners, then ₹20–30/student/year — are defensible against the ₹5–300 market band, *provided* the metered lines are separate).
3. **Track cost per institution per month at 300 / 3,000 / 30,000 learners** from Gate 1. A feature whose unit economics do not survive the free tier is mis-designed.
4. **Price W1 and W6 on value, not per student** — they recover money and reduce legal risk, and per-student pricing undercharges a college with ₹4 crore of receivables.

---

## 5. Go-to-market: the four machines

| Machine | Mechanism | First 12 months | Measure |
|---|---|---|---|
| **1. Switch** | Migration as a cheap, safe, repeatable service | 3 board/segment-specific importers; Shadow Switch; published migration case studies with real timings | Median migration days; % migrations on time |
| **2. Channel** | Distribution you do not pay per lead for | Sahodaya clusters (CBSE), principals' & private-school associations, district partner implementers, university affiliation networks, teacher WhatsApp communities | Institutions per partner; cost per institution acquired |
| **3. Trust** | Evidence that removes the owner's fear | Published pen-test summary; Trust Center live demo; DPDP readiness pack; 3 named reference schools; Continuity Passport | Objection-to-close rate; security questionnaire pass rate |
| **4. Free** | A free tier that spreads itself | Free self-hosted core; free hosted ≤ 100 learners; **free parent app that works for schools not yet on the platform** | Signups; free→paid conversion; parent installs per school |

**The wedge (be specific, not "India"):** one state, one board, one segment to start. Given the scheme-money gap (A1), the strongest wedge is **private unaided schools + affiliated colleges in a single state with large reimbursement flows** — Andhra Pradesh and Telangana both qualify, and you are in Andhra Pradesh, which is a genuine advantage: you can sit in bursars' offices.

**"Switch Season"** campaigns before each academic year (April–June India; June–August UK/US). Do not launch a switcher in September in India.

**Second wave:** UK schools exposed to SIMS churn (35% of SIMS users considering a change), international/IB schools. **Third:** GCC private groups, Africa, LatAm. **Fourth:** US private/charter with OneRoster/Ed-Fi.

---

## 6. The scoreboard — one page, reviewed weekly

| Category | Metric | Gate 1 | Gate 3 | Gate 5 |
|---|---|---:|---:|---:|
| Adoption | Weekly active teachers (% of teaching staff) | 70% | 85% | 90% |
| Adoption | Weekly active parents (% of families) | 50% | 60% | 70% |
| Experience | App rating, both stores | 4.5 | 4.6 | 4.7 |
| Experience | Top-20 daily tasks in ≤ 3 taps | 90% | 95% | 95% |
| Experience | Untrained first register | < 10 min | < 6 min | < 5 min |
| Switching | Median school migration | < 2 days | < 2 days | < 1 day |
| Reliability | Monthly availability (hosted) | 99.5% | 99.9% | 99.95% |
| Reliability | p95 API latency | < 500 ms | < 300 ms | < 250 ms |
| Reliability | Lost attendance records | **0** | **0** | **0** |
| Money | Total cost of ownership vs replaced system | −20% | −30% | −40% |
| Money | Scheme receivables aged | — | 100% | 100% |
| Support | First response, hosted | < 4 h | < 1 h | < 1 h |
| Security | Cross-tenant incidents | **0** | **0** | **0** |
| Security | Critical patch time | < 72 h | < 72 h | < 48 h |
| Compliance | Enabled statutory returns generated in-product | — | 100% | 100% |
| AI | Answers rated correct + cited | — | 85% | 90% |
| AI | Unapproved consequential actions | **0** | **0** | **0** |
| Inclusion | Messages delivered < 15 min | 93% | 95% | 97% |
| Inclusion | Roles with weekly-active user where enabled | 60% | 80% | 85% |
| Research | External claims evidence-graded | 100% | 100% | 100% |

**The rule:** if "Lost attendance records" or "Cross-tenant incidents" is non-zero, **every other number is irrelevant** and no new module ships.

---

## 7. Risks, ranked by probability × damage

| # | Risk | P | Damage | Mitigation |
|---|---|---|---|---|
| **R1** | **Scope outruns trust** — breadth ships before the promises are green | **High** | Fatal | Gate rule; walk-away list as policy; founder veto |
| **R2** | **Adoption never compounds** — great product, no distribution | **High** | Fatal | Four machines; wedge focus on one state; partner network before Gate 3 |
| **R3** | **Open-source sustainability** — no revenue, contributors leave | Medium | Severe | Hosted tier + partners + grants; AGPL protects against closed forks; never fund from hope |
| **R4** | **A breach** — the category's history is brutal | Medium | Severe | Trust Spine, JIT access, red team, bug bounty, published pen-test, cyber insurance |
| **R5** | **Regulatory drift** — DPDP rules, NAAC reform, board changes | High | Moderate | Dated, versioned packs with public change logs; legal review per release; **never label future provisions as in force** |
| **R6** | **Incumbent price cut / bundling** | Medium | Moderate | Compete on what closed vendors cannot copy: exit freedom, offline, standards, Trust Center, W1, W6 |
| **R7** | **State-specific scheme rules change** (the W1 moat is also a maintenance burden) | High | Moderate | Pack architecture: rules are versioned data, not code; one owner per state; publish change history |
| **R8** | **Partner quality variance** | Medium | Moderate | Certification, ratings, foundation escalation desk, direct support on hosted |
| **R9** | **Trademark conflict appears late** | Medium | Moderate | Gate the name before any spend (see `01-BLUEPRINT.md` §2) |
| **R10** | **AI error or bias event** | Medium | Severe | Citations, human approval, no autonomous high-stakes decisions, bias monitoring, kill switch, model cards |
| **R11** | **Key-person dependency** (one founder knows the domain) | High | Severe | Write the domain down (this document is a start); hire the part-time bursar/IQAC experts now |
| **R12** | **Unit economics break at scale** (WhatsApp/AI absorbed by mistake) | Medium | Severe | Pass-through pricing from day one; cost dashboard per institution |

---

## 8. Open questions — I need your answers to sharpen this further

These are the decisions only you can make. Each one changes the plan materially.

1. **Name:** do you want to keep pursuing "Acadyne" through formal clearance (with `acadyne.com` occupied by a Mexican software firm), or run the shortlist fresh? I have screened 40+ candidates and can present a final 5 with full checks.
2. **Wedge:** is your real beachhead **Indian private K-12 schools**, **affiliated colleges** (where the scheme-money pain is largest), or **groups that own both**? The roadmap's Gate 3 is timed very differently for each.
3. **State:** should the first compliance + scheme pack be **Andhra Pradesh** (your location, Jnanabhumi RTF/MTF, APHERMC caps), **Telangana**, or a CBSE/national-first approach?
4. **Open source:** are you committed to **AGPL + foundation governance**, or would you consider an open-core licence (e.g. functional source licence) to protect commercial upside? This changes the moat, the partner model and the "Continuity Passport" promise.
5. **Self-funding vs raise:** the team arithmetic in §3 shows Gate 2–3 needs ~15 people. Are you raising, bootstrapping on services revenue, or narrowing to one state and one segment?
6. **Do you have a lighthouse institution already?** A single committed school or college changes Gate 1 from a plan into a sprint.
7. **Build or assemble:** for payroll, library (Koha), LMS (LTI), and payments — do you want native modules or certified integrations? (My recommendation: integrate payroll and library in year 1; native only where it is the differentiator — W1, attendance, cover, safeguarding.)

---

## 9. The next 30 days, concretely

If you do nothing else, do these ten things in order.

1. **Answer the seven questions in §8.** Nothing else is worth starting before that.
2. **Run the name gate** (`01-BLUEPRINT.md` §2.3): IP India class 9/41/42 search + native-speaker panel. Decide in 14 days.
3. **Mystery-shop the top 5 white-space claims** (offline, safeguarding, scheme fees, standards certification, warden module) with 5 vendors each. Record answers with dates. This converts your research from inference to evidence.
4. **Sit in three bursars' offices** for a day each — one private school with RTE students, one affiliated college with scheme receivables, one group. Watch what they do with the money. You will learn more than a month of reading.
5. **Write the nine-aggregate offline sync contract on paper**, including the conflict policy table. Not code — paper.
6. **Commission the two missing research appendices** (B2 scheme money flows, B3 legal-entity governance) — 1 week each, by someone who has filed a real claim and served as a real secretary.
7. **Build the cost model** (§4) for one institution at three sizes. Find the number that would make "free forever" a lie.
8. **Recruit the three part-time domain experts** (bursar, exam controller, IQAC/secretary). Not advisors — people who will review screens.
9. **Publish the Continuity Passport commitment** on day one, before any code. It costs nothing and it is the single most differentiating promise you can make.
10. **Set the Gate-0 red-team test now** — write the test that must fail before you are allowed to build a feature.

---

## 10. What success looks like, honestly

v2 projects 8.8/10 at year 3 (matching PowerSchool) and 9.7/10 at year 5. Those are **design targets on a rubric you wrote**, not forecasts. Here is a more honest framing:

| Horizon | Realistic outcome if the gates are honoured | What it requires |
|---|---|---|
| **Year 1** | 20–40 institutions in one state, one full term with zero lost records, a 4.6-star parent app, and three referenceable switchers | Gate 0 + Gate 1, nothing more |
| **Year 2** | 150–300 institutions; the scheme ledger is being *asked for* by bursars who heard about it; first partner network | Gate 2 + Gate 3 |
| **Year 3** | 800–1,500 institutions; first colleges; one UK or international beachhead; certifications held | Gate 4 begins |
| **Year 5** | A recognised third force in the category — not by out-featuring PowerSchool, but by being the only platform that is open, offline-capable, scheme-literate, governance-aware and provably safe | Gates honoured, no exceptions |

**The one sentence to remember from this entire blueprint:**

> You will not beat 40 platforms by having more features than them. You will beat them by being the only one that an IT manager trusts, a teacher can use offline, a bursar can reconcile scheme money in, and a board can govern with — and by letting every one of them leave whenever they want.
