# B0-F01 — Trust-report artifact portability

Status: PARKED. Attached to B0 as a separate follow-up; not implemented by the B0 re-stamp and not permission to start B1.

## Observed defect

`platform/scripts/trust-report.ts:19–26` makes test paths relative only when the raw suite path starts with the current checkout root. Genuine CI artifacts from run `46970913224` use `/home/runner/work/institutional-os-research-and-blueprint/institutional-os-research-and-blueprint/platform/`; replaying them unchanged under `/home/ubuntu/newrepo/platform` emitted absolute CI paths in the generated evidence. The result had the correct verdicts but different bytes from the CI-relative output.

## Workaround used for this re-stamp

The unchanged generator was run in a disposable worktree at the exact root recorded in those artifacts, using the original downloaded root/web/browser reports. The output was imported losslessly. Replaying the generator there produced the same SHA-256, repository-relative evidence paths, 12 proven / 0 failing / 3 unverified, and browser-signin proven with 11 matches. Run #2 `46972810296` then passed both unit and compose equality gates at head `5c4b1822e8177d664d7aceadbb76eb93beed1032`.

## Proposed future acceptance — requires its own authorization

Add a failing portability test using the same raw report represented at two checkout roots. Fix path normalization without altering test titles, outcomes, selectors, or the immutable trust manifest. Require identical normalized evidence and verdicts across roots, rejection of malformed/ambiguous source paths, and a genuine CI re-stamp because the generator is a fingerprinted source file. Preserve all existing negative controls and the code/CI fingerprint scope.

No generator, raw artifact, runtime code, or test was changed for this workaround. Undo the environment workaround by removing the disposable worktree; undo a future implementation only through a new commit and its own evidence cycle.
