# ADR-0007: Configuration as effective-dated, non-overlapping versions

## Status
Accepted

## Date
2026-11-27

## Context
v3 §5.2 rule 7: configuration is versioned data. Gate 0: changing the grading scheme for year N+1 must not alter year N.

## Decision
`config_version(tenant, org_path, key, valid tstzrange/daterange, value jsonb, schema_version)` with a `btree_gist` EXCLUDE constraint preventing overlapping ranges for the same key and org path. Resolution 'as of date D at org path P' picks the deepest ancestor path with a version covering D (inheritance by group with recorded overrides). Every change is audited.

## Alternatives Considered
Mutable settings rows: destroy history; rejected. Event-sourced config: more machinery than needed.

## Consequences
Readers must always pass an as-of date; helpers default to today.
