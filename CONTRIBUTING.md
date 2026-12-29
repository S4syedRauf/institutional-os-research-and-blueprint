# Contributing to Institutional OS

Thank you for helping build an open-source operating system for schools,
colleges and universities. Contributions of every size are welcome:
dossier corrections, documentation, tests, accessibility fixes and code.

## Before you start

1. Read the [Code of Conduct](CODE_OF_CONDUCT.md).
2. For platform code, read `HANDOFF.md`, `platform/AGENTS.md` and
   `platform/CONSTRAINTS.md` — tenant isolation and audit rules are strict.
3. Never include real student, staff or institution data in issues,
   pull requests, tests or screenshots. Use synthetic data only.

## How to contribute

1. Open or pick an issue and say what you plan to do.
2. Fork the repository and create a branch from `main`.
3. Make one focused change. Add or update tests for code changes.
4. Run the relevant checks locally (`pnpm test` inside `platform/` for code).
5. Open a pull request describing what changed, why, and how you verified it.

The maintainer reviews pull requests for correctness, tenant isolation,
security, accessibility and consistency with the blueprint. Small,
well-verified changes merge fastest.

## Research contributions

Dossier and ranking corrections must cite a public source URL and the date
checked. Numbers in this repository are recomputed from the structured
extractions — if you change a score, update the underlying data too.

## Licence

By contributing, you agree that your contribution is licensed under the
GNU Affero General Public License v3.0 (see `LICENSE`).
