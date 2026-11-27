/**
 * PlatformApi — the single contract between the web console and the backend.
 * ----------------------------------------------------------------------------
 * Pages never fetch directly; they call `useApi()` and the hooks below. Two
 * adapters satisfy the contract:
 *   • createMockApi()  — in-memory demo tenant (./fixtures.ts). Default today.
 *   • HTTP adapter     — apps/api (Gate 0 T4–T5). Will replace the mock with
 *                        no page changes; same method names and shapes.
 * The mock never pretends to enforce security: row-level security lives in
 * PostgreSQL (db/migrations/0002) and is proven by db/test/rls.test.ts.
 * Customise: swap the adapter in <ApiProvider api={…}> (tests inject their own).
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { createElement } from 'react';
import type { Account, AuditEvent, ChainVerification, OrgUnit, PersonRow, Relationship, RoleGrant, Tenant } from './types';
import { ACCOUNTS, GRANTS, ORG_UNITS, PEOPLE, RELATIONSHIPS, SESSION_ACCOUNT_ID, TENANT } from './fixtures';

export interface Session {
  tenant: Tenant;
  account: Account;
  displayName: string;
  grants: RoleGrant[];
}

export interface PlatformApi {
  /** Whether data comes from the demo adapter (shown as a banner). */
  readonly mode: 'demo' | 'live';
  session(): Promise<Session>;
  orgUnits(): Promise<OrgUnit[]>;
  people(): Promise<PersonRow[]>;
  accounts(): Promise<Account[]>;
  grants(): Promise<RoleGrant[]>;
  relationships(): Promise<Relationship[]>;
  auditEvents(): Promise<AuditEvent[]>;
  verifyAuditChain(): Promise<ChainVerification>;
}

/* ── Hash chain (mirrors the *idea* of 0003_audit.sql; server is authoritative) ── */
const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

export const canonicalAuditPayload = (e: Omit<AuditEvent, 'hash'>) =>
  [e.prevHash ?? '', e.seq, e.occurredAt, e.actorId ?? '', e.action, e.objectType, e.objectId ?? '', e.purpose ?? '', JSON.stringify(e.detail)].join('|');

export const hashAuditEvent = async (e: Omit<AuditEvent, 'hash'>) =>
  hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalAuditPayload(e))));

export const verifyChain = async (events: AuditEvent[]): Promise<ChainVerification> => {
  let prev: string | null = null;
  for (const [i, e] of [...events].sort((a, b) => a.seq - b.seq).entries()) {
    const { hash, ...rest } = e;
    if (e.seq !== i + 1 || e.prevHash !== prev || (await hashAuditEvent(rest)) !== hash) {
      return { ok: false, checked: i, brokenAtSeq: e.seq, verifiedAt: new Date().toISOString() };
    }
    prev = hash;
  }
  return { ok: true, checked: events.length, brokenAtSeq: null, verifiedAt: new Date().toISOString() };
};

type DraftEvent = Pick<AuditEvent, 'action' | 'objectType' | 'objectId' | 'purpose' | 'detail'> & { actor: number | null; at: string };

const actor = (n: number | null) => (n === null ? null : ACCOUNTS[n - 1].id);

/** Demo ledger: what Gate 0 already writes (sign-ins, grants, reads of restricted data). */
const DRAFT_EVENTS: DraftEvent[] = [
  { at: '2026-11-20T09:00:00+05:30', actor: null, action: 'tenant.created', objectType: 'tenant', objectId: TENANT.id, purpose: 'onboarding', detail: { name: TENANT.name } },
  { at: '2026-11-20T09:02:11+05:30', actor: null, action: 'idp.trusted', objectType: 'tenant_idp', objectId: 'sso.sunrise.example', purpose: 'onboarding', detail: { issuer: 'https://sso.sunrise.example/realms/sunrise' } },
  { at: '2026-11-20T09:05:40+05:30', actor: 1, action: 'org_unit.created', objectType: 'org_unit', objectId: 'sunrise.sps', purpose: null, detail: { kind: 'institution' } },
  { at: '2026-11-20T09:06:02+05:30', actor: 1, action: 'org_unit.created', objectType: 'org_unit', objectId: 'sunrise.sdc', purpose: null, detail: { kind: 'institution' } },
  { at: '2026-11-20T09:12:48+05:30', actor: 1, action: 'role_grant.created', objectType: 'role_grant', objectId: 'principal@sunrise.sps', purpose: null, detail: { account: 'lakshmi.narayanan' } },
  { at: '2026-11-20T09:13:30+05:30', actor: 1, action: 'role_grant.created', objectType: 'role_grant', objectId: 'bursar@sunrise.sps.hyd_main', purpose: null, detail: { account: 'ravi.kumar' } },
  { at: '2026-11-21T08:01:15+05:30', actor: 7, action: 'auth.sign_in', objectType: 'account', objectId: 'joseph.mathew', purpose: null, detail: { method: 'oidc' } },
  { at: '2026-11-21T08:20:02+05:30', actor: 7, action: 'person.imported', objectType: 'person', objectId: null, purpose: 'migration', detail: { rows: 26, source: 'csv' } },
  { at: '2026-11-21T10:44:37+05:30', actor: 2, action: 'relationship.created', objectType: 'relationship', objectId: 'guardian_of', purpose: 'admission', detail: { guardian: 'Imran Khan', child: 'Zara Khan' } },
  { at: '2026-11-22T11:03:51+05:30', actor: 4, action: 'person.restricted_read', objectType: 'person', objectId: 'Ayaan Khan', purpose: 'fee_concession_review', detail: { field: 'date_of_birth' } },
  { at: '2026-11-24T07:58:09+05:30', actor: 5, action: 'auth.sign_in', objectType: 'account', objectId: 'meena.iyer', purpose: null, detail: { method: 'oidc' } },
  { at: '2026-11-24T16:30:00+05:30', actor: 11, action: 'audit.chain_verified', objectType: 'tenant', objectId: TENANT.id, purpose: 'monthly_review', detail: { ok: true } },
  { at: '2026-11-26T09:15:22+05:30', actor: 1, action: 'role_grant.created', objectType: 'role_grant', objectId: 'auditor@sunrise', purpose: null, detail: { account: 'nandini.ghosh', valid_to: '2027-03-31' } },
  { at: '2026-11-27T05:20:00+05:30', actor: 1, action: 'auth.sign_in', objectType: 'account', objectId: 'asha.rao', purpose: null, detail: { method: 'oidc' } },
];

const buildLedger = async (): Promise<AuditEvent[]> => {
  const out: AuditEvent[] = [];
  let prev: string | null = null;
  for (const [i, d] of DRAFT_EVENTS.entries()) {
    const base: Omit<AuditEvent, 'hash'> = {
      seq: i + 1,
      occurredAt: d.at,
      actorId: actor(d.actor),
      action: d.action,
      objectType: d.objectType,
      objectId: d.objectId,
      purpose: d.purpose,
      detail: d.detail,
      prevHash: prev,
    };
    const hash = await hashAuditEvent(base);
    out.push({ ...base, hash });
    prev = hash;
  }
  return out;
};

const orgName = (path: string) => ORG_UNITS.find((o) => o.path === path)?.name ?? path;

export const createMockApi = (opts: { ledger?: AuditEvent[] } = {}): PlatformApi => {
  let ledger: Promise<AuditEvent[]> | null = opts.ledger ? Promise.resolve(opts.ledger) : null;
  const getLedger = () => (ledger ??= buildLedger());
  const account = ACCOUNTS.find((a) => a.id === SESSION_ACCOUNT_ID)!;
  const person = PEOPLE.find((p) => p.id === account.personId)!;
  return {
    mode: 'demo',
    session: async () => ({
      tenant: TENANT,
      account,
      displayName: `${person.givenName} ${person.familyName}`,
      grants: GRANTS.filter((g) => g.accountId === account.id),
    }),
    orgUnits: async () => ORG_UNITS,
    people: async () =>
      PEOPLE.map((p) => {
        const accs = ACCOUNTS.filter((a) => a.personId === p.id);
        return { ...p, kinds: accs.map((a) => a.kind), email: accs.find((a) => a.email)?.email ?? null, orgName: orgName(p.orgPath) };
      }),
    accounts: async () => ACCOUNTS,
    grants: async () => GRANTS,
    relationships: async () => RELATIONSHIPS,
    auditEvents: async () => [...(await getLedger())].sort((a, b) => b.seq - a.seq),
    verifyAuditChain: async () => verifyChain(await getLedger()),
  };
};

/* ── React wiring ─────────────────────────────────────────────────────── */
const ApiContext = createContext<PlatformApi | null>(null);

export const ApiProvider = ({ api, children }: { api: PlatformApi; children: ReactNode }) =>
  createElement(ApiContext.Provider, { value: api }, children);

export const useApi = (): PlatformApi => {
  const api = useContext(ApiContext);
  if (!api) throw new Error('useApi() needs <ApiProvider> (see src/App.tsx)');
  return api;
};

export interface Resource<T> {
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
}

/** Loads one PlatformApi resource, e.g. `useResource((api) => api.people())`. */
export const useResource = <T,>(load: (api: PlatformApi) => Promise<T>): Resource<T> => {
  const api = useApi();
  const [state, setState] = useState<Resource<T>>({ data: undefined, error: undefined, loading: true });
  useEffect(() => {
    let live = true;
    load(api).then(
      (data) => live && setState({ data, error: undefined, loading: false }),
      (error: unknown) => live && setState({ data: undefined, error: error instanceof Error ? error : new Error(String(error)), loading: false }),
    );
    return () => {
      live = false;
    };
    // `load` is an inline lambda per call site; the resource identity is the api.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);
  return state;
};
