# P0-F03 — Readiness duration measurement can be negative

**Status:** OPEN, production-hardening verification required by P12. No owner decision needed. The observed measurement defect is outside P0's one-line restore correction and ten-suite gate.

## Actual evidence

Genuine same-code re-stamp CI https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47040641810 logs:

```text
readiness with postgres stopped: 503 after -432ms
ASSERT OK: the API never restarted (RestartCount 0, StartedAt unchanged) and 503 arrived in -432ms
```

A negative duration is invalid evidence of latency. Cause is UNKNOWN; do not infer a clock step, arithmetic defect or network speed from this output alone. The job itself is genuinely SUCCESS and HTTP503/no-restart checks passed, but its duration must not be cited as credible bounded speed. Complete raw log is preserved in P0-ten-run-and-green-CI.tar.gz/ci-restamp/job.log.

Later unchanged-code CI https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions/runs/47040839525 logs positive137ms, RestartCount0 and StartedAt unchanged. That independent credible result does not erase this instrumentation defect.

## Smallest next step and gate

Read the workflow timing calculation and underlying clock inputs; reproduce its negative case before changing it. Prefer an existing monotonic elapsed mechanism and explicitly reject negative/nonfinite durations while retaining HTTP503, existing upper bound and unchanged API identity assertions. Preserve raw red/green proof. A platform-ci.yml change requires a new genuine browser re-stamp because it remains in the fingerprint; never remove it or narrow the filter. No timing-based fake pass. Resolve before P12 operational latency evidence is certified.

## Workaround and scope

For P0 cite only credible positive measurements (137ms from47040839525), while disclosing the invalid -432ms snapshot. Do not bundle workflow changes or certify wider production hardening in the restored ORDER BY repair. Undo a future fix with a new reviewed commit and new genuine evidence, never a force-push.

**Skills:** Relevant APPLY skills for cause-first debugging, CI evidence and verification are individually loaded/listed in tasks/docs/P0/SKILL-SCAN-2026-12-03.md. All108NOTAPPLICABLE dispositions retain their individual current-phase reasons there and must be re-evaluated before this follow-up's new trigger.

## Additional unchanged-workflow observation — 2026-12-03T06:26Z

Actual timing-output CI47047664562 at42daf980bac1e47136efaa88e1016b64b098c649 is SUCCESS/both jobs SUCCESS, but its DB-down receipt states:

```text
ASSERT OK: the API never restarted (RestartCount 0, StartedAt unchanged) and 503 arrived in -125ms
```

Preserved in P0 timing green-CI archive/ci-restamp/job.log. HTTP503 and unchanged container identity passed; this negative elapsed is invalid latency evidence and does not close the bound's instrumentation proof. Cause remains UNKNOWN. Restore elapsed repair did not change platform-ci.yml; do not infer NTP or a shared external cause. Separate P12 fix/regression/re-stamp remains required.

**Skills:** Applied CI evidence and cause-first verification distinguish a green job from a valid latency measurement. All unrelated skills remain individually NOT APPLICABLE in the complete timing scan.
