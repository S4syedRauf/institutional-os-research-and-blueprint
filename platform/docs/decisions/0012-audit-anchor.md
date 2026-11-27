# ADR-0012: External audit anchor — signed hourly heads in an append-only store
## Status
Accepted. Implementation is task T-1.4 (Phase 0c).
## Date
2026-11-27
## Context
Migration 0003 makes `audit_event` append-only and hash-chained: each row hashes the previous row's hash for the same tenant, three triggers refuse `update` and `truncate`, and `app.verify_audit_chain(uuid)` returns the first sequence number whose hash does not match. That detects an edit made by anyone who cannot also recompute every later hash.

It does not detect an attacker who **can**. A database superuser can drop the triggers, rewrite a row, recompute the hashes of every later row, and restore the triggers: `verify_audit_chain` then returns `null` and the ledger is internally consistent and false. The same is true of a restored backup that was silently edited before it was taken, and of a `pg_dump`/`pg_restore` round trip performed by someone with the dump file. The ledger's integrity guarantee is therefore conditional on the database being the only place the truth lives — which is exactly the assumption an insider with superuser rights breaks.

The fix is the standard one: publish a small, signed statement of where each tenant's chain currently ends, somewhere the database superuser cannot write. Any later rewrite of the chain must then disagree with a statement that already exists outside the database.

## Decision
1. **An hourly anchor.** Once an hour, a producer reads each tenant's chain head (`seq`, `hash`) and writes a manifest:
   `{ version, generatedAt, tenants: [{ tenantId, seq, hash }], prevManifestSha256, keyId, signature }`.
   `prevManifestSha256` is the sha256 of the previous manifest **file**, so the manifests form their own chain; deleting or reordering one breaks the sequence. The manifest is signed with **Ed25519** (`node:crypto`, no new dependency) and published as `anchors/<ISO-8601>-<sha256>.json`.
2. **The producer is a separate identity from the API.** It connects as `ios_anchor`, a `nologin` role that can execute exactly one function, `app.audit_heads()` (SECURITY DEFINER, owned by `ios_definer`). `ios_app` is refused. Reading chain heads is not a privilege the application role should ever have, and the anchor role cannot read a single audit row — only heads.
3. **The producer verifies before it signs.** It re-verifies the chain incrementally from the previous manifest's head (`seq > prev.seq`, starting from `prev.hash`), confirms the anchored row still carries the anchored hash, and then walks the chain from genesis as well — because an incremental walk starts *after* the head and therefore never re-derives the head row's own content hash, so an edit to the head row with its hash column untouched would otherwise slip through. If any of that fails, or a tenant's head has moved backwards, **no manifest is written** and the run fails loudly: an anchor that signs a broken chain is worse than no anchor. The full walk is O(n) per tenant per hour; that is the price of not signing a lie.
4. **The publisher is an interface, not a vendor.** `Publisher` has one method, `put(key, bytes)`. Only a **local-directory** implementation ships in this repository; it refuses to overwrite an existing key (append-only by construction). The production implementation (object store with a PutObject-only credential, versioning and object-lock on) is a Gate 2 task and needs the owner's decision on the store; no credential for any store is in this repository.
5. **The verifier is independent of the producer's code path.** It checks, in order: the signature against a public key for the manifest's `key_id`; that `prevManifestSha256` matches the preceding manifest file; that each anchored row still exists in the database with the same `hash`; that the chain from the anchored head **forward** to the current head verifies; that the newest manifest is not older than the staleness bound; and that the set of tenants in the database equals the set in the manifest (a new tenant that has never been anchored is a finding, and so is an anchored tenant that has vanished).
5b. **Two walks, two schedules.** Hourly the producer starts at the anchored seq **inclusive**: it re-derives that row's hash from its content and the `prev_hash` the row stores, requires it to equal the anchored hash, then walks forward — cost proportional to the rows added since the last anchor, and the head-row hole is still closed. Daily it walks from genesis for every tenant, which re-derives every row. `app.verify_audit_from_head()` (migration 0009) is the primitive; `app.verify_audit_chain_from()` (0008) remains the forward-only form. Both walks exist and are tested (`--full-walk` selects the genesis walk); the CI workflow exercises one run per day because it is a smoke test on a re-created ledger, not the production schedule.
6. **The staleness bound is two hours** (two missed hourly runs). Beyond it, the honest interpretation is "we do not know", not "fine": the verifier reports `stale` and the operator treats it as an incident. The bound is a constant in one place, not a scattered timeout.
7. **Anchors are separate from backups.** A backup is a copy of the database and inherits every property of the database, including a rewritten chain. An anchor is a small signed claim about the database that the database cannot alter. Storing anchors in the backup bucket, or with a credential that can also write the database, defeats the entire design.

## Threat model
| Adversary | Capability | Detected? | How |
|---|---|---|---|
| Application user | `ios_app` only: RLS, no `update` on `audit_event` | Yes | Triggers + chain (already true before this ADR) |
| Tenant admin / staff | Grants inside one tenant | Yes | Chain + `ios_app` cannot rewrite hashes |
| Database superuser, opportunistic | Edits a row, forgets the hashes | Yes | `verify_audit_chain` |
| Database superuser, deliberate | Edits a row **and** recomputes every later hash, restores triggers | **Yes** | The recomputed head differs from the last published anchor, and the anchor's hash is not in the database's gift |
| Database superuser, deliberate, patient | Same, then also edits the anchor store | Yes, if the store credential is not the DB credential (decision 4/7) | Append-only store + `prevManifestSha256` chain |
| Backup thief | Edits a dump, hands it back for restore | Yes | Anchor heads are outside the dump; the restored chain cannot produce the anchored hash for the anchored seq |
| Attacker with both DB write and anchor write | Rewrites history and republishes anchors | **No** | Out of scope: this requires two credentials that decision 4 and HARD GATE 2 keep apart |
| Clock manipulation on the producer | Signs a manifest with a false `generatedAt` | **No** (partly) | `prevManifestSha256` still orders the manifests; staleness is computed from the file order, not only the timestamp |

## The interval window, stated plainly
The anchor is **hourly**, so the ledger is only externally witnessed up to the last anchor. Concretely:
- An event written at 10:59 is anchored at 11:00. An event written at 11:01 is not externally witnessed until 12:00.
- An attacker who rewrites the chain **and** completes the rewrite inside the same window, before the next manifest is published, leaves no contradiction: the next anchor will faithfully sign the rewritten head. The window is therefore **up to one hour of unwitnessed history**, plus however long the rewrite takes.
- Detection of a rewrite that happened before the last anchor is immediate; detection of one inside the open window is **not possible by this mechanism**, only by other means (application logs, the operator's own records).
- Shortening the window (15 minutes, 5 minutes) narrows this at the cost of more manifests and more signer runs. It is a one-line change to the schedule; one hour is the Phase 0c default because it is the cheapest interval that still bounds exposure to "the last hour" and keeps the synthetic-data workflow's runtime trivial.

## What is NOT detected
Stated so nobody reads more into a green anchor than it says:
1. **Rewrites inside the open window** (above).
2. **A rewrite of history together with the anchor store**, by an attacker holding both credentials (out of scope by design; the mitigation is credential separation, not cryptography).
3. **Deletion of the anchor store.** No manifests means the verifier cannot say "nothing happened"; it says `no_anchor`, which is a finding, but the verifier itself cannot prove deletion versus never-having-run. The workflow's own run history is the only witness to that.
4. **Loss of the database itself.** An anchor proves a head existed; it does not restore a single row. Availability is the backup drill's job (T-1.3), not this.
5. **A lie that was true when signed.** If an attacker writes a false event *forward* (append-only, correct hashes), every anchor will sign it happily. Anchoring proves the ledger was not rewritten; it does not prove the events in it are truthful. That is a different control (segregation of duties, review).
6. **Reads.** Anchoring says nothing about who read what.
7. **Non-audit tables.** `person`, `account`, `role_grant` are not anchored by *this* control. An edit there that leaves the ledger untouched is invisible to the anchor. Since T-1.5 (ADR-0013) those six scoped tables write their own row-change events, and the manifest carries a per-tenant digest of the raw rows plus a schema fingerprint, so the gap is now covered by reconciliation and by manifest v2 — but the coverage is a different mechanism, and ADR-0013 §"What is NOT detected" states where it stops.

## Restore and rollback procedure
A restore is, from the ledger's point of view, indistinguishable from a truncation attack: the database comes back with a head that is **behind** the last anchor. The verifier must not be taught to accept that quietly, and an operator must not "fix" it by deleting anchors.

1. **Restore as usual** (`ops/backup-restore-drill.sh`, T-1.3). The drill already proves the restored chain verifies internally.
2. **Run the verifier.** Expect a finding: `head_behind_anchor` for every tenant whose anchor is newer than the restored head. This is the correct, expected output after a restore, and it is also what a truncation attack looks like — which is why the next step exists.
3. **Record the rollback explicitly**, in the same append-only store, as a signed manifest carrying `rollback: { fromSeq, toSeq, reason, approvedBy }`, signed by the same key, published before the restored database takes traffic. This is the only way a legitimate rollback is distinguished from an attack: the operator asserts it, out loud, in the store.
4. **Re-anchor immediately** after the rollback manifest: the next hourly run anchors the restored head, and `prevManifestSha256` chains from the rollback manifest.
5. **The gap is permanent and visible.** Events between the restored head and the pre-restore head are gone; the anchors for them remain. A future verifier sees a signed rollback manifest and the anchors it supersedes, and can state exactly how much history was lost.
6. **Rollback of the anchor store itself is not supported.** Manifests are never deleted or rewritten, including during an incident. A wrong manifest is followed by a correcting one, never replaced.

Step 3 is implemented: `scripts/anchor-acknowledge.ts` publishes a **signed** manifest whose tenants are the restored heads and whose `rollback` block records `from` (the heads that were lost), `reason`, `approvedBy` and `acknowledgedAt`. It refuses when nothing actually moved backwards, so an acknowledgement cannot be issued "just in case" and then reused to make a future truncation look routine. The verifier accepts a shorter history only because the acknowledgement manifest **is** the latest manifest; an unacknowledged truncation still reports `head_behind_anchor`, and an acknowledgement naming a head the database does not hold still fails (`anchored_row_missing` / `head_behind_anchor`). Deleting anchors to make a restore pass remains a data-integrity incident in its own right.

### Amendment (2026-11-28, T-1.5 item 0): the acknowledgement is signed by a SEPARATE key role
As first written, step 3 said "signed by the same key". That was wrong, and T-1.5 item 0 found it. The producer
key lives on the host that anchors, next to the database it anchors. If that key can also sign a rollback
acknowledgement, then anyone who can compromise the anchoring host can (a) truncate the ledger, (b) publish an
acknowledgement saying the truncation was an approved restore, and (c) be believed. The signature would verify
perfectly — it would just be the wrong signer. A control whose entire purpose is to require a human decision must
not be executable by the machine being supervised.

The decision, now enforced:

- **A second Ed25519 key pair with a different key id, held offline** ("the rollback key") signs acknowledgement
  manifests. It is not on the host, not in the repository, not in CI. ADR-0013 §5 restates the rule from the
  authorization-state side.
- The verifier reads an **allow-list** of acknowledgement key ids from `rollback-key-ids.txt` in the public-keys
  directory. Absent or empty means **nothing** is authorised (fail closed). A manifest carrying a `rollback` block
  whose key id is not listed fails with `rollback_key_not_authorized:<keyId>:<key>` **even though its signature
  verifies** against a published public key: being able to sign is not the same as being allowed to excuse a
  rollback.
- Proven in `db/test/anchor.test.ts`: "an acknowledgement signed with the PRODUCER key is refused although its
  signature verifies", alongside the same rollback accepted when signed by the offline key — so the check is about
  the key role, not about refusing acknowledgements.
- Cost, stated plainly: a legitimate rollback now needs the offline key, so whoever holds it must be reachable
  during an incident. That is the point. If nobody can produce the key, the correct outcome is a restore that
  reports `head_behind_anchor` until a human signs — not a system that quietly forgives itself.

## Metadata in the manifest, and who holds what
A manifest contains tenant ids and per-tenant sequence numbers. That is activity metadata: it says how much happened in each institution and when. It is acceptable **only** in a private, append-only bucket readable by the operator. If manifests are ever published publicly for transparency, they must carry per-tenant salted ids (or be split per tenant) instead — a decision for that day, recorded here so it is not discovered later.

The owner's defaults (D4, accepted 2026-11-28):
- **Store:** an S3-compatible bucket with **Object Lock in compliance mode** (AWS S3 or Backblaze B2 both support it; Cloudflare R2's equivalent is to be checked before choosing it), in a **different account** from the VPS and from the backup bucket.
- **Credentials:** the host holds a **PutObject-only** key for the anchor bucket. The Ed25519 signing key is separate from every storage credential, generated offline, private half in a password manager or hardware token.
- **Three credentials, two accounts, minimum:** (1) the VPS and database, (2) the backup bucket, (3) the anchor bucket.
- **Stated plainly:** if one person holds every credential, that person can alter history and its witness. Until a second human holds the anchor account (or a read-only verifier copy), the anchor protects against a compromised *database* and against an opportunistic DBA — not against the owner. That is written down here rather than implied.

## Key rotation
- Every manifest carries `keyId`. Public keys live in a directory keyed by id (`ANCHOR_PUBLIC_KEYS_DIR`); the private key is read from a file path or an environment variable and is **never** in the repository, never in the database, and never in the backup.
- Verification uses the key named in the manifest, so old manifests stay verifiable after a rotation. An unknown `keyId` is a failure, not a skip.
- Rotation procedure: generate a new Ed25519 key pair; publish the new public key; run one manifest with the new key (its `prevManifestSha256` chains to the last old-key manifest, so the transition is itself anchored); keep the old public key for as long as any manifest signed with it is retained (indefinitely, since manifests are append-only).
- **A rotation is not a reset.** An attacker who can force a rotation gains nothing: the chain of `prevManifestSha256` still has to pass through the old key's manifests.
- Key compromise is handled like any other incident: publish a manifest signed by the compromised key **and** a statement signed by the new key, keep both public keys, and treat every manifest between the compromise and the rotation as untrusted. There is no way to re-sign history, and no attempt is made to.

## Alternatives Considered
- **Anchor into a public transparency log** (e.g. an append-only Merkle log with witnesses). Stronger (third-party witnessing, no credential to steal), and a natural Gate 2/3 upgrade. Rejected for Phase 0c: it needs an external service and a network dependency in CI, and the brief forbids new dependencies.
- **Write the head into an external timestamping authority.** Same shape, weaker ordering, and adds a vendor.
- **Anchor every write (synchronous).** Turns every audit write into a network call to a store; availability of the ledger would depend on the store. Rejected: the audit path must not gain a remote dependency.
- **Anchor into a second database.** A second database with the same class of superuser is not an independent witness; rejected.
- **Publish only the head hash (no manifest).** Cheaper, but gives no per-tenant heads, no ordering between manifests and no place to record a rollback.

## Consequences
- A new role (`ios_anchor`) and one SECURITY DEFINER function exist whose only purpose is to read chain heads. `ios_app` cannot call it (tested).
- A **daily** workflow (`.github/workflows/audit-anchor.yml`) runs on synthetic data with an ephemeral key, a local-directory publisher and a temporary store, so the mechanism is exercised in CI without any real credential. The workflow's artifacts are the manifests and the verifier's report. It is labelled a **smoke test**, not an hourly anchoring service: see "Why daily and not hourly" below.
- **Why daily and not hourly (T-1.4 close-out, item 3).** The review asked for either cross-run manifest continuity or an honest relabel; the relabel is correct, and the reason is not scheduling. The synthetic ledger is **re-created on every run**, so a store persisted from the previous run would anchor rows that no longer exist in the database. The producer refuses such an anchor (`audit_chain_broken` at the anchored seq) — correctly, because a manifest pointing at a ledger that has been replaced witnesses nothing. Persisting the store while re-creating the ledger manufactures a chain instead of witnessing one; that was tried, it failed exactly this way (run 46057532816), and the store persistence was removed rather than taught to tolerate a mismatched head. Cross-run continuity is therefore proven where the ledger genuinely persists: `db/test/anchor.test.ts`, "a second producer PROCESS chains to the first manifest and walks from the anchored row", which runs the producer twice as separate OS processes over one database and asserts both that the second manifest names the sha256 of the first file and that its walk started at the anchored seq. The workflow's job is the mechanism (producer, signature, verifier, inclusive walk, negative control), not continuity.
- Verification is a **pull** operation: nothing in the API knows an anchor exists. That is deliberate — the API must not be able to fail open because the anchor store is unreachable.
- The owner's hard gate stands: **no real tenant data** until the anchor store is a genuinely append-only store with a PutObject-only credential, separate from backups, and one verification has passed against it (HARD GATE 2, `tasks/todo.md`).
