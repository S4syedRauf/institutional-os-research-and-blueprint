# P1 transaction review response — 2026-12-03

Original `TRANSACTION-SOURCE-REVIEW.md` is retained byte-identically; its Request Changes verdict is historical evidence, not overwritten approval. This is the parent response, not an independent re-approval.

## Findings and evidence

1. Accepted missing rollback-failure coverage. Behavioral calls now target `db.withTenantTx` directly, alias assertion remains separate. A real `pg.Pool(max:1)` test faults only the checked-out client's rollback I/O. It proves the original callback error object survives, real release receives true, replacement PID differs, both settings are clean and another transaction succeeds. Test-only fault injection is below the production helper; pool release/reconnect are genuine, not simulated.
2. Mutation removes only the discard assignment's true value. Original raw `review-mutation` exit1: **1 failed / 7 passed**; the exact failure is `expected spy to be called once with arguments [true]`, received `[false]`. Helper bytes are restored in a Python finally, then `review-green` exit0: **8 passed**. Original seven-test red5/2 and green7 are retained separately; this later mutation is not backdated as their original red.
3. Accepted listener lifetime finding. The test-owned transport error listener remains attached until the transaction rejection/release and next checkout have completed, then is removed in finally. No once-only listener race is relied upon.
4. Build concern checked against actual supported production recipe. Unchanged `platform/Dockerfile:25` already runs `pnpm --filter @ios/db build && pnpm --filter @ios/api build`. Both exact compiler commands exit0 in `review-full`; no package/Dockerfile source change or dist hand-edit is made. Root `pnpm build` is web-only: never claim it compiled API. A standalone API build with stale declarations is not the supported production sequence; next agents must keep DB-before-API order.

## Full final verification

Runner: `run-review-verification.sh`. Preserved command/log/exit/raw JSON for every stage, parent JSON check:

```text
root success=true numTotalTests=306 numPassedTests=306 numFailedTests=0 numPendingTests=0
web success=true numTotalTests=78 numPassedTests=78 numFailedTests=0 numPendingTests=0
root.exit 0
web.exit 0
typecheck.exit 0
lint.exit 0
db-build.exit 0
api-build.exit 0
build.exit 0
diffcheck.exit 0
```

Root32files/web12files. Four pre-existing web lint warnings; zero lint errors. No dependencies, migrations, workflows, UI or trust inputs changed. Synthetic test-owned DB only, no new person/domain fixtures. Protected hashes unchanged:

```text
a95262325d8c66e584ac7426132d65365adaf8b5cb965f602065a05f038eafc5  trust/checks.json
d6f69b50c701718be937b36729e8167e906d4f4fbb24d9f96f2bae3d52ff1205  apps/web/src/generated/trust-checks.json
07b6bcb0a7551fa25b6a0588ec9df5b15e29eed45560ffc6f18caf6855caf6f9  ops/e2e/evidence/browser-signin.json
```

## NOT ACCEPTED

No local Docker/compose/browser proof; genuine new-source CI/re-stamp remains unproven. Full strict `pnpm verify` is not claimed: it would rewrite the trust output with the stale-browser refusal. Explicit owner E4 requires preserving partial work as a **DRAFT / NOT MERGEABLE** PR, not merging a red branch or forging an output. PhaseP1 remains unaccepted; errors/pagination/idempotency/permission/lint/SpikeUI/e2e are still to do. Main accepted baseline remains298root/78web, P0only1/14formal phases, not production ready. See draft PR's append-only CI receipt for actual outcome.

Skills: Applied test-driven-development/test-honesty, systematic-debugging, code-reviewer/receiving-feedback and verification-before-completion to the bounded remediation. Unrelated skills retain individually listed scan reasons; no new phase or broad refactor is claimed.
