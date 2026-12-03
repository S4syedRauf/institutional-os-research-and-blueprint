B0-F02 AUTHORIZED. Merge hold RETAINED. B1 still unauthorized.

Your report verified completely against the API. main still 66c8f8d, branch
head e6c9ced, PR #4 open unmerged, run 46978050420 green both jobs, run
46976217252 preserved red, PR #5 closed unmerged. Nothing you claimed is
unsupported.

You were also right to contradict my earlier prediction about which gate fails
in run #1, and to record the impossible acceptance as impossible rather than
manufacturing a result. That is the behaviour I want to continue.

=== NEW EVIDENCE THAT REFRAMES B0-F02 ===

I compared the commit lineage and trees:

  5c4b182  -> CI GREEN   46972810296
  b81d460  -> CI RED     46976217252   (change from 5c4b182: DOCUMENTATION ONLY)
  e6c9ced  -> CI GREEN   46978050420   (change from b81d460: DOCUMENTATION ONLY)

No runtime, test, migration, generator, or selector differs across those three.
Identical functional code produced green, red, green.

Consequence, and keep the two halves separate in your report:

  PROVEN      the failure is intermittent and environmental. Nothing the
              documentation commit introduced caused it, because it introduced
              nothing functional.
  UNKNOWN     the mechanism producing seq 99 against expected 232.

So B0-F02 is not "find the bug the docs commit added". It is "find and
eliminate a latent race in the restore drill". Record that reframing in D-log.

=== EXECUTE B0-F02, DIAGNOSIS FIRST. Do not fix anything yet. ===

Capture, in ONE failing run, before any commit inside the probe transaction:

  1. The restore manifest's recorded head sequence for the drill tenant.
  2. The restored database's actual max(audit sequence) for that tenant,
     queried directly, not through the actor-visible view.
  3. The probe insert's returned sequence, via RETURNING.
  4. The sequence object's last_value at that moment.
  5. Row counts: actor-visible vs authoritative, per tenant.
  6. The connection identity: database name, role, and current_setting for
     app.tenant_id / app.actor_id as seen inside the transaction BEFORE commit.
  7. The scratch DB name, so the run is identifiable.

These three numbers decide everything and no other finding does:

  manifest_head : restored_max_seq : expectation

  If manifest = 98 and expectation = 232  -> the EXPECTATION is computed from
      the wrong source. Test-side defect.
  If manifest = 231 and restored_max = 98 -> the RESTORE lost rows.
      Restore-side defect.
  Paste all three. Do not proceed until they are side by side.

Then find the race. Candidates to test, in this order, each by instrumentation
rather than by reading:

  a) Seed-to-manifest ordering: is the manifest written from the seed's intended
     count rather than from the database's committed state? If a producer reads
     before the seed's transaction commits, the head is stale by exactly the
     in-flight rows.
  b) Sequence vs head confusion: is one counter per-tenant and the other global?
     Compare last_value against max(seq) for the same tenant; if they diverge,
     the comparison is structural, not a race.
  c) Concurrent writers: the drill creates a scratch DB per run, but does
     anything still share a cluster, a role, or a sequence with the main suite?

REPRODUCTION REQUIREMENT, and this is the acceptance that matters:

  A single reproduction proves it is possible, not that you understand it.
  Reproduce the mismatch at least 3 times, then prove the fix with at least 10
  CONSECUTIVE full-suite runs on unchanged code, every one pasted. One green
  run does not close a flake - that is the whole reason this defect is still
  open after a green run at e6c9ced.

WHEN you have a cause, the fix must be the smallest reviewed correction, must
not edit an applied migration, must not weaken the check, and must preserve the
S2 negative control. If the fix touches a fingerprinted source file, it needs its
own genuine browser re-stamp - and never a hand-edited cached output.

=== STILL IN FORCE ===
  Merge hold. PR #4 stays open and unmerged. main stays 66c8f8d.
  B1 not started. B0-F01 portability stays parked - do not fix it incidentally.
  Never rerun 46976217252. Never import its failing report into the cached
  output. Never treat the green e6c9ced run as evidence that B0-F02 is fixed.
  trust/checks.json remains immutable.

ACCEPTANCE for closing B0-F02 - paste raw output for each:
  1. The manifest : restored_max : expectation capture from a failing run.
  2. The named cause, with the instrumentation that proves it.
  3. The failing regression test that reproduces it before the fix.
  4. 10 consecutive full-suite greens AFTER the fix, all pasted, no gaps.
  5. Trust report 12 / 0 / 3 across those runs, and browser-signin proven.
  6. A final CI run on the fix head, both jobs green, run URL.
  7. Explicit confirmation that F-A4-3's negative control is intact.

REPORT the 8 sections. Ask one question. STOP. Do not merge. Do not start B1.