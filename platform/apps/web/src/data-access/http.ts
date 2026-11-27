/**
 * HTTP adapter — `PlatformApi` against apps/api (UI2, spec/SPEC-web-http-adapter.md).
 * ----------------------------------------------------------------------------
 * Same method names and shapes as createMockApi(), so no page changes. Rules:
 *   • The bearer token comes from an injected `getToken()` on every request (never
 *     cached here) and is sent only to `baseUrl`, as a header. No cookies
 *     (`credentials: 'omit'`), so there is no ambient authority and no CSRF surface.
 *   • No token → ApiError 401 and no network call.
 *   • Any failure is an ApiError {status, code}; raw bodies and stack text are never shown.
 *   • Paging is bounded (MAX_PAGES), so a misbehaving server cannot loop the console.
 *   • Authorisation is the server's job (row-level security). The adapter shows what it is
 *     given; it never decides who may see what.
 * This file imports only types from ./api, so it stays free of React and is also
 * exercised against the real API in apps/api/test/web-adapter.e2e.test.ts.
 * Customise: baseUrl and getToken in src/App.tsx (through scripts/adapt-spike-core.py).
 */
import type { PlatformApi, Session } from './platform-api.ts';
import type { Account, AccountKind, AuditEvent, ChainVerification, OrgUnit, PersonRow, Relationship, RoleGrant } from './types.ts';

export class ApiError extends Error {
  override readonly name = 'ApiError';
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

export interface HttpApiOptions {
  /** e.g. https://api.example.org — http(s) only. */
  baseUrl: string;
  /** Returns the current OIDC access token, or null when signed out. Called on every request. */
  getToken: () => Promise<string | null> | string | null;
  /** Injected for tests; defaults to the global fetch. */
  fetch?: typeof fetch;
}

const MAX_PAGES = 100;
const PAGE = 100;
const AUDIT_PAGE = 200;

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const bad = () => new ApiError(502, 'BAD_RESPONSE', 'Unexpected response from the server');

export const createHttpApi = (opts: HttpApiOptions): PlatformApi => {
  let base: string;
  try {
    const u = new URL(opts.baseUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('protocol');
    base = `${u.origin}${u.pathname.replace(/\/+$/, '')}`;
  } catch {
    throw new Error('createHttpApi: baseUrl must be an absolute http(s) URL');
  }
  const doFetch = opts.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a));

  const request = async (path: string, params?: Record<string, string>): Promise<Json> => {
    const token = await opts.getToken();
    if (!token) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue');
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    let res: Response;
    try {
      res = await doFetch(`${base}${path}${qs}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
      });
    } catch {
      throw new ApiError(0, 'NETWORK', 'Cannot reach the server');
    }
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      if (res.ok) throw bad();
    }
    if (!res.ok) {
      const e = isObject(body) && isObject(body.error) ? body.error : {};
      const code = typeof e.code === 'string' && /^[A-Z_]{3,40}$/.test(e.code) ? e.code : `HTTP_${res.status}`;
      const message = typeof e.message === 'string' && e.message.length <= 200 && code === e.code ? e.message : `Request failed (${res.status})`;
      throw new ApiError(res.status, code, message);
    }
    if (!isObject(body)) throw bad();
    return body;
  };

  const items = async <T>(path: string, params?: Record<string, string>): Promise<{ items: T[]; next: string | null }> => {
    const body = await request(path, params);
    if (!Array.isArray(body.items)) throw bad();
    const next = body.nextCursor ?? body.nextBefore ?? null;
    return { items: body.items as T[], next: typeof next === 'string' ? next : null };
  };

  /** Follows `nextCursor` to the end, bounded. */
  const all = async <T>(path: string): Promise<T[]> => {
    const out: T[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const r: { items: T[]; next: string | null } = await items<T>(path, { limit: String(PAGE), ...(cursor ? { cursor } : {}) });
      out.push(...r.items);
      if (!r.next) return out;
      cursor = r.next;
    }
    throw new ApiError(502, 'TOO_MANY_PAGES', 'The server returned too many pages');
  };

  const orgUnits = async (): Promise<OrgUnit[]> => (await items<OrgUnit>('/v1/org-units')).items;
  const accounts = async (): Promise<Account[]> =>
    (await items<Omit<Account, 'email'>>('/v1/accounts')).items.map((a) => ({ ...a, email: '' })); // the schema has no email yet (Gate 1 contacts)
  const grants = async (): Promise<RoleGrant[]> => (await items<RoleGrant>('/v1/role-grants')).items;

  type ServerPerson = Omit<PersonRow, 'dateOfBirth' | 'kinds' | 'email' | 'orgName'>;

  return {
    mode: 'live',

    async session(): Promise<Session> {
      const [me, accs, gs] = await Promise.all([request('/v1/me'), accounts(), grants()]);
      const t = me.tenant, a = me.account;
      if (!isObject(t) || !isObject(a) || typeof t.id !== 'string' || typeof t.name !== 'string' || typeof a.id !== 'string' || typeof a.kind !== 'string') throw bad();
      const kind = a.kind as AccountKind;
      const account: Account = accs.find((x) => x.id === a.id)
        ?? { id: a.id, issuer: '', subject: '', kind, personId: null, email: '', disabled: false, createdAt: '' };
      return {
        tenant: { id: t.id, name: t.name, shortName: t.name },
        account,
        displayName: typeof me.displayName === 'string' && me.displayName ? me.displayName : `${kind[0]!.toUpperCase()}${kind.slice(1)} account`,
        grants: gs.filter((g) => g.accountId === a.id),
      };
    },

    orgUnits,
    accounts,
    grants,

    async people(): Promise<PersonRow[]> {
      const [persons, accs, orgs] = await Promise.all([all<ServerPerson>('/v1/persons'), accounts(), orgUnits()]);
      const orgName = new Map(orgs.map((o) => [o.path, o.name]));
      return persons.map((p) => {
        const mine = accs.filter((a) => a.personId === p.id);
        return {
          ...p,
          dateOfBirth: null, // restricted: omitted by the API until classification (T7)
          kinds: mine.map((a) => a.kind),
          email: null,
          orgName: orgName.get(p.orgPath) ?? p.orgPath, // an org the caller cannot see is shown as its path, never guessed
        };
      });
    },

    relationships: (): Promise<Relationship[]> => all<Relationship>('/v1/relationships'),

    async auditEvents(): Promise<AuditEvent[]> {
      return (await items<AuditEvent>('/v1/audit-events', { limit: String(AUDIT_PAGE) })).items;
    },

    async verifyAuditChain(): Promise<ChainVerification> {
      const v = await request('/v1/audit/verification');
      if (typeof v.ok !== 'boolean' || typeof v.checked !== 'number' || typeof v.verifiedAt !== 'string') throw bad();
      return { ok: v.ok, checked: v.checked, brokenAtSeq: typeof v.brokenAtSeq === 'number' ? v.brokenAtSeq : null, verifiedAt: v.verifiedAt };
    },
  };
};
