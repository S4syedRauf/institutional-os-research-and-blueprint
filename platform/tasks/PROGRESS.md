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
| A4 ten-proof mapping | **done** | this commit | `npx vitest run db/test/authz-state.test.ts` → `Tests 13 passed (13)` | Level 2 batch audit (`scripts/self-audit.sh A`) |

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

## A4 outcome (done)
`db/test/authz-state.test.ts`: the header is now the owner's ten-proof map (source `tasks/REVIEW-NOTES.md`), 9 → 13
tests. Four new proofs: rogue `tenant_idp`, reparented `org_unit`, altered SECURITY DEFINER function body, altered RLS
policy — each killed by its own mutation (drop `tenant_idp` from the baseline union; `''` instead of `pr.prosrc`;
`policyname` instead of `qual|with_check|roles`). Two map entries are honestly not one-to-one (proof 6 = two tests;
brief 2/3 = file 3/2). Finding F-A4-1: the new reparent proof selected rows with a predicate the seed never satisfies,
so it proved nothing — fixed by asserting the precondition (`rowCount === 1`), not by relaxing the assertion.

## Batch A Level 2 audit (done)
`bash scripts/self-audit.sh A` → `SELF-AUDIT OK: 0 failures` on `6dbd7c5` (G1–G9, clean-room clone included).
`tasks/audits/AUDIT-BATCH-A.md`: J1–J6, A-a…A-e, three red-team attempts (person edit with the trigger off;
`ios_anchor` granted to a new role; delete-then-reinsert replayed against the oracle — all caught), findings table
F-A1-1, F-A1-2, F-A3-1, F-A4-1, F-A4-2, F-BATCH-A-1, **F-A4-3 open** (drill probe intermittent under parallel load).
Verdict **PASS-WITH-RECORDED-MINORS**.

## Next exact steps
1. Fast-forward `main`, tag `batch-a-done`, confirm CI green on `main`, send the consolidated Batch A report and
   **stop**. Do not start Batch B until the owner has seen the report.
2. Batch B's first item is F-A4-3: reproduce the drill probe failure with the new diagnostic and fix the harness.
   Ruled out already: `seq` allocation is not RLS-dependent (trigger assigns head+1 while `ios_app` sees 0 rows);
   negative durations were an NTP step and are now clamped. Still open: the probe's insert occasionally gets a `seq`
   from a smaller history than the restored head.
3. `main` is at `41dab1c` (green, run 46084798764), one hotfix ahead of the `batch-a-done` tag (`b009ee7`).

## Open questions / assumptions
- `pnpm verify` needs a clean tree, so: commit → gate → push (recorded in AUDIT-A0.md).
- `account.issuer` stays plaintext (tenant IdP URL, not personal). `account.subject` is an unkeyed sha256 because an
  OIDC `sub` is high-entropy; if an IdP issues an email as `sub`, that branch must become salted (ADR-0014 §4).
