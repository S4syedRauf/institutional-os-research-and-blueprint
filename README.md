# Institutional OS

**An open-source operating system for schools, colleges and universities — India-first, offline-first, and built in public.**

[![Licence: AGPL-3.0](https://img.shields.io/badge/Licence-AGPL--3.0-blue.svg)](LICENSE)
[![Platform CI](https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/workflows/platform-ci.yml/badge.svg)](https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/workflows/platform-ci.yml)

Institutional OS is being built from evidence, not guesswork. This repository
contains a structured study of **40 education platforms** (top 20 worldwide,
top 10 India, 10 more evaluated), a backend teardown of the largest
systems of record, compliance and technology research for India and global
standards, three generations of product blueprint, and the platform code
now being built from that research under [`platform/`](platform/README.md).

The goal: one AGPL-licensed platform an institution can self-host for free —
student records, attendance, fees, gradebook, communication and reporting —
designed for real conditions: low bandwidth, many languages, strict data
protection, and audit-grade trust in every record.

## Maintainer

- **Primary maintainer:** Syed Rauf ([@S4syedRauf](https://github.com/S4syedRauf))
- Maintenance work includes reviewing pull requests, triaging issues,
  keeping CI and restore drills green, managing releases, and keeping the
  research, blueprints and platform ledger consistent.

## Project status — honest, in public

- **Research and blueprint:** complete in this repository (v3 is current).
- **Platform code:** early build. Phase P0 is complete; P1 is in progress.
  See [`platform/PROGRESS.md`](platform/PROGRESS.md) and
  [`platform/CHANGELOG.md`](platform/CHANGELOG.md) for the verified ledger.
- **Not production ready.** This repository holds no real student data,
  and no real student data may be loaded into it yet.

## Start here

| You are... | Start with |
|---|---|
| Evaluating the idea | [`11-blueprint-v3/00-EXECUTIVE-BRIEF.md`](11-blueprint-v3/00-EXECUTIVE-BRIEF.md) |
| Building or reviewing code | [`HANDOFF.md`](HANDOFF.md), then [`platform/README.md`](platform/README.md) |
| Comparing platforms | The research index below |
| Contributing | [`CONTRIBUTING.md`](CONTRIBUTING.md) |

## Contributing

Issues, corrections to dossiers, documentation fixes, tests and code are
welcome. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) and the
[`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) first. Security reports:
see [`SECURITY.md`](SECURITY.md) — never post real student data in an issue.

## Licence

Institutional OS is licensed under the
**GNU Affero General Public License v3.0** — see [`LICENSE`](LICENSE).
Anyone may use, modify and self-host it, including commercially; anyone
offering a modified version as a network service must publish their changes.

---

## Research index

Research by Manus AI, November 2026 (evidence checked 24–27 November 2026). The repository contains:

- a ranked **top 20 worldwide** and a separate **top 10 India** list of school, college and university management platforms (SIS, MIS, school ERP, campus ERP);
- a complete dossier for each platform, plus 10 more evaluated candidates;
- a backend teardown of the top 3 system-of-record platforms;
- three generations of blueprint for a new open-source "one platform for all": **v1 OpenCampus One** (04-blueprint), **v2 Acadyne** (10-deep-blueprint, built from a structured analysis of all 40 dossiers) and **v3 The Institutional Operating System** (11-blueprint-v3: executive brief, corrected strategy, 11 new signature features, operator perspectives, gap register, gated execution roadmap, sources and method).

**Start with blueprint v3:** https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/README.md
**Platform build (in progress):** code, CHANGELOG and specs: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/README.md · build log and resume point: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/CHANGELOG.md

**Every file in this repository, with its full link:** https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/FILE-INDEX.md

Every link in every document is a full, visible URL.

## Start Here

| If you want... | Open this document | What it contains |
|---|---|---|
| Everything in one file | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/01-report/School_Management_Platforms_Report.md | The complete master report (about 152,600 words): executive summary, methodology, ranking tables, classification matrix, pricing overview, corrections to the supplied guide, all 40 dossiers, backend teardown, blueprint and appendices |
| Just the rankings and overview tables | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/01-report/Executive-Summary-Rankings-Classification-Pricing.md | Executive summary, scoring rubric, global top 20 and India top 10 tables (vendor, founded, classification, pricing model, official URL, scores), classification matrix (web/cloud/desktop/mobile/on-premise/open source), pricing overview, guide corrections |
| One platform's full dossier | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/02-platform-profiles | One file per platform: vendor, HQ, founding and launch year, platform classification, market presence, official, feature, documentation and pricing URLs, review ratings, complete feature inventory, advanced features, pricing, integrations, security, strengths, weaknesses, milestones, references |
| How the top 3 backends work | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/03-backend-teardown/Top3-Backend-Teardown-PowerSchool-InfiniteCampus-Ellucian.md | REA-assisted, public-evidence teardown of PowerSchool, Infinite Campus and Ellucian (Banner/Colleague/Ethos): data model, APIs, auth, extensibility, events, hosting, security incidents, 12 architecture lessons |
| Blueprint v3 (latest): reading order and index | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/README.md | Deliverables index, the four headline findings, the one-page strategy, and notes on pending companion files |
| v3 executive brief | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/00-EXECUTIVE-BRIEF.md | What the repo is, four findings that drive everything, verdict on v2 (7 keep, 10 fix), strategy on one page |
| v3 blueprint | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/01-BLUEPRINT.md | Strategic thesis, the name problem and naming gate, category and positioning, six promises with proof metrics, operating model, architecture, design laws |
| v3 feature catalogue | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/02-FEATURE-CATALOGUE.md | 11 new signature features, must-have core by build gate, AI that earns its place, walk-away list, better-than-the-leader bar per module |
| v3 operator perspectives | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/03-OPERATOR-PERSPECTIVES.md | 14 operators: goal, rhythm, failure moment, three budgets, what wins them, delight moment |
| v3 gap register | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/04-GAP-REGISTER.md | 12 market gaps, 10 research blind spots, 14 blueprint corrections, gap-to-feature map |
| v3 execution roadmap | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/05-EXECUTION-ROADMAP.md | Six gates with exit criteria, team, unit economics, go-to-market, scoreboard, risks, 7 open decisions |
| v3 sources and method | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/07-SOURCES-AND-METHOD.md | How every number was produced, what was and was not verified, how to reproduce |
| The complete platform blueprint (v2, Acadyne) | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/10-deep-blueprint/Acadyne-Complete-Platform-Blueprint-v2.md | Acadyne: what the repo is about, evidence from all 40 platforms (56-capability coverage, 324 weaknesses in 11 clusters, under-served roles), the 12 root problems and how each is filled, 26 role perspectives (goals, pains, what competitors do, what Acadyne offers), full feature catalogue with tiers, 16 beyond-ERP features, responsible AI, UX design, architecture, Acadyne Switch migration, priority scores, roadmap, business model, battlecards, metrics, risks, references |
| The evidence behind blueprint v2 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/10-deep-blueprint/analysis | Aggregated competitor analysis, coverage matrix CSV, 40 per-platform structured extractions (JSON), and the extraction, aggregation, chart and priority scripts |
| Blueprint v1 (superseded by v2) | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/04-blueprint/OpenCampus-One-Blueprint.md | Strategic thesis, gap matrix (C1–C12), target markets, segment packs, migration engine, module-by-module feature blueprint, 10 signature features, UX principles, architecture, open-source stack and licence, security, zero/low-cost deployment, business model, roadmap, KPIs, projected ranking |
| Standards, laws and India requirements | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/05-supporting-research/A-Standards-Privacy-Accessibility-Security-India-DPI.md | OneRoster, LTI, Ed-Fi, CASE, QTI; FERPA, COPPA, GDPR, UK DfE census, Australia; India DPDP Act 2023 and Rules 2025, UDISE+, APAAR, ABC, DigiLocker, DIKSHA, PARAKH, CBSE, NAAC, NBA, NIRF, AISHE, Samarth; WCAG 2.2, Section 508, EN 301 549, GIGW 3.0; SOC 2, ISO 27001, OWASP ASVS |
| Technology choices and free hosting | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/05-supporting-research/B-Open-Source-Tech-Stack-Free-Tiers-Deployment.md | Recommended open-source stack, licensing cautions, offline sync, search, storage, AI, observability, current free-tier limits (Cloudflare, Supabase, Neon, Vercel, Netlify, Render, Fly, Railway, Oracle, Google, GitHub, Hetzner), self-hosted PaaS, open-source education projects, cost envelopes |
| Market and buyer pain points | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/05-supporting-research/C-Market-Size-Consolidation-Incidents-Pain-Points.md | Market size estimates, India and global education scale, M&A and consolidation, security incidents (PowerSchool, Blackbaud, Illuminate, Frontline), UK MIS market share, AI adoption, buyer needs, pain points, pricing benchmarks |
| The raw scores and data | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/06-rankings-and-data | Scoring inputs and outputs (JSON and Markdown) for all 40 candidates, plus extracted key fields per platform |
| The method and reusable skill | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/07-methodology-and-skill/edtech-platform-research | The edtech-platform-research skill: workflow, dossier template, scoring rubric, blueprint framework, ranking script, link-lint script |

## Worldwide Top 20: Dossier Links

| Rank | Platform | Weighted score | Dossier |
|---:|---|---:|---|
| 1 | PowerSchool SIS (PowerSchool) | 8.8 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/01-PowerSchool-SIS.md |
| 2 | Ellucian (Ellucian) | 8.4 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/02-Ellucian.md |
| 3 | Arbor Education (Arbor Education) | 8.2 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/03-Arbor-Education.md |
| 4 | Alma SIS (Alma Technologies, Inc.) | 8.1 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/04-Alma-SIS.md |
| 5 | FACTS SIS (FACTS Management Company / Nelnet Business Solutions) | 7.9 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/05-FACTS-SIS.md |
| 6 | Workday Student (Workday, Inc.) | 7.7 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/06-Workday-Student.md |
| 7 | Synergy Education Platform (Edupoint) | 7.7 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/07-Synergy-Education-Platform.md |
| 8 | Veracross (Veracross LLC) | 7.6 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/08-Veracross.md |
| 9 | Focus School Software (Focus School Software) | 7.6 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/09-Focus-School-Software.md |
| 10 | Blackbaud K-12 Education Management (Blackbaud, Inc.) | 7.5 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/10-Blackbaud-K-12-Education-Management.md |
| 11 | Bromcom (Bromcom Computers plc) | 7.5 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/11-Bromcom.md |
| 12 | Jenzabar (Jenzabar, Inc.) | 7.5 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/12-Jenzabar.md |
| 13 | Infinite Campus (Infinite Campus, Inc.) | 7.3 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/13-Infinite-Campus.md |
| 14 | Skyward (Skyward, Inc.) | 7.3 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/14-Skyward.md |
| 15 | Compass Education (Compass Education) | 7.3 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/15-Compass-Education.md |
| 16 | Classter (Vertitech S.A., now part of Banyan Software) | 7.3 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/16-Classter.md |
| 17 | openSIS (Open Solutions for Education, Inc. / OS4ED) | 7.2 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/17-openSIS.md |
| 18 | iSAMS (IRIS Software Group) | 7.0 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/18-iSAMS.md |
| 19 | Anthology Student (Ellucian; formerly Anthology Inc./Campus Management) | 7.0 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/19-Anthology-Student.md |
| 20 | SIMS (Education Software Solutions (ESS)) | 6.9 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/01-worldwide-top-20/20-SIMS.md |

## India Top 10: Dossier Links

| Rank | Platform | Weighted score | Dossier |
|---:|---|---:|---|
| 1 | MasterSoft ERP (MasterSoft ERP Solutions Pvt. Ltd.) | 7.9 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/01-MasterSoft-ERP.md |
| 2 | Camu (Octoze Technologies) | 7.8 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/02-Camu.md |
| 3 | Fedena (Foradian Technologies) | 7.6 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/03-Fedena.md |
| 4 | NextOS (Next Education) | 7.6 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/04-NextOS.md |
| 5 | Academia ERP (Serosoft) | 7.4 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/05-Academia-ERP.md |
| 6 | Skolaro (Buzzyears Education Pvt Ltd) | 7.3 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/06-Skolaro.md |
| 7 | Vidyalaya School ERP (Sapphire Software Solutions) | 7.2 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/07-Vidyalaya-School-ERP.md |
| 8 | MyClassboard (MyClassboard Educational Solutions Pvt. Ltd.) | 7.0 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/08-MyClassboard.md |
| 9 | Entab CampusCare (Entab Infotech Pvt. Ltd.) | 7.0 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/09-Entab-CampusCare.md |
| 10 | LEAD School (Leadership Boulevard Pvt. Ltd.) | 6.5 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/02-india-top-10/10-LEAD-School.md |

## Also Evaluated (Below the Cut-Off): Dossier Links

| Position | Platform | Weighted score | Dossier |
|---:|---|---:|---|
| 21 | Aeries SIS (Aeries Software) | 6.5 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/global-21-Aeries-SIS.md |
| 22 | Gradelink SIS (Gradelink Corporation) | 6.4 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/global-22-Gradelink-SIS.md |
| 23 | ManageBac+ (Faria Education Group) | 6.2 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/global-23-ManageBac.md |
| 24 | Oracle PeopleSoft Campus Solutions and Oracle Student Cloud (Oracle) | 5.7 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/global-24-Oracle-PeopleSoft-Campus-Solutions-and-Oracle-Student-Cloud.md |
| 25 | Gibbon (GibbonEdu) | 3.6 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/global-25-Gibbon.md |
| 11 | Teachmint (Teachmint Technologies Pvt. Ltd.) | 6.2 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/india-11-Teachmint.md |
| 12 | Edunext ERP (Edunext Technologies Pvt. Ltd.) | 6.2 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/india-12-Edunext-ERP.md |
| 13 | OpenEduCat (OpenEduCat Inc.) | 6.0 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/india-13-OpenEduCat.md |
| 14 | Toddle (Teacher Tools Pvt. Ltd.) | 5.7 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/india-14-Toddle.md |
| 15 | MyClassCampus (Teachmint Technologies Pvt. Ltd.) | 5.4 | https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/02-platform-profiles/03-also-evaluated/india-15-MyClassCampus.md |

## Folder Structure

```text
institutional-os-research-and-blueprint/
├── README.md                          <- this index
├── 01-report/                         <- master report and the overview tables
├── 02-platform-profiles/
│   ├── 01-worldwide-top-20/           <- 20 ranked global dossiers (01 to 20)
│   ├── 02-india-top-10/               <- 10 ranked Indian dossiers (01 to 10)
│   └── 03-also-evaluated/             <- 10 researched candidates below the cut-off
├── 03-backend-teardown/               <- REA-assisted teardown of the top 3 backends
├── 04-blueprint/                      <- OpenCampus One blueprint v1 (superseded by 10-deep-blueprint)
├── 05-supporting-research/            <- Appendices A (standards and law), B (tech stack), C (market)
├── 06-rankings-and-data/              <- scores, rankings and extracted fields (JSON and Markdown)
├── 07-methodology-and-skill/          <- reusable research skill (workflow, rubric, templates, scripts)
├── 08-scripts/                        <- scripts that build results and assemble the master report
├── 09-source-inputs/                  <- the guide supplied at the start of the research
├── 10-deep-blueprint/                 <- Acadyne blueprint v2, charts and 40-platform evidence analysis
├── 11-blueprint-v3/                   <- Blueprint v3: The Institutional Operating System (latest)
├── FILE-INDEX.md                      <- every file in the repository with its full link
├── platform/                          <- the platform build (code, specs, ADRs, CHANGELOG)
└── .github/workflows/                 <- CI for platform/
```

## Ranking Method in Brief

Each platform is scored 0–10 on five dimensions:

| Dimension | Weight |
|---|---:|
| Feature breadth | 30% |
| Adoption (most used) | 30% |
| Advanced features | 20% |
| UX and mobile | 10% |
| Interoperability | 10% |

Global and Indian lists are ranked separately with the deterministic script in 07-methodology-and-skill. The full rubric is at https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/07-methodology-and-skill/edtech-platform-research/references/scoring-rubric.md

## Accuracy Notes

- Adoption figures are mostly vendor claims and are labelled with dates in each dossier.
- Most enterprise vendors publish no prices. Third-party figures are labelled as estimates.
- Prices, ownership and market share change. Re-check the official URLs in each dossier before purchasing.
- The backend teardown uses only lawful public evidence: documentation, public GitHub repositories, NVD, breach notices and passive REA observation of public pages.

## How to Rebuild the Master Report

```bash
python3 08-scripts/build_results.py        # builds results_global.json / results_india.json from profiles and scores
python3 07-methodology-and-skill/edtech-platform-research/scripts/rank_platforms.py results_global.json --out rank_global_all.md --json rank_global_all.json
python3 08-scripts/assemble_report.py      # assembles the master report
python3 07-methodology-and-skill/edtech-platform-research/scripts/lint_links.py 01-report/School_Management_Platforms_Report.md
```

The scripts were written for the original research workspace layout. Adjust the BASE path at the top of each script to run them from this repository.
