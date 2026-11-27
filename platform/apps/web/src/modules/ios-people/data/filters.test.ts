/**
 * filters.test.ts — directory and relationship filtering (module ios-people).
 * ----------------------------------------------------------------------------
 * Scope filtering must follow the same ltree rule as the RLS policy:
 * a node includes itself and its descendants, never a sibling whose label
 * merely shares a prefix (sunrise.sps vs sunrise.sps2).
 */
import { describe, expect, it } from 'vitest';
import { createMockApi } from '@/data-access/api';
import { filterPeople, filterRelationships, isCurrent, joinRelationships, withinScope } from './filters';

const api = createMockApi();

describe('withinScope (ltree <@)', () => {
  it('includes the node itself and descendants', () => {
    expect(withinScope('sunrise.sps', 'sunrise.sps')).toBe(true);
    expect(withinScope('sunrise.sps.hyd_main.primary', 'sunrise.sps')).toBe(true);
  });
  it('excludes ancestors, siblings and prefix look-alikes', () => {
    expect(withinScope('sunrise', 'sunrise.sps')).toBe(false);
    expect(withinScope('sunrise.sdc.gachibowli', 'sunrise.sps')).toBe(false);
    expect(withinScope('sunrise.sps2', 'sunrise.sps')).toBe(false);
  });
});

describe('filterPeople', () => {
  it('returns everyone with no filter', async () => {
    const people = await api.people();
    expect(filterPeople(people, { query: '', kind: 'all', scope: 'all' })).toHaveLength(people.length);
  });
  it('filters by account kind', async () => {
    const rows = filterPeople(await api.people(), { query: '', kind: 'guardian', scope: 'all' });
    expect(rows.map((p) => p.givenName).sort()).toEqual(['Anita', 'Divya', 'Imran', 'Suresh']);
  });
  it('filters by scope using the subtree rule', async () => {
    const rows = filterPeople(await api.people(), { query: '', kind: 'student', scope: 'sunrise.sdc' });
    expect(rows.map((p) => p.givenName).sort()).toEqual(['Nikhil', 'Omar', 'Sneha']);
  });
  it('searches name, email and unit case-insensitively', async () => {
    const people = await api.people();
    expect(filterPeople(people, { query: 'KHAN', kind: 'all', scope: 'all' })).toHaveLength(3);
    expect(filterPeople(people, { query: 'kavita.shah@', kind: 'all', scope: 'all' })).toHaveLength(1);
    expect(filterPeople(people, { query: 'kukatpally', kind: 'student', scope: 'all' }).map((p) => p.givenName).sort()).toEqual(['Kiran', 'Rahul']);
  });
});

describe('relationships', () => {
  it('joins both parties and filters by relation and search', async () => {
    const rows = joinRelationships(await api.relationships(), await api.people());
    expect(rows.every((r) => r.subject && r.object)).toBe(true);
    const imran = filterRelationships(rows, { query: 'imran', relation: 'guardian_of' });
    expect(imran.map((r) => r.object?.givenName).sort()).toEqual(['Ayaan', 'Zara']);
    expect(filterRelationships(rows, { query: '', relation: 'warden_of' })).toHaveLength(2);
  });
  it('treats validity windows as inclusive and open-ended when validTo is null', () => {
    expect(isCurrent('2026-06-01T00:00:00Z', null, '2026-11-27T00:00:00Z')).toBe(true);
    expect(isCurrent('2026-06-01T00:00:00Z', '2026-07-01T00:00:00Z', '2026-11-27T00:00:00Z')).toBe(false);
    expect(isCurrent('2027-01-01T00:00:00Z', null, '2026-11-27T00:00:00Z')).toBe(false);
  });
});
