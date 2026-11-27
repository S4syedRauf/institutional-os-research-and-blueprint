# AUDIT — Batch A (Level 2 mechanical)

Generated: 2026-11-27T22:42:39+00:00

Branch: `batch-a-ledger-safety` · HEAD: `b3e2b63` · baseline: `a4c26a1` (feat(db): T-1.5 authz-state integrity — row-change ledger, reconciler, manifest v2)

## Mechanical checks (scripts/self-audit.sh)


## Verdict (mechanical)

**FAIL** — 2 mechanical failure(s). Per 0.11 the failure loop applies before this batch merges.
- **FAIL** G1 SYNC: working-tree-dirty untracked-files
```
?? platform/tasks/audits/AUDIT-BATCH-A.mdtasks/audits/AUDIT-BATCH-A.md
```
- **PASS** G2 CLEAN-ROOM: a fresh clone of origin/batch-a-ledger-safety passes pnpm verify
```
=== [8] git status --porcelain is empty
--- ok: working tree clean

VERIFY OK: 8 steps, b3e2b63
```
```

```
- **FAIL** G3 CI: not every workflow on b3e2b630ed0bea3e4be2fa40de13d6de3c8984b0 is green (or none has run)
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
