# B0-F02 instrumentation review — 3 December 2026

Independent read-only reviewer job_v3nypZu1 inspected checker/helper/unit-test/restore-test/authorization files. No writes, tests, SQL, DB/Git mutations or browser operations were performed. No failing capture existed at review time; reviewer did not infer a cause.

## Findings

The original visible latest SELECT and tenant argument, restored-head expected argument, original seq != expectedSeq+1 check and existing COMMIT are unchanged. Capture occurs after INSERT (RETURNING added only to observe its output) and verify, before COMMIT. Separate observer directly reads public.audit_event with normal committed-state MVCC, excluding the uncommitted probe. Raw tenant/actor/account GUCs and connection identities are captured; no invented app.actor_id() helper or new privilege is added. Diagnostic files survive scratch DB cleanup; existing test assertions are unchanged.

Medium configuration caveat: scratchUrl is not independently enforced as privileged, so a misconfigured observer could be RLS-filtered. Disposition: capture actual superuser/BYPASSRLS flags and privilegedObserverConfirmed; do not assume from role name alone.

Medium catalog coverage caveat: dependency-owned table sequences alone do not cover a hypothetical unowned sequence used by a trigger. Disposition: expanded catalog capture to every database sequence object, including null ownership, while keeping audit_event ownership separately identified. A null seq ownership lookup alone is not claimed to prove no sequence usage.

Medium terminology caveat: the original visible latest is post-insert and could be the probe itself, not the pre-insert actor-visible head. Disposition: field is explicitly originalVisibleLatest from the original post-insert query, while counts are actorVisibleBeforeCommit; never labelled pre-insert. Owner requires before-COMMIT observations, not a substituted pre-insert check. Separate authoritativeCommittedPreProbe explicitly excludes the uncommitted event.

Low filename caveat: same scratch/PID could overwrite repeated captures. Disposition: this CLI performs exactly one probe per unique scratch DB/process, and each harness run has a distinct directory. No actual overwrite observed.

Low unit evidence limit: mocked reader fixtures do not prove real RLS/MVCC/ordering. Disposition: test source labels unit fixtures as non-reproduction evidence; genuine captures and unchanged existing restore verdicts remain the acceptance evidence. Added explicit lastValue and unowned-object coverage. Missing-module red is instrumentation setup proof, never a cause regression.

Reviewer line references refer to the first instrumentation revision; later observation-only changes address the noted coverage/configuration caveats. D22–D26 record decisions and undo paths.
