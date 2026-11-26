# The People Who Run Institutions
### What each operator actually wants, what breaks their day, and the exact feature that fixes it

**Why this document exists.** v2 §5 already profiles 26 roles, and that structure is the best part of v2. This document does something different and more operationally useful: it takes the **14 roles that decide whether the platform survives**, and for each gives the *goal*, the *rhythm*, the *failure moment*, the *three budgets they are spending*, what the market does today, the **specific features** that win them, and the **single delight moment** to design for.

Read it as a design brief. Every row in every table should become a screen, a test, or a metric.

**The rule that applies to all 14:** no role is "a user". Each is a person with a boss, a fear and a deadline. Design for the fear and the deadline.

---

## 1. The Owner / Trustee / Chairman / Management Committee

| | |
|---|---|
| **Goal** | The institution survives, grows and is not a legal liability. Fee realisation up, staff attrition down, no scandal, no affiliation lost, no penalty notice. |
| **Rhythm** | Monthly management meeting; quarterly board; annual budget and admission cycle; occasional crisis. |
| **Three budgets** | Money (primary), Trust (they carry personal liability for trust compliance), Staff time (least). |
| **Failure moment** | "We have ₹1.4 crore of government scheme money outstanding, payroll is due, and I found out today." Or: "The inspector is here and our disclosure page is two years old." |
| **What the market does** | Sells them a finance dashboard and a per-student invoice. Nothing about schemes, governance, risk or continuity. 54 of 324 weaknesses land on this role. |

**What wins them — the exact features**

| Need | Feature | What they see |
|---|---|---|
| "Am I solvent?" | **Owner Pulse** + 13-week cash forecast, with **scheme receivables aged separately** (W1) | One number: days of cash, and what is stuck where |
| "Is anyone stealing from me?" | **Concession & waiver ledger + leakage alerts** (receipt cancelled after printing, cash not banked in 24h, concession above policy) | Exception list, not a report |
| "Is my trust compliant?" | **Board & Trust Governance Secretary** (W6): entity registers, filings calendar, resolutions | Zero missed statutory filings |
| "What would happen if we raised fees 7%?" | **Fee-revision scenario** against historical attrition | A number, with the assumption shown |
| "Is my vendor going to disappear?" | **Continuity Passport** (W9) + open-source licence | A document they can show the board |
| "Are we being sued or fined?" | Risk register + **DPDP evidence pack** + Trust Center | A readiness score, not a binder |

**Delight moment.** They open the app on a Sunday, see *"3 things need your decision"* — a waiver above policy, a scheme claim window closing in 5 days, a fire NOC renewal in 21 days — approve two, and close it in four minutes.

**Metric.** Owner weekly active ≥ 70%; time-to-answer "are we compliant?" < 60 seconds.

---

## 2. Group CEO / Trust CEO / University System Head / Franchise Director

| | |
|---|---|
| **Goal** | Consistent quality across campuses without micromanaging them; consolidated money; shared staff; and evidence that the brand is being honoured. |
| **Rhythm** | Weekly campus reviews; monthly consolidation; quarterly board pack; annual campus onboarding. |
| **Failure moment** | "Campus 4 has been quietly running a different grading scheme and a different fee discount policy for a year, and I found out from a parent." |
| **What the market does** | UK-only MAT tools (Arbor policy push-down, Bromcom MAT Vision, SIMS Group Hub). None crosses K-12 and higher education; none handles franchise royalties + Indian compliance. |

**What wins them**

- **Group Control Tower**: template inheritance (grading, fees, forms, workflows, policies defined once, inherited by campuses, overrides recorded) + a **drift report** that names every deviation.
- **Consolidated finance** with inter-campus transfers and **scheme receivables by campus**.
- **Cross-campus staff pool** and shared timetable constraints.
- **Central admissions with campus allocation** and seat-fill forecast per campus.
- **Campus clone** — onboard a new campus from a template in days, not a project.
- **Group-wide benchmarking** on governed metrics (opt-in), not vanity dashboards.
- **Franchise royalty calculation** where applicable.

**Delight moment.** Monday morning: a single screen comparing 12 campuses on 6 metrics, with the two red ones already annotated by cause and owner.

**Metric.** Campus onboarding time < 5 days; drift closed within 30 days of detection.

---

## 3. Principal / Head of School / Dean

| | |
|---|---|
| **Goal** | The school runs today without fires; teachers are teaching, not administrating; results and inspection are safe; parents are not angry. |
| **Rhythm** | 7 a.m. cover crisis; 8:40 assembly; throughout the day — absences, incidents, parent calls; weekly academic review; term-end results. |
| **Failure moment** | 7:05 a.m.: two teachers absent, no cover arranged, and a parent is in reception about a bus that never came. |
| **What the market does** | Dashboards per domain (Arbor instant summaries, PowerSchool dashboards). Nobody fuses transport + finance + safeguarding + HR + compliance into a decision list. 27 weaknesses land here. |

**What wins them**

| Need | Feature |
|---|---|
| "What must I decide in the next hour?" | **Morning Brief** (7 a.m., act-on-able lines, one-tap actions) |
| "Who is covering Period 2?" | **Cover Autopilot** (W3) — proposed, fair, approved in one tap |
| "Is any child unsafe right now?" | Absence exceptions + safeguarding **counts only** (with permission-gated detail) |
| "How is Class 8 doing?" | Governed metric layer + **one-tap "show me the records behind this number"** |
| "Are we inspection-ready?" | **Inspection & Accreditation Studio** — live evidence per criterion |
| "What do I say to this parent?" | Case Desk with full history + drafted reply, in their language |
| "Is my staff burning out?" | **Workload & Fairness Intelligence** — periods, cover taken, marking load, after-hours messages |

**Delight moment.** They approve the entire day's cover and see three flagged students in **under 90 seconds**, before their first coffee.

**Metric.** Morning Brief opened ≥ 80% of working days; decisions taken from it ≥ 3/week.

---

## 4. The Bursar / Accountant / Finance Officer

| | |
|---|---|
| **Goal** | Money reconciles to the rupee; collections are on time; the auditor signs without a qualification; **government scheme money actually arrives**. |
| **Rhythm** | Daily receipts and cash; weekly dues review; monthly close and GST; quarterly scheme claim cycle; annual audit. |
| **Failure moment** | Month-end: gateway settlement doesn't match the ledger by ₹47,000, and nobody knows which 30 receipts are wrong. Or: the scheme claim window closed and 40 students' documents were missing. |
| **What the market does** | Fee modules with payments (0.91 coverage) but weak reconciliation (only Skolaro partial), almost no scheme modelling, and no reconciliation automation. |

**What wins them**

- **Automatic gateway settlement reconciliation** — match by UTR/reference, auto-flag mismatches, exception-first UI.
- **Scheme & Reimbursement Ledger (W1)** — claims, ageing, portal reconciliation, document expiry, deadline alerts.
- **Family wallet** across siblings with a single receipt.
- **Concession/waiver approval ledger** with policy thresholds and leakage alerts.
- **Double-entry ledger, cost centres, budgets, POs, bank reconciliation, GST invoices, Tally/Xero/QuickBooks sync**.
- **Dues intelligence** — graded reminders, payment plans, hardship routing (dignity-preserving tone controls).
- **13-week cash forecast** that includes scheme receivables and payroll.

**Delight moment.** Month-end close in an afternoon instead of four days, and the scheme ageing report that shows exactly which claims to chase before the window closes.

**Metric.** Reconciliation exceptions resolved within 48h: ≥ 95%. Unreconciled balance at month-end: ₹0. **Scheme claims filed before deadline: 100%.**

---

## 5. The IT Manager / Data Manager / Data Protection Officer

**The most-hurt role in the entire market: 97 of 324 documented weaknesses (29.9%).**

| | |
|---|---|
| **Goal** | Nothing breaks; integrations work; the audit passes; no breach; and nobody blames them when the vendor's upgrade goes wrong. |
| **Rhythm** | Daily integration checks and user support; weekly data cleaning; termly migrations/rollovers; annual audit and security review; constant vendor tickets. |
| **Failure moment** | "The board wants a report by 4 p.m., the API token expired in March, and the vendor's support has not replied in 6 days." |
| **What the market does** | Sells them a support portal (and, in PowerSchool's case, that portal was the breach vector). Migration is a paid project. Reporting needs SQL. No product surfaces their work. |

**What wins them — this role needs its own product surface**

- **Admin Console** (v3 addition): integration health per connector (last sync, failures, drift), API token inventory with scopes and last use, failed-job and dead-letter queue with replay, data-quality score with drill-down, SCIM provisioning status, storage/quota, scheduled exports, audit search, feature flags.
- **Data Quality Engine (W11)** — 150+ rules, owner per issue, one-click safe fixes, blocks statutory submissions until clean.
- **Switch importers + 150-rule pre-migration report + Shadow Switch** — migrations become a checklist, not a heroics project.
- **Trust Center** — every access, export, token, support session, subprocessor, backup-restore test. Turns "trust me" into "see for yourself".
- **Just-in-time support access** — they approve, time-box and watch every vendor session. This single feature answers the PowerSchool breach.
- **Durable webhooks with replay + reconciliation endpoints** — integrations that fail loudly and recover.
- **Versioned API with a supported-version matrix and public changelog.**

**Delight moment.** A failed integration shows up in the Admin Console *before* a user reports it, with a one-click replay — and the fix takes 20 seconds.

**Metric.** Integration failures detected before user report ≥ 90%. Time-to-resolve integration incident < 30 min. **Zero** unsigned/unknown API tokens.

---

## 6. The Teacher / Faculty Member

| | |
|---|---|
| **Goal** | Teach well; finish admin fast; be treated fairly; go home. |
| **Rhythm** | Every period: register, teach, note behaviour. Weekly: marks, comments, planning. Termly: report cards, parent meetings. |
| **Failure moment** | 8:41 a.m., the app is loading, the class is waiting, and the register will not save because the network dropped. Or: report-card comments for 84 students on the last night of term. |
| **What the market does** | Well served on paper (38/40 serve teachers well) but badly in practice: 36 weaknesses land here, mostly complexity and speed. |

**What wins them**

- **Offline register, exception tapping, < 3 seconds** — the single most important interaction in the product.
- **Today screen**: next class with a "Take register" button, unmarked submissions, cover assigned, messages, flagged students.
- **Cover with lesson handoff** (W3) — when covering, they get the plan and the class list, not just a name.
- **Marking that drafts, teacher decides**: rubric-guided AI suggestions on typed and photographed answers; evidence-grounded comment drafting.
- **Quiet hours enforced by default** — after-hours messages are held unless the sender marks them urgent (and that is visible).
- **Workload transparency** — they can see their own periods, cover and marking load, and the fairness score. Being *shown* the fairness is itself the feature.
- **Lesson, quiz and worksheet drafts grounded in the actual syllabus**, teacher-approved.

**Delight moment.** They take the register in three taps with no signal, finish report-card comments in 40 minutes instead of four hours, and see that they have taken 4 more covers than average — and the system owes them one.

**Metric.** Register in < 3s/class. Teacher WAU ≥ 85%. Time to complete report-card comments −60%.

---

## 7. The Parent / Guardian

| | |
|---|---|
| **Goal** | My child is safe, progressing, and I am not surprised. Pay what I owe without friction. Talk to the school without an argument. |
| **Rhythm** | Daily: bus, attendance, homework. Weekly: messages, fees. Termly: reports, PTM. |
| **Failure moment** | "I found out at 4 p.m. that my daughter was absent from school at 11 a.m." Or: two children, two logins, two payments, two fee receipts. |
| **What the market does** | Serves them on paper (35/40) but the *apps* are the worst-rated part of the entire market: Arbor parent app **1.9/5**, PowerSchool Mobile **2.5/5**. 27 weaknesses land here. |

**What wins them**

- **One app, one login, every child, every campus**, with a per-child Today timeline: bus ETA → attendance → homework → payment due → consent pending → messages.
- **Absence alert within minutes**, in their language, via push → WhatsApp → SMS → IVR with proof of delivery.
- **Family wallet**: one payment covers all children; UPI AutoPay for instalments.
- **"Ask the school"** — policy questions answered from the institution's own handbook, in their language, by voice.
- **Parent Trust Ledger (W2)** — see exactly what the school holds about their child and exercise rights.
- **Consent and permission slips in one tap**; PTM booking without clashes.
- **Emergency broadcast with "I'm safe" acknowledgement** — the feature that matters most on the worst day.
- **Offline-capable** so it works on a weak connection and a cheap phone.

**Delight moment.** A notification at 7:42 a.m.: *"Bus 7 is 6 minutes away."* Then one tap pays ₹24,500 for two children and the receipt arrives in the same thread.

**Metric.** App rating ≥ **4.6** both stores. Parent WAU ≥ 60%. Notifications delivered < 15 min ≥ 95%.

---

## 8. The Counsellor / SENCO / Special Educator / Designated Safeguarding Lead

**Served poorly by 22 of 40 platforms — and legally the most exposed role in the building.**

| | |
|---|---|
| **Goal** | No child comes to harm; statutory duties are met and evidenced; the child trusts them enough to talk. |
| **Rhythm** | Daily: drop-ins and referrals. Weekly: support-plan reviews, observations. Termly: reports, external agency referrals. Always: on-call. |
| **Failure moment** | "A disclosure was made to me in September. I cannot prove what I did, when, or who I told — because it is in a notebook and two WhatsApp messages." |
| **What the market does** | Safeguarding coverage 0.19 — **one** platform of 40 documents full case management. SEN/IEP 0.30. Most offer a notes field. |

**What wins them**

- **Sealed safeguarding case management**: chronology, referrals, statutory escalation guidance, **break-glass access requiring a stated purpose**, and an audit trail of every read.
- **Support plans (IEP / 504 / Indian disability categories)** whose accommodations **flow automatically into exams and timetables** — extra time, scribe, separate room, modified paper. This is the feature that makes inclusion real instead of written.
- **Safe Voice**: anonymous or named concern channel routed only to trained staff, with triage and case creation.
- **Wellbeing check-ins** (opt-in, consented) with trend alerts to the counsellor — aggregate for leaders, individual only for the counsellor.
- **Counselling notes with need-to-know permissions** — not visible to the principal by default.
- **Chronology summarisation** for reviews and external agencies, with strict retrieval limits.
- **Mobile-first, works offline** for a corridor conversation.

**Delight moment.** They record a disclosure in 40 seconds on a phone, the correct escalation path appears, and the record is sealed — and later, a support plan's exam accommodations appear on the exam cell's seating plan without anyone re-typing them.

**Metric.** 100% of cases with sealed chronology and referral recorded. Zero unauthorised access to sealed records (red-team tested). 100% of exam accommodations applied automatically.

---

## 9. The Front Office / School Administrator / Registrar

| | |
|---|---|
| **Goal** | Get through the queue. Nothing lost, nothing wrong, no parent kept waiting. |
| **Rhythm** | Constant. Admissions enquiries, TC requests, certificates, phone calls, fee queries, visitor handling, record updates. |
| **Failure moment** | "I have 300 certificates to print, the template is in Word on one laptop, and the data is in three spreadsheets." |
| **What the market does** | Serves them reasonably (32/40) but 26 weaknesses land here — mostly bulk work, documents and reporting. |

**What wins them**

- **Office Desk (W5)**: saved views on every list, inline edit, bulk actions with mandatory preview-diff and a downloadable failure report, undo.
- **Document desk**: templates, one-click generation of 300 certificates into a ZIP, **QR-verified** output, e-signature, retention policy.
- **Workflow engine**: TC request → approvals → signed certificate, without walking the corridor.
- **Save-and-return forms** for parents, so the office stops re-keying paper.
- **Universal search / command bar** — find any person, page or action in two keystrokes.
- **One inbox** for all channels, with number privacy.
- **Micro-learning (W10)** — a 40-second video of the exact task, in their language, shareable on WhatsApp.

**Delight moment.** A parent requests a TC in the app at 9 a.m.; by 9:20 the office has approved it, the QR-signed PDF is in the parent's app, and the student's record is closed correctly — without leaving the desk.

**Metric.** Bulk job of 300 records < 2 min with failure report. TC issuance cycle < 1 day. Zero re-keying from paper.

---

## 10. The Hostel Warden / Residence Life

**Served poorly by 23 of 40 platforms. Coverage 0.28.**

| | |
|---|---|
| **Goal** | Every boarder is accounted for, every night; parents trust the hostel; incidents are documented. |
| **Rhythm** | Morning: departure. Evening: **roll call**. Night: out-passes, medical issues, discipline. Weekend: visits, leave. |
| **Failure moment** | 9:15 p.m., roll call on paper, one student unaccounted for, and no way to know whether they left with a guardian or walked out. |
| **What the market does** | A hostel "module" that is usually a room list and a mess bill. |

**What wins them**

- **Offline night roll call** — works with no signal, syncs later, with a per-block completion state the principal can see.
- **Digital out-pass with parent approval and gate verification** — who authorised it, when, to whom, returned when.
- **Boarding-house incidents, medical visits, medication schedule** tied to the health record.
- **Visitor management** with pre-registration and QR passes.
- **Mess and canteen** on the family wallet, with allergy and spending limits.
- **Parent visibility** — "your child has returned to the hostel" without the warden making 40 phone calls.

**Delight moment.** Roll call across 180 boarders in 90 seconds offline; the one missing student's last known location (gate scan, 8:52 p.m.) is on screen before the warden has finished the block.

**Metric.** Roll call completion 100% (including offline). Unaccounted-student detection < 5 min. Zero paper registers.

---

## 11. The Transport Manager, Driver and Bus Attendant

**Served poorly by 24 of 40 platforms. Coverage 0.33.**

| | |
|---|---|
| **Goal** | Every child boards, alights at the right stop, to the right guardian, on time; vehicles legal; no incident. |
| **Rhythm** | Twice a day, every day, across 20–60 stops. |
| **Failure moment** | "A parent says their child never got off the bus. Nobody knows which stop, and the attendant's register is a notepad." |
| **What the market does** | GPS tracking sold as hardware (vendor lock-in), often without boarding confirmation tied to the child's record. |

**What wins them**

- **Phone-as-GPS** — no hardware purchase, no vendor lock-in.
- **Boarding and alighting scans** per child, offline-capable, timestamped with stop and vehicle.
- **Live ETA to the parent** ("Bus 7 is 6 minutes away").
- **Route optimiser** and route-based fee rules.
- **Fleet compliance**: fitness certificate, insurance, permit, driver licence and police verification, with expiry alerts tied to the **compliance calendar**.
- **Guardian-authorised drop-off** with OTP for early-years.
- **Incident reporting** from the bus, with a photo and a location.

**Delight moment.** The attendant scans 42 children onto the bus in under two minutes offline; when one child's stop is reached, the guardian's name and photo appear on the device before the door opens.

**Metric.** Boarding scan completion ≥ 98%. ETA accuracy ± 3 min. Zero expired-document days.

---

## 12. The Librarian

**Served poorly by 24 of 40 platforms — the worst-served role in the market. Coverage 0.35.**

| | |
|---|---|
| **Goal** | Every book findable, every loan returned, the library visible to the academic programme. |
| **Rhythm** | Daily issue/return; weekly reservations; termly stock verification. |
| **Failure moment** | "A teacher wants 30 copies of a title for a unit starting Monday, and I have no way to know what we own or who has it." |
| **What the market does** | Nothing native in most ERPs; standalone library systems (Koha) that do not know who the students are. |

**What wins them**

- **Circulation by phone** — scan barcode/QR/RFID, issue and return in seconds.
- **MARC import/export and a Koha connector** — keep the catalogue, join the record.
- **OPAC** with reservations and availability.
- **Curriculum linkage** — the lesson plan for next week surfaces the resources the library holds, so the librarian becomes part of teaching.
- **Reading records** feeding co-curricular evidence and the Holistic Progress Card.
- **Overdue automation** that respects quiet hours and uses the channel waterfall.

**Delight moment.** A teacher opens next week's unit and sees *"12 of 30 required titles available here; 18 held by Class 9; reserve?"* — and the librarian is the person who made that possible.

**Metric.** ≥ 90% of circulation inside the product (not a parallel register). Reservation fulfilment time < 1 day.

---

## 13. The Exam Controller / Registrar (Higher Education)

| | |
|---|---|
| **Goal** | Results are correct, fair, on time and defensible; no leak; no re-evaluation scandal. |
| **Rhythm** | Term-cycle: registration → exam timetable → seating → invigilation → marking → moderation → publication → revaluation. |
| **Failure moment** | Results day, 9 a.m., the portal falls over, and 4,000 students are refreshing; or one mark is wrong and the whole cohort's trust is gone. |
| **What the market does** | Exams coverage 0.68 but paper security, barcoding, blind marking and load-tested publication are rare (v2 lists them as white space). |

**What wins them**

- **Exam Integrity Chain (W7)**: encrypted timed paper release, barcoded scripts, dummy numbering, blind examiner allocation, on-screen marking with double-marking, provenance from question to result.
- **Deadline Engine (W4)**: pre-rendered results, staged ramp, live health panel, one-click rollback.
- **Seating plans, hall tickets and invigilation duties** generated without clashes.
- **Moderation, grace and condonation rules engine**, versioned and auditable.
- **Revaluation/recounting workflow with fees** and a transparent audit trail.
- **Board/university registration adapters** so no one retypes into a portal.

**Delight moment.** They press "publish" at 09:00 with a preview already verified, watch 4,100 requests/minute at p95 240 ms with zero errors, and open a post-event report the next morning.

**Metric.** Zero failed publication windows. 100% of results reconstructable. Revaluation turnaround < 7 days.

---

## 14. The Government Officer / Inspector / Regulator

**Served poorly by 18 of 40 platforms.**

| | |
|---|---|
| **Goal** | Verify compliance quickly and fairly; compare institutions; act on risk without a field visit. |
| **Rhythm** | Inspection cycles; statutory return windows; escalation-driven. |
| **Failure moment** | "I have 40 schools to inspect this month and each one hands me a different spreadsheet." |
| **What the market does** | Almost nothing on the compliance side; statutory reporting coverage 0.55, and India-specific end-to-end is rare. |

**What wins them (and wins you the institution's gratitude)**

- **Scoped, time-limited, read-only assessor access** to exactly the evidence required — logged and revocable.
- **Submission-ready packs** generated from live data with lineage (UDISE+, AISHE, NAAC/NBA/NIRF).
- **Data quality score** per institution, so the officer knows what to trust.
- **Compliance evidence** that is already assembled because it is a by-product of daily work.

**Delight moment.** An inspector logs in with a 48-hour scoped token, finds every required document already there with a source link, and finishes in 20 minutes instead of a day.

**Metric.** Inspection evidence assembled in < 1 hour. Zero post-inspection discrepancies.

---

## 15. Cross-role: the three things every one of them said

Across all 14, the same three requests appear. They are not features; they are the contract.

1. **"Don't make me enter it twice."** One record, one login, every module. (Fragmentation: 28 weaknesses, 26 platforms.)
2. **"Don't make me learn it."** Familiar words, three taps, no dead ends, undo. (Complexity: 38 weaknesses, 30 platforms.)
3. **"Don't hold my data hostage."** Export it, prove it is safe, and be here next year. (Lock-in + product uncertainty + security: 42 weaknesses, 38 platforms.)

**If the platform delivers only those three, it already beats most of the market. Everything else in this document is how it becomes unbeatable.**
