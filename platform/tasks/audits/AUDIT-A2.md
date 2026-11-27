# AUDIT — A2 (Level 1 micro-audit): set-based replay
Base `2e4bcf1` → commit under audit (this commit). Every item below is a pasted command output.

## M1 Scope
`db/migrations/0012_authz_replay_setbased.sql` (new), `db/test/sql/authz_replay_oracle.sql` (test-only),
`db/test/authz-replay-differential.test.ts` (new), `scripts/authz-replay-bench.ts` (new),
`docs/decisions/0015-set-based-replay.md` (new). No applied migration edited; `0010`'s replay body lives on only as
the oracle file.

## M2 Failing first and the mutation
The rewrite is proven against the implementation it replaced, not against a fixture. Mutation: the fold made to take
the FIRST event per row (`seq desc` → `seq asc`):
```
   × agrees on randomized sequences (inserts, updates, deletes, re-inserts, three tenants) 106ms
     → seed 1 tenant 21d69409-… bound 19: expected 'org_unit|3e7191c5-…' to be 'org_unit|4d729104-…'
   × the fold is not the first event: a row re-inserted after a delete is present, and a deleted row is absent
     → expected '{"id":"ac2cfa32-…' to contain 'temp_back'
      Tests  2 failed (2)
```
Restored, then green:
```
 ✓ db/test/authz-replay-differential.test.ts (2 tests) 723ms
      Tests  2 passed (2)
```
The randomized test also refuses to pass vacuously: at each head it asserts `fast.length > 0`.

## M3 Test integrity
No existing assertion touched. The new test compares the two implementations on the full row set at four sequence
bounds per tenant, and on the digest's row count. Seeds are fixed and printed on failure (`1, 7, 42, 1337, 20261128`).

## M4 Same contract
`app.authz_replay(uuid, bigint)` returns the same columns with the same meaning; `app.authz_replay_digest`,
`app.authz_state_diff`, `app.authz_state_digest`, `scripts/authz-state-lib.ts`, the manifest and the verifier were
**not** changed. The differential test is the evidence that "same contract" is true rather than intended.

## M5 Performance, measured once, not tuned
`scripts/authz-replay-bench.ts --rows 110000 --events 1000000` (through the real triggers):
```
{ "rows": 110000, "seedInsertMs": 27007, "seedUpdateMs": 329271, "updatePasses": 9,
  "events": 1100001, "headSeq": 1100001, "replayMs": 3015, "replayRows": 110001, "replayDigestMs": 3023 }
```
110,001 rows replayed out of 1,100,001 events in **3,015 ms** — target 30,000 ms. The previous implementation did not
finish 110,000 rows in 20 min 40 s (T-1.5). `EXPLAIN (ANALYZE, BUFFERS)` is in ADR-0015 §6: one `Index Scan using
audit_event_authz_fold_idx` feeding a `Unique` node, no sort.

The **first** attempt at this drill failed, and the failure was the checker doing its job — the bench database had only
`org_unit` rows, so the drill refused it:
```
  check failed: table_empty_at_source:account
  check failed: table_empty_at_source:person
  ... DRILL FAILED [check_failed]
```
The seed was extended to a realistic mix (10k persons, 10k accounts, 10k grants, 5k relationships, 1 issuer) rather
than the check being relaxed.

## M6 The two things the brief asked to re-run at the larger size
Reconcile (the step the anchor workflow runs **before** signing), 1,135,002 events / 120,001 rows:
```
  digest version 1; schema fingerprint 2d7f88ef6c13ee64…
  tenant c2701e79-…: head 1100001, 110001 rows, no diffs, unattributed=0 -> ok
AUTHZ STATE RECONCILES: 1 tenant(s), 110001 rows, 0 findings
real 0m11.769s   (exit 0)
```
Restore drill against the same database (123 MB dump, 1,280,017 rows, 1 tenant):
```
  checks: 9 tables with matching content digests, 1 tenants, chain verified, readiness ok (0012_authz_replay_setbased.sql),
          authz reconciled in 26986 ms, probe seq 1135003, 197569 ms, dump 123099471 bytes
DRILL CHECK OK
drill: PASS. result written to /tmp/drill-110k.json
```
197 s end to end, 27 s of which is reconciliation of the restored copy. Before A2 that step could not complete at this
size at all.

## M7 Limits
- `DISTINCT ON` still reads every `authz.row.*` event of the tenant up to the bound. Exactness costs that; a
  checkpoint would need its own ADR, because a checkpoint that disagrees with the ledger is the failure the
  reconciler exists to catch.
- The index adds one b-tree entry per `authz.row.*` insert (write amplification), measured inside the 245 µs/row seed
  number above.
- The oracle is quadratic by design and is reachable only from the test tree.

## Verdict
**PASS.** No defect found in the rewrite; one defect found in my own bench seed (empty tables), fixed by seeding, not
by relaxing the drill.
