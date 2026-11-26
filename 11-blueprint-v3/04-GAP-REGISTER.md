# Gap Register
### Every gap that matters, classified, and the exact move that closes it

There are **three different kinds of gap** in this project, and confusing them is the most common way a blueprint goes wrong. This document separates them:

- **Part A — Market gaps**: things institutions need and the 40 platforms do not do. These are your opportunity.
- **Part B — Research gaps**: things your own repository does not yet cover. These are blind spots in the evidence base.
- **Part C — Blueprint gaps**: things v1 and v2 get wrong, over-scope, or under-specify. These are the corrections.

Each gap has an ID, the evidence, the close, the proof, and — importantly — **the risk if you do not close it**.

---

## Part A — Market gaps (your opportunity)

Ordered by *defensibility × evidence strength*, not by size.

### A1 — Government scheme money is unmanaged everywhere ★ highest priority

| | |
|---|---|
| **Evidence** | Verified independently today: AP reported **₹7,000 crore** in pending RTF/MTF arrears (parents' association demand, Feb 2026 — cite as *reported*); RTE 25% reimbursement arrears **two academic sessions** behind in one state; an earlier audit of the AP RTF scheme recorded enormous disbursement delays and portal verification errors. Not one of the 40 dossiers describes scheme-claim or reimbursement-arrears modelling. |
| **Why it is a gap and not a feature request** | It is the institution's **working capital**. A college with ₹4 crore of sanctioned-but-unreleased reimbursement is running on borrowed money. No ERP models the receivable, the claim state, the deadline, or the ageing. |
| **The close** | **W1 Scheme & Reimbursement Ledger** (`02-FEATURE-CATALOGUE.md` §1). Claims as objects, ageing, portal reconciliation, document expiry, deadline alerts, cash-flow coupling, and the separation of *institutional receivable* from *student payable*. |
| **Proof** | 100% of scheme receivables aged; zero false student defaults; zero missed claim-lock deadlines. |
| **Risk if unclosed** | You become "another ERP with the same modules". The one argument an Indian bursar will actually switch for is left on the table. |
| **Why incumbents cannot copy fast** | It requires per-state, per-scheme, *dated* rule packs and a claims-state machine — plus a bursar's trust. It is unglamorous, state-specific and legally fiddly. Exactly the kind of work closed vendors avoid. |

### A2 — Offline is a promise nobody keeps

| | |
|---|---|
| **Evidence** | Offline coverage **0.09**: 0 full, 7 partial of 40. Aeries offers only an emergency cache. UNESCO: only 50% of primary schools worldwide had internet for teaching in 2025. |
| **The close** | **Zero-Loss Guarantee** — 9 named offline-eligible aggregates, idempotent sync, documented conflict policy, audit of every resolution, and a **5-day airplane-mode test suite** as a release gate. |
| **Proof** | Zero lost records in a 5-day, 200-device, forced-conflict test. |
| **Risk if unclosed** | You become a cloud-only ERP competing on price with cloud-only ERPs. The entire low-connectivity segment (most of India, Africa, LatAm) is closed to you. |

### A3 — Safeguarding is legally mandatory and commercially absent

| | |
|---|---|
| **Evidence** | Safeguarding coverage **0.19** — exactly **one** of 40 platforms documents full case management. Counsellor/SENCO/safeguarding is served poorly by **22 of 40**. |
| **The close** | Sealed case management with break-glass + Safe Voice + support plans whose accommodations **flow automatically into exams and timetables**. |
| **Proof** | 100% cases with sealed chronology; zero unauthorised access in a red-team test; 100% of accommodations auto-applied. |
| **Risk if unclosed** | You lose the single most defensible trust conversation a school can have — and you are exposed on the worst day of the institution's life. |

### A4 — The forgotten roles (librarian, transport, warden, IQAC, government)

| | |
|---|---|
| **Evidence** | Served poorly by: librarian **24/40**, transport **24/40**, warden **23/40**, government **18/40**, alumni **14/40**, IQAC **10/40**. Coverage: hostel 0.28, transport 0.33, library 0.35, placements 0.19, research 0.03, visitor 0.21. |
| **The close** | A first-class module per role, on the same record and permission model — plus the **Forgotten Role Rule** (no module ships without a designed first day for its role). |
| **Proof** | ≥ 80% of institutions have a weekly-active user in every enabled role module. |
| **Risk if unclosed** | You win the demo and lose the retention. These roles are your internal champions; ignore them and they quietly keep using paper — which is exactly how incumbents lost them. |

### A5 — Certified interoperability is rare and now a procurement gate

| | |
|---|---|
| **Evidence** | Standards coverage **0.24** — only **2 of 40** document full certified support. Purchasing in the UK and US increasingly requires OneRoster/LTI. |
| **The close** | OneRoster 1.2 + LTI 1.3 **certified** (1EdTech membership + conformance), Ed-Fi adapters, QTI, CASE, Caliper, xAPI/cmi5, SCIM, plus **published conformance tests** so buyers can verify rather than trust. |
| **Proof** | Certificates held; conformance suite public and passing in CI. |
| **Risk if unclosed** | You are excluded from large-district and government procurement regardless of product quality. |

### A6 — The legal/governance layer (L1–L2) is empty

| | |
|---|---|
| **Evidence** | No dossier describes trust/society registers, board resolutions, quorum, statutory entity filings, or mandate-to-execution linkage. Every Indian institution is legally a Society/Trust/Section 8 company; the secretary's register is the legal object. |
| **The close** | **W6 Board & Trust Governance Secretary** (`02-FEATURE-CATALOGUE.md` §1). |
| **Proof** | Board pack generated in one click; zero missed statutory entity filings; resolutions linked to executed actions. |
| **Risk if unclosed** | You stay a departmental tool bought by a principal, not institutional infrastructure bought by a board. Lower price ceiling, higher churn. |

### A7 — Results-hour reliability is promised by nobody

| | |
|---|---|
| **Evidence** | Performance/reliability is the **largest** weakness cluster: 43 issues across 32 platforms. Reviewers cite outages, glitches and degradation "at busy times" — which for a school means results day and fee due dates. Not one platform markets a publication guarantee. |
| **The close** | **W4 Deadline Engine** — pre-render, staged ramp, live health, rollback, post-event report; plus performance budgets in CI. |
| **Proof** | Zero failed publication windows; p95 < 300 ms at 10× peak. |
| **Risk if unclosed** | One crash at results hour costs more trust than ten features earn. |

### A8 — Migration is sold as a project, not a product

| | |
|---|---|
| **Evidence** | Support/implementation: 28 weaknesses/24 platforms. 3–7 month implementations. Bromcom ships only two free SQL copies at exit. SIMS transfers drew CMA scrutiny. |
| **The close** | **Switch engine**: importers + 150-rule data-quality report + Shadow Switch parallel term + exit guarantee + **Continuity Passport (W9)**. |
| **Proof** | < 2 days median school migration; independent restore from the passport in < 4 hours. |
| **Risk if unclosed** | Your best product is invisible because the switching cost is higher than the switching benefit. |

### A9 — AI is either absent or undocumented

| | |
|---|---|
| **Evidence** | Generative AI coverage **0.47**; AI-shallow-or-risky 4/4 platforms flagged. RAND 2025: only **45%** of US principals report AI policies; UNESCO 2026: **1 in 5** universities has a formal AI policy. |
| **The close** | Guardrails from v2 §8 (permission-aware, cited, human-approved, local-model, audited, kill switch) **plus three compounding AI products** (A1 scheme copilot, A2 benchmark intelligence, A3 explainable early warning) and an **AI policy kit** that generates the institution's own policy. |
| **Proof** | Zero unapproved consequential actions; ≥ 90% of sampled answers rated correct and cited; every AI feature has a model card. |
| **Risk if unclosed** | Either you ship unsafe AI (regulatory and reputational) or none at all (uncompetitive by 2027). |

### A10 — Trust is claimed, never proved

| | |
|---|---|
| **Evidence** | Security/privacy: 23 weaknesses/21 platforms. PowerSchool (support portal → SIS tables), Blackbaud, Illuminate (10.1M students, FTC 2025), Frontline 2026, alleged Infinite Campus 2026. Veracross charged extra for 2FA. DPDP security penalty ceiling **₹250 crore**. |
| **The close** | Trust Spine at Release 0 + **Trust Center** + **Parent Trust Ledger (W2)** + JIT support access + published pen-test summary + signed SBOM. |
| **Proof** | Zero cross-tenant incidents; critical patch < 72 h; annual pen-test summary published; red-team "from support credential to another tenant" fails. |
| **Risk if unclosed** | You inherit the category's trust deficit and the owner's fear — the single biggest objection in every sales call. |

### A11 — Nobody serves the whole institution (nursery → PhD → group)

| | |
|---|---|
| **Evidence** | K-12 and HE are split between vendor classes (Ellucian/Workday/Jenzabar vs PowerSchool/Arbor/Alma). Only a few Indian systems straddle, weaker on interoperability. Multi-campus 0.80 but rarely across K-12 *and* HE. |
| **The close** | One canonical model + segment packs; one identity from nursery to alumni; **Group Control Tower**. |
| **Proof** | A tenant running a school and a college with shared services and separate books, with no duplicate person records. |
| **Risk if unclosed** | You compete in the most crowded segment instead of the emptiest one. |

### A12 — The IT/data manager has no product

| | |
|---|---|
| **Evidence** | **97 of 324 weaknesses (29.9%)** land on this role — the most of any. No platform surfaces integration health, token inventory, DLQ, data quality or audit search as a designed product. |
| **The close** | **Admin Console** + **Data Quality Engine (W11)** + integration health + reconciliation endpoints + version matrix. |
| **Proof** | ≥ 90% of integration failures detected before user report; zero unknown tokens. |
| **Risk if unclosed** | The person who can veto your purchase has no reason to champion it. |

---

## Part B — Gaps in your research (blind spots to close before you market)

These do not invalidate the research; they are the places where a sharp competitor or an investor will push back, and where you should pre-empt.

| # | Gap | Why it matters | The close |
|---|---|---|---|
| **B1** | **"Not documented" is treated as "absent".** The dossiers are public-evidence based, so a 0.03 coverage score may mean "no public documentation", not "no product". | A competitor will say "we do have that". Your white-space argument can be attacked. | Adopt the **verification protocol** below. Use "not publicly documented" in every external claim. Validate the top 10 white-space items with a **mystery-shop**: a real RFP or demo request to 5 vendors per item. |
| **B2** | **No scheme/reimbursement/regulatory-money research.** The India appendix covers UDISE+, APAAR, ABC, DigiLocker, DIKSHA, PARAKH, NAAC/NBA/NIRF/AISHE — but not how institutions are *paid*. | The largest unmodelled cash flow in your beachhead market. | Add a 4th supporting research appendix: **"India scheme money flows"** — RTF/MTF, RTE reimbursement, post-matric scholarships, state fee-regulatory caps (APHERMC-type), claim windows and portals, per state. |
| **B3** | **No trust/society/university-governance research.** No coverage of the legal entity layer (Societies Registration Act, Indian Trusts Act, Section 8 companies, UGC Act, state university Acts) or entity-level filings. | The L1/L2 opportunity (A6) rests on a legal substrate you have not yet researched. | Add appendix: **"Institutional legal & governance obligations"** — entity types, registers, filings, meeting/quorum requirements, auditor duties, per state and per structure. |
| **B4** | **No unit economics.** Free tiers are documented (correctly, with production warnings) but the real per-institution cost is not modelled: WhatsApp Business API per message, SMS, IVR, payment MDR, AI tokens, support hours, storage. | A founder could believe hosting is free. "Free forever" then quietly becomes insolvency. | Build a **cost model per institution per month** at 300 / 3,000 / 30,000 learners; mark which lines are pass-through and which are absorbed. Publish internally; never promise "free" for metered channels. |
| **B5** | **No competitive pricing on the *scheme* and *governance* features** (because nobody has them) — so no price anchor. | You cannot benchmark a price for a category you created. | Price W1/W6 on **value recovered**, not per student: e.g. a % of receivables recovered or a flat module fee for group/college tiers. Test with 10 bursars. |
| **B6** | **No "what to refuse" list.** v1 and v2 both expand scope. | This is the #1 execution risk and the documents actively worsen it. | `02-FEATURE-CATALOGUE.md` §4 — the walk-away list, adopted as policy. |
| **B7** | **Adoption is 30% of the score and has no plan.** "20 lighthouse schools" is a target, not a machine. | The rubric's own arithmetic caps a feature-perfect product below SIMS. | `01-BLUEPRINT.md` §8 — the four machines (switch, channel, trust, free). |
| **B8** | **No accessibility-in-practice evidence.** WCAG 2.2 AA and GIGW 3.0 are correctly listed, but no competitor's actual accessibility failures are documented — so there is no wedge story. | Accessibility is a sellable differentiator in government and international schools, and it is unmeasured in the research. | Add an accessibility audit column to the dossiers for the India top 10 and the UK top 3; publish a comparison. |
| **B9** | **No teacher-side workload evidence beyond review text.** Workload fairness (v2 §7.9) is proposed without a benchmark. | You cannot claim "40% better fairness" without a baseline. | Run a 20-school baseline survey during the lighthouse programme: periods/week, cover taken, marking hours, after-hours messages. |
| **B10** | **Word counts and counts are inconsistent across documents** (e.g. "11 pain clusters" in the README vs 15 in the data; 40 dossiers vs 45 candidates). | Small errors invite doubt about big claims. | Use the numbers in `07-SOURCES-AND-METHOD.md`: **40 full dossiers, 45 candidates screened, 15 weakness clusters (14 substantive)**. |

### The verification protocol (adopt this before any external claim)

For any claim of the form "no competitor does X":

1. **Check the vendor's own public documentation** (docs site, API reference, release notes, admin guide) — not just the marketing site and not just third-party reviews.
2. **Check the app stores and the help centre** for the capability's user-facing artefacts.
3. **Ask.** Submit a real demo/RFP question: *"Can your system do X? Show me in a demo."* Record the answer, the date and the name.
4. **State the evidence level** in the claim: *verified* (demo/docs), *indicated* (partial public evidence), or *not publicly documented* (default).
5. **Never** say "cannot" about a competitor. Say "we could not find it documented, and here is what we do instead."

One hour of mystery-shopping is worth a hundred pages of inference — and it is the only thing that survives a competitive sales call.

---

## Part C — Blueprint gaps (corrections to v1 and v2)

| # | Gap in v1/v2 | The correction in v3 |
|---|---|---|
| **C1** | Name "Acadyne" recommended without a class-42 conflict check; `acadyne.com` is an active Mexican software firm. Two of three backup names (Kampusa, Vidyanta) are taken. | Naming becomes a **gated workstream** with criteria, screen results and a decision gate (`01-BLUEPRINT.md` §2). Do not adopt Acadyne as-is. |
| **C2** | Scope: 36 months, 8 segment packs, 4+ country packs, ~120 features, a 9.5-person team. | **Gate 0–5 sequencing**, one wedge, a walk-away list, and a founder rule: no new module ships while any promise metric is red. |
| **C3** | India compliance stops at portals; no scheme money, no legal-entity layer. | **W1 Scheme Ledger** and **W6 Board Governance** added; research appendices B2/B3 commissioned. |
| **C4** | AI = copilot + policy kit (no moat). | Three compounding AI products (A1–A3) plus the guardrails. |
| **C5** | No product surface for the IT/data manager (29.9% of pain). | **Admin Console** as a first-class surface; Data Quality Engine promoted to Gate 2. |
| **C6** | Offline specified as a sync contract, not a falsifiable product promise. | **Zero-Loss Guarantee** with 9 named aggregates and a release-gate test. |
| **C7** | 16 "beyond-ERP" features are mostly leader-facing. | Added a daily-user layer (W2, W3, W5, W10) so retention is not dependent on executive dashboards. |
| **C8** | Security treated as a module; tenancy as a design note. | **Trust Spine as Release 0** with CI negative tests, because retrofitting tenancy is the most expensive refactor in software. |
| **C9** | Free tiers documented without unit economics. | Cost model per institution per month; "free to self-host" ≠ "free for us to run". |
| **C10** | Coverage scores used as hard white space. | Verification protocol; claims graded *verified / indicated / not publicly documented*. |
| **C11** | Adoption (30% of score) left as lighthouse schools. | Four adoption machines, plus the structural free tier (free parent app usable by schools not on the platform). |
| **C12** | Reporting rigidity (20 weaknesses/20 platforms) addressed by "report builder". | The **Two-Audience Rule**: every number must, on one tap, show the records behind it and the definition used. |
| **C13** | No mechanism for "the principal's biggest time sink" (escalations) beyond the Case Desk idea. | Case Desk retained, plus **SLA + theme detection** ("bus 7 late: 14 complaints this month") and DPDP/GDPR rights timers in the same desk. |
| **C14** | Design system specified but no *forgotten-role* design obligation. | Design law 11 (Forgotten Role Rule) and law 12 (Bad-Network Default) added. |

---

## Part D — The one-page gap-to-feature map

Print this. It is the whole strategy on one page.

| Gap | Type | Closed by | Gate | Proof metric |
|---|---|---|---|---|
| A1 Scheme money | Market ★★★ | **W1** Scheme Ledger | 3 | 100% receivables aged; 0 missed windows |
| A2 Offline | Market ★★★ | Zero-Loss Guarantee | 1 | 0 lost records / 5-day test |
| A3 Safeguarding | Market ★★★ | Sealed cases + Safe Voice + support plans | 2 | 100% sealed; 0 unauthorised access |
| A4 Forgotten roles | Market ★★ | Role modules + Forgotten Role Rule | 1–3 | ≥ 80% weekly-active per role module |
| A5 Standards | Market ★★ | OneRoster/LTI certification + Ed-Fi | 3 | Certificates + public conformance tests |
| A6 Governance L1–L2 | Market ★★★ | **W6** Board & Trust Secretary | 5 | Board pack in 1 click; 0 missed filings |
| A7 Results-hour | Market ★★ | **W4** Deadline Engine | 1 | 0 failed windows |
| A8 Migration | Market ★★★ | Switch engine + **W9** Passport | 1 | < 2 days; restore < 4 h |
| A9 AI trust | Market ★★ | Guardrails + A1–A3 + policy kit | 3–5 | 0 unapproved actions; ≥ 90% cited-correct |
| A10 Trust proof | Market ★★★ | Trust Spine + Trust Center + **W2** | 0/2 | 0 cross-tenant; red-team fails |
| A11 Whole institution | Market ★★ | Canonical core + packs + Group Tower | 1–5 | School + college, one person record |
| A12 IT manager | Market ★★★ | Admin Console + **W11** DQ Engine | 2 | ≥ 90% pre-reported failures |
| B1–B10 | Research | Verification protocol; appendices on scheme money & legal entities; unit economics; baselines | — | Every external claim evidence-graded |
| C1–C14 | Blueprint | Corrections in this document and `01-BLUEPRINT.md` | — | Scope gate honoured |

**The three gaps that decide the outcome:** **A1** (the reason an Indian bursar switches), **A2** (the reason a rural teacher stays), **A10** (the reason an owner signs). Everything else is amplification.
