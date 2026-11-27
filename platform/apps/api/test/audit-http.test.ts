import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApp } from '../src/app.js';
import { APP_URL, OWNER_URL } from '../../../db/test/env.js';
import { seed, type Seed } from '../../../db/test/seed.js';
import { makeIdp, StaticJwksProvider, type TestIdp } from './helpers.js';

/** UI2 reads (SPEC-web-http-adapter): accounts, relationships, audit events, chain verification, displayName. */
let s: Seed;
let idpA: TestIdp;
let idpB: TestIdp;
let app: NestFastifyApplication;
let owner: pg.Pool;
let auditor: string;
let target: string;
const pool = new pg.Pool({ connectionString: APP_URL, max: 1 });
const subjectOf = (id: string) => `sub-${id}`;
const get = async (url: string, id: string | null, idp: TestIdp = idpA) =>
  app.inject({ method: 'GET', url, headers: id ? { authorization: `Bearer ${await idp.sign({ sub: subjectOf(id) })}` } : {} });
/** Parsed JSON body of a response; `items` is the page of a list endpoint. */
interface Body {
  /** Fields are optional: each suite reads only the ones its endpoint returns. */
  items: Array<{ id: string; seq?: number; action?: string; hash?: string; prevHash?: string | null; actorId?: string | null;
    givenName?: string; path?: string; subjectPersonId?: string; detail?: unknown; [key: string]: unknown }>;
  nextCursor: string | null;
  error: { code: string; details?: unknown };
  checked: number;
  verifiedAt: string;
  [key: string]: unknown;
}
const j = (r: { json(): unknown }): Body => r.json() as Body;

beforeAll(async () => {
  s = await seed();
  owner = new pg.Pool({ connectionString: OWNER_URL, max: 2 });
  const a = await owner.query<{ id: string }>(
    `insert into account (tenant_id, issuer, subject, kind) values ($1,$2,'tmp','staff') returning id`, [s.a.tenantId, s.issuerA]);
  auditor = a.rows[0]!.id;
  await owner.query('update account set subject = $1 where id = $2', [subjectOf(auditor), auditor]);
  await owner.query(`insert into role_grant (tenant_id, account_id, role, scope_path) values ($1,$2,'auditor','grp')`, [s.a.tenantId, auditor]);
  // a dedicated account that the group admin grants things to, so the shared seed accounts stay untouched
  target = (await owner.query<{ id: string }>(
    `insert into account (tenant_id, issuer, subject, kind) values ($1,$2,'target-' || gen_random_uuid(),'staff') returning id`, [s.a.tenantId, s.issuerA])).rows[0]!.id;
  idpA = await makeIdp(s.issuerA);
  idpB = await makeIdp(s.issuerB);
  app = await createApp({
    pool, jwks: new StaticJwksProvider([idpA, idpB]),
    logger: { log: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined, verbose: () => undefined },
  });
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  // generate some audited activity: a grant by the group admin
  const res = await app.inject({
    method: 'POST', url: '/v1/role-grants',
    headers: { authorization: `Bearer ${await idpA.sign({ sub: subjectOf(s.a.groupAdmin) })}`, 'content-type': 'application/json' },
    payload: JSON.stringify({ accountId: target, role: 'teacher', scopePath: 'grp.inst.c1' }),
  });
  expect(res.statusCode).toBe(201);
});
afterAll(async () => { await app.close(); await pool.end(); await owner.end(); });

describe('GET /v1/me displayName', () => {
  it('is the account\'s person name when there is one, otherwise null', async () => {
    expect(j(await get('/v1/me', s.a.guardian)).displayName).toBe('Guardian Test');
    expect(j(await get('/v1/me', s.a.groupAdmin)).displayName).toBeNull();
  });
});

describe('GET /v1/accounts', () => {
  it('an admin sees accounts that hold grants inside their reach, never another tenant\'s', async () => {
    const res = await get('/v1/accounts', s.a.groupAdmin);
    expect(res.statusCode).toBe(200);
    const ids = (j(res).items as Array<{ id: string }>).map((a) => a.id);
    expect(ids).toContain(s.a.bursarC1);
    expect(ids).not.toContain(s.b.admin);
    expect(Object.keys(j(res).items[0] as object).sort()).toEqual(['createdAt', 'disabled', 'id', 'issuer', 'kind', 'personId', 'subject']);
  });
  it('a guardian sees only their own account; support sees none of the staff', async () => {
    expect((j(await get('/v1/accounts', s.a.guardian)).items as Array<{ id: string }>).map((a) => a.id)).toEqual([s.a.guardian]);
    expect((j(await get('/v1/accounts', s.a.bursarC1)).items as Array<{ id: string }>).map((a) => a.id)).toEqual([s.a.bursarC1]);
  });
  it('tenant B sees only tenant B', async () => {
    const ids = (j(await get('/v1/accounts', s.b.admin, idpB)).items as Array<{ id: string }>).map((a) => a.id);
    expect(ids).toEqual([s.b.admin]);
  });
});

describe('GET /v1/relationships', () => {
  it('staff see the links onto people in their reach; a guardian sees only their own link', async () => {
    expect(j(await get('/v1/relationships', s.a.bursarC1)).items).toHaveLength(1);
    const g = await get('/v1/relationships', s.a.guardian);
    expect(j(g).items).toHaveLength(1);
    expect(j(g).items[0]).toMatchObject({ subjectPersonId: s.a.guardianPerson, objectPersonId: s.a.childC1 });
    expect(j(await get('/v1/relationships', s.a.teacherC2)).items).toHaveLength(0);
    expect(j(await get('/v1/relationships', s.a.support)).items).toHaveLength(0);
    expect(j(await get('/v1/relationships', s.b.admin, idpB)).items).toHaveLength(0);
  });
  it('validates limit and cursor', async () => {
    for (const q of ['limit=0', 'limit=101', 'cursor=x', 'tenantId=x']) expect((await get(`/v1/relationships?${q}`, s.a.groupAdmin)).statusCode, q).toBe(422);
  });
});

describe('audit endpoints', () => {
  it('an admin reads events newest first, hashes as hex, with a verifiable chain', async () => {
    const res = await get('/v1/audit-events', s.a.groupAdmin);
    expect(res.statusCode).toBe(200);
    const items = j(res).items as Array<{ seq: number; action: string; hash: string; prevHash: string | null; actorId: string | null; detail: unknown }>;
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]!.action).toBe('authz.grant.create');
    expect(items[0]!.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(items.map((e) => e.seq)).toEqual([...items.map((e) => e.seq)].sort((a, b) => b - a));
    expect(items[0]!.actorId).toBe(s.a.groupAdmin);
  });
  it('an auditor can read and verify; the chain is intact', async () => {
    expect((await get('/v1/audit-events', auditor)).statusCode).toBe(200);
    const v = await get('/v1/audit/verification', auditor);
    expect(v.statusCode).toBe(200);
    expect(j(v)).toMatchObject({ ok: true, brokenAtSeq: null });
    expect(j(v).checked).toBeGreaterThan(0);
    expect(typeof j(v).verifiedAt).toBe('string');
  });
  it('verifying is itself audited, by the verifier, and never counts itself', async () => {
    const first = j(await get('/v1/audit/verification', auditor));
    const second = j(await get('/v1/audit/verification', auditor));
    expect(second.checked).toBe(first.checked + 1);
    const events = j(await get('/v1/audit-events?limit=1', auditor)).items as Array<{ action: string; actorId: string }>;
    expect(events[0]).toMatchObject({ action: 'audit.chain_verified', actorId: auditor });
  });
  it('ordinary staff and guardians cannot verify the ledger (403) and see only their own events', async () => {
    for (const who of [s.a.bursarC1, s.a.teacherC2, s.a.guardian, s.a.support]) {
      expect((await get('/v1/audit/verification', who)).statusCode).toBe(403);
      expect(j(await get('/v1/audit-events', who)).items).toEqual([]);
    }
  });
  it("tenant B never sees tenant A's events and verifies only its own chain", async () => {
    // Tenant B's ledger is no longer empty: migration 0010 records one event per scoped row change, and the
    // seed created B's own rows. What must hold is that everything B sees is B's, from B's own chain — not that
    // B sees nothing, which would only be true if row changes were invisible.
    const ev = await get('/v1/audit-events', s.b.admin, idpB);
    const items = (j(ev).items as unknown) as { seq: number; objectId?: string | null; action: string }[];
    expect(items.length).toBeGreaterThan(0);
    // The endpoint returns newest first; B's chain must still be exactly 1..n with nothing missing.
    expect([...items.map((e) => e.seq)].sort((a, b) => a - b)).toEqual(items.map((_, i) => i + 1));
    expect(items.some((e) => e.objectId === s.a.childC1)).toBe(false); // nothing of A's leaked into B's view
    expect(items.every((e) => e.action.startsWith('authz.row.') || e.action.includes('.'))).toBe(true);
    const v = await get('/v1/audit/verification', s.b.admin, idpB);
    expect(v.statusCode).toBe(200);
    expect(j(v)).toMatchObject({ ok: true, checked: items.length });
  });
  it('reports a tampered chain (operator edit) with the first broken sequence', async () => {
    // Use a throwaway tenant so the tamper cannot affect other tests.
    const t = await seed();
    const idp = await makeIdp(t.issuerA);
    const local = await createApp({
      pool, jwks: new StaticJwksProvider([idp]),
      logger: { log: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined, verbose: () => undefined },
    });
    await local.init();
    await local.getHttpAdapter().getInstance().ready();
    const auth = { authorization: `Bearer ${await idp.sign({ sub: subjectOf(t.a.groupAdmin) })}`, 'content-type': 'application/json' };
    for (let i = 0; i < 3; i++) {
      await local.inject({ method: 'POST', url: '/v1/role-grants', headers: auth, payload: JSON.stringify({ accountId: t.a.support, role: 'auditor', scopePath: 'grp.inst.c1' }) });
    }
    const c = new pg.Client({ connectionString: OWNER_URL });
    await c.connect();
    await c.query('alter table audit_event disable trigger audit_event_no_update');
    await c.query(`update audit_event set detail = '{"forged":true}'::jsonb where tenant_id = $1 and seq = 2`, [t.a.tenantId]);
    await c.query('alter table audit_event enable trigger audit_event_no_update');
    await c.end();
    const v = await local.inject({ method: 'GET', url: '/v1/audit/verification', headers: auth });
    expect(j(v)).toMatchObject({ ok: false, brokenAtSeq: 2 });
    await local.close();
  });
  it('limit and before are validated', async () => {
    for (const q of ['limit=0', 'limit=201', 'before=abc', 'before=-1', 'x=1']) expect((await get(`/v1/audit-events?${q}`, s.a.groupAdmin)).statusCode, q).toBe(422);
    const page = await get('/v1/audit-events?limit=1', s.a.groupAdmin);
    expect(j(page).items).toHaveLength(1);
  });
  it('requires a token', async () => {
    for (const u of ['/v1/accounts', '/v1/relationships', '/v1/audit-events', '/v1/audit/verification']) expect((await get(u, null)).statusCode, u).toBe(401);
  });
});
