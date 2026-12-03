AUTHORISED — B0, re-stamp scope only. Your analysis was correct and your stop was
correct. The ambiguity was in my wording, not in your reading of it.

SHARPENED RULE, effective now:

  platform/trust/checks.json                  = INPUT. Never edited, ever.
  apps/web/src/generated/trust-checks.json    = OUTPUT. Written only by
                                                trust-report.ts.
  ops/e2e/evidence/browser-signin.json        = OUTPUT. Written only by
                                                browser-evidence.ts from a real
                                                Playwright run.

  Editing an input forges a claim. Regenerating an output from genuine CI
  evidence records one. You are authorised for the second, never the first.

I verified the mechanism you found: browser-evidence.ts:167-176 puts
.github/workflows/platform-ci.yml in the digest as an explicit special case, and
line 241 rejects an envelope whose codeDigest is stale. Your chain is exactly
right. Note one precision you did not state: restore-drill.yml is NOT in the
digest (the filter matches that one filename only), so its concurrency change is
free.

EXECUTE THIS, IN THIS ORDER, ON step/S1-real-browser-auth. Do not merge yet.

STEP 1 - Record the BEFORE digest.
  cd platform && pnpm exec tsx -e "import('/home/ubuntu/.../scripts/browser-evidence.ts').then(m=>console.log(m.computeCodeDigest('.')))"
  Simpler and preferred: cat ops/e2e/evidence/browser-signin.json | grep codeDigest
  Paste it. This is the "before" value.

STEP 2 - Make both workflow edits in ONE commit.
  a) platform-ci.yml — add concurrency keyed on the commit SHA, and scope push
     to main so a feature branch gets one run via pull_request:
       on:
         push:
           branches: [main]
           paths: ['platform/**', '.github/workflows/platform-ci.yml']
         pull_request:
           paths: ['platform/**', '.github/workflows/platform-ci.yml']
       concurrency:
         group: ${{ github.workflow }}-${{ github.event.pull_request.head.sha || github.sha }}
         cancel-in-progress: true
  b) restore-drill.yml — add the same concurrency block (costs no re-stamp).
  Commit message must state: "ci: key concurrency on the commit SHA; scope push
  runs to main. Invalidates the committed browser evidence digest — re-stamp
  follows from CI run <id>."

STEP 3 - Push, and WAIT for run #1 to fail.
  It MUST fail at "Trust report consumes the real browser run; browser-signin
  must be proven". That failure is the mechanism working: it refuses evidence
  built from different source. Paste the failing step name and the
  "browser evidence code digest is stale" reason from the job log.
  If run #1 PASSES, stop and report it - that would mean the digest did not
  cover your change and my analysis was wrong.
  Do NOT re-run it. Do NOT retry it for green.

STEP 4 - Download the genuine artefacts from THAT run (id above):
  - .reports/browser-evidence.json            (from compose-e2e)
  - .reports/root.json and .reports/web.json  (from test)
  Their presence on a failed run is expected: the upload steps use if: always().

STEP 5 - Regenerate using ONLY those downloaded artefacts as inputs:
  cd platform
  pnpm exec tsx scripts/trust-report.ts \
    .reports/root.json .reports/web.json \
    --browser=.reports/browser-evidence.json \
    --out=apps/web/src/generated/trust-checks.json
  cp .reports/browser-evidence.json ops/e2e/evidence/browser-signin.json
  Paste: the new codeDigest, the new generatedAt, the new commit field, and the
  resulting totals (expect 0 failing). Confirm browser-signin = proven with its
  matched count.

STEP 6 - Prove the diff gate will reproduce it locally before pushing:
  git status --short   (only these two files, plus your docs/ledger)
  git diff --stat
  Any file beyond the two generated outputs + CHANGELOG/PROGRESS = stop.

STEP 7 - Commit with the run ID in the message, push, and wait for run #2.
  It must be fully green, including "Trust report must equal the committed file"
  and "Trust report consumes the real browser run; browser-signin must be
  proven". Paste both job conclusions and the run URL.

STEP 8 - Confirm the amplification is actually gone:
  Push a trivial docs-only commit to a throwaway branch that has NO pull
  request. Show that it produces exactly ONE run, not two. Then delete the
  branch. Paste the run list proving it.

STEP 9 - Only now merge PR #4 with a merge commit, then reconcile ON MAIN in one
  further commit: PROGRESS.md S1 row = Done citing the run IDs, Next step = B1,
  CHANGELOG.md entry, and the duplicate-run finding recorded. Paste
  git log --oneline -3 on main and the main CI run conclusion.

ACCEPTANCE - paste raw output for each:
  1. Before digest and after digest, side by side.
  2. Run #1 failing step name + the stale-digest reason.
  3. The two generated files' diff, and confirmation trust/checks.json is
     absent from it.
  4. Run #2 both jobs green, with the run URL.
  5. One-run proof on the throwaway branch.
  6. PR #4 merged; merge SHA; main green; PROGRESS.md Next step = B1.

FORBIDDEN in this step: touching trust/checks.json; running any generator
without a downloaded CI artefact as its input; hand-editing either output's
JSON; re-running run #1; skipping a test; merging before run #2 is green;
starting B1.

REPORT the 8 sections. Ask one question. STOP.