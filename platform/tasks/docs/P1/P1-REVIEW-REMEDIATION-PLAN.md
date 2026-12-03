# P1 transaction review remediation plan

Scope: existing unmerged transaction sub-item only; no next feature. Reviewer report is preserved unchanged.

1. Replace test fallback with direct canonical calls; keep the separate export/alias assertion. Retain original 5-pass/2-fail first red as history.
2. Add one fault-injected real-pool test: fail only the rollback network boundary, retain real checkout/release/replacement, assert the original error identity and release(true). Mutation removing discard must fail, then restore and run full suites.
3. Retain the transport listener until transaction cleanup completes; remove only at the test-owned cleanup boundary.
4. Check production Docker build ordering and package scripts before adopting the stale-declaration concern. Do not hand-edit dist or change manifests if existing order already proves it.
5. Archive original red/green/full and the remediation runs/review. Preserve the partial branch as DRAFT / NOT MERGEABLE; no P1 acceptance and no merge without genuine matching CI.

Expected edits: tenant-tx.test.ts, this plan, partial audit, decisions, changelog and ledger. The tenant.ts discard assignment is temporarily removed solely for mutation proof then restored byte-for-byte. Acceptance: focused8/8; full306 root and78 web, typecheck/lint/build exits0. Four existing web warnings remain disclosed. No browser claim locally.

Skills: test-driven-development and systematic-debugging govern the missing proof; code-reviewer governs evidence-based responses; Git/verification skills govern preservation. All unrelated skills retain the explicit scan dispositions.
