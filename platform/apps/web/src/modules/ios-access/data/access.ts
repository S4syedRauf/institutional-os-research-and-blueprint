/**
 * Access helpers — module: ios-access.
 * ----------------------------------------------------------------------------
 * Pure functions shared by RolesAccessPage and access.test.ts.
 *   • grantStatus   — effective-dated grants (ADR-0002): a grant only counts
 *                     inside [validFrom, validTo]; 'expiring' = ends ≤ 120 days.
 *   • reachOf       — how many person records a grant's scope reaches, using
 *                     the same `<@` rule as the RLS policy in 0002.
 *   • joinGrants    — grant + account + person for display and search.
 * Customise: EXPIRING_DAYS.
 */
import type { Account, PersonRow, RoleGrant, RoleName } from '@/data-access/types';
import { withinScope } from '@/modules/ios-people/data/filters';

export const EXPIRING_DAYS = 120;

export type GrantStatus = 'active' | 'expiring' | 'scheduled' | 'ended';

export const grantStatus = (g: Pick<RoleGrant, 'validFrom' | 'validTo'>, at = new Date()): GrantStatus => {
  const now = at.getTime();
  if (Date.parse(g.validFrom) > now) return 'scheduled';
  if (g.validTo === null) return 'active';
  const end = Date.parse(g.validTo);
  if (end < now) return 'ended';
  return end - now <= EXPIRING_DAYS * 86_400_000 ? 'expiring' : 'active';
};

export const reachOf = (scopePath: string, people: Pick<PersonRow, 'orgPath'>[]) =>
  people.filter((p) => withinScope(p.orgPath, scopePath)).length;

export interface GrantRow extends RoleGrant {
  account: Account | undefined;
  person: PersonRow | undefined;
  scopeName: string;
  reach: number;
  status: GrantStatus;
}

export const joinGrants = (grants: RoleGrant[], accounts: Account[], people: PersonRow[], unitName: (path: string) => string, at = new Date()): GrantRow[] => {
  const accById = new Map(accounts.map((a) => [a.id, a]));
  const personById = new Map(people.map((p) => [p.id, p]));
  return grants.map((g) => {
    const account = accById.get(g.accountId);
    return {
      ...g,
      account,
      person: account?.personId ? personById.get(account.personId) : undefined,
      scopeName: unitName(g.scopePath),
      reach: reachOf(g.scopePath, people),
      status: grantStatus(g, at),
    };
  });
};

export const filterGrants = (rows: GrantRow[], f: { query: string; role: RoleName | 'all' }) => {
  const q = f.query.trim().toLowerCase();
  return rows.filter((r) => {
    if (f.role !== 'all' && r.role !== f.role) return false;
    if (!q) return true;
    const who = r.person ? `${r.person.givenName} ${r.person.familyName}` : (r.account?.subject ?? '');
    return `${who} ${r.account?.email ?? ''} ${r.scopeName} ${r.scopePath}`.toLowerCase().includes(q);
  });
};

/** Accounts that can sign in but hold no grant at all (e.g. vendor support). */
export const accountsWithoutGrant = (accounts: Account[], grants: RoleGrant[]) =>
  accounts.filter((a) => a.kind !== 'guardian' && a.kind !== 'student' && !grants.some((g) => g.accountId === a.id));
