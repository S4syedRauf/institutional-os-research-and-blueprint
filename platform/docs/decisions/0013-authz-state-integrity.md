# ADR-0013: Authorization-state integrity — every access-granting row is in the ledger

## Status
Accepted. Implementation is task T-1.5 (Phase 0c, after T-1.4).

## Date
2026-11-28

## Context

ADR-0012 anchors the **audit ledger**. The ledger is append-only, hash-chained and externally witnessed, so a
rewrite of history is detectable. But the ledger is not the authorization state.

Access is decided by six tenant-scoped tables — `role_grant`, `relationship`, `account`, `person`, `tenant_idp`,
`org_unit`. A database superuser can insert a `group_admin` grant on every tenant without writing a single audit
event: nothing in the schema notices, and the anchor faithfully signs a ledger that says nothing happened. For an
access-control product that is a **more dangerous** attack than rewriting history, because it is quiet, it is
small, and it grants access rather than hiding an action.

The same is true of a legitimate-but-unrecorded path: a migration that backfills grants, a support engineer with a
psql session, a restore from a dump that was edited before it was taken. In all of these the tables and the ledger
disagree, and today nothing compares them.

T-1.4's own close-out recorded this as a known gap: "a superuser `update` of `person` writes no audit event and no
anchor notices". This ADR closes it, within stated limits.

## Decision

### 1. Row-change events are written by the database, not by the application

Migration `0010_authz_state.sql` adds one trigger function, `app.authz_row_change()`, as an **AFTER INSERT OR
UPDATE OR DELETE** trigger on the six tables. It writes one `audit_event` row per change:

| Field | Value |
|---|---|
| `action` | `authz.row.insert` · `authz.row.update` · `authz.row.delete` · `authz.row.baseline` |
| `object_type` | the table name (`role_grant`, …) |
| `object_id` | the row's `id`, or `issuer` for `tenant_idp` (it has no surrogate key) |
| `detail.before` / `detail.after` | `to_jsonb(OLD)` / `to_jsonb(NEW)` — the whole row, not a summary |
| `detail.actor` | `app.account_id()` — null when the write carried no request context |
| `detail.source` | `app.write_source()`, defaulting to `api` when an actor is set and `unattributed` when not |
| `actor_id`, `seq`, `prev_hash`, `hash`, `occurred_at` | set by the existing chain trigger (`0003`), never by the writer |

Because the trigger is in the database, a writer that bypasses the API is still recorded — as long as the trigger
is enabled. The trigger sets and restores `app.tenant_id` around its insert, so it works for a superuser session
that has no context at all; the event lands in the **changed row's** tenant, not the session's.

**No double events.** The reconciler reads only `action like 'authz.row.%'`. The application's own events
(`grant.created`, `person.viewed`, …) remain useful for humans and are ignored by reconciliation, so a change is
counted exactly once.

**Baseline.** Triggers cannot see rows that existed before they did. Migration `0010` therefore emits one
`authz.row.baseline` event per existing row, carrying the row as `after`. Without this, every pre-existing row
would look like an unattributed insert forever. On a fresh database this is zero rows; on a populated one it is a
one-time O(rows) write, recorded in the migration's own duration.

### 2. Replay derives the expected state; the tables are the actual state

`app.authz_replay(tenant, to_seq)` folds the row-change events up to `to_seq` into a state map
(`table|id → row`): insert/update set the row, delete removes it. The expected state is that map; the actual state
is `select to_jsonb(t) from <table>`. Reconciliation compares **raw rows**, not effective access — an effective
check would ask "who can read what" and would silently absorb a grant that is currently out of its validity
window.

Four findings, and each is a failure, not a warning:

| Finding | Meaning |
|---|---|
| `missing_event` | a row exists that no event created: the change was made with the trigger off |
| `content_mismatch` | the row exists but differs from the last event's `after` |
| `missing_row` | the last event says the row exists, the table does not |
| `unattributed_change` | an event whose `source` is `unattributed` (no actor, no declared source) |

`shape_mismatch` is a fifth, separate finding: the event's `after` has a different key set from `to_jsonb(live)`,
which means the table changed under the ledger (a migration without a baseline). It is reported, never merged.

### 3. One canonical serialization, versioned, computed in the database

A digest is only useful if two implementations cannot disagree about it. So there is exactly **one**
serialization, and it lives in SQL:

```
line   := table || '|' || row_id || '|' || jsonb::text        (jsonb text output: keys sorted, canonical)
digest := sha256( string_agg(line, '\n' order by table, row_id) )
```

`AUTHZ_DIGEST_VERSION = 1` is stored in every manifest and in every result, so a future change of format is a
visible version bump, never a silent reinterpretation. `app.authz_state_digest(tenant)` returns
`(head_seq, digest, rows)` from **one statement**, i.e. one snapshot: the head sequence and the state it describes
cannot skew, even under concurrent writes, because a write that changes a row also appends the event in the same
transaction.

### 4. Manifest v2 carries the state digest and a schema fingerprint

The manifest gains:

```
version: 2
tenants: [{ tenantId, seq, hash, authzDigest, authzRows }]
schemaFingerprint: sha256(policies, function bodies, trigger definitions, role grants)
```

The verifier replays the ledger to the **anchored** `seq` and compares `authz_replay_digest(tenant, seq)` with
`authzDigest`. It does not compare against the live tables, because the live tables legitimately move after an
anchor; the anchored digest describes the state at the anchored seq and nothing else. Manifest version 1 stays
verifiable (T-1.4 proof 8: old manifests verify under their own key id), it simply carries no state claim.

The **schema fingerprint** is the part that makes a digest honest: a superuser who wants to make a forged state
reconcile can drop the trigger, and a digest of the tables would then agree with itself. The fingerprint covers
`pg_policies`, `pg_proc.prosrc`, `pg_trigger` and role grants, so disabling the trigger, editing the replay
function, or granting `ios_anchor` more power all change the fingerprint. A manifest whose fingerprint does not
match the live schema is a finding (`schema_fingerprint_mismatch`).

### 5. The rollback acknowledgement gets its own key role (T-1.4 follow-up, item 0)

T-1.4 signed rollback acknowledgements with the **producer** key. That was wrong, and this ADR corrects it: the
producer signs "here is where the chain ends, and I verified it"; an acknowledgement signs "I accept that history
was lost". The second is a human decision and must not be signable by the automated process, or a compromised
producer host can bless a truncation as routine.

- A key id is authorised to sign acknowledgements only if it is listed in `rollback-key-ids.txt` in the public-key
  directory. Absent file = no acknowledgement is acceptable (fail closed).
- The verifier rejects any manifest carrying a `rollback` block whose `keyId` is not in that list:
  `rollback_key_not_authorized:<keyId>`. A producer-signed acknowledgement is therefore refused **even though its
  signature is valid**, which is the point.
- The acknowledgement key is offline-held (password manager or hardware token, D4), used from an operator's
  workstation, and never present on the host that runs the producer.

## Threat model

| Adversary | Capability | Detected? | How |
|---|---|---|---|
| Application user | `ios_app`, RLS-scoped | Yes | Trigger writes the event; RLS prevents cross-tenant rows |
| Tenant admin | Grants inside one tenant | Yes | Same |
| Superuser, casual | `insert into role_grant` in psql | Yes | Event written with `source=unattributed` → `unattributed_change` |
| Superuser, careful | Disables the trigger, then edits | Yes | No event for the row → `missing_event` / `content_mismatch` at the next reconciliation |
| Superuser, careful, and edits the replay function | Rewrites `app.authz_replay` to agree | Yes | Schema fingerprint changes; the anchored manifest's fingerprint no longer matches |
| Superuser, and rewrites the anchor store | Both credentials | **No** | Out of scope by design (ADR-0012, HARD GATE 2) |
| Restore from an edited dump | Old state, valid-looking chain | Yes | Replay to the restored head disagrees with the anchored digest, or the head is behind (ADR-0012) |

## What is NOT detected

1. **A change made with the trigger disabled, between the change and the next reconciliation, if the row is
   restored to its previous value before reconciliation.** The ledger never sees it. Detection is bounded by the
   reconciliation interval, exactly as the anchor's window is bounded by the hour.
2. **A superuser who also rewrites the ledger.** Then the digest and the ledger agree, and only the anchor
   (ADR-0012) and the schema fingerprint stand in the way.
3. **Forged context.** `app.write_source` is a session setting; a superuser can claim `seed`. The marker raises the
   cost of a quiet change; it is not a security boundary. The boundary is the trigger plus the fingerprint.
4. **Reads.** Nothing here says who read what.
5. **Non-tenant tables** (`tenant`, `schema_migrations`) are out of scope; `tenant` is covered indirectly because
   every row references it.
6. **Semantic equivalence.** A grant deleted and re-inserted with a new id is two events and reconciles cleanly;
   reconciliation proves the tables match the ledger, not that the grants are wise.

## Consequences

- Every write to the six tables costs one extra audit insert, serialised per tenant by the existing advisory lock.
  This is measured, not assumed: T-1.5's sizing run records the trigger overhead on a 100,000-row bulk insert and
  the reconciler's time at 1,000,000 events.

### Measured, 2026-11-28 (`scripts/authz-bench.ts`, recorded and not tuned)

| Measurement | Value |
|---|---|
| 100,000 `role_grant` inserts, triggers **off** | 2,907 ms |
| 100,000 `role_grant` inserts, triggers **on** | 24,295 ms |
| Overhead of the evidence | **+21,388 ms (+8.4×, 214 µs/row)**, one event per row |
| Reconciliation, 2,000,661 events, 661 rows, 2 tenants | **3.5 s** in the database (4.4 s wall including Node start) |
| Reconciliation, 2,100,000 events, **110,000 distinct rows** | **did not finish in 20 minutes** — see below |

Two honest conclusions, neither of them a tuning change:

1. **The write cost is real and it is the price of the control.** A bulk import of 100,000 grants takes 24 s instead
   of 3 s. It is a background provisioning path, not a request path, and the alternative — grants that no ledger
   describes — is the thing HARD GATE 3 exists to forbid.
2. **Replay is linear in events but quadratic in distinct rows**, because `app.authz_replay()` folds the ledger with
   `jsonb_set` on a growing object: each update copies the whole map. At 661 rows it is 3.5 s over 2M events; at
   110,000 rows it did not complete in 20 minutes. This is recorded rather than fixed because the brief says
   "record, do not tune", and because the fix (a set-based fold — `DISTINCT ON` the last event per row, then one
   join) changes a reviewed function. **Recommendation, with the decision it needs:** rewrite the fold as a
   set-based statement before any real tenant has more than ~10,000 scoped rows; the owner decides whether that is
   a T-1.6 or part of Phase 0f. Until then the honest statement is: reconciliation is fast at the sizes CI uses
   (hundreds of rows) and at 2M events with few rows, and unmeasured-but-slow at a hundred thousand rows.
- The reconciler is a **pull** check: the restore drill runs it against the restored database, and the anchor
  workflow runs it before producing a manifest. It is not in the request path.
- `tasks/todo.md` gains HARD GATE 3: no real tenant until reconciliation passes in CI and in the anchor workflow.
- A schema change that alters one of the six tables must emit baseline events for the affected rows in the same
  migration, or reconciliation will report `shape_mismatch`. That is a deliberate cost: it makes the ledger's
  coverage of the schema an explicit, reviewed decision.

## Alternatives considered

- **Application-level audit calls only** (status quo before this ADR). Rejected: the case that matters is the
  writer who does not use the application.
- **Compare effective access instead of raw rows.** Rejected: effective access is computed from grants and would
  hide a grant outside its validity window, and it couples the check to every future policy change.
- **Store the digest in the database.** Rejected: the database would then hold both the claim and the evidence.
- **Compute the digest in TypeScript on both sides.** Rejected: two implementations of a canonical form is two
  chances to disagree; SQL is the single definition, and a parity test pins it.
- **Logical replication / CDC instead of triggers.** Rejected for Phase 0c: a new dependency and a new moving part
  for a property that triggers already give, and it would not record the actor.


---

## Amendment — schema fingerprint v2 (Batch A / A3, migration 0013)

**What v1 missed.** v1 hashed policies, function bodies, trigger definitions (with `tgenabled`), table privileges
and the attributes and memberships of `ios_*` roles. Three ways to widen power stayed invisible:

1. **A membership whose other side is not named `ios_*`.** v1 listed the roles an `ios_*` role is a member OF;
   `grant ios_anchor to a_new_role` is the other direction, and it changes who can execute the reconciliation
   functions.
2. **Function ACLs.** `proacl` was never read, so `grant execute on app.authz_state_digest to ios_app` — a second,
   unlogged read path over a whole tenant's authorization state — changed nothing that was hashed.
3. **Role attributes beyond the four v1 printed**, and no explicit `pg_auth_members` row.

**What v2 adds.** Every v1 input, plus `pg_auth_members` for all memberships touching an `ios_*` role (both
directions, with `admin_option`), the four attributes as their own line, and `proacl` for every function in
`public`/`app` (`NULL` printed as `<default>`, because revoking a default grant is a change too).

**Versioning.** The digest stays 64 hex characters; the algorithm is reported by
`app.schema_fingerprint_version()` and recorded in the manifest as `schemaFingerprintVersion`. A manifest without
that field is a v1 manifest: the verifier computes the fingerprint with the algorithm the manifest claims
(`schemaFingerprintFor`) and reports which one it used. v1's body is preserved as `app.schema_fingerprint_v1()`.

**A property worth stating.** Role attributes and memberships are cluster-global, so changing them changes the
fingerprint of every database on the cluster. That is correct — the power they grant is cluster-wide — but it means
a manifest's fingerprint is only stable while no operator changes roles, and it means any test that grants a role
must do so inside a transaction that is rolled back. A CI run learned that the hard way (AUDIT-A3 §M5).
