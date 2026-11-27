# AUDIT — A4 (Level 1 micro-audit): the owner's ten proofs, mapped
Base `65c7b53` → commit under audit (this commit). Every item below is a pasted command output.

## M1 Scope
`db/test/authz-state.test.ts` only: the header comment replaced by the ten-proof map, and four new tests under
`describe("authz state: the owner's proofs 4, 5 and 7")` — `owner proof 4` (rogue `tenant_idp`), `owner proof 5`
(reparent an `org_unit`), `owner proof 7` (alter a SECURITY DEFINER function body), `owner proof 7b` (alter an RLS
policy). No product code, no migration, no assertion removed. Test count in that file: 9 → 13.

## M2 The map, and the two places it is not one-to-one
The table at the top of `db/test/authz-state.test.ts` maps each of the ten proofs in `tasks/REVIEW-NOTES.md` to a test
name and a file. Seven map to an existing test. Three had no test of their own and got one (proofs 4, 5, 7). Two
entries are honestly not one-to-one, and the header says so instead of relabelling:

- **Proof 6** asks that after a re-hashed rewrite "the digest at the anchored seq fails". The existing anchor test
  (`proof 2: a fully re-hashed rewrite passes verify_audit_chain() and still fails the anchor check`) asserts
  `anchored_row_mismatch` — the anchored **row hash**. The **digest** half is a different test (`proof 8: the manifest
  carries the digest, and a manifest with a wrong digest is refused`, `authz_state_mismatch`). Both halves exist;
  neither test was renamed to make the table look tidier.
- **Proof 2 / proof 3** of the brief are tests 3 and 2 of the file (numbers were assigned before the list arrived).
  The derived tests keep their original names so earlier audit evidence still resolves.

## M3 Failing first
Proofs 4, 5 and 7 were written against the current code, so "failing first" is shown the only honest way: each new
test was run against a deliberately weakened implementation of the thing it claims to prove. Three mutations, each
applied to the migration source, each reverted (`git status --porcelain db/migrations/` empty afterwards).

**Mutation 1 — `app.authz_baseline()`/`app.authz_state_diff()` no longer read `tenant_idp`** (0011, the
`union all select 'tenant_idp' …` line removed). Expected `owner proof 4` to fail:
```
   × authz state: the owner's proofs 4, 5 and 7 > owner proof 4: a rogue tenant_idp row registered behind the trigger's back fails reconciliation 69ms
     → expected false to be true // Object.is equality
      Tests  1 failed | 12 skipped (13)
```

**Mutation 2 — the v2 fingerprint prints `''` instead of `pr.prosrc`** (0013, function-body input removed).
Expected `owner proof 7` to fail:
```
   × … owner proof 7: altering a SECURITY DEFINER function body changes the fingerprint and the verifier says so 159ms
     → expected '5a664cd83e3263f4a5de8c1f61766855306b2…' not to be '5a664cd83e3263f4a5de8c1f61766855306b2…'
      Tests  1 failed | 12 skipped (13)
```

**Mutation 3 — the v2 fingerprint prints only `p.policyname` instead of `qual | with_check | roles`** (0013).
Expected `owner proof 7b` to fail:
```
   × … owner proof 7b: altering a row-level-security policy changes the fingerprint and the verifier says so 156ms
     → expected '4fb0ad782fb76376a3b60c0c6e36f7520f11f…' not to be '4fb0ad782fb76376a3b60c0c6e36f7520f11f…'
      Tests  1 failed | 12 skipped (13)
```
Proof 5 was not mutation-killed this way: it *did* fail first for a real reason, and the reason was a defect in the
test. See M5.

## M4 Green
```
 ✓ db/test/authz-state.test.ts (13 tests) 4518ms
      Tests  13 passed (13)
```
Full suite and `pnpm verify` tail are in the batch report.

## M5 The defect this task found — in its own new test
The first run of the new block was `12 passed | 1 failed`:
```
owner proof 5: reparenting an org_unit … → expected true to be false
```
The reparent had not happened. The test picked its "child" row with `where parent_id is not null` and its "new parent"
with `where parent_id is null`; the drill seed creates org units whose `parent_id` is uniformly null, so the child
subquery returned NULL and `update org_unit set parent_id = $2 where id = $1` matched **zero rows**. A test that
silently proves nothing is worse than a missing test, so the fix was to make the proof assert its own preconditions
rather than to relax it:

```ts
expect(Number(rows[0]!.n)).toBeGreaterThanOrEqual(2);
const upd = await c.query('update org_unit set parent_id = $2 where id = $1', [rows[0]!.child, rows[0]!.other]);
expect(upd.rowCount, 'the reparent must have changed a row').toBe(1);
```
Now the test fails loudly if the seed ever stops offering two org units. Green afterwards.

## M6 What each new test actually asserts
- **Proof 4**: a `tenant_idp` row inserted with its trigger disabled is reported as `missing_event` and
  reconciliation returns `ok === false`. (The `tenant_idp` identity is its `issuer`, not an `id` — the reconciler keys
  it that way, which is why the mutation in M3 had to touch the union rather than a column.)
- **Proof 5**: a reparent with the trigger disabled yields a `content_mismatch` finding whose `db` is `org_unit`.
  `parent_id` is a real column of the projection, so the change is visible without any special-casing.
- **Proof 7 / 7b**: create-or-replace a SECURITY DEFINER function body / alter a policy's `using` clause, assert
  `app.schema_fingerprint()` moved, and assert the verifier's answer moved with it (`schema_fingerprint_mismatch`),
  all inside `begin … rollback` so nothing leaks to the cluster (the F-A3-1 lesson).

## M7 Limits
- The map proves *a* test exists per proof; it does not prove the proofs are sufficient. Proof 8 remains a
  documented limit by design (the open anchor window), not a gap this task can close.
- Proof 6's two halves are two tests. A reader who wants one test that fails on both counts does not have it; the
  header states this rather than implying otherwise.
- The new tests use the drill seed's data shape. If `seedDrillData` changes, proofs 4 and 5 assert their own
  preconditions and will fail loudly rather than pass vacuously — that is the only protection, and it is deliberate.

## Verdict
**PASS.** One finding, F-A4-1 (a new proof selected its rows with a predicate the seed never satisfies, so it passed
the setup and failed the assertion for the wrong reason), found by running it, fixed by asserting the precondition.
