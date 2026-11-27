# The ten T-1.5 proofs, as given by the owner (MASTER-BRIEF.md section 6)
# Saved verbatim so the mapping in db/test/authz-state.test.ts cites the source, not a memory.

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