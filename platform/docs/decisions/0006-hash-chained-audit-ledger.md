# ADR-0006: Append-only, hash-chained audit ledger in PostgreSQL

## Status
Accepted

## Date
2026-11-27

## Context
Promise 5 ('you can prove your data is safe') needs evidence that cannot be quietly edited.

## Decision
`audit_event` with a per-tenant sequence and SHA-256 chain computed by a BEFORE INSERT trigger (SECURITY DEFINER, per-tenant advisory lock). Tenant, actor and time come from the database context. UPDATE/DELETE are impossible through three layers (no policy under FORCE RLS, row trigger, statement trigger for TRUNCATE). `app.verify_audit_chain()` detects any edit. Periodic anchoring of the chain head outside the database (e.g. to object storage with retention lock) is planned in ops.

## Alternatives Considered
External ledger services (QLDB, immudb): extra infrastructure; rejected for self-hostability. Logging to files: not queryable, not tenant-visible.

## Consequences
Audit inserts are serialised per tenant; acceptable at school scale (measured later in perf tests).
