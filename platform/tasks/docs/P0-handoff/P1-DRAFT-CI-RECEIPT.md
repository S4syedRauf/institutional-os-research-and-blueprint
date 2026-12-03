# P1 draft CI receipt — 2026-12-03

PR9 remains **OPEN / draft / DRAFT / NOT MERGEABLE** at head `c33be09a23fa7c022c5615f5e8924eb39e24534d`. Original posted PR body was captured and remains byte-identical. No workflow rerun or generated-output import occurred.

Actual run: https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47057353033 . API conclusion **failure**, event pull_request, exact headc33be09. Capture command exit0 is not CI success.

```text
test144083960058: failure
failed step: Trust report must equal the committed file (never stale, never hand-edited)
compose-e2e144083960464: success
UNIT EXIT STATUS: root=0 web=0
unverified browser-signin         browser evidence code digest is stale
proven 11 / failing 0 / unverified 4
NEGATIVE CONTROL: localStorage token contamination was rejected
NEGATIVE CONTROL: genuine expired signed token -> API 401
7 passed (2.1m)
proven 12 / failing 0 / unverified 3
ACCEPTANCE: browser-signin = proven; 11 covering tests
ASSERT OK: fresh live trust report equals committed report
```

Same-run unit JSON is checked separately for306root/32files and78web/12files, failed0/pending0. First-source stale digest is the intended refusal mechanism, not a repeated auth/test failure. It does not permit a red merge and does not prove full P1. Remaining error/clamp/cursor/idempotency/permission/lint/SpikeUI/e2e contracts are unimplemented.

All three original artifacts were downloaded once and retained losslessly in the handoff archive: unit-test-reports(id15695707747), browser-signin-proof(id15695516396), compose-logs(id15694404376). The archive also contains exact run/jobs API JSON, original complete raw job log, observer output, original PR body and artifact metadata. Future agent may use these genuine same-run passing reports/envelope through unchanged generators at the recorded CI root; do not fabricate metadata/path edits, import the unit job's stale refusal as a new success, rerun this red run, or pretend a re-stamp is all of P1. Re-stamp itself was not performed in this controlled-handoff step.

Skills: Applied exact-head GitHub verification and lossless evidence preservation. No unrelated feature work, local browser claim or independent approval is implied.
