# Blueprint v3 — Deliverables Index

An analysis of `github.com/S4syedRauf/school-management-platforms-research` (40 dossiers, 40 scored candidates, ≈360,000 words read), and a build plan that goes beyond it.

**Start here → `07-visual-summary.html`** (open it in the viewer; charts and data are embedded, so it works offline).

---

## Read in this order

| # | File | What it is | Read time |
|---|---|---|---|
| **1** | **`00-EXECUTIVE-BRIEF.md`** | What your repo is, the four findings that should drive everything, a verdict on the existing blueprint (7 things to keep, 10 to fix), and the whole strategy in one page | 12 min |
| **2** | **`01-BLUEPRINT.md`** | Strategic thesis (five-layer stack, three budgets), the **name problem**, category + positioning, six promises with mechanisms and proof metrics, operating model, architecture, design laws | 25 min |
| **3** | **`02-FEATURE-CATALOGUE.md`** | **11 new signature features** nobody in the 40 has, the full must-have core by build gate, AI that earns its place, the **walk-away list**, and the "better than the leader" bar per module | 25 min |
| **4** | **`03-OPERATOR-PERSPECTIVES.md`** | 14 operators: goal, rhythm, failure moment, the three budgets, what wins them, the delight moment to design for | 18 min |
| **5** | **`04-GAP-REGISTER.md`** | 12 market gaps + 10 research blind spots + 14 blueprint corrections, each with the close, the proof and the risk if unclosed — plus the one-page gap→feature map | 15 min |
| **6** | **`05-EXECUTION-ROADMAP.md`** | Six gates with exit criteria, team arithmetic, **unit economics**, go-to-market machines, the weekly scoreboard, ranked risks, and **7 open questions for you** | 20 min |
| **7** | **`07-SOURCES-AND-METHOD.md`** | How every number was produced, what I verified independently, what I could **not** verify, and how to reproduce it | 8 min |
| — | `06-feature-priority-matrix.csv` | 48 features scored on Impact × Frequency × Gap ÷ Effort, with role, evidence, proof metric and defensibility | data |
| — | `07-visual-summary.html` | Visual summary with three charts built from your raw data | 10 min |
| — | `make_charts.py`, `build_html.py`, `build_matrix.py` | Reproducible scripts | code |

---

## The four things worth knowing before you read anything else

1. **Breadth is finished; feeling is not.** Core features are 88–97% covered across 40 platforms, yet **58% of all 324 documented weaknesses are about speed, clarity, mobile quality, support and cohesion** — not missing features. More modules cannot win.
2. **The most-hurt person in the market is the IT / data manager** — 97 of 324 weaknesses (29.9%) — and no platform gives them a product. The most *abandoned customers* are librarian and transport manager (24/40 each), hostel warden (23/40) and counsellor/SENCO/safeguarding (22/40).
3. **Two gaps decide the outcome, and neither is in your current blueprint.** (a) **Government scheme money**: reported ₹7,000 crore of RTF/MTF arrears in one state, RTE reimbursement two sessions behind, and not one of the 40 models the claim, ageing, deadline or receivable. (b) **The legal/governance layer above the principal** — the society/trust that owns every Indian institution, which no ERP touches.
4. **The name "Acadyne" is not clean.** `acadyne.com` is a live software company in Acapulco, Mexico, in the same trademark classes you would file. Two of three backup names are also taken. Naming needs to be a gated two-week workstream, not a paragraph.

---

## The one-page strategy

**Category:** the institutional operating system (not a school ERP).
**Wedge:** private unaided schools *and* affiliated colleges in one state with large reimbursement flows (Andhra Pradesh and Telangana both qualify — and you are in AP).
**Six promises, each falsifiable:** switch in days / leave in one click · never loses a record · three taps, no training · compliance as a by-product · provable data safety · nobody left out.
**Six gates:** Trust Spine → replace the register → win the office → win the money → win the college → win the group. No gate starts until the previous gate's metrics are green.
**The rule:** no new module ships while "lost attendance records" or "cross-tenant incidents" is non-zero.

---

## What I need from you

`05-EXECUTION-ROADMAP.md` §8 lists seven decisions only you can make — name, wedge, first state, licence, funding, lighthouse institution, build-vs-integrate. The roadmap changes materially depending on the answers.

---

*Blueprint only. No development has been started. Every recommendation is a proposal for your decision.*


---

## Repository note: files listed above but not yet supplied

The upload for this folder held the eight Markdown documents listed in the reading order (00 to 05 and 07, plus this README). The following items are referenced above but were not part of the upload, so they are **not yet in this repository**: `06-feature-priority-matrix.csv`, `07-visual-summary.html`, `make_charts.py`, `build_html.py`, `build_matrix.py` and the `assets/` chart images (for example `assets/fig3-weakness-clusters.png`). Add them to this folder when available.

Closest existing equivalents in this repository:
- Priority scoring (36 features) and charts from blueprint v2: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/10-deep-blueprint/Acadyne-Complete-Platform-Blueprint-v2.md (section 12) and https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/10-deep-blueprint/assets
- Raw weakness and coverage data the v3 charts were built from: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/10-deep-blueprint/analysis/per-platform-extractions

The v3 documents refer to the source research repository by its original address (github.com/S4syedRauf/school-management-platforms-research). The identical research now also lives in this repository, folders 01 to 10: https://github.com/S4syedRauf/institutional-os-research-and-blueprint

Master index: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/README.md
