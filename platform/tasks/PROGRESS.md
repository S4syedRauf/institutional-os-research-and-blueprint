# PROGRESS — Gate 0 completion (MASTER-BRIEF)

Updated after **every** task, committed with the task. A fresh session must be able to resume from this file
alone: task id, status, commit, last command run, next step, open questions.

Governing documents (verbatim, in this directory): `MASTER-BRIEF.md` (master brief + self-audit addendum 0.8–0.12, Z),
`SKILL.md` (Trust-First Builder doctrine), `REVIEW-NOTES.md` (the owner's ten T-1.5 proofs).
Branch: **batch-a-ledger-safety**. Base: `a4c26a1` (T-1.5 accepted, 251 tests, trust 12/0/3).

| Task | Status | Commit | Last command run | Next step |
|---|---|---|---|---|
| Step 0 persist docs | **done** | `a149077` | `git log --oneline -1` | — |
| A0 `pnpm verify` + `self-audit.sh` | **done** | `b279baf` | `bash scripts/verify-all.sh` → `VERIFY OK: 8 steps, a149077` | — |
| A1 PII in the ledger | **done** | this commit | `npx vitest run db/test/ledger-pii.test.ts` → `Tests 8 passed (8)`; full suite `24 files / 258 passed` | A2 |
| A2 set-based replay | not started | — | — | differential test vs the quadratic oracle |
| A3 fingerprint v2 | not started | — | — | pg_auth_members, role attributes, proacl |
| A4 ten-proof mapping | not started | — | — | table at the top of db/test/authz-state.test.ts |

## A1 outcome (done)
`db/migrations/0011_pii_redaction.sql` + `docs/decisions/0014-pii-in-the-ledger.md` + `db/test/ledger-pii.test.ts`
(8 tests) + `tasks/audits/AUDIT-A1.md`. Ledger images for `person` and `account.subject` are now projected:
`person` → no names/dob/salt, one salted `pii` digest; `account` → `subject_sha256`. Erasure = null values + null
salt + `pii_erased_at`, enforced by `person_erasure_shape`, recorded as `authz.row.erase`.
Two defects were found by the task's own tests: `record "old" has no field "pii_salt"` (trigger read a person-only
column on all six tables → read it through the jsonb image) and `digest_mismatch` (live digest not projected → §7 of
0011 projects both sides). Mutation check: unsalted digest fails exactly the salt proof.

## Next exact steps
1. **A2** — set-based `app.authz_replay()` in a new migration `0012_authz_replay_setbased.sql`: `DISTINCT ON
   (object_type, object_id) ... ORDER BY object_type, object_id, seq DESC` over `action like 'authz.row.%'`,
   drop rows whose last action is `authz.row.delete`, join nothing else. Keep the quadratic version as a
   test-only oracle (`db/test/sql/authz_replay_oracle.sql`), differential test with fixed seeds, mutation by
   deliberately breaking the fold. `EXPLAIN (ANALYZE, BUFFERS)` into ADR-0015 (new ADR: replay algorithm +
   sizing). Size at 110k distinct rows / 1M events, target < 30 s.
2. A3 fingerprint v2, A4 ten-proof mapping table, then the Level 2 audit `scripts/self-audit.sh A`.

## Open questions / assumptions
- `pnpm verify` needs a clean tree, so: commit → gate → push (recorded in AUDIT-A0.md).
- `account.issuer` stays plaintext (tenant IdP URL, not personal). `account.subject` is an unkeyed sha256 because an
  OIDC `sub` is high-entropy; if an IdP issues an email as `sub`, that branch must become salted (ADR-0014 §4).
