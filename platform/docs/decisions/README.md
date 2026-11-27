# Architecture Decision Records

Format: agent-skills `documentation-and-adrs`. Never delete an ADR; supersede it.

| ADR | Title | Status |
|---|---|---|
| 0001 | Monorepo, TypeScript, codename institution-os | Accepted |
| 0002 | Shared-schema tenancy with PostgreSQL RLS and an ltree org path | Accepted |
| 0003 | NestJS modular monolith on Fastify, plain SQL migrations | Accepted |
| 0004 | Identity through standard OIDC tokens | Accepted |
| 0005 | Relationship authorisation: OpenFGA-compatible model, tuples in PostgreSQL | Accepted |
| 0006 | Append-only, hash-chained audit ledger in PostgreSQL | Accepted |
| 0007 | Configuration as effective-dated, non-overlapping versions | Accepted |
| 0010 | Browser sign-in: OIDC code + PKCE, token in memory; BFF is the Gate 2 upgrade | Accepted |
| 0011 | Audit-ledger visibility: org-path scoped by default, tenant-wide by audited grant (implementation T-2.6) | Accepted |
| 0012 | External audit anchor: signed hourly heads in an append-only store (implementation T-1.4) | Accepted |
