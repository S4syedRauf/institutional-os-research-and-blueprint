/**
 * access.test.ts — grant status, reach and "no standing access" (ios-access).
 */
import { describe, expect, it } from 'vitest';
import { createMockApi } from '@/data-access/api';
import { accountsWithoutGrant, filterGrants, grantStatus, joinGrants, reachOf } from './access';

const api = createMockApi();
const AT = new Date('2026-11-27T00:00:00+05:30');

describe('grantStatus', () => {
  it('classifies effective-dated grants', () => {
    expect(grantStatus({ validFrom: '2026-06-01T00:00:00Z', validTo: null }, AT)).toBe('active');
    expect(grantStatus({ validFrom: '2027-01-01T00:00:00Z', validTo: null }, AT)).toBe('scheduled');
    expect(grantStatus({ validFrom: '2026-06-01T00:00:00Z', validTo: '2026-10-01T00:00:00Z' }, AT)).toBe('ended');
    expect(grantStatus({ validFrom: '2026-06-01T00:00:00Z', validTo: '2027-02-01T00:00:00Z' }, AT)).toBe('expiring');
    expect(grantStatus({ validFrom: '2026-06-01T00:00:00Z', validTo: '2028-01-01T00:00:00Z' }, AT)).toBe('active');
  });
});

describe('reach and joins', () => {
  it('a group-level grant reaches everyone; a campus grant only its campus', async () => {
    const people = await api.people();
    expect(reachOf('sunrise', people)).toBe(people.length);
    const kukatpally = reachOf('sunrise.sps.kukatpally', people);
    expect(kukatpally).toBe(people.filter((p) => p.orgPath.startsWith('sunrise.sps.kukatpally')).length);
    expect(kukatpally).toBeLessThan(people.length);
  });

  it('joins holder, scope name and status, and filters by role', async () => {
    const [grants, accounts, people, units] = await Promise.all([api.grants(), api.accounts(), api.people(), api.orgUnits()]);
    const rows = joinGrants(grants, accounts, people, (p) => units.find((u) => u.path === p)?.name ?? p, AT);
    expect(rows).toHaveLength(grants.length);
    const bursar = filterGrants(rows, { query: '', role: 'bursar' });
    expect(bursar).toHaveLength(1);
    expect(bursar[0]).toMatchObject({ scopeName: 'Hyderabad Main Campus', status: 'active' });
    expect(bursar[0].person?.givenName).toBe('Ravi');
    expect(filterGrants(rows, { query: 'auditor', role: 'all' })).toHaveLength(0); // search is by holder/unit, not role
    // The auditor grant ends 2027-03-31: 124 days after AT (still 'active'), inside the window later.
    const auditor = filterGrants(rows, { query: 'nandini', role: 'auditor' })[0];
    expect(auditor.status).toBe('active');
    expect(grantStatus(auditor, new Date('2027-01-15T00:00:00+05:30'))).toBe('expiring');
  });

  it('vendor support can authenticate but holds no grant', async () => {
    const [grants, accounts] = await Promise.all([api.grants(), api.accounts()]);
    const none = accountsWithoutGrant(accounts, grants);
    expect(none.map((a) => a.kind)).toEqual(['support']);
  });
});
