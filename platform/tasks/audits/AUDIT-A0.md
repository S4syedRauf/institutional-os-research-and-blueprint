# AUDIT — A0 (Level 1 micro-audit): the local gate `pnpm verify`

Base `a4c26a1` → commit under audit (this commit). Every item below is a pasted command output.

## M1 Scope
```
 platform/scripts/self-audit.sh | 272 ++++++++++++++++++
 platform/scripts/verify-all.sh |  79 +++++
 platform/tasks/MASTER-BRIEF.md | 640 +++++++++++++++++++++++++++++++++++++++++
 platform/tasks/PROGRESS.md     |  26 ++
 platform/tasks/REVIEW-NOTES.md |  21 ++
 platform/tasks/SKILL.md        |  85 ++++++
 platform/tasks/audits/.gitkeep |   0
 10 files changed, 1131 insertions(+), 1 deletion(-)
```
Only the gate, the self-audit script, the persisted instructions and `.gitignore`. No product code. PASS.

## M2 Failing-first and mutation
Red run (a deliberate unused variable in `scripts/authz-bench.ts`, gate stops at step 2):
```
$ eslint --max-warnings 0 .
/home/ubuntu/newrepo/platform/scripts/authz-bench.ts
  149:7  error  'deliberateLintError' is assigned a value but never used  @typescript-eslint/no-unused-vars
✖ 1 problem (1 error, 0 warnings)
--- FAILED (4s): lint (--max-warnings 0)
VERIFY FAILED at step 2: lint (--max-warnings 0)
```
A second, independent red run — the dirty-tree check fired on the gate's own first execution:
```
=== [8] git status --porcelain is empty
 M platform/package.json
?? platform/.verify.log
VERIFY FAILED at step 8: the working tree is dirty after the gate
```
Green run (after reverting, on the committed tree):
```
EXIT=0
=== [1] typecheck                 --- ok (12s)
=== [2] lint (--max-warnings 0)   --- ok (11s)
=== [3] tests (root + web)        --- ok (66s)
=== [4] trust report              --- ok (65s)
=== [5] trust report committed    --- ok (0s)
=== [6] web build                 --- ok (15s)
=== [7] pnpm audit --prod         --- ok (1s)
=== [8] working tree clean        --- ok
VERIFY OK: 8 steps, a149077
```
PASS. (Mutation check: the two red runs above are the mutation — the gate was broken deliberately and refused.)

## M3 No weakening
```
$ git diff a4c26a1..HEAD -- '*test*' '*.yml' | grep -nE '^-.*(expect|assert)|\.skip|\.only|xit\(|xdescribe|todo\(|continue-on-error|\|\| true'
(no output)
```
PASS.

## M4 Migrations
```
$ git diff --name-status a4c26a1..HEAD -- platform/db/migrations
(no output)
```
PASS — no migration touched.

## M5 Dependencies
```
$ git diff a4c26a1..HEAD -- '**/package.json' | grep '^+' | grep -v '^+++'
+    "verify": "bash scripts/verify-all.sh"
```
One script entry; no dependency added, lockfile unchanged. PASS.

## M6 Secrets
```
$ git diff a4c26a1..HEAD | grep -nE 'BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}'
(no output)
```
PASS.

## M7 Local gate
`pnpm verify` exit 0, tail pasted under M2. PASS.

## M8 Docs
- `CHANGELOG.md`: row added under `0.8.1-hardening-a0`.
- `tasks/PROGRESS.md`: A0 row updated to `done` with this commit.
- Test count: unchanged at 251 (`Tests 251 passed (251)` in the gate's step 3), and the docs say 251.

## Verdict
**PASS.**

## Note on the gate's own limitation (recorded, not hidden)
Step 8 requires a clean tree, which cannot be true *before* a task's first commit. The order used from A0 on:
commit the task (code + tests + CHANGELOG + PROGRESS), then run `pnpm verify` on the committed tree, then push.
A red gate after the commit is fixed in a follow-up commit that also records the finding — never by pushing anyway.
