# ADR-0011: Who may read the audit ledger — org-path scoped by default, tenant-wide only by audited grant
## Status
Accepted (owner decision D6). **Decision recorded now; implementation is task T-2.6 (Phase 2).** Today's behaviour is described under Consequences.
## Date
2026-11-27
## Context
Migration 0006 lets any account holding an admin or `auditor` grant read the **whole tenant's** audit ledger, because `audit_event` rows carry no org path (`app.can_read_audit()` ignores grant scope). A campus admin can therefore read events about other campuses. The ledger holds who did what to whose record, so over-broad reading is itself a privacy leak between campuses of one group.
## Decision
1. **Default:** an account reads audit events only for subjects inside the org-path reach of its currently valid grants (same ltree reach rule as every other table, ADR-0002), plus its own actions.
2. **Tenant-wide read** requires an explicit `audit_reader` grant on the tenant root path, issued by a group admin, with an expiry, and **recorded in the ledger itself** (a grant is an audited event).
3. **Implementation (T-2.6):** a new migration adds a nullable-then-required `org_path ltree` to new `audit_event` rows (set by the audit writer from the target's path), a new RLS policy using `app.admin_reach()`, and negative tests (campus admin cannot read another campus's events; tenant-wide reader can; the grant itself is visible in the ledger). Existing rows are not rewritten (the chain is append-only and hashed): they stay readable only through the tenant-wide grant, and the hash rule is extended in a versioned way if `org_path` joins the hashed fields (decided in T-2.6 with the parity test).
## Alternatives Considered
- Keep tenant-wide for all admins: simplest, and the current state; leaks across campuses; rejected as the default.
- Per-event ACL lists: more flexible, far more machinery.
## Consequences
Until T-2.6 ships, **the documented behaviour is the leak**: any admin/auditor grant reads the tenant-wide ledger (`db/migrations/0006_audit_reader.sql`). It is listed as a known gap in the CHANGELOG. No new migration is written for this ADR in Phase 1 (owner instruction: implement in Phase 2).
