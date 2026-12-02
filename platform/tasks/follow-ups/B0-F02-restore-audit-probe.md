# B0-F02 — Restore/rollback audit-probe mismatch

Status: PARKED for separately authorized B0/S2 drill investigation. Not repaired by the B0 re-stamp; not permission to start B1 or merge PR #4.

## Actual observation

The documentation-only head `b81d460d9462c5a8c9afb9fde212915c1df7c8fd` produced genuine PR run https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/46976217252. Both jobs failed their trust-report equality gates. Typecheck, lint and the initial root/web execution passed (281/78, `UNIT EXIT STATUS: root=0 web=0`). The workflow's existing `pnpm trust:report` invocation produced the subsequently uploaded root report with 280 passed / 1 failed, web 78 passed; this is not an agent-requested rerun.

The failed test is `db/test/restore-drill.test.ts > restore drill a restore from a dump older than the anchor fails the anchor check until the rollback is acknowledged`. Its acceptance at line 333 expects the acknowledged rollback drill exit status 0, but receives 3. The raw error is:

```text
check failed: audit_probe_failed:probe seq 99, expected 232: the chain did not continue
AssertionError: ... expected 3 to be +0 // Object.is equality
at .../platform/db/test/restore-drill.test.ts:333:42
```

The actual drill diagnostics name the restored scratch DB `ios_drill_1796247540_15079`, role `ios_app`, tenant `00000000-0000-4000-8000-00000000d11a`, and the same visible-row tenant. The diagnostic query runs after commit and therefore has empty transaction-local GUC context; that fact does not establish the cause of the earlier sequence mismatch.

The committed and fresh failed-run browser digests are both `c952dd5ffb53abcaff3bc6e2f6d0e0732a366f88a6c98b97819eea1bf1ec3209`. Fresh Chromium has 7 passed, 0 failed/skipped/retries/flaky, with both negative controls. browser-signin remains proven with 11 matches. Live trust is 10 proven / 2 failing / 3 unverified; restore-drill and authz-state-integrity share the failed rollback test. This is not another stale-digest failure and not the historical `restoreMs=0` timing assertion.

## Bounded diagnosis and limits

Unchanged `scripts/restore-drill-check.ts:234–267` starts a transaction, sets tenant and actor context, inserts the probe, reads the highest actor-visible audit row, verifies the chain on that connection, commits, and compares the read sequence against the expected restored head plus one. Its chain verification passed far enough to reach the sequence assertion. The cause of the observed 99/232 mismatch is UNKNOWN; neither runner contention nor empty post-commit context is claimed as the cause. Investigation must distinguish the inserted row's sequence, actor-visible rows and the authoritative head before proposing a fix.

## Exact next authorization and proposed acceptance

Authorize B0-F02 as part of the remaining B0/S2 drill-isolation investigation, preserving the merge hold and no-B1 constraint. Reproduce the specific mismatch once in an isolated synthetic fixture, capture the inserted event via `RETURNING`, authoritative and actor-visible heads, connection/database/context identities before commit, and identify the causal defect. Only after that, add the failing regression and make the smallest reviewed correction without editing an applied migration or weakening the check. Preserve S2's required negative control and repeated full-suite acceptance under its own authorization.

If a fingerprinted script/test changes, it requires a separate genuine browser re-stamp; never hand-edit the cached output to make it agree. The failed run is preserved and must not be manually rerun for green.

## Workaround and undo

No bypass was adopted: leave the required gates red, hold PR #4 unmerged, keep the successful re-stamp/trigger proof as historical evidence, and push only the failure documentation. A later independently triggered documentation CI result does not repair or erase this defect. Undo the parked record only by adding genuine causal/fix evidence in a new reviewed commit.
