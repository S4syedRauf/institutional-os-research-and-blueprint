# ADR-0014: Personal data in the audit ledger — redaction, per-row salt, and erasure

## Status
Accepted. Implementation is task A1 (Batch A, MASTER-BRIEF). Supersedes nothing; amends the image format introduced
by migration 0010 (ADR-0013).

## Date
2026-11-28

## Context
Migration 0010 made every change to `role_grant`, `relationship`, `account`, `tenant_idp`, `org_unit` and `person`
write a row-change event into the hash-chained ledger, with `before` and `after` images built by
`to_jsonb(OLD)` / `to_jsonb(NEW)` (`db/migrations/0010_authz_state.sql` L54–59, written into `detail` at L69–73).

For `person` that means **the full row**, including `given_name`, `family_name` and `date_of_birth` — a minor's
name and date of birth, in plaintext, in a table that by design can never be updated or deleted. Verified on a
real database before writing this ADR:

```
seq | action            | detail
 4  | authz.row.insert  | {"after": {"given_name": "A1", "family_name": "drill",
                             "date_of_birth": "2010-01-02", …}, "source": "seed"}
```

That is a defect with two consequences, and they are different:

1. **Erasure is impossible.** A request to erase a child's record can delete the `person` row; the ledger keeps a
   copy of the name and date of birth forever, in a chain that cannot be rewritten without breaking it. The
   project is aimed at schools in jurisdictions with erasure rights (DPDP, GDPR), so this is not a theoretical
   objection.
2. **A ledger-only leak is a PII leak.** The ledger is the table most likely to be exported, shipped to an anchor
   pipeline, or read by an auditor. It should not be the one table that carries raw personal data.

The constraint that makes this non-trivial: reconciliation (T-1.5) compares the raw tables to the replayed state
by hashing row images. If the ledger simply drops the personal values, reconciliation can no longer tell whether a
name changed behind its back — the control that T-1.5 exists for would be weakened to fix this one.

## Decision

### 1. Redaction happens in the database, in the trigger
Not in the application. The writer that matters — a superuser, a script, a future service — may not use the
application at all, and a redaction the application performs is a redaction an attacker skips. The trigger is the
only place every writer passes through.

### 2. `person` images keep structure and lose values
An event for `person` stores: `id`, `tenant_id`, `org_path`, `created_at`, `pii_erased_at`, and one field,
`pii`, that is a **salted digest** of the personal values:

```
pii := 'sha256:' || hex(sha256( salt || utf8(given_name || '|' || family_name || '|' || coalesce(dob,'')) ))
```

- `salt` is **32 random bytes per row**, generated at insert (`gen_random_bytes(32)`), stored in
  `person.pii_salt`, and **never written to the ledger**.
- A bare sha256 would be worthless here: a date of birth has ~30,000 plausible values and a name is guessable, so
  an attacker with the ledger could enumerate the pair in seconds. The salt is what makes enumeration infeasible
  (2^256 candidates per row), and it lives in a different table from the digest.
- Reconciliation compares this digest instead of the values: a name changed behind the trigger's back still
  produces a different digest, so **the integrity check is not weakened**, only the stored form changes.

### 3. Erasure is a write, not a deletion
`update person set given_name = '', family_name = '', date_of_birth = null, pii_salt = null, pii_erased_at = now()`
is the only erasure the ledger understands, and a check constraint (`person_erasure_shape`) makes a partial
erasure impossible: either the salt is present and the row is live, or the salt is gone and every personal column
is empty. The trigger emits `authz.row.erase` with `"erased": true`, which reconciliation treats as an ordinary
update — the erased row **is** the valid end state, not a hole.

Once the salt is gone, the digests already in the ledger cannot be recomputed or matched to any value: the ledger
keeps an unlinkable fingerprint, the table keeps nothing, and the chain still verifies because erasure is a
lawful append. This is the same argument as crypto-shredding, with the salt as the shredded key — and it is
honest about its limit: it makes the ledger's copy unlinkable, it does not un-write history.

### 4. `account.subject` is stored as a digest; `issuer` is not
`account.subject` is the OIDC `sub`. In this design it is an opaque identifier (a Keycloak subject is a UUID:
~122 bits), so an unkeyed `sha256` is not enumerable and is sufficient: `subject_sha256`. `issuer` is a
tenant-level IdP URL, not personal data, and stays in plaintext because it is useful in an incident.

**If an IdP ever issues a guessable `sub`** (an email address, a roll number), this decision is wrong for that
tenant and the digest must become salted. That is recorded here as a condition, not as a hope; the test asserts
the subject value is absent from the ledger, so a future change that reintroduces it fails.

### 5. Changed column NAMES are recorded, values are not
For `person` updates the event carries `"changed": ["given_name", "date_of_birth"]` — what changed, never what it
became. This is the audit value the plaintext image was accidentally providing.

### 6. History already written is test data, and it is not rewritten
Every ledger row that predates migration 0011 was produced by synthetic fixtures in this repository. Rewriting
them would break the hash chain, which is the one thing the ledger cannot survive; and a "migration" that rewrites
history is exactly the attack the anchor exists to detect. They stay, and this paragraph is the record that they
contain fixture values only.

## Threat model

| Adversary | Capability | Sees personal values? | Why |
|---|---|---|---|
| Reader of the ledger only (export, dump of `audit_event`, an auditor) | `audit_event` rows | **No** | Only salted digests; the salt is in `person`, not in the ledger |
| Reader of the ledger, enumerating | tries all 30k dates × plausible names | **No** | 32-byte per-row salt |
| Reader of the whole database | both tables | **Yes** | Out of scope by construction: the salt must be readable to write the row. This ADR is not encryption at rest |
| Erasure requester | wants the record gone | **Gone from the table; unlinkable in the ledger** | Salt destroyed with the values |
| Someone who restores an old backup | old `person` rows with old salts | Yes, until erased again | A backup is a copy of the past; the restore drill and HARD GATE 1 cover that |

## What is NOT protected
1. **The database as a whole.** Anyone who can read `person` can recompute any digest. The salt defends the
   ledger's copy, not the table.
2. **Values in other tables.** `org_unit.name` is an organisation name; `relationship` carries ids only. A person's
   name typed into an org-unit name would still be stored — that is a data-entry problem, not a ledger one.
3. **Correlation by row id.** The ledger still says "this row id changed at this time". That is the point of the
   ledger, and it is activity metadata, not content.
4. **Application logs.** A request body logged at debug level is a different leak with a different fix (Batch B).
5. **The anchor manifests.** They contain tenant ids and sequence numbers, never row content.

## Consequences
- `person` gains `pii_salt` (32 bytes) and `pii_erased_at`, plus a constraint that makes a half-erasure
  impossible.
- Every writer of `person` must go through the trigger to get a salt: the column is `not null default
  gen_random_bytes(32)`, so an insert that names no salt still gets one.
- `app.authz_projection(tbl, doc)` is the single definition of what an image looks like, used by the trigger, the
  baseline and the diff. One place, so the three cannot drift.
- Reconciliation is unchanged in shape and **not weaker**: it compares digests of the same fields.
- An erasure request is now a supported operation with a documented sequence, a constraint that enforces it, an
  explicit event, and a test that proves the chain still verifies afterwards.
- The redaction is per-table and explicit: a new tenant-scoped table with personal columns must add a branch to
  `app.authz_projection` and a test, or the PII scan test fails for it. Batch C's scope-gap test (C5) makes that
  mandatory.

## Alternatives considered
- **Drop `person` events entirely.** Simplest, and wrong: a change to a person's org path or an erasure would then
  be invisible to reconciliation, and the ledger would silently stop covering a table that T-1.5 promised.
- **Store a bare sha256 of the values.** Reversible by enumeration (a date of birth is a 30k-value space).
  Rejected on the arithmetic.
- **Store a keyed HMAC with a key held outside the database.** Stronger against a full-database reader, but it
  requires the key in every writer's session (including a superuser's psql), and a writer without the key must
  either fail or write an unverifiable digest. The salt-in-row design gets the property that matters here
  (ledger-only leak, erasure) without making writes depend on a secret the database cannot check.
- **Encrypt the PII columns in the ledger.** Then the ledger holds ciphertext that a future key compromise
  decrypts, and reconciliation needs the key. Rejected for the same reason, plus complexity.
- **Redact in the application before writing the event.** An attacker with psql skips it. Rejected.
- **Rewrite existing ledger rows.** Breaks the chain, and is indistinguishable from the attack the anchor detects.
  Rejected; the rows are fixtures and are recorded as such.
