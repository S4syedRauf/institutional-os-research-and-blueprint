# ADR-0005: Relationship authorisation: OpenFGA-compatible model, tuples in PostgreSQL

## Status
Accepted

## Date
2026-11-27

## Context
v3 §5.2 rule 2: one permission engine, relationship-based plus RBAC, evaluated once and pushed into RLS and AI retrieval. OpenFGA is the target engine, but a second datastore must stay consistent with RLS.

## Decision
The model is written in OpenFGA DSL (`authz/model.fga`) and is the contract. Tuples live in PostgreSQL (`relationship`, `role_grant`) and RLS reads them directly, so the API and the database can never disagree. An `Authorizer` interface in the API exposes `check()`; a later adapter can mirror tuples to an OpenFGA server for cross-service checks without changing callers.

## Alternatives Considered
OpenFGA as the only source of truth: RLS could not consult it without network calls from the database; rejected for now. Pure RBAC: cannot express guardian-of a specific child.

## Consequences
Tuple writes are ordinary transactional SQL. Complex usersets (e.g. teacher_of via section membership) are added as SQL views mirroring the DSL.
