# PROGRESS — institution-os

Last updated: 2026-12-01T16:48:10Z
Updated by: step S0
Baseline commit at programme start: f85699622041095afb98a566ec6f04075fa5b1b3
HEAD at last update: 11384e8dff3163d2a3a54588f223e10f1ee25ff2 (verified main bootstrap; this subsequent S0 ledger-only closure is explicitly recorded below, not unexplained implementation drift)

## Programme contract

The owner's latest instruction is to execute **S0 only**, following the one-step charter in `15-THE-PROMPT.md`, lines 49–501. The uploaded `12-VERIFIED-STATUS-AND-PLAN.md` is the findings reference; `pasted_content_11.txt` is an earlier parallel-lane execution prompt, not permission to run multiple steps in this S0 session. The one-step charter controls execution and Git branch naming. The exact `ios-step` workflow and reference documents are packaged in the user-delivered skill.

This file is the authoritative programme ledger. The previous ledger at `tasks/PROGRESS.md` and the historical CHANGELOG entries are retained unchanged as history; their old next-task instructions do not override this charter. The accepted baseline above subsumes all prior main commits through f856996; no earlier phase is being re-audited.

## Gate status

| Gate | Status | Evidence | Blocking |
|---|---|---|---|
| 0 Trust Spine | Partial | Accepted baseline f856996; baseline CI 46085211473; `pnpm test` in S0: root 270 passed / 26 files, web 77 passed / 12 files | S1 real browser auth; S2 drill isolation/plausibility; S3 supply chain/version consolidation; S4 documentation counts; S5 exit declaration |
| 1 Replace the register | Not started | Owner's charter baseline and S13–S17 catalogue | Gate 0 and the S6–S12 prerequisites; first domain step must be S13 |
| 2 Win the office | Not started | Owner's S6–S12 catalogue; synthetic anchor mechanism is not operational closure | Gate 0; owner authorization before S6 |
| 3 Win the money | Not started | Owner's S18–S22 catalogue | Gate 2 and S16 |
| 4 Win the college | Not started | Owner's S23 catalogue | Gate 3 |
| 5 Win the group | Not started | Owner's S24 catalogue | Gate 4 |

## Next step

S0 — Environment probe and programme bootstrap (owner decision required: yes; Done, awaiting owner authorization to change Next step to S1).

Do not execute S1 in this run. S0 is closed. Ask the owner to authorize changing this field to S1 — Real browser authentication; do not change it or execute S1 without that instruction.

## Step log

| Step | Title | Status | Commit | Acceptance command | Evidence |
|---|---|---|---|---|---|
| S0 | Environment probe and programme bootstrap | Done | `11384e8dff3163d2a3a54588f223e10f1ee25ff2` (PR #1 main commit; source branch `dc2c12a`) | `test -s PROGRESS.md` plus the eight bootstrap assertions pasted in the S0 PR; `pnpm typecheck && pnpm lint && pnpm test`; `pnpm trust:report` and generated-report diff | Pre-change ledger assertion exit 1; baseline root 270 / web 77 passed; probes below; acceptance 8/8; typecheck/lint/test exit 0; trust/diff exit 0; PR #1 merged; main CI 46694773355 success (test + compose-e2e) |

## S0 plan (declared file scope)

1. Repository changes: `platform/PROGRESS.md` (new) and `platform/CHANGELOG.md` (S0 entry and programme pointers) only.
2. Skill: create `ios-step` outside the repository with the exact owner-supplied body; validate it and retain charter references.
3. Migration: none. No product code, dependency, workflow, trust selector, or test-file change.
4. Baseline: run the existing `pnpm test` before creating programme files.
5. Red proof: missing `platform/PROGRESS.md` must fail the ledger-existence assertion.
6. Acceptance: ledger exists, all six gate rows and required sections exist, all six probe results are recorded, and diff scope is exactly the declared documentation files.
7. Verification: typecheck, lint, root/web tests, trust regeneration plus identical generated-report diff; local `pnpm verify` before push.
8. Git: `step/S0-programme-bootstrap`, evidence-footer commits, filled PR, green CI before merge through the PR; never commit directly to main.
9. Ledger: record the implementation SHA and CI, then close S0 only when the ledger exists on main with green CI.
10. Stop after S0 and ask for authorization to select S1.

## Environment probe — S0

Observed in the Manus Linux sandbox on 2026-12-01T16:30:59Z. No credentials or token values are recorded.

| Probe | Command | Observed output | Result |
|---|---|---|---|
| Node | `node --version` | `v22.23.4` | Available |
| pnpm | `pnpm --version` | `11.25.0` | Available |
| Docker | `command -v docker` | `Docker: unavailable (no executable)` | Unavailable; no compose execution claimed locally |
| Git / GitHub auth | `git --version`; `gh api user --jq '.login'`; repository permissions endpoint | `git version 2.43.0`; `S4syedRauf`; pull/push/admin permissions true; remote fetch succeeded | Available; credentials not printed |
| Network | `curl -I --connect-timeout 10 --max-time 20 https://github.com` | `HTTP/2 200` | Reachable |
| Postgres | `pg_isready -h localhost -p 5432`; SQL `show server_version` | `localhost:5432 - accepting connections`; `17.12 (Ubuntu 17.12-1.pgdg24.04+1)` | Available; existing local cluster, no new database/server provisioned in S0 |

Repository visibility observed via the GitHub API: `private: false`. S0 does not alter visibility, permissions, protection settings, or credentials.

## Pasted baseline and red evidence

Command: `pnpm test`, before repository changes, exit 0:

```text
 Test Files  26 passed (26)
      Tests  270 passed (270)
 Test Files  12 passed (12)
      Tests  77 passed (77)
```

The pre-change bootstrap existence assertion intentionally failed:

```text
git show origin/main:platform/PROGRESS.md
fatal: path 'platform/PROGRESS.md' does not exist in 'origin/main'
test -f platform/PROGRESS.md
ledger existence exit=1
```

S0 creates a documentation contract, not a security control; no product test is added or changed. The failed existence assertion is its red bootstrap proof, and does not represent a failing baseline suite.

## Open decisions for the owner

| # | Decision | Needed by step | Options | Recommendation |
|---|---|---|---|---|
| 1 | Authorize changing Next step from S0 to S1 once S0 is closed | S1 | Authorize S1 / hold | Authorize S1; do not execute it in the S0 run |
| 2 | Accept the explicit operational-anchoring deferral and Gate 0 exit declaration | S5 | Decide at S5 | Preserve the charter's ordering; S0 does not amend ADR-0012 |

## Known risks / accepted deferrals

| Item | Why deferred | Revisit at |
|---|---|---|
| F-A4-3 drill flake | Owner assessed it as a test-isolation defect; S0 changes documentation only and does not investigate or close it | S2: isolation, plausibility negative control, 10 consecutive full-suite runs |
| Real browser redirect | Existing mocked test and real HTTP Keycloak exchange are the accepted baseline, not a real browser proof | S1 |
| Operational anchoring | Daily synthetic smoke test is baseline evidence only; explicit accepted-deferral ADR amendment remains scheduled | S5 decision; implementation S12 before real child data |
| Images and test-runner drift | Versions/digests/scanner are outside S0 scope | S3, live verification at execution time |
| Historical count drift | Historical CHANGELOG row is not rewritten by bootstrap | S4 |
| Docker unavailable locally | No local compose or Playwright-stack claim is made | Prove relevant changes in CI in their assigned steps |
| No branch protection currently configured | GitHub returned `Branch not protected (HTTP 404)`; S0 follows PR/CI discipline without altering account controls | Owner governance decision; no S0 settings change |

## Prior history retained

- Accepted baseline: f85699622041095afb98a566ec6f04075fa5b1b3.
- Batch A tag: `batch-a-done` at b009ee7; subsequent baseline hotfix/history: 41dab1c and f856996.
- Original ledger: `tasks/PROGRESS.md` (unchanged).
- Original evidence and verdicts: `tasks/audits/` (unchanged).
- Prior release history: `CHANGELOG.md` (retained, with only an appended newest S0 entry and current programme pointer changes).

## S0 local verification (before first push)

Commands: `pnpm typecheck && pnpm lint && pnpm test`, then `pnpm trust:report`, then `git diff --exit-code -- apps/web/src/generated/trust-checks.json`. All exited 0.

```text
S0 BOOTSTRAP ACCEPTANCE: 8 assertions passed
FULL-SUITE EXIT=0
 Test Files  26 passed (26)
      Tests  270 passed (270)
 Test Files  12 passed (12)
      Tests  77 passed (77)
proven 12 / failing 0 / unverified 3
TRUST EXIT=0
TRUST DIFF EXIT=0
```

PR #1 Pasted output carries the complete raw command output, not just these summary lines. At the first push S0 was Partial; main placement and green main CI have now been verified below.

## S0 closure — ledger-only follow-up

S0 acceptance was satisfied before marking Done: `platform/PROGRESS.md` exists on main at `11384e8dff3163d2a3a54588f223e10f1ee25ff2`; main CI run `46694773355` passed both `test` and `compose-e2e`.

- Implementation/source branch: `step/S0-programme-bootstrap`, `dc2c12a`.
- Merged implementation: `11384e8dff3163d2a3a54588f223e10f1ee25ff2` (GitHub PR rebase creates a new SHA).
- PR: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pull/1
- Branch push CI: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46693830790
- PR CI: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46693848641
- Verified main CI: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46694773355

```text
S0 BOOTSTRAP ACCEPTANCE: 8 assertions passed
VERIFY OK: 8 steps, dc2c12a
compose-e2e pass
test pass
main CI 46694773355: completed / success
```

The commit containing this closure is a declared S0 ledger/CHANGELOG-only follow-up on `step/S0-ledger-closure`; its hash is obtained with `git log -1 --format=%H -- PROGRESS.md` after merge. The header records the last verified main snapshot, not the impossible self-referential hash of this file's own commit. This explicit follow-up is part of S0 history, not an unrecorded feature change.

No next step is authorized by this closure. The Next step field remains S0 pending the owner's explicit S1 instruction. Gate 0 remains Partial.
