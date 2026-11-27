/**
 * Audit helpers — module: ios-audit.
 * ----------------------------------------------------------------------------
 * Pure functions shared by AuditLedgerPage and audit.test.ts.
 *   • actionFamily — "auth.sign_in" → "auth" (filter + colour).
 *   • actorName    — account id → person name, or "System" for null actors
 *                    (tenant bootstrap events have no human actor).
 *   • filterEvents — search over action, object, actor and purpose.
 * Customise: FAMILY labels and tones.
 */
import type { Tone } from '@/components/ios';
import type { Account, AuditEvent, PersonRow } from '@/data-access/types';

export const FAMILY: Record<string, { label: string; tone: Tone }> = {
  tenant: { label: 'Tenant', tone: 'primary' },
  idp: { label: 'Identity provider', tone: 'info' },
  org_unit: { label: 'Organisation', tone: 'info' },
  role_grant: { label: 'Role grants', tone: 'warning' },
  auth: { label: 'Sign-in', tone: 'primary' },
  person: { label: 'People', tone: 'success' },
  relationship: { label: 'Relationships', tone: 'success' },
  audit: { label: 'Audit', tone: 'secondary' },
};

export const actionFamily = (action: string) => action.split('.')[0];
export const familyOf = (action: string) => FAMILY[actionFamily(action)] ?? { label: actionFamily(action), tone: 'secondary' as Tone };

/** Restricted reads are always highlighted (purpose-bound access, T7/T8). */
export const isSensitive = (e: Pick<AuditEvent, 'action'>) => e.action.endsWith('.restricted_read');

export const actorName = (actorId: string | null, accounts: Account[], people: PersonRow[]) => {
  if (actorId === null) return 'System';
  const acc = accounts.find((a) => a.id === actorId);
  const p = acc?.personId ? people.find((x) => x.id === acc.personId) : undefined;
  return p ? `${p.givenName} ${p.familyName}` : (acc?.subject ?? 'Unknown account');
};

export interface EventRow extends AuditEvent {
  actor: string;
}

export const filterEvents = (rows: EventRow[], f: { query: string; family: string }) => {
  const q = f.query.trim().toLowerCase();
  return rows.filter((e) => {
    if (f.family !== 'all' && actionFamily(e.action) !== f.family) return false;
    if (!q) return true;
    return `${e.action} ${e.objectType} ${e.objectId ?? ''} ${e.actor} ${e.purpose ?? ''}`.toLowerCase().includes(q);
  });
};

/** "a3f9…c21b" — short, stable hash label for tables. */
export const shortHash = (h: string | null) => (h ? `${h.slice(0, 8)}…${h.slice(-4)}` : 'genesis');
