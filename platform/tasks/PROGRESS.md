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
| A2 set-based replay | **done** | this commit | `authz-replay-bench` → `replayMs 3015` at 110k rows / 1.1M events; `Tests 2 passed (2)` | A3 |
| A3 fingerprint v2 | **done** | this commit | `npx vitest run db/test/schema-fingerprint-v2.test.ts` → `Tests 5 passed (5)`; full suite 26 files / 266 | A4 |
| A4 ten-proof mapping | not started | — | — | table at the top of db/test/authz-state.test.ts |

## A1 outcome (done)
`db/migrations/0011_pii_redaction.sql` + `docs/decisions/0014-pii-in-the-ledger.md` + `db/test/ledger-pii.test.ts`
(8 tests) + `tasks/audits/AUDIT-A1.md`. Ledger images for `person` and `account.subject` are now projected:
`person` → no names/dob/salt, one salted `pii` digest; `account` → `subject_sha256`. Erasure = null values + null
salt + `pii_erased_at`, enforced by `person_erasure_shape`, recorded as `authz.row.erase`.
Two defects were found by the task's own tests: `record "old" has no field "pii_salt"` (trigger read a person-only
column on all six tables → read it through the jsonb image) and `digest_mismatch` (live digest not projected → §7 of
0011 projects both sides). Mutation check: unsalted digest fails exactly the salt proof.

## A2 outcome (done)
Migration `0012_authz_replay_setbased.sql` (fold + partial index), `db/test/sql/authz_replay_oracle.sql` (the old
quadratic body, test-only), `db/test/authz-replay-differential.test.ts` (5 seeds x 3 tenants x 40 ops, 4 bounds),
`scripts/authz-replay-bench.ts`, `docs/decisions/0015-set-based-replay.md`, `tasks/audits/AUDIT-A2.md`.
Numbers: replay 3,015 ms at 110,001 rows / 1,100,001 events; reconcile 11.8 s; restore drill at 123 MB PASS with
`authz reconciled in 26986 ms`.

## A3 outcome (done)
Migration `0013_schema_fingerprint_v2.sql`, `db/test/schema-fingerprint-v2.test.ts` (5 proofs), version-aware
producer/verifier in `scripts/anchor-lib.ts` and `scripts/authz-state-lib.ts`, ADR-0013 amendment,
`tasks/audits/AUDIT-A3.md`. Red run: 3 failed / 2 passed. Finding F-A3-1 (cluster-global role state mutated outside a
transaction by a test → drill false positive) fixed by making those proofs transactional.

## Next exact steps
1. **A3** — `app.schema_fingerprint()` v2: add `pg_auth_members`, role attributes (`rolsuper`, `rolbypassrls`,
   `rolcanlogin`, `rolinherit`) and `proacl` for the app/anchor schemas. Three failing-first proofs (grant
   `ios_anchor` to a new role; alter a role attribute; grant EXECUTE on an anchor function to `ios_app`). The
   verifier must accept v1 manifests as v1 and report the version it used.
2. **A4** — the owner's ten proofs mapped to test names in a table at the top of `db/test/authz-state.test.ts`
   (source `tasks/REVIEW-NOTES.md`), adding the missing ones failing-first, and marking derived-vs-owner honestly.
3. Then the Level 2 audit `bash scripts/self-audit.sh A` + J1–J6, A-a…A-e, red team.

## Open questions / assumptions
- `pnpm verify` needs a clean tree, so: commit → gate → push (recorded in AUDIT-A0.md).
- `account.issuer` stays plaintext (tenant IdP URL, not personal). `account.subject` is an unkeyed sha256 because an
  OIDC `sub` is high-entropy; if an IdP issues an email as `sub`, that branch must become salted (ADR-0014 §4).
