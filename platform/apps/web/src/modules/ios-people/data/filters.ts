/**
 * Filters — module: ios-people.
 * ----------------------------------------------------------------------------
 * Pure functions (no React) so the directory and relationship screens filter
 * exactly the same way in the UI and in tests (filters.test.ts).
 * Scope rule mirrors the database: a row is "in" an org node when its ltree
 * path equals the node path or descends from it (`path <@ scope` in SQL,
 * ADR-0002). Search is case-insensitive over name, email and org name.
 * Customise: add fields to `haystack` to make them searchable.
 */
import type { AccountKind, PersonRow, RelationName, Relationship } from '@/data-access/types';

/** ltree `<@`: is `path` equal to or below `scope`? */
export const withinScope = (path: string, scope: string) => path === scope || path.startsWith(`${scope}.`);

export interface PeopleFilter {
  query: string;
  /** 'all' or one account kind. */
  kind: AccountKind | 'all';
  /** 'all' or an org path; matches that node and everything below it. */
  scope: string;
}

const norm = (s: string) => s.trim().toLowerCase();

export const filterPeople = (rows: PersonRow[], f: PeopleFilter): PersonRow[] => {
  const q = norm(f.query);
  return rows.filter((p) => {
    if (f.kind !== 'all' && !p.kinds.includes(f.kind)) return false;
    if (f.scope !== 'all' && !withinScope(p.orgPath, f.scope)) return false;
    if (!q) return true;
    const haystack = `${p.givenName} ${p.familyName} ${p.email ?? ''} ${p.orgName}`.toLowerCase();
    return haystack.includes(q);
  });
};

/** A relationship joined with the two people it links. */
export interface RelationshipRow extends Relationship {
  subject: PersonRow | undefined;
  object: PersonRow | undefined;
}

export const joinRelationships = (rels: Relationship[], people: PersonRow[]): RelationshipRow[] => {
  const byId = new Map(people.map((p) => [p.id, p]));
  return rels.map((r) => ({ ...r, subject: byId.get(r.subjectPersonId), object: byId.get(r.objectPersonId) }));
};

export const filterRelationships = (rows: RelationshipRow[], f: { query: string; relation: RelationName | 'all' }): RelationshipRow[] => {
  const q = norm(f.query);
  return rows.filter((r) => {
    if (f.relation !== 'all' && r.relation !== f.relation) return false;
    if (!q) return true;
    const name = (p: PersonRow | undefined) => (p ? `${p.givenName} ${p.familyName}` : '');
    return `${name(r.subject)} ${name(r.object)} ${r.provenance}`.toLowerCase().includes(q);
  });
};

/** Is a validity window open at `at` (ISO)? validTo null = open-ended. */
export const isCurrent = (validFrom: string, validTo: string | null, at = new Date().toISOString()) =>
  Date.parse(validFrom) <= Date.parse(at) && (validTo === null || Date.parse(validTo) >= Date.parse(at));
