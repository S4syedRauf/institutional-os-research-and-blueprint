MASTER BRIEF: GATE 0 COMPLETION (Batches A-D + exit report)
Rules 1-10 from the CI-fix brief still apply. Where this brief and an older
brief conflict, this one wins. Do not infer content that is not written here.

════════════════════════════════════════
0. OPERATING PROTOCOL (read first, follow always)
════════════════════════════════════════
0.1 Persist context.
  - Save this entire brief verbatim to tasks/MASTER-BRIEF.md and the ten
    T-1.5 proofs (section 6) to tasks/REVIEW-NOTES.md in your first commit.
  - Keep tasks/PROGRESS.md current after EVERY task: task id, status,
    commit sha, last command run, next step, open questions. Commit it with
    the task. If your context is short, a fresh session must be able to
    resume from PROGRESS.md alone.

0.2 One local gate, built first (task A0), used before every push.
  - Create scripts/verify-all.sh and the root script `pnpm verify`. It runs,
    in order, and fails fast: pnpm install --frozen-lockfile (only when the
    lockfile changed), typecheck, lint (--max-warnings 0), all tests
    (root + web), trust:report followed by git diff --exit-code on the
    generated report, web build, pnpm audit --prod --audit-level high, and
    `git status --porcelain` must be empty afterwards (catches generated
    files and package.json rewrites).
  - Nothing is pushed unless `pnpm verify` exits 0 locally. Paste its tail
    in the report.

0.3 Branches, main stays green.
  - One branch per batch: batch-a-..., batch-b-..., etc. Make sure the CI
    workflows trigger on pushes to these branches (add the trigger if
    missing; this is a CI-only commit).
  - Commit per task with the CHANGELOG row and PROGRESS.md in the SAME commit.
  - Push after each task passes pnpm verify. Do not wait for CI before
    starting the next independent task. Watch CI with a timeout
    (gh run watch / gh run view --log-failed) at each task boundary.
  - STOP-THE-LINE: if CI is red on a task, fix it before starting anything
    that depends on it. Independent tasks may continue.
  - At the end of a batch: all jobs green on the branch head, then
    fast-forward main (no force push, no squashing away evidence), tag
    batch-X-done. Verify `git rev-parse HEAD` equals origin/<branch> and
    that main's CI is green.
  - Never commit secrets. Never edit an applied migration; always add the
    next number (next free: 0011). ADR numbers continue from 0014.

0.4 Where each change can be verified.
  - The sandbox has no Docker. Anything touching Dockerfile, compose, or
    workflows can only be proven in CI. Group those changes into their own
    small commits and push them EARLY so CI feedback arrives while you work
    on code-only tasks.
  - Everything else must be proven locally before the push.

0.5 Evidence standard for every task (non-negotiable).
  a. Failing first: show the new test failing before the fix.
  b. Mutation check: revert or break the fix and show the test fails again;
     restore and show green. Use this for every security-relevant test.
  c. Negative proof: for every new control, one test that the control
     actually blocks the bad case (not only that the happy path works).
  d. Paste exact log lines. Anything without a pasted line is "unverified".
  e. Never weaken, skip, or delete an assertion. No continue-on-error.
  f. No new dependencies. If one seems necessary, stop that task, write
     the case for it in the report, and continue with other tasks.

0.6 Stop rules, scoped so the batch keeps moving.
  - 3 failed attempts on one step: stop THAT task, record hypotheses and
    evidence in PROGRESS.md, move to the next independent task.
  - Stop the whole batch only if: a security assertion would have to be
    weakened, an applied migration would have to be edited, main is red, or
    two consecutive tasks are blocked.

0.7 Reporting. One consolidated report per batch (not per task), in the
  usual format: task table (id, status, commit, pasted evidence), security
  delta, docs delta, WHAT WAS NOT DONE, one recommendation and the decision
  it needs. Include the tail of `pnpm verify` and the CI run URLs for the
  branch head and for main after the merge. If you made an assumption,
  list it under ASSUMPTIONS. Do not claim a number you did not paste.

════════════════════════════════════════
BATCH A: LEDGER SAFETY AND SCALE (T-1.6)
════════════════════════════════════════
A0. Build `pnpm verify` (section 0.2). Prove it by breaking something
    (e.g. a lint error) and showing it fails, then fixing.

A1. PII in the ledger (do before anything else in this batch).
  - Inspect what app.authz_row_change() stores for the person table. If the
    before/after images contain date_of_birth, names, or any other personal
    value, that is a defect: an append-only hash-chained ledger cannot honor
    an erasure request.
  - Write ADR-0014 deciding the rule. Constraints (not negotiable):
      * no plaintext personal values from person in ledger events
      * a bare sha256 of a low-entropy field (a date of birth has ~30k
        possible values) is reversible by enumeration, so hashes must be
        salted per row or keyed
      * the erasure story must be written down. Recommended design: a
        random per-row salt stored in the person row; events carry only
        row id, changed-column NAMES, and a salted digest of the canonical
        row; erasure nulls the PII and the salt and writes an explicit
        'erased' event that reconciliation treats as the valid end state.
      * account.issuer/subject are pseudonymous identifiers: decide and
        record whether their values may appear in events.
  - Implement in migration 0011 (replace the function; do not edit 0010).
    Reconciliation for person compares per-row digests rather than rebuilding
    values. Keep all existing authz-state tests green and add:
      * proof that no personal value appears anywhere in audit_event.detail
        after a person insert/update (scan the jsonb text for the seeded
        values)
      * proof that erasure leaves the chain verifying AND reconciliation
        passing, and that the salted digest can no longer be matched to the
        original value
  - If the existing ledger rows already contain person values, they are test
    data only; state that in the ADR. Do not rewrite history.

A2. Set-based replay (the T-1.6 decision: do it now).
  - First check that events carry the FULL after-image. If they carry only
    changed columns, say so and design the fold accordingly.
  - Rewrite app.authz_replay() as a set-based fold: take the last event per
    (tenant, table, row id) (DISTINCT ON ... ORDER BY seq DESC), drop rows
    whose last event is a delete, and join once. No jsonb_set on a growing
    object. Add the supporting index if the plan needs it (migration 0011 or
    0012). Keep the same function signature and output.
  - DIFFERENTIAL TEST (the key verification): keep the old quadratic
    implementation as a reference oracle used only in tests (a test-only
    SQL file, not a migration). Generate randomized event sequences (inserts,
    updates, deletes, re-inserts, multiple tenants; fixed seeds, many
    iterations) and assert old and new replay produce identical rows and
    identical digests. Show the test failing against a deliberately wrong
    fold (mutation check).
  - Sizing, recorded and not tuned after the first run: 110,000 distinct
    rows, and 1M events over 110k rows. Targets (investigate if missed, but
    report honestly): replay at 110k rows under 30 s. Also re-run the anchor
    workflow's reconcile step and the restore drill at the larger size once.
  - EXPLAIN (ANALYZE, BUFFERS) output of the new replay goes into the ADR.

A3. Schema fingerprint gaps (version the format, bump to v2).
  - Add pg_auth_members, role attributes (rolsuper, rolbypassrls, rolcanlogin,
    rolinherit), and function ACLs (proacl) for the app/anchor schemas.
  - Proofs (each failing first): granting ios_anchor to a new role changes
    the fingerprint; altering a role attribute changes it; granting EXECUTE
    on an anchor function to ios_app changes it. Verifier accepts v1
    manifests as v1 and reports the version it used.

A4. Close out T-1.5 proof mapping.
  - Map each of the ten proofs in section 6 to a test name in a table at
    the top of db/test/authz-state.test.ts. Add any that are missing,
    failing first. Do not relabel a derived test as the reviewer's proof if
    it checks something different; say so in the table.

════════════════════════════════════════
BATCH B: PHASE 0d HARDENING
════════════════════════════════════════
B1. Request ids and structured logs (no new dependency; Fastify ships pino).
  - Accept an inbound x-request-id only if it matches ^[A-Za-z0-9._-]{8,64}$,
    otherwise generate one. Echo it as a response header and put it in every
    log line and in error logs.
  - JSON logs. Redaction: Authorization header, cookies, and any field named
    token/password/secret must never be logged. Proof: a test that sends a
    request with a recognisable fake bearer token and asserts the token
    string appears in NO captured log output, including error paths.
  - Log method, path (without query string values), status, duration, tenant
    id and account id when known, request id.

B2. Rate limiting (in-process, no new dependency).
  - Algorithm: fixed or sliding window or token bucket, memory-bounded (hard
    cap on tracked keys with eviction; an attacker rotating keys must not
    grow memory without bound: test it).
  - Buckets and defaults, all configurable via zod-validated env (RATE_LIMIT_*):
      * pre-auth / unauthenticated: 60 req/min per client IP
      * failed authentication: 20 per min per IP (stricter)
      * authenticated: 600 req/min per account
      * /health and /health/ready: 120 req/min per IP (readiness hits the DB)
  - Client IP: ignore X-Forwarded-For unless TRUST_PROXY_HOPS is set (default
    0). Proof: with default config, a spoofed X-Forwarded-For does not
    change the bucket; with hops=1 it uses the right-most trusted entry.
  - 429 uses the existing error shape plus a Retry-After header.
  - Use an injectable clock in tests. Prove limit hit, window reset, per-key
    isolation, memory bound, and that a limited request never reaches the
    database (assert zero DB calls).
  - Document the single-instance limitation in an ADR (multi-instance needs
    a shared store; decision deferred, not hidden).

B3. Graceful shutdown and crash policy.
  - On SIGTERM/SIGINT: stop accepting connections, let in-flight requests
    finish (bounded by SHUTDOWN_TIMEOUT_MS, default 10000), close Fastify,
    then pool.end(), then exit 0. Second signal or timeout: exit 1.
  - unhandledRejection and uncaughtException: log structured at fatal level
    with the request id if known, flush, exit 1 (fail fast; the
    orchestrator restarts). Do NOT silently continue.
  - Tests (spawn the built app as a child process): SIGTERM while a slow
    request is in flight, the request completes, exit code 0 within the bound;
    a deliberately injected rejection logs and exits 1.
  - CI-only proof (own commit, push early): compose-e2e does `docker stop`
    on the api and asserts exit code 0 within 10 s. Check the Dockerfile CMD
    is exec form so node receives the signal; add `init: true` if needed.

B4. @ios/db exports fix (remove the package.json rewrite footgun).
  - Replace main/rewrite with conditional "exports": a custom source
    condition for tests/tsx (configure vitest resolve.conditions and
    tsx --conditions) and default to dist. Remove the Dockerfile patch.
  - Proofs: after `pnpm deploy` and after a docker-style build step,
    `git status --porcelain` is empty; the compose-e2e image still starts
    (CI-only; own commit); typecheck and all tests still pass.

B5. Pagination without silent truncation.
  - Replace hard-coded limit 500/1000 on role-grants, relationships and
    org-units with keyset pagination {items, nextCursor}, limit <= 100,
    consistent with /v1/persons. Update the web adapter, the mock adapter
    and the contract tests.
  - Proof: seed more rows than one page for each endpoint; assert every row
    is reachable exactly once by following cursors, and that a malformed or
    cross-tenant cursor returns 422/403 and never leaks rows.

B6. Documentation drift and hygiene.
  - Fix every item in audit section 11.11 and blocker B4 (misplaced comment
    in config.ts), the README endpoint list (audit, accounts, readiness),
    CHANGELOG T-1.2(b) numbering, ADR 0008/0009 gap (write ADR-0009 or an
    explicit tombstone for each missing number), apps/web/README.md, rename
    or banner authz/model.fga as "contract document, not executed".
  - Align Vitest majors and @types/node majors ONLY if pnpm verify and CI
    stay green; otherwise record and skip.

════════════════════════════════════════
BATCH C: PHASE 0e PROVISIONING AND WRITE PATHS
════════════════════════════════════════
C1. ADR-0015 first: the provisioning model.
  - Decision to implement unless you find a concrete flaw: tenant creation
    is an OPERATOR CLI, never an HTTP endpoint. A platform-operator identity
    model for HTTP is out of scope until a later ADR.
  - The CLI (e.g. pnpm ios-admin bootstrap-tenant) connects with the owner
    connection like the migration CLI, runs in ONE transaction, sets
    app.write_source='bootstrap', and creates: tenant, root org_unit,
    tenant_idp (issuer + audience), the first admin person, account bound to
    (issuer, sub), and an admin role_grant at the root. It refuses if the
    tenant exists (idempotent: second run is a no-op with a clear message),
    supports --dry-run, validates inputs with zod, never prints secrets,
    and writes an audit event.
  - Proofs: after bootstrap, authz reconciliation passes with zero
    unattributed changes; the bootstrapped admin can sign in through the dev
    Keycloak and call /v1/me; a failure midway leaves nothing behind
    (transaction rollback test); a second tenant is isolated from the first
    (reuse the red-team negative tests).

C2. Write endpoints, minimal and each audited in the same transaction:
  POST /v1/org-units, POST /v1/persons, POST /v1/accounts (create and
  disable only; NO relink, migration 0007 closed that escalation, keep it
  closed), plus existing role-grants and relationships.
  - zod strictObject bodies, authorization via RLS insert policies (add the
    policies in migration 0012+, with negative tests for out-of-scope
    inserts and cross-tenant references), response shape consistent with
    reads, no endpoint accepts a tenant id from the client.
  - Proofs per endpoint: success writes the row AND the audit event in one
    transaction (kill the transaction midway: neither exists); out-of-scope
    caller gets 403; malformed body 422; reconciliation still passes after.

C3. Console write screens (no new dependency): create person, create org
  unit, grant and revoke role (with a confirmation dialog), create
  relationship, disable account. Forms validate client-side AND show server
  errors. Mock adapter must implement the same operations so demo mode
  works. Tests: component tests for each form, adapter contract tests
  against the real API (extend the existing web-adapter e2e), and the
  existing token-storage guard test must still pass.

C4. Real end-to-end in compose (CI-only, own commit, push early): extend
  ops/e2e/login-flow.py (stdlib only) to sign in through Keycloak, POST a
  role grant, read it back, read the matching audit event, and assert
  reconciliation endpoint/CLI still reports no findings. Do NOT add
  Playwright; if you think browser-level tests are needed, write the case
  for approval in the report.

C5. Guard against silent scope gaps.
  - Add a test that lists every tenant-scoped table in the schema and
    asserts each is either covered by the authz row-change trigger scope or
    is on an explicit allow-list with a written reason. New tables in
    Batch D must pass this test.

════════════════════════════════════════
BATCH D: PHASE 0f TRUST COMPLETION (T6, T7, T8) AND GATE 0 EXIT
════════════════════════════════════════
Follow spec/ and ADR-0007 where they exist. If something is ambiguous, write
the ADR with the decision and the alternatives, list it under ASSUMPTIONS,
and proceed; do not wait for me. Every new table: tenant_id, FORCE RLS,
policies with negative tests, in the authz trigger scope (or allow-listed
with a reason), no personal values in ledger events (ADR-0014 applies).

D1. T6 configuration versioning (ADR-0016).
  - Append-only config_version (tenant_id, key, version, value jsonb,
    valid_from, author account, supersedes, reason). Update/delete blocked
    by trigger; rollback means a NEW version pointing at the old value.
  - app function for "value as of timestamp T". Every change writes a ledger
    event. Proofs: edit and delete refused (even by the owner role, except
    superuser which fingerprint/reconciliation must catch); as-of query
    returns the right value across three versions; cross-tenant isolation;
    covering tests listed in trust/checks.json for config-versioning.

D2. T7 data classification (ADR-0017).
  - A classification registry (table, column -> public / internal /
    confidential / restricted) populated for EVERY column in the schema.
  - CI test that fails when any table or column exists without a
    classification (prove by adding a temporary column in the test DB).
  - API guard test: walk every endpoint's response and assert no
    'restricted' column is returned; verify with a deliberate leak
    (mutation check). date_of_birth must be restricted.
  - trust check: classification.

D3. T8 consent (ADR-0018).
  - Append-only consent_record (tenant, subject person, granting account,
    purpose, policy version, granted_at, withdrawn_at via a new withdrawal
    record, not an update). app.has_consent(person, purpose) returns the
    current state.
  - Rules: only a guardian related to the child (live relationship) or the
    adult subject may grant or withdraw; withdrawal is effective on the next
    query; no consent means false. Proofs for each rule, including a
    forged-guardian attempt, plus ledger events contain no personal values.
  - trust check: consent.

D4. Gate 0 exit report: create GATE-0-EXIT.md with every Gate 0 criterion
  from the blueprint/spec, the command that proves it, and its pasted
  output. Include a section "OPEN HARD GATES" listing HARD GATE 1 (off-host
  encrypted backup + a real drill), HARD GATE 2 (append-only anchor store,
  PutObject-only credential, one verification), HARD GATE 3 (reconciliation
  in CI and anchor workflow: say whether now satisfied), the no-second-human
  caveat, and the sentence that "tamper-evident" must not be used in product
  text until the gates are closed. Trust report target: unverified = 0
  for the three previously unverified checks; if not reached, say why.

════════════════════════════════════════
FINAL ACCEPTANCE (per batch and overall)
════════════════════════════════════════
- pnpm verify exit 0 locally; pasted tail.
- CI green on the branch head and on main after fast-forward; run URLs.
- Trust report: proven/failing/unverified counts pasted; failing = 0.
- Every task row has pasted log lines; otherwise "unverified".
- tasks/PROGRESS.md, CHANGELOG, "Resume here", test counts updated.
- git rev-parse HEAD equals origin/<branch>; tag pushed; no stray files.

════════════════════════════════════════
6. THE TEN T-1.5 PROOFS (save to tasks/REVIEW-NOTES.md and map in A4)
════════════════════════════════════════
 1. A clean ledger reconciles.
 2. Superuser inserts a role_grant directly with triggers disabled:
    reconciliation fails.
 3. Same with triggers enabled but no actor: recorded and flagged
    unattributed.
 4. Superuser registers a rogue tenant_idp row: reconciliation fails.
 5. Superuser reparents an org_unit: reconciliation fails.
 6. Superuser alters the audit chain to hide a change AND re-hashes it:
    verify_audit_chain passes, the digest at the anchored seq fails.
 7. Schema fingerprint changes when a SECURITY DEFINER function body or a
    policy is altered; the check fails.
 8. Documented limit: a change plus a matching forged event inside the open
    anchor window is not detected (assert it as a known window).
 9. The restore drill runs reconciliation after restore.
10. The verifier rejects a rollback acknowledgement signed with the
    producer key id.

════════════════════════════════════════
ADDENDUM (appended verbatim, wins on conflict): SELF-AUDIT PROTOCOL
════════════════════════════════════════
ADDENDUM TO MASTER BRIEF: SELF-AUDIT PROTOCOL (sections 0.8 - 0.12, Z)
Append verbatim to tasks/MASTER-BRIEF.md. Where this conflicts with the
master brief, this wins. Do not infer content that is not written here.

════════════════════════════════════════
0.8 AUDIT LEVELS
════════════════════════════════════════
Level 1: TASK MICRO-AUDIT. After every task, before its commit. Fast and
  mostly mechanical (section 0.9).
Level 2: BATCH GATE AUDIT. After the last task of each batch, before the
  fast-forward of main and the tag (section 0.10).
Level 3: FINAL AUDIT. After Batch D, over the whole of Gate 0 (section Z).

HARD RULE: the next task or batch does not start until the audit at the
current level has a verdict of PASS or PASS-WITH-RECORDED-MINORS.
Independent tasks may proceed ONLY while an audit finding on another task
is being worked, and never on top of a red build.

Audit outputs are files, committed with the work:
  tasks/audits/AUDIT-<task-id>.md   (Level 1, short)
  tasks/audits/AUDIT-BATCH-<X>.md   (Level 2, full)
  tasks/audits/AUDIT-FINAL.md       (Level 3)

════════════════════════════════════════
0.9 LEVEL 1: TASK MICRO-AUDIT (every task)
════════════════════════════════════════
Answer each item with a pasted command output. "Looks fine" is not an
answer. An item without a pasted line counts as FAIL.

 M1 Scope: `git diff --stat <base>..HEAD` lists only files this task should
    touch. Explain every file outside that expectation, or revert it.
 M2 Failing-first and mutation: name the test(s), and paste the red run
    and the green run. For security-relevant tests, paste the run with the
    fix broken or reverted.
 M3 No weakening: run
      git diff <base>..HEAD -- '*test*' '*.yml' | grep -nE
      '^\-.*(expect|assert)|\.skip|\.only|xit\(|xdescribe|todo\(|
       continue-on-error|\|\| true'
    Paste the result. Removed or loosened assertions must be justified in
    writing, and a justification of "it was flaky" is not accepted: find
    the cause.
 M4 Migrations: `git diff --name-status <base>..HEAD -- db/migrations`
    shows only A (added) lines. Any M or D line is an automatic FAIL.
 M5 Dependencies: `git diff <base>..HEAD -- '**/package.json'
    pnpm-lock.yaml` shows no new dependency.
 M6 Secrets: scan the diff for key-like strings, passwords and private key
    headers. Paste the (empty) result.
 M7 Local gate: the tail of `pnpm verify` with exit code 0.
 M8 Docs: CHANGELOG row, PROGRESS.md and the test count were updated in
    this commit, and the count in the docs equals the count in the test
    output (paste both numbers).

Verdict line: PASS | FAIL. FAIL triggers the failure loop (0.11).

════════════════════════════════════════
0.10 LEVEL 2: BATCH GATE AUDIT (end of each batch)
════════════════════════════════════════
Build `scripts/self-audit.sh <batch>` in task A0 (extend it in later
batches). It gathers the mechanical facts, writes them into the audit
file, and exits non-zero on any FAIL. The agent adds the judgement
sections by hand.

Mechanical checks (script):
 G1 SYNC: working tree clean, no untracked files, `git rev-parse HEAD`
    equals `git rev-parse origin/<branch>`.
 G2 CLEAN-ROOM: clone origin/<branch> into a fresh temp directory, run
    `pnpm install --frozen-lockfile && pnpm verify` there. This proves
    that the pushed code works, not just the working directory. Paste the
    tail.
 G3 CI ON THE EXACT SHA: `gh run list --commit <HEAD sha>` shows every
    workflow green for that commit (not merely "the latest run"). Paste
    run ids and conclusions.
 G4 MIGRATION IMMUTABILITY: diff against the previous batch tag; only
    added files under db/migrations. Also run the migration runner against
    a database migrated at the previous tag to prove upgrade-in-place
    works (not just a fresh install).
 G5 TEST INTEGRITY: total test count is not lower than at the previous
    tag; the grep from M3 over the whole batch diff is clean; no
    .skip/.only anywhere in the tree.
 G6 TRUST REPORT: failing = 0; proven count is not lower than at the
    previous tag; the report is regenerated and committed.
 G7 SECURITY INVARIANTS (run as SQL against the migrated database):
    - relforcerowsecurity = true on EVERY tenant-scoped table
    - every tenant-scoped table has at least one policy
    - ios_app: not superuser, not BYPASSRLS, owns nothing
    - audit triggers present and enabled (tgenabled = 'O')
    - verify_audit_chain intact for all tenants
    - authz reconciliation: zero findings
    Paste the output. Any deviation is a FAIL even if every test passes.
 G8 NO NEW DEPENDENCIES, NO SECRETS across the batch diff.
 G9 FRESH vs UPGRADED SCHEMA: the schema fingerprint of a fresh install
    equals the fingerprint of the upgraded database. A mismatch means
    migrations are not equivalent to the schema you tested.

Judgement sections (agent, in the audit file):
 J1 REQUIREMENT TRACEABILITY: a table of EVERY numbered item in the batch
    brief -> status -> test name(s) -> pasted evidence line. Rows with no
    test are listed as GAPS, not as done.
 J2 CLAIMS CHECK: list every number and every "works"/"proven"/"detected"
    claim you plan to put in the report, each with the log line that
    backs it. Delete any claim you cannot back.
 J3 RED-TEAM YOURSELF: attempt at least three concrete bypasses of what
    this batch built, and run each one for real, pasting the result. Use
    the batch-specific attack list in 0.12. A bypass that succeeds is a
    BLOCKER finding.
 J4 DOCUMENTED LIMITS: every limitation discovered in the batch is written
    in the relevant ADR and in "WHAT WAS NOT DONE". Check that no product
    or doc text claims more than the tests prove.
 J5 REGRESSION SWEEP: re-run the previous batches' security proofs by name
    (list them) and paste the result. A later batch must never silently
    break an earlier guarantee.
 J6 ASSUMPTIONS and decisions needing the owner, each with an ID.

Verdict: PASS | PASS-WITH-RECORDED-MINORS | FAIL.
 - Any BLOCKER or MAJOR finding means FAIL, and the batch does not merge.
 - MINORS may be recorded only with an ID, an owner, and a target task.
   They are repeated in the final report.

════════════════════════════════════════
0.11 FAILURE LOOP (applies to any FAIL at any level, and to any red CI)
════════════════════════════════════════
Do not guess and do not retry blindly. For each finding, write this record
in the audit file BEFORE changing code:

  FINDING F-<n>
  Severity:       BLOCKER | MAJOR | MINOR
  Where:          file / function / CI step / audit item
  Exact evidence: the failing log line or command output (pasted)
  Class:          code bug | test bug | environment | CI-only behavior |
                  spec ambiguity | design flaw | regression from earlier work
  Root cause:     stated, with how you VERIFIED it (an experiment that
                  distinguishes it from the alternatives, not a plausible
                  story)
  Alternatives rejected and why
  Fix:            the smallest change that addresses the root cause
  Blast radius:   what else could this change affect (list tests and
                  components to re-check)
  Proof:          red before, green after, mutation check where security
                  relevant
  Re-audit:       the failing audit item AND the whole audit for the level
                  re-run after the fix (regression check), results pasted

Rules for the loop:
 1. Fix the root cause. Never fix the symptom. Never weaken or delete a
    check to get a PASS. Never re-run a flaky test until it passes: find
    why it flakes.
 2. After a fix, re-run the WHOLE audit for that level, not only the
    failing item. Fixes cause regressions.
 3. Maximum 3 loops per finding. After the third failure: stop that task,
    write both top hypotheses and the evidence in PROGRESS.md, mark the
    task BLOCKED, and apply the stop rules in 0.6.
 4. CI-only failures (anything needing Docker): reproduce the failing
    command in the smallest form possible, put diagnostics in the CI step
    (under `if: always()`), push a small commit, read the log. Do not
    change several things per push.
 5. If the root cause is a design flaw in the brief or the ADRs (not in
    your code), do not improvise silently: write the flaw, the options and
    your recommendation in the audit file, choose the option that is safer
    for security, list it under ASSUMPTIONS, and continue only if that
    choice does not weaken a guarantee.
 6. Every loop that found a real defect gets one new regression test, so
    the same defect cannot return unnoticed.

════════════════════════════════════════
0.12 BATCH-SPECIFIC AUDIT ADDITIONS (run inside Level 2)
════════════════════════════════════════
BATCH A AUDIT
  A-a Ledger PII scan: insert and update a person with distinctive values
      (name, date of birth, email-like strings). Dump audit_event.detail as
      text and grep for each value. Must find none. Paste the empty result.
  A-b Erasure walkthrough: erase a person, then paste verify_audit_chain,
      reconciliation, and the proof that the old salted digest no longer
      matches the original value.
  A-c Differential replay: paste seeds and iteration count, and the
      mutation result (a deliberately wrong fold fails).
  A-d Replay performance: paste the 110k-row timing and the EXPLAIN
      output; if the target was missed, say so and do not tune silently.
  A-e Fingerprint v2: the three change-detection proofs, plus a v1
      manifest still verifying as v1.
  Red-team attempts: edit a person row directly with triggers disabled;
  grant ios_anchor to a new role; replay with an event sequence ending in
  delete-then-reinsert.

BATCH B AUDIT
  B-a Log redaction: send a fake bearer token on success, 401, 422 and
      500 paths; grep the combined log output for the token. Must be
      empty.
  B-b Rate limit: prove with a spoofed X-Forwarded-For, with a rotating
      key flood (memory stays bounded; paste the measured key count), and
      that a limited request produced zero DB calls.
  B-c Shutdown: SIGTERM during a slow request, paste exit code and elapsed
      time; injected rejection exits 1; CI `docker stop` exit code 0 within
      10 s.
  B-d Exports: `git status --porcelain` empty after pnpm deploy; the image
      starts.
  B-e Pagination: cursor walk returns every seeded row exactly once for
      each endpoint; forged and cross-tenant cursors rejected.
  Red-team attempts: 429 flood on /health/ready while checking the DB
  connection count; send an oversized or malformed x-request-id (log
  injection with newlines); tamper with a cursor to read another tenant.

BATCH C AUDIT
  C-a Bootstrap: run twice (second is a no-op), run with a forced midway
      failure (nothing left behind), and run --dry-run (nothing written).
  C-b Every write endpoint: success writes row and audit event in one
      transaction; killed midway writes neither; out-of-scope gives 403;
      reconciliation shows zero findings afterwards.
  C-c Scope-gap test (C5): paste its output listing every tenant-scoped
      table and its coverage or allow-list reason.
  C-d Real compose flow: login, POST grant, read back, read the audit
      event, reconcile (CI log lines).
  C-e Account relink is still impossible (the migration 0007 negative
      test is run by name).
  Red-team attempts: create a person in a sibling tenant by passing a
  foreign tenant id in the body; create an account that links to a person
  of another tenant; grant a role above the caller's own scope; replay the
  same write request twice.

BATCH D AUDIT
  D-a Config versioning: edit and delete refused for the owner role;
      as-of query across three versions; superuser tampering is caught by
      fingerprint or reconciliation (paste which).
  D-b Classification: the CI test fails when a temporary unclassified
      column is added (paste the red run), and the leak mutation fails the
      API guard test.
  D-c Consent: each rule has a test; the forged-guardian attempt fails;
      withdrawal takes effect on the next query.
  D-d New tables pass the C5 scope-gap test and the G7 invariants.
  D-e Trust report: unverified = 0 for the three previously open checks,
      or an explicit written reason for each that remains.
  Red-team attempts: guardian of child A grants consent for child B;
  update a config_version row as the owner role; read date_of_birth
  through every endpoint and through the audit endpoint.

════════════════════════════════════════
Z. LEVEL 3: FINAL AUDIT AND COMPLETE REPORT
════════════════════════════════════════
After Batch D passes its own audit, do this once for the whole of Gate 0:

 Z1 Re-run, from a CLEAN CLONE of main, every Level 2 mechanical check
    (G1-G9) plus the regression sweep over ALL earlier batches' proofs.
 Z2 Re-run the three scheduled/dispatch workflows once each (drill,
    anchor, sizing) and paste the results.
 Z3 Walk the audit-report items in section 13 of the original architect
    report (steps 1-9) and the ten T-1.5 proofs, marking each: DONE with
    evidence | PARTIAL | NOT DONE with reason.
 Z4 Reconcile the docs: README, CHANGELOG, Resume-here, ADR index,
    trust report, test counts, and the endpoint list must agree with the
    code. Paste a check that proves the counts match.
 Z5 Write tasks/FINAL-REPORT.md AND GATE-0-EXIT.md with this structure:
    1. Executive summary: what exists, what it guarantees, what it does
       not (plain language, five sentences maximum).
    2. Architecture as built: final Mermaid diagram, component list, data
       flow of one read and one write request traced through the code.
    3. Batch-by-batch table: id, status, commit, CI run URL, key evidence.
    4. Audit history: every finding F-n with severity, root cause, fix,
       regression test. This is the proof that auditing worked.
    5. Test and trust numbers: tests, files, proven/failing/unverified,
       sizing table (RTO measured at N rows, trigger overhead, replay
       time, rate-limit and shutdown measurements).
    6. Security posture: guarantees and the evidence for each; residual
       risks; the documented not-detected list.
    7. OPEN HARD GATES: 1 (off-host encrypted backup + real drill),
       2 (append-only anchor store, PutObject-only credential, one
       verification), 3 (reconciliation in CI and anchor workflow:
       satisfied or not), the no-second-human caveat, and the sentence:
       "tamper-evident" must not be used in product text until the gates
       are closed.
    8. ASSUMPTIONS and DECISIONS NEEDED FROM THE OWNER, each with an ID
       and a recommendation.
    9. WHAT WAS NOT DONE, stated plainly.
    10. Recommended next steps for Gate 1, in priority order.
 Z6 Final sync proof: `git rev-parse HEAD` == origin/main; all tags
    pushed (batch-a-done ... batch-d-done, gate-0-exit); CI green on that
    SHA; the clean-clone `pnpm verify` tail pasted. Nothing uncommitted,
    nothing unpushed.

Final verdict: GATE 0 COMPLETE | GATE 0 COMPLETE WITH OPEN HARD GATES |
NOT COMPLETE (list blockers). Do not use COMPLETE without the second
phrase while any HARD GATE is open.

REPORT FORMAT AT EACH BATCH END (unchanged from the master brief, plus):
  - the audit verdict and a link to its audit file
  - the findings table (F-n, severity, root cause, fix, regression test)
  - the red-team attempts and their results