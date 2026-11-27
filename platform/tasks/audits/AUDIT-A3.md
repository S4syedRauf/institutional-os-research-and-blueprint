# AUDIT — A3 (Level 1 micro-audit): schema fingerprint v2
Base `2e07ae5` → commit under audit (this commit). Every item below is a pasted command output.

## M1 Scope
`db/migrations/0013_schema_fingerprint_v2.sql` (new), `db/test/schema-fingerprint-v2.test.ts` (new, 5 tests),
`scripts/anchor-lib.ts` (version-aware producer + verifier), `scripts/authz-state-lib.ts` (version-aware digest
verifier). No applied migration edited; `app.schema_fingerprint()`'s v1 body is preserved as
`app.schema_fingerprint_v1()` rather than rewritten in place.

## M2 Failing first, and the mutation
The red run is the v1 algorithm itself: 0013's `app.schema_fingerprint()` temporarily made to return
`app.schema_fingerprint_v1()`.
```
   × is stable when nothing changes, and reports its version
   × moves when ios_anchor is granted to a role that is not named ios_*
   ✓ moves when a role attribute changes (and back when it is restored)
   × moves when EXECUTE on an anchor function is granted to ios_app
   ✓ a v1 manifest (no schemaFingerprintVersion) is verified as v1 and says so
      Tests  3 failed | 2 passed (5)
```
Restored, then green: `Tests 5 passed (5)`, full suite `Test Files 26 passed (26) / Tests 266 passed (266)`.

**Honest note on proof 2.** "Altering a role attribute changes the fingerprint" already held in v1, because v1
printed the four attributes of every `ios_*` role. It is kept as a regression guard, not presented as a new
detection. The two proofs v1 genuinely could not pass are the membership proof (v1 only listed the roles an
`ios_*` role is a MEMBER of, so `grant ios_anchor to a_new_role` was invisible) and the ACL proof (v1 never read
`proacl`).

## M3 Test integrity
No assertion weakened. The three mutating proofs now run inside a transaction that is **rolled back**, which is
strictly stronger than a compensating `REVOKE`: nothing leaks to the cluster if the test aborts.

## M4 The compatibility requirement
A manifest without `schemaFingerprintVersion` is a v1 manifest. The verifier computes the fingerprint with the
algorithm the manifest claims (`schemaFingerprintFor`), and reports `fingerprintVersion` in its result, so
"verified" is never ambiguous:
```
   ✓ a v1 manifest (no schemaFingerprintVersion) is verified as v1 and says so
```
The digest format stays 64 hex characters; the version travels as its own field.

## M5 A real defect this task found — in my own tests, through CI
CI run `46074064927` failed the restore drill with:
```
  check failed: anchor_check:schema_fingerprint_mismatch:manifest=5e98bf992b82:db=6aedf88b1061
```
The cause was **not** the fingerprint being wrong: it was the A3 membership proof granting `ios_anchor` to a new
role **outside a transaction** while the drill test was comparing a manifest's fingerprint with a restored copy.
A role membership is cluster-global, so for a few hundred milliseconds every database on the cluster had a
different fingerprint — the control working exactly as designed, against an unrelated test.

Fixed by making the mutating proofs transactional (`begin … rollback`), not by relaxing the check and not by
removing the membership from the fingerprint. Recorded here because "a security check produced a false positive"
is the kind of thing that later gets silenced instead of understood.

## M6 What v2 adds, precisely
- `pg_auth_members` for **every** membership touching an `ios_*` role, in both directions, with `admin_option`.
- Role attributes printed as their own line (`super=`, `bypassrls=`, `canlogin=`, `inherit=`), so a change cannot
  hide inside a `concat_ws` format change.
- `proacl` for every function in `public`/`app`; `NULL` is printed as `<default>` rather than skipped, because
  revoking a default grant is as much a change as adding one.
- Everything v1 covered (policies, function bodies, trigger defs with `tgenabled`, table privileges, role rows).

## M7 Limits
- The fingerprint covers the schema, not the data. A superuser who edits rows with the trigger disabled and
  re-enables it before the next reconciliation is still caught by reconciliation, not by the fingerprint.
- It is cluster-global by design: granting a membership changes the fingerprint of every database on the cluster.
  That is correct (the power is cluster-wide), but it means a manifest's fingerprint is only stable while no
  operator changes roles.
- A v1 manifest verified against a v2 database compares the v1 algorithm's digest, which will differ if the schema
  changed in between — the verifier reports a mismatch at v1, which is the honest answer.

## Verdict
**PASS**, with one finding (F-A3-1: cluster-global role state mutated outside a transaction by a test → false
positive in the drill) found by CI and fixed at the source.
