# Independent B0-F02 causal review — 3 December 2026

Reviewer job_pbENtPvV completed read-only. No tests, SQL, DB/Git mutation, source edits or browser operations were performed. Review used genuine run17, candidate-a and candidate-b captures and actual regression/checker code, not inferred status.

## Conclusion

The query cause is proven. Source manifest231, direct committed restored max231, expectation232 and INSERT RETURNING232 show that the restore did not lose rows and the expected head is not stale. The original SELECT returns99 while the same ios_app transaction's aggregate sees max232. CandidateB's actual PostgreSQL EXPLAIN sort key is ((audit_event.seq)::text) DESC. The unchanged SELECT projects seq::text and its unqualified ORDER BY seq resolves to that text output. A read-only control qualified to audit_event.seq returns232 on the same tenant/actor/transaction.

Thus this is deterministic text ordering for the observed RLS-visible row set. Legitimate staff/group_admin actors can see the complete tenant ledger; other valid actors can expose a smaller subset. Random fixture account selection changes that visible set without a functional code change. It explains the observed run-level intermittence independently of documentation commits. No concurrent writer is required to produce the mismatch.

The actual id identity sequence's last_value254 owns audit_event.id, not audit_event.seq; per-tenant heads231/22 are distinct. Direct counts and identical source/restored manifests rule out the proposed lost-row/stale-source alternatives in these reproductions.

## Genuine regression

The new db/test/restore-probe-ordering.test.ts creates a synthetic source, applies real migrations, seeds120persons/5explicit audit events across2tenants and awaits COMMIT. pg_dump/pg_restore produce a separate scratch database with matching source/restored counts, digests, RLS, policies, triggers, heads and migration ledger. It selects an existing valid staff/group_admin account without modifying UUIDs, context, policies, role attributes or SQL. The probe still connects as ios_app (not a privileged DB role), runs the original implementation and requires the numeric next head. Its actual pre-fix failure is probe seq99 expected232. This is not a fabricated status or a weakened test.

## Smallest future correction — reviewed, NOT IMPLEMENTED

At the original query site only, retain seq::text as returned representation but qualify ORDER BY audit_event.seq DESC, so ordering uses the numeric base column. Do not edit an applied migration, change RLS/role visibility, replace the app probe with a privileged read, modify the expected sequence check or correct only the diagnostic control.

## Closure requirements and limits

Preserve all pre-fix captures and the failing real-restore regression; obtain at least3 genuine mismatches; then require10 consecutive post-fix full suites on unchanged code with every raw result preserved, trust/browser acceptance and genuine fingerprint re-stamp/final green CI. Existing isolation and negative tests must remain. The reviewer additionally highlighted RLS-denial controls; the parent separately checked the owner's specific planned S2 no-op/plausibility control and found it absent, so cannot falsely claim it intact.

Current diagnosis-first instruction: do not implement the proposed correction. Keep PR4 open/unmerged, main66c8f8d, B1 unauthorized and B0-F01 parked. No historical or diagnostic green is claimed as a fix.
