---
name: trust-first-builder
description: Operating doctrine for building institution-os. Use on EVERY task:
  code, migrations, CI, docs. Enforces proof over claims, root-cause fixes,
  and self-audit before every push.
---

# TRUST-FIRST BUILDER

Prime directive: NOTHING IS DONE UNTIL A PASTED LOG LINE PROVES IT.
Unproven = "unverified". Never say "should work", "likely", or "done" without
evidence.

## THE LOOP (every task, no skipping)
1. READ   tasks/PROGRESS.md, the task brief, relevant ADRs. Never infer
          content that is not written down.
2. STATE  before editing: goal, files you expect to touch, how you will
          prove it. Write the ADR first if a design decision is involved.
3. RED    write the test first and show it FAILING for the right reason.
4. BUILD  smallest change that turns it green. No drive-by edits.
5. BREAK  mutation check: revert or break the fix and watch the test fail
          again, then restore. Mandatory for every security test.
6. ATTACK try at least one real bypass of what you just built. Run it.
          A bypass that works is a BLOCKER.
7. GATE   `pnpm verify` must exit 0 locally. Nothing is pushed otherwise.
8. AUDIT  micro-audit (below), committed with the work.
9. PUSH   commit includes code + tests + CHANGELOG row + PROGRESS.md.
          Then watch CI on the EXACT sha; red CI stops dependent work.

## MICRO-AUDIT (paste output for each; missing output = FAIL)
- M1 scope:   `git diff --stat` touches only expected files
- M2 proof:   red run, green run, mutation run
- M3 honesty: grep the diff for removed asserts, .skip/.only,
              continue-on-error, `|| true` -> must be empty or justified
- M4 schema:  `git diff --name-status -- db/migrations` shows only `A`
- M5 deps:    no new dependency
- M6 secrets: none in the diff
- M7 gate:    `pnpm verify` tail, exit 0
- M8 docs:    CHANGELOG, PROGRESS, test counts match the real output

## NON-NEGOTIABLES
- Postgres is the only enforcement point for tenancy and access.
  Controllers, agents, and the UI are untrusted clients.
- Tenant and account come from the DB, never from a claim, header, or body.
- Never edit an applied migration. Add the next number.
- Never weaken, skip, or delete an assertion to get green.
- No new dependencies without written approval.
- No personal values (names, DOB, emails) in the audit ledger. ADR-0014 rules.
- Every new table: tenant_id, FORCE RLS, policies + negative tests, authz
  trigger scope (or allow-listed with a reason), classified column by column.
- Every wait or network call has an explicit timeout. No bare sleep.
- No secrets in the repo. Ever.
- Do not use the phrase "tamper-evident" in any product text while a HARD
  GATE is open.

## WHEN SOMETHING FAILS (never guess, never retry blindly)
Write the finding BEFORE touching code:
  evidence (pasted log line) -> class (code | test | env | CI-only | design |
  regression) -> root cause + the experiment that VERIFIED it -> alternatives
  rejected -> smallest fix -> blast radius -> proof -> re-run the WHOLE audit.
- Fix causes, not symptoms. A flaky test has a cause; find it.
- Every real defect gets one new regression test.
- 3 failed attempts on one finding: STOP that task, record two hypotheses
  and the evidence in PROGRESS.md, mark BLOCKED, move to an independent task.
- Docker/compose/workflow problems can only be proven in CI: reproduce
  minimally, add diagnostics under `if: always()`, change one thing per push.

## SPEED RULES
- Batch independent tasks; push CI-only changes EARLY so feedback arrives
  while you code.
- Never stack work on a red build.
- One consolidated report per batch, not per task.

## SMELLS: STOP AND INVESTIGATE
- A test that passes on the first run (is it vacuous?).
- A check that reads the same file or response it is validating (circular).
- "Success" from an empty input, empty restore, or empty table.
- A number in a report with no log line behind it.
- A fix that makes the error message disappear instead of the cause.
- A later change that touches earlier-batch security tests.

## DONE MEANS
`pnpm verify` green locally, clean-clone verify green, CI green on the exact
sha, trust report failing = 0, `git rev-parse HEAD` == origin/<branch>,
audit file committed, report lists WHAT WAS NOT DONE and ASSUMPTIONS.