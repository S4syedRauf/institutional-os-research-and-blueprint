# P0 independent read-only correction review

Reviewed 2026-12-03 before implementation. Reviewer performed no changes, tests, SQL, DB/Git/browser mutations.

Verdict: APPROVE changing only original ORDER BY seq DESC to ORDER BY audit_event.seq DESC at scripts/restore-drill-check.ts:260. SELECT seq::text names its output seq; the former unqualified ordering binds the projected text and sorts99 above232. Qualifying audit_event.seq orders underlying bigint numerically. Projection, parameterized tenant predicate, ios_app actor/RLS path, expected-head comparison, chain verification, assertion and COMMIT remain unchanged.

Regression db/test/restore-probe-ordering.test.ts genuinely exercises the corrected path: real migrations, synthetic seed, pg_dump/pg_restore into fresh DB, valid staff/group_admin fixture account, original production probe via ios_app. Pre-fix triple231:231:232, INSERT232/read99 is genuine. This review is not post-fix test, ten-run, browser or closure evidence.

Latest authority: owner master prompt24/architecture guide25; historical diagnosis-only authority23 remains preserved as superseded history.
