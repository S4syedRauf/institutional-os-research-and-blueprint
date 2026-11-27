# AUDIT — Batch A (Level 2)

Generated: 2026-11-27T23:17:08+00:00

Branch: `batch-a-ledger-safety` · HEAD: `6dbd7c5` · baseline: `a4c26a1` (feat(db): T-1.5 authz-state integrity — row-change ledger, reconciler, manifest v2)

## Mechanical checks (scripts/self-audit.sh)


## Verdict (mechanical)

**PASS** — 0 mechanical failures. The judgement sections (J1–J6) follow below.
- **PASS** G1 SYNC: clean tree, HEAD == origin/batch-a-ledger-safety
- **PASS** G2 CLEAN-ROOM: a fresh clone of origin/batch-a-ledger-safety passes pnpm verify
```
=== [8] git status --porcelain is empty
--- ok: working tree clean

VERIFY OK: 8 steps, 6dbd7c5
```
```
46081270208 platform-ci completed/success
VERDICT OK
```
- **PASS** G3 CI: every workflow on 6dbd7c5c6051cb1d17d1b4fdbeb03239dfa9190d is green
- **PASS** G4: only added migrations since a4c26a1
```
A	platform/db/migrations/0011_pii_redaction.sql
A	platform/db/migrations/0012_authz_replay_setbased.sql
A	platform/db/migrations/0013_schema_fingerprint_v2.sql
```
```
upgraded: d1b3661c9cf85fe0752defa6028463086cd75302861a1813b339ef3ad9ab0fe5
fresh:    d1b3661c9cf85fe0752defa6028463086cd75302861a1813b339ef3ad9ab0fe5
```
- **PASS** G9: fresh and upgraded schemas have the same fingerprint
- **PASS** G5: no removed assertions, no .skip/.only, no continue-on-error in the batch diff
- **PASS** G5: no .skip/.only anywhere in db/, apps/, scripts/
```
proven=12 failing=0 unverified=3
```
- **PASS** G6: trust report failing = 0 (proven=12 failing=0 unverified=3)
```
rls_not_forced: none
```
- **PASS** G7: RLS forced and policied on every tenant-scoped table, ios_app least-privilege, audit triggers enabled, every chain intact
```
  digest version 1; schema fingerprint d1b3661c9cf85fe0…
AUTHZ STATE RECONCILES: 0 tenant(s), 0 rows, 0 findings
```
- **PASS** G7: reconciliation on a fresh migrated database reports zero findings
- **PASS** G8: no dependency added or changed (lockfile: unchanged)
- **PASS** G8: no key material or password literals in the diff

---

# Judgement (J1–J6)

Written by hand on top of the mechanical output. The mechanical half can only measure; this half says what the
measurements mean, and what they do not.

## J1 — Requirement traceability

| Brief item | Requirement | Artifact | Evidence |
|---|---|---|---|
| 0.2 / A0 | one local gate, nothing pushed unless it exits 0 | `scripts/verify-all.sh`, `pnpm verify` | `VERIFY OK: 8 steps, 6dbd7c5` (tail below), run before every push |
| A1 | no plaintext personal values in the ledger; salted per-row digest; erasure story written and enforced | `db/migrations/0011_pii_redaction.sql`, `docs/decisions/0014-pii-in-the-ledger.md`, `db/test/ledger-pii.test.ts` (8) | `Tests 8 passed (8)`; A-a scan below returns 0; A-b walkthrough below |
| A2 | set-based replay, differential vs the old quadratic body, 110k rows < 30 s, EXPLAIN in the ADR | `db/migrations/0012_authz_replay_setbased.sql`, `db/test/sql/authz_replay_oracle.sql`, `db/test/authz-replay-differential.test.ts`, `docs/decisions/0015-set-based-replay.md` | A-c and A-d below; `Tests 2 passed (2)` |
| A3 | fingerprint v2: memberships, role attributes, `proacl`; v1 manifests still verified as v1 | `db/migrations/0013_schema_fingerprint_v2.sql`, `db/test/schema-fingerprint-v2.test.ts` (5), `scripts/anchor-lib.ts` | A-e below; `Tests 5 passed (5)` |
| A4 | the owner's ten proofs mapped to test names, missing ones added failing first, honest where a test checks something else | `db/test/authz-state.test.ts` header table + 4 new proofs, `tasks/audits/AUDIT-A4.md` | `Tests 13 passed (13)`; three mutation kills pasted in AUDIT-A4 §M3 |
| 0.5 | failing first, mutation per security test, one negative proof per control, no weakened assertions | every audit file | G5: no removed assertions, no `.skip`/`.only`, no `continue-on-error` |
| 0.3 | one branch, commit per task, CHANGELOG + PROGRESS in the same commit, CI watched at each boundary | `batch-a-ledger-safety` | commits `a149077 b279baf d8bdbf6 2e4bcf1 8a21293 2e07ae5 65c7b53 42713dc be17912 b3e2b63 a028621 37b1a82 6dbd7c5` |

Nothing in Batch A touches a blueprint feature (W1–W11): the diff is migrations 0011–0013, tests, scripts and docs.

## J2 — Claims check

- **"No personal values in the ledger"** — checked by scanning the whole ledger of a freshly seeded database, not by
  reading the migration. Result 0 (A-a). The claim holds for trigger-written events.
- **"Erasure is honoured"** — walked end to end (A-b): one `authz.row.erase` event, chain verifies, reconciliation
  reports `0 findings`, the salt is gone, the projection reads `"pii": "erased"`.
- **"Replay is fast enough at 110k rows"** — measured, not asserted: 3,015 ms (A-d). The claim in the CHANGELOG is the
  measured number at the measured size, and nothing else.
- **"The verifier accepts v1 manifests"** — a v1 manifest is verified with the v1 algorithm and reports
  `fingerprintVersion: 1` (A-e). The claim is narrower than "backwards compatible": a v1 manifest verified against a
  changed v2 schema will report a mismatch, which is the honest answer and is recorded in ADR-0013's amendment.
- **Trust report** — `proven=12 failing=0 unverified=3`, identical to the committed file (G6). The three unverified
  checks are Gate 0 items not yet built (config versioning, consent, classification); none of them is claimed done.
- **One claim that was wrong and is now corrected**: the A4 test file's own describe title said "the ten derived
  proofs" while the file held nine. Fixed in this batch; the count is now checked by the file's test run (13 = 9 + 4).

## J3 — Red team (Batch A specific)

Three attempts, all run on a real seeded database (`ios_rt_a`), all pasted below in A-a…A-e's neighbours:

1. **Edit a `person` row directly with the trigger disabled** (the "superuser with a psql prompt" attack).
   Result: caught. `content_mismatch: person 043f3743…`, `AUTHZ STATE DOES NOT RECONCILE: 2 finding(s)`.
2. **Grant `ios_anchor` to a role nobody is watching** (privilege creep outside the app).
   Result: caught. Fingerprint `d1b3661c…` → `490bdf75…` → back to `d1b3661c…` after the revoke.
3. **Replay an event sequence that ends in delete-then-reinsert of the same row id** (the fold's classic bug: keeping
   the delete, or merging two images). Result: correct. `fold rows 8 / oracle rows 8 / differences 0`, the row appears
   once with the re-inserted role `group_admin`.

What the red team did **not** beat, and what it did not try: it did not attempt an attack inside the open anchor
window (proof 8 — a documented limit, not a defect), and it did not attempt to forge a manifest signature (no private
key exists in the repo or the sandbox).

## J4 — Documented limits (carried forward, unchanged)

- The anchor window: a change plus a matching forged event between anchors is not detected (proof 8, ADR-0012).
- The fingerprint is cluster-global: granting a role membership changes it for every database on the cluster (F-A3-1).
- Reconciliation compares raw rows, not effective access; it cannot see a change that also rewrote the row's own
  digest input without touching the row (it would have to touch the row).
- `account.subject` is an unkeyed sha256 because an OIDC `sub` is high-entropy; if an IdP ever issues an email as
  `sub`, that branch must become salted (ADR-0014 §4). Not enforced by code, recorded as an assumption.
- **Open, not a limit: F-A4-3 below.** The drill's probe fails intermittently under full-suite parallelism.

## J5 — Regression sweep

- Root suite: `Test Files 26 passed (26)` / `Tests 270 passed (270)` (was 251 at the batch base; +19: A1 8, A2 2,
  A3 5, A4 4).
- Web suite: `Test Files 12 passed (12)` / `Tests 77 passed (77)`.
- Trust report: 12 proven / 0 failing / 3 unverified, unchanged in kind from the base (12/0/3), with
  `authz-state-integrity` growing from 33 to 37 covering tests.
- Web build, `pnpm audit --prod --audit-level high`: clean. Lockfile unchanged (G8).
- Fresh vs upgraded fingerprint equal (G9): `d1b3661c9cf85fe0…` on both.

## J6 — Assumptions

1. The ten proofs in `tasks/REVIEW-NOTES.md` are the owner's final list; the map in `db/test/authz-state.test.ts`
   is only as complete as that list.
2. "110k rows / 1.1M events" is the sizing the brief named; the 30 s target is met with 10× headroom at that size and
   nothing is claimed beyond it.
3. The drill's intermittent failure (F-A4-3) is a harness/parallelism defect, not a product defect: the check itself
   fired correctly every time it fired, and 6 consecutive isolated runs of the same file pass. This is an assumption
   until someone reproduces it with the new diagnostic in the message.
4. `ios_rt_a`/`ios_rt_b` are throwaway databases on the local cluster; the evidence below is from them.

---

# Batch A additions (A-a … A-e)

## A-a — Ledger PII scan: empty

```
 events scanned                                          | 64
 events whose detail contains a person name as a VALUE   | 0
 events whose detail contains a date_of_birth as a VALUE | 0
 events whose detail has a PII key                       | 0
```
and the projection that *is* stored for a person:
```
 {"id": "2fc29bb8-…", "pii": "sha256:3277a40cdc…", "org_path": "grp.c1", "tenant_id": "…d11a",
  "created_at": "…", "pii_erased_at": null}
```
**Method note, because the first attempt was wrong.** A `detail::text LIKE '%'||given_name||'%'` scan reported 28
matches. All 28 were false positives: the drill seed's names are `A1`, `A2`, `drill`, so the substring matched the word
`drill` inside `https://idp.drill.invalid/...`. The scan above compares whole JSON scalar values via
`jsonb_path_query`, which is the only form of "these values appear nowhere" that a short name cannot defeat.

## A-b — Erasure walkthrough

```
 digest before erasure: sha256:8ee56a665681e3178…
 erasure event: authz.row.erase changed=["date_of_birth", "family_name", "given_name", "pii_erased_at", "pii_salt"]
 chain verifies: yes (no break)
 projection now: {"id": "043f3743-…", "pii": "erased", "org_path": "grp.c1", "tenant_id": "…d11a", …,
                  "pii_erased_at": "2026-11-27T23:21:57.974844+00:00"}
 salt still in the row: no
```
and on a clean database (so nothing else can be blamed):
```
 erased events: 1
 tenant …d11a: head 34, 30 rows, no diffs, unattributed=0 -> ok
 tenant …d11b: head 9, 6 rows, no diffs, unattributed=0 -> ok
AUTHZ STATE RECONCILES: 2 tenant(s), 36 rows, 0 findings
```
The first attempt at this walkthrough failed with `null value in column "given_name" … violates not-null constraint`:
the protocol is empty strings plus a nulled salt, not nulls, and it needs `app.write_source = 'erasure'` for the
trigger to write the explicit erase event. Recorded because the audit should show the failed attempt too.

## A-c — Differential replay, with the mutation result

From `tasks/audits/AUDIT-A2.md` (unchanged since, and the test is still in the suite):
- 5 fixed seeds × 3 tenants × 40 operations (inserts, updates, deletes, re-inserts), 4 sequence bounds per seed.
- Fold and oracle compared row-for-row and digest-for-digest: identical in every case.
- **Mutation**: the fold made to keep the FIRST event per row instead of the last → the differential test fails
  (`Tests 1 failed | 1 passed (2)`), which is what makes the comparison a test rather than a ceremony.
- Red-team 3 above is the same property checked by hand on a hand-built sequence: `differences 0`.

## A-d — Replay performance and the plan

```
 110,000 distinct rows / 1,100,001 events -> replayMs 3015, replayDigestMs 3023
 EXPLAIN (ANALYZE, BUFFERS): Index Scan using audit_event_authz_fold_idx -> Unique
   cold 7,650 ms / warm 3,015 ms
 anchor-step reconcile at 110k: AUTHZ STATE RECONCILES: 1 tenant(s), 110001 rows, 0 findings (11.769 s)
 restore drill at 123 MB / 1,280,017 rows: DRILL CHECK OK, authz reconciled in 26986 ms
```
Target was < 30 s at 110k rows; measured 3.0 s warm. Not tuned after the first run (ADR-0015 records the plan).

## A-e — Fingerprint v2 proofs, and a v1 manifest still verifying as v1

From `tasks/audits/AUDIT-A3.md`:
```
 red run (v2 pointed at the v1 algorithm): Tests 3 failed | 2 passed (5)
 green: Tests 5 passed (5)
   ✓ a v1 manifest (no schemaFingerprintVersion) is verified as v1 and says so
```
Live, on `ios_rt_a`:
```
 before   d1b3661c9cf85fe0752defa6028463086cd75302861a1813b339ef3ad9ab0fe5
 after    490bdf75d42e85ee454647a1facdcfef36e7e62146e7def434e53de03aabf60c   (grant ios_anchor to rt_intruder)
 version  2
 restored d1b3661c9cf85fe0752defa6028463086cd75302861a1813b339ef3ad9ab0fe5   (revoked)
```

---

# Findings

| ID | Task | Finding | Status |
|---|---|---|---|
| F-A1-1 | A1 | `record "old" has no field "pii_salt"` — the rewritten trigger read a person-only column on all six tables | fixed (read it through the jsonb image) |
| F-A1-2 | A1 | `digest_mismatch` — the live side of reconciliation was not projected, so every person row looked changed | fixed (§7 of 0011 projects both sides) |
| F-A3-1 | A3 | A test granted `ios_anchor` outside a transaction; role membership is cluster-global, so every database's fingerprint changed mid-drill and CI's restore drill failed | fixed (mutating proofs now run in `begin … rollback`) |
| F-A4-1 | A4 | The new reparent proof selected its rows with a predicate the seed never satisfies, so it proved nothing while appearing to pass its setup | fixed (the proof now asserts `rowCount === 1`) |
| F-A4-2 | A4 | `self-audit.sh` G1 failed on the report it was writing; G3 swallowed `gh`'s stderr and called an empty answer "no runs" | fixed (G1 ignores exactly that path; G3 retries and prints stderr) |
| F-BATCH-A-1 | batch | G3's real root cause: on a TTY `gh` colourises even `--json`, so the JSON began with ANSI escapes and `json.load` raised `JSONDecodeError` at char 0 — the gate was failing because of terminal colour | fixed (`NO_COLOR=1 CLICOLOR=0 TERM=dumb`, plus an escape-stripping parser) |
| **F-A4-3** | **batch** | **The restore drill's audit probe fails intermittently under full-suite parallelism** (`audit_probe_failed:probe seq 99, expected 347`), 2 occurrences in ~7 full-suite runs, never in 6 isolated runs of the same file. The diagnostic now reports the database, role, tenant context, row count and head so the next occurrence is a diagnosis. **Open.** | **open — recommendation 1** |

# Verdict

**PASS-WITH-RECORDED-MINORS.** Every mechanical check (G1–G9) passes on `6dbd7c5`; every requirement in the batch
has an artifact and a pasted proof; the three red-team attempts were all caught. The minor is F-A4-3: an intermittent
failure of a security check's *harness* under parallel load, which has never produced a false pass (it fails loudly,
never silently) and has not been reproduced in isolation. It is the first thing Batch B should close, because a
security test that fails one run in three teaches people to re-run instead of read.

**F-A4-3, what was ruled out after the audit was written.** Two things were proven on a scratch database, so the next
person does not have to prove them again:
1. The ledger's `seq` allocation is **not** RLS-dependent. As `ios_app`, with a tenant and actor context, `select
   count(*) from audit_event` returns 0 rows (the read policy is actor-scoped) and the trigger still assigns
   `seq = head + 1` (measured: assigned 72, true head 72). So the trigger sees the whole tenant and the anomaly is not
   a filtered `max(seq)`.
2. A wall-clock `durationMs` of `-121` in CI was a backwards NTP step between the bash process that records the start
   and the node process that finishes, not a slow drill. Durations are now clamped at 0 and the clamp is named in the
   code.
What remains open is narrower than it was: the probe's insert occasionally lands with a `seq` that belongs to a
different, smaller history, while the restored head says otherwise. The probe's diagnostic now also prints the tenant
of the row it actually sees, which is the next thing to read.

**One disclosure about this audit's own evidence.** The audit was generated on `6dbd7c5`, whose CI run
(`46081270208`) was green first time. The final commit of the batch (`4dc9e95`, docs only) was red on its first CI
attempt (`46082486088`) because of F-A4-3 — the trust-report step re-runs the whole suite, so the drill got a second
chance to flake — and green when the failed job was re-run. That is stated here rather than left for someone to find
in the run history: a batch that closes on a re-run is closing on a known minor, not on a clean sweep.
