/**
 * http.test.ts — the HTTP adapter against a fake fetch.
 * ----------------------------------------------------------------------------
 * Proves the rules in spec/SPEC-web-http-adapter.md §3: the token goes only to
 * baseUrl as a bearer header, never without a token, no cookies; errors become
 * ApiError without echoing raw bodies; paging is bounded; DTOs map to the types the
 * pages already use. The adapter against the REAL API and database is exercised in
 * apps/api/test/web-adapter.e2e.test.ts.
 */
import { describe, expect, it, vi } from 'vitest';
import { ApiError, createHttpApi } from './http';

type Handler = (url: URL, init: RequestInit) => { status?: number; body?: unknown; raw?: string };
const make = (routes: Record<string, Handler>, opts: { token?: string | null | (() => Promise<string | null>); baseUrl?: string } = {}) => {
  const calls: Array<{ url: URL; init: RequestInit }> = [];
  const fetchFn = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    calls.push({ url, init });
    const h = routes[url.pathname];
    if (!h) return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Not found' } }), { status: 404 });
    const r = h(url, init);
    return new Response(r.raw ?? JSON.stringify(r.body ?? {}), { status: r.status ?? 200, headers: { 'content-type': 'application/json' } });
  });
  const token = opts.token === undefined ? 'tok-1' : opts.token;
  const api = createHttpApi({
    baseUrl: opts.baseUrl ?? 'https://api.example',
    getToken: typeof token === 'function' ? token : async () => token,
    fetch: fetchFn as unknown as typeof fetch,
  });
  return { api, calls, fetchFn };
};

const person = (n: number, orgPath = 'grp.inst.c1') => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, orgPath, givenName: `P${n}`, familyName: 'T', createdAt: '2026-01-01T00:00:00.000Z',
});

describe('request hygiene', () => {
  it('sends the bearer token to baseUrl only, with no cookies', async () => {
    const { api, calls } = make({ '/v1/org-units': () => ({ body: { items: [] } }) }, { baseUrl: 'https://api.example/' });
    await api.orgUnits();
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url.origin).toBe('https://api.example');
    const h = new Headers(calls[0]!.init.headers);
    expect(h.get('authorization')).toBe('Bearer tok-1');
    expect(h.get('accept')).toBe('application/json');
    expect(calls[0]!.init.credentials).toBe('omit');
    expect(calls[0]!.init.redirect).toBe('error');
  });
  it('accepts an async token supplier and asks for it on every request (no caching of a stale token)', async () => {
    let n = 0;
    const { api, calls } = make({ '/v1/org-units': () => ({ body: { items: [] } }) }, { token: async () => `t${++n}` });
    await api.orgUnits();
    await api.orgUnits();
    expect(calls.map((c) => new Headers(c.init.headers).get('authorization'))).toEqual(['Bearer t1', 'Bearer t2']);
  });
  it.each([null, ''])('with no token (%j) it fails with 401 and makes no request', async (token) => {
    const { api, fetchFn } = make({}, { token });
    await expect(api.orgUnits()).rejects.toMatchObject({ name: 'ApiError', status: 401, code: 'UNAUTHENTICATED' });
    expect(fetchFn).not.toHaveBeenCalled();
  });
  it('rejects a non-http(s) baseUrl at construction', () => {
    for (const baseUrl of ['javascript:alert(1)', 'ftp://x', '/relative', '']) {
      expect(() => createHttpApi({ baseUrl, getToken: async () => 't' })).toThrow(/baseUrl/);
    }
  });
  it('is in live mode', () => {
    expect(make({}).api.mode).toBe('live');
  });
});

describe('errors', () => {
  it('maps the standard error body to ApiError without exposing anything else', async () => {
    const { api } = make({ '/v1/org-units': () => ({ status: 403, body: { error: { code: 'FORBIDDEN', message: 'Forbidden', secret: 'x' } } }) });
    const err = await api.orgUnits().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 403, code: 'FORBIDDEN', message: 'Forbidden' });
    expect(JSON.stringify(err)).not.toContain('secret');
  });
  it('never surfaces a raw non-JSON body (e.g. a proxy error page)', async () => {
    const { api } = make({ '/v1/org-units': () => ({ status: 502, raw: '<html>upstream stack trace at /srv/app.js:10</html>' }) });
    const err = (await api.orgUnits().catch((e: unknown) => e)) as ApiError;
    expect(err).toMatchObject({ status: 502, code: 'HTTP_502' });
    expect(err.message).not.toMatch(/stack|html|srv/i);
  });
  it('turns a network failure into ApiError status 0', async () => {
    const api = createHttpApi({ baseUrl: 'https://api.example', getToken: async () => 't', fetch: (async () => { throw new TypeError('Failed to fetch'); }) as typeof fetch });
    await expect(api.orgUnits()).rejects.toMatchObject({ name: 'ApiError', status: 0, code: 'NETWORK' });
  });
  it('rejects a malformed 200 body instead of passing it to the pages', async () => {
    const { api } = make({ '/v1/org-units': () => ({ body: { items: 'nope' } }) });
    await expect(api.orgUnits()).rejects.toMatchObject({ code: 'BAD_RESPONSE' });
  });
});

describe('paging', () => {
  it('follows nextCursor until the end and joins accounts and org units into directory rows', async () => {
    const pages = [{ items: [person(1), person(2)], nextCursor: 'c1' }, { items: [person(3, 'grp.inst.c9')], nextCursor: null }];
    const { api, calls } = make({
      '/v1/persons': (url) => ({ body: pages[url.searchParams.get('cursor') ? 1 : 0] }),
      '/v1/accounts': () => ({ body: { items: [{ id: 'a1', issuer: 'i', subject: 's', kind: 'guardian', personId: person(2).id, disabled: false, createdAt: '2026-01-01T00:00:00.000Z' }] } }),
      '/v1/org-units': () => ({ body: { items: [{ id: 'o1', parentId: null, kind: 'campus', name: 'Campus 1', path: 'grp.inst.c1' }] } }),
    });
    const people = await api.people();
    expect(people.map((p) => p.givenName)).toEqual(['P1', 'P2', 'P3']);
    expect(people[1]).toMatchObject({ kinds: ['guardian'], email: null, orgName: 'Campus 1', dateOfBirth: null });
    expect(people[0]!.kinds).toEqual([]);
    expect(people[2]!.orgName).toBe('grp.inst.c9'); // org not visible: fall back to the path, never invent a name
    const personCalls = calls.filter((c) => c.url.pathname === '/v1/persons');
    expect(personCalls).toHaveLength(2);
    expect(personCalls[0]!.url.searchParams.get('limit')).toBe('100');
    expect(personCalls[1]!.url.searchParams.get('cursor')).toBe('c1');
  });
  it('stops a server that never ends the paging (bounded, then fails)', async () => {
    const { api, fetchFn } = make({
      '/v1/persons': () => ({ body: { items: [person(1)], nextCursor: 'again' } }),
      '/v1/accounts': () => ({ body: { items: [] } }),
      '/v1/org-units': () => ({ body: { items: [] } }),
    });
    await expect(api.people()).rejects.toMatchObject({ code: 'TOO_MANY_PAGES' });
    expect(fetchFn.mock.calls.length).toBeLessThanOrEqual(103);
  });
  it('encodes the cursor so it cannot inject parameters', async () => {
    const seen: string[] = [];
    const { api } = make({
      '/v1/relationships': (url) => { seen.push(url.search); return { body: { items: [], nextCursor: seen.length === 1 ? 'x&limit=1000#' : null } }; },
    });
    await api.relationships();
    expect(seen[1]).toContain('cursor=x%26limit%3D1000%23');
    expect(new URL(`https://a${seen[1]}`).searchParams.get('limit')).toBe('100');
  });
});

describe('session', () => {
  it('combines /v1/me, /v1/accounts and /v1/role-grants for the signed-in account only', async () => {
    const { api } = make({
      '/v1/me': () => ({ body: {
        tenant: { id: 't1', slug: 'sunrise', name: 'Sunrise Trust' }, account: { id: 'a1', kind: 'staff' }, displayName: 'Asha Rao',
        roles: [{ role: 'group_admin', scopePath: 'grp', validFrom: '2026-01-01T00:00:00.000Z', validTo: null }],
      } }),
      '/v1/accounts': () => ({ body: { items: [
        { id: 'a0', issuer: 'x', subject: 'x', kind: 'staff', personId: null, disabled: false, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'a1', issuer: 'https://idp', subject: 'sub-1', kind: 'staff', personId: 'p1', disabled: false, createdAt: '2026-01-01T00:00:00.000Z' }] } }),
      '/v1/role-grants': () => ({ body: { items: [
        { id: 'g0', accountId: 'a0', role: 'bursar', scopePath: 'grp', validFrom: '2026-01-01T00:00:00.000Z', validTo: null, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'g1', accountId: 'a1', role: 'group_admin', scopePath: 'grp', validFrom: '2026-01-01T00:00:00.000Z', validTo: null, createdAt: '2026-01-01T00:00:00.000Z' }] } }),
    });
    const s = await api.session();
    expect(s.tenant).toEqual({ id: 't1', name: 'Sunrise Trust', shortName: 'Sunrise Trust' });
    expect(s.displayName).toBe('Asha Rao');
    expect(s.account).toMatchObject({ id: 'a1', issuer: 'https://idp', subject: 'sub-1', personId: 'p1', email: '' });
    expect(s.grants.map((g) => g.id)).toEqual(['g1']);
  });
  it('falls back to a neutral name when the account has no person', async () => {
    const { api } = make({
      '/v1/me': () => ({ body: { tenant: { id: 't', slug: 's', name: 'N' }, account: { id: 'a', kind: 'support' }, displayName: null, roles: [] } }),
      '/v1/accounts': () => ({ body: { items: [] } }),
      '/v1/role-grants': () => ({ body: { items: [] } }),
    });
    const s = await api.session();
    expect(s.displayName).toBe('Support account');
    expect(s.account.id).toBe('a');
    expect(s.grants).toEqual([]);
  });
});

describe('audit', () => {
  it('reads newest-first events and the verification result', async () => {
    const ev = { seq: 2, occurredAt: '2026-01-01T00:00:00.000Z', actorId: null, action: 'x.y', objectType: 't', objectId: null, purpose: null, detail: {}, prevHash: 'a'.repeat(64), hash: 'b'.repeat(64) };
    const { api, calls } = make({
      '/v1/audit-events': () => ({ body: { items: [ev], nextBefore: null } }),
      '/v1/audit/verification': () => ({ body: { ok: true, checked: 2, brokenAtSeq: null, verifiedAt: '2026-01-01T00:00:00.000Z' } }),
    });
    expect(await api.auditEvents()).toEqual([ev]);
    expect(calls[0]!.url.searchParams.get('limit')).toBe('200');
    expect(await api.verifyAuditChain()).toMatchObject({ ok: true, checked: 2, brokenAtSeq: null });
  });
});
