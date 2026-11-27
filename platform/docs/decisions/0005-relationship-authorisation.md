# ADR-0005: Relationship authorisation: OpenFGA-compatible model, tuples in PostgreSQL

## Status
Accepted

## Date
2026-11-27

## Context
v3 §5.2 rule 2: one permission engine, relationship-based plus RBAC, evaluated once and pushed into RLS and AI retrieval. OpenFGA is the target engine, but a second datastore must stay consistent with RLS.

## Decision
The model is written in OpenFGA DSL (`authz/model.fga`) and is the contract. Tuples live in PostgreSQL (`relationship`, `role_grant`) and RLS reads them directly, so the API and the database can never disagree. **Status (27 Nov 2026):** no `Authorizer` interface or `check()` exists in the API; enforcement is the SQL policies only. A later adapter could mirror tuples to an OpenFGA server for cross-service checks.

## Alternatives Considered
OpenFGA as the only source of truth: RLS could not consult it without network calls from the database; rejected for now. Pure RBAC: cannot express guardian-of a specific child.

## Consequences
Tuple writes are ordinary transactional SQL. Complex usersets (e.g. teacher_of via section membership) are added as SQL views mirroring the DSL.

## Amendment — 2026-11-27 (T5): a guardian sees only their own link
`relationship_read` used to expose every link whose object person was visible, so a guardian could see every other guardian of their child (custody and safeguarding risk). Migration `0005` narrows it: a link is visible to a caller whose org reach contains the object person (staff), or to the person who is the subject of the link. Guardians have no reach, so they see only their own links. Test: `db/test/relationship-visibility.test.ts` and the HTTP red team. Residual: any staff member with the child's campus in reach can create a relationship; role-specific write permissions come with Gate 1 People & Households.
