# ADR-0015 — Replay the ledger as a fold, not as a loop

- **Status:** accepted (Batch A / A2)
- **Date:** 2026-11-28
- **Supersedes:** the `app.authz_replay()` implementation in ADR-0013 (the digest format, the event shape and the
  reconciliation contract are unchanged)
- **Related:** ADR-0013 (authz-state integrity), ADR-0014 (PII in the ledger)

## 1. The problem, measured

ADR-0013's replay folded the ledger row by row:

```sql
for e in select ... from audit_event where tenant_id = $1 and seq <= $2 and action like 'authz.row.%' order by seq
loop
  k := e.object_type || '|' || e.object_id;
  if e.action = 'authz.row.delete' then st := st - k;
  else st := jsonb_set(st, array[k], e.detail -> 'after', true); end if;
end loop;
```

`jsonb_set` on a growing object copies the object. The cost is therefore events × distinct rows, not events: at
2,000,661 events over 661 rows it took 3.5 s, and at 110,000 distinct rows it did not finish in 20 minutes 40 seconds.

That is not a slow query, it is a wall. The anchor workflow reconciles **before** it signs, and the restore drill
reconciles **after** it restores, so a tenant large enough to matter is a tenant whose hourly anchor job cannot
finish. T-1.5 recorded the number and refused to tune it; the owner made the rewrite Batch A's second task.

## 2. The decision

The state a ledger implies is **the last event per row**. That is a fold, and a fold is one statement:

```sql
with last_event as (
  select distinct on (e.object_type, e.object_id) e.action, e.object_type, e.object_id, e.detail
    from audit_event e
   where e.tenant_id = p_tenant and e.seq <= p_to_seq and e.action like 'authz.row.%'
   order by e.object_type, e.object_id, e.seq desc
)
select le.object_type, le.object_id, le.detail -> 'after'
  from last_event le where le.action <> 'authz.row.delete'
```

Supporting index (partial, because the fold only ever reads `authz.row.*` events):

```sql
create index audit_event_authz_fold_idx
    on audit_event (tenant_id, object_type, object_id, seq desc) where action like 'authz.row.%';
```

The signature, the columns, the meaning of `p_to_seq`, and the fact that the caller sorts are all unchanged, so
`app.authz_replay_digest()`, `app.authz_state_diff()`, the reconciler, the manifest digest and the verifier did not
change at all. A rewrite that forced its callers to change would have been a rewrite of the trust contract.

## 3. Why the index is part of the decision, not an optimisation

`DISTINCT ON` with `ORDER BY object_type, object_id, seq DESC` is only cheap when the rows arrive already in that
order. Without the index the planner sorts the tenant's entire `authz.row.*` history; with it, it walks the index and
takes the first row of each group. The partial predicate keeps the application's own events (`grant.created`, …) out
of the index entirely: they are never replayed.

## 4. How the rewrite is proven, not asserted

The old implementation is kept, verbatim, as `app.authz_replay_oracle()` in `db/test/sql/authz_replay_oracle.sql`
(test-only; no migration loads it). `db/test/authz-replay-differential.test.ts` generates randomized event sequences
through the **real triggers** — inserts, updates, deletes, deletes followed by re-inserts of the same row id, three
tenants, 40 operations per seed — and asserts the two implementations agree on the full row set and on the digest,
at the head and at three earlier sequence bounds. Seeds are fixed (`1, 7, 42, 1337, 20261128`) and printed on
failure, so a red run is reproducible.

A differential test is only worth something if it can fail. Mutation: changing the fold to `seq asc` (first event
instead of last) fails both tests immediately, the randomized one printing the seed and the bound:

```
× agrees on randomized sequences ... → seed 1 tenant 21d69409-… bound 19: expected 'org_unit|3e7191c5-…' to be 'org_unit|4d729104-…'
× the fold is not the first event ... → expected '{"id":"ac2cfa32-…' to contain 'temp_back'
      Tests  2 failed (2)
```

## 5. Sizing, recorded (not tuned)

`scripts/authz-replay-bench.ts` seeds through the triggers and times the fold. Seed shape: one `org_unit` insert per
distinct row, then whole-table `UPDATE` passes until the event target is reached — the shape that hurts a per-row
fold most (many events per row, few distinct rows).

<!-- SIZING:BEGIN -->
Measured 2026-11-28 on PostgreSQL 17 (Manus sandbox, 4 vCPU, local SSD), `scripts/authz-replay-bench.ts
--rows 110000 --events 1000000`:

| Measure | Value |
|---|---|
| Distinct rows (`org_unit`) | 110,000 (+ the 1 group row) |
| Events in the tenant | 1,100,001 (110,000 inserts + 9 full-table update passes) |
| Seeding, inserts through the triggers | 27,007 ms (~245 µs/row) |
| Seeding, 990,000 updates through the triggers | 329,271 ms (~333 µs/row) |
| **`app.authz_replay()` at head, 110,001 rows out** | **3,015 ms** (target: under 30,000 ms) |
| `app.authz_replay_digest()` at head (what the reconciler and producer call) | 3,023 ms |
| Full reconciliation of that tenant (`scripts/authz-reconcile.ts`, live digest + replay digest + diff) | 11,769 ms wall, exit 0, `1 tenant(s), 110001 rows, 0 findings` |
| Quadratic oracle at the same size | not run: at 110k distinct rows it did not finish in 20 min 40 s in T-1.5, which is the defect this ADR closes |

The 30 s target is met with a factor of ~10 to spare. Nothing was tuned after the first run: the index and the fold
were written once, and the numbers above are the first numbers produced.
<!-- SIZING:END -->

## 6. The plan

<!-- EXPLAIN:BEGIN -->
`EXPLAIN (ANALYZE, BUFFERS)` of the fold at the seeded size (the fold body inlined with the run's literals; the
function wrapper reports `Function Scan on authz_replay ... actual time=2790.551..2807.012 rows=110001` and
`Execution Time: 2815.977 ms`):

```
 Subquery Scan on le  (cost=0.55..341609.68 rows=107704 width=78) (actual time=7.884..7614.642 rows=110001 loops=1)
   Filter: (le.action <> 'authz.row.delete'::text)
   Buffers: shared hit=157347 read=959345 written=8469
   ->  Result  (cost=0.55..339987.35 rows=108245 width=618) (actual time=7.852..7581.396 rows=110001 loops=1)
         Buffers: shared hit=157347 read=959345 written=8469
         ->  Unique  (cost=0.55..339987.35 rows=108245 width=618) (actual time=0.300..7548.455 rows=110001 loops=1)
               Buffers: shared hit=157347 read=959345 written=8469
               ->  Index Scan using audit_event_authz_fold_idx on audit_event e  (cost=0.55..334486.21 rows=1100228 width=618) (actual time=0.295..7301.621 rows=1100001 loops=1)
                     Index Cond: ((tenant_id = 'c2701e79-…'::uuid) AND (seq <= 1100001))
                     Buffers: shared hit=157347 read=959345 written=8469
 Planning Time: 0.846 ms
 JIT: Functions: 7 ... Total: 8.111 ms
 Execution Time: 7650.296 ms
```

What the plan says, in words: one **Index Scan** on the new partial index, in the order the fold needs, feeding a
`Unique` node that keeps the first row of each `(object_type, object_id)` group — no sort, no `jsonb_set`, no loop.
The 7.65 s here is a cold run (959,345 blocks read from disk); the same fold warm is 3.0 s. Both are the same plan;
the difference is the page cache, which is why both numbers are recorded instead of the flattering one.
<!-- EXPLAIN:END -->

## 7. Consequences

- Replay is now linear in the tenant's `authz.row.*` event count, plus the cost of grouping them. The reconciler, the
  anchor producer and the restore drill all inherit the improvement because they all go through the same function.
- The index costs write amplification on `audit_event`: every `authz.row.*` insert maintains one more b-tree entry.
  The trigger overhead measured in T-1.5 (214 µs/row at 100k `role_grant` inserts) already includes it, since the
  index exists in every database that has run 0012.
- `DISTINCT ON` still has to look at every event of the tenant up to `p_to_seq`. That is unavoidable for an exact
  fold: the ledger is the state. A materialised checkpoint (state at seq N, fold only from N) is the obvious next
  step if a tenant ever outgrows this, and it is **not** built — it would need its own ADR, because a checkpoint that
  disagrees with the ledger is exactly the failure the reconciler exists to catch.
- The oracle stays in the test tree. It is quadratic on purpose and must never be reachable from the application.

## 8. What this does NOT change

- The digest format (`AUTHZ_DIGEST_VERSION = 1`), the row-line serialization, the manifest shape.
- The reconciliation contract: differences are still reported as `missing_event`, `missing_row`, `content_mismatch`,
  `shape_mismatch`.
- The decision recorded in ADR-0014 that `person` and `account` images are projected before they are written.
