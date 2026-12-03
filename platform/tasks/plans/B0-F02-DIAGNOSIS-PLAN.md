# B0-F02 — diagnosis-first plan

1. Authority: `23-B0-F02-AUTHORISATION.md`; merge hold retained, B1 and B0-F01 work prohibited.
2. Record the identical-functional-code green/red/green lineage; the intermittent mechanism remains UNKNOWN.
3. Run untouched e6c9ced typecheck/lint and root/web baseline once, preserving raw output and exit statuses.
4. Files: `scripts/restore-drill-check.ts`, `scripts/drill-seed.ts`, diagnostic helpers/tests, observation-only log preservation in `db/test/restore-drill.test.ts`; documentation/evidence otherwise. Migration: none.
5. Observation-only first: keep the original probe read, expected value and pass/fail checks unchanged; add INSERT RETURNING and pre-commit diagnostic reads.
6. Capture manifest head, authoritative committed restored max/counts, returned probe seq, sequence catalog/last_value or proven absence, actor-visible rows, DB/role/GUC identities and scratch name.
7. Print `manifest_head : restored_max_seq : expectation` from a failing run before investigating seed ordering, sequence/head and concurrent writers in that order.
8. Require at least three genuine mismatch reproductions; do not synthesize a failing status, silently discard runs or claim a cause from reading alone.
9. No repair before diagnosis. Any later fingerprinted fix requires a genuine browser re-stamp, regression red proof, 10 consecutive unchanged full-suite greens and intact S2 negative control; otherwise B0-F02 stays Partial.
10. Push every authorized change/evidence with PROGRESS/CHANGELOG and D-log; report eight sections and one owner question, no merge/B1.
