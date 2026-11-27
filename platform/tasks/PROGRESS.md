# PROGRESS — Gate 0 completion (MASTER-BRIEF)

Updated after **every** task, committed with the task. A fresh session must be able to resume from this file
alone: task id, status, commit, last command run, next step, open questions.

Governing brief: `tasks/MASTER-BRIEF.md` (verbatim). The owner's ten T-1.5 proofs: `tasks/REVIEW-NOTES.md`.
Rules 1–10 of the CI-fix brief still apply; where the master brief and an older brief conflict, the master wins.

| Task | Status | Commit | Last command run | Next step |
|---|---|---|---|---|
| A0 `pnpm verify` | **done** | this commit | `bash scripts/verify-all.sh` → `VERIFY OK: 8 steps, a149077` | A1: ADR-0014 then migration 0011 |
| A1 PII in the ledger | not started | — | — | ADR-0014, then migration 0011 |
| A2 set-based replay | not started | — | — | differential test vs the quadratic oracle |
| A3 fingerprint v2 | not started | — | — | pg_auth_members, role attributes, proacl |
| A4 ten-proof mapping | not started | — | — | table at the top of db/test/authz-state.test.ts |

## Open questions / assumptions
- Branching: `batch-a-ledger-safety` (MASTER-BRIEF 0.3). CI already triggers on any branch push (path filter only),
  so no CI-only commit is needed for the trigger.
- `pnpm verify` needs a superuser Postgres at `$TEST_ADMIN_URL` and `$APP_DB_PASSWORD`; both default in
  `db/test/env.ts`, and the gate prints which one it used (never the password).

## Facts established
- **A1 verified, defect real:** `audit_event.detail` for a `person` insert contains `given_name`,
  `family_name` and `date_of_birth` in plaintext (query pasted in the Batch A report). An append-only,
  hash-chained ledger cannot honour an erasure request for those values.
