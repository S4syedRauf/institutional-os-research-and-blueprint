/**
 * End-to-end contract: the web console's REAL HTTP adapter (apps/web/src/data-access/http.ts)
 * against the REAL apps/api over a real TCP socket and a real database.
 * Written before the wiring (SPEC-web-http-adapter §9). Imports only React-free web files.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApp } from '../src/app.js';
import { APP_URL, OWNER_URL } from '../../../db/test/env.js';
import { seed, type Seed } from '../../../db/test/seed.js';
import { makeIdp, StaticJwksProvider, type TestIdp } from './helpers.js';
import { ApiError, createHttpApi } from '../../web/src/data-access/http.js';
import { assertPlatformContract } from '../../web/src/data-access/contract.js';

const ORIGIN = 'https://console.example';
let s: Seed;
let idpA: TestIdp;
let idpB: TestIdp;
let app: NestFastifyApplication;
let base: string;
let owner: pg.Pool;
let auditor: string;
const pool = new pg.Pool({ connectionString: APP_URL, max: 1 });
const subjectOf = (id: string) => `sub-${id}`;
const apiFor = async (accountId: string | null, idp: TestIdp = idpA) => {
  const token = accountId ? await idp.sign({ sub: subjectOf(accountId) }) : null;
  return createHttpApi({ baseUrl: base, getToken: () => token });
};

beforeAll(async () => {
  s = await seed();
  owner = new pg.Pool({ connectionString: OWNER_URL, max: 2 });
  auditor = (await owner.query<{ id: string }>(
    `insert into account (tenant_id, issuer, subject, kind) values ($1,$2,'tmp','staff') returning id`, [s.a.tenantId, s.issuerA])).rows[0]!.id;
  await owner.query('update account set subject = $1 where id = $2', [subjectOf(auditor), auditor]);
  await owner.query(`insert into role_grant (tenant_id, account_id, role, scope_path) values ($1,$2,'auditor','grp')`, [s.a.tenantId, auditor]);
  idpA = await makeIdp(s.issuerA);
  idpB = await makeIdp(s.issuerB);
  app = await createApp({
    pool, jwks: new StaticJwksProvider([idpA, idpB]), corsOrigins: [ORIGIN],
    logger: { log: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined, verbose: () => undefined },
  });
  await app.listen({ port: 0, host: '127.0.0.1' });
  base = (await app.getUrl()).replace('[::1]', '127.0.0.1');
});
afterAll(async () => { await app.close(); await pool.end(); await owner.end(); });

describe('HTTP adapter ⇄ apps/api', () => {
  it('a group admin satisfies the full PlatformApi contract, including the audit ledger', async () => {
    const api = await apiFor(s.a.groupAdmin);
    expect(api.mode).toBe('live');
    await assertPlatformContract(api, { canAudit: true });
    const me = await api.session();
    expect(me.account.id).toBe(s.a.groupAdmin);
    expect(me.tenant.id).toBe(s.a.tenantId);
    expect((await api.people()).length).toBeGreaterThan(0);
  });

  it('an auditor can read and verify the ledger (migration 0006) and the verification is itself audited', async () => {
    const api = await apiFor(auditor);
    await assertPlatformContract(api, { canAudit: true });
    const v = await api.verifyAuditChain();
    expect(v.ok).toBe(true);
    const actions = (await api.auditEvents()).map((e) => e.action);
    expect(actions).toContain('audit.chain_verified');
  });

  it('a guardian sees only their own child; the ledger is empty to them and verification is forbidden', async () => {
    const api = await apiFor(s.a.guardian);
    await assertPlatformContract(api, { canAudit: false });
    const ids = (await api.people()).map((p) => p.id);
    expect(ids).toContain(s.a.childC1);
    expect(ids).not.toContain(s.a.otherC1);
    expect(ids).not.toContain(s.a.childC2);
    expect(await api.auditEvents()).toEqual([]); // RLS filters the list; only verification is a 403
    await expect(api.verifyAuditChain()).rejects.toMatchObject({ status: 403 });
  });

  it('a tenant-B admin sees nothing of tenant A, through the adapter', async () => {
    const api = await apiFor(s.b.admin, idpB);
    await assertPlatformContract(api, { canAudit: true });
    const aPeople = new Set([s.a.childC1, s.a.otherC1, s.a.childC2, s.a.guardianPerson]);
    expect((await api.people()).some((p) => aPeople.has(p.id))).toBe(false);
    expect((await api.accounts()).some((a) => a.id === s.a.groupAdmin)).toBe(false);
    expect((await api.auditEvents()).every((e) => e.actorId !== s.a.groupAdmin)).toBe(true);
  });

  it('no token: 401 without any network call; a token from an unknown issuer: 401 from the server', async () => {
    const none = await apiFor(null);
    await expect(none.session()).rejects.toBeInstanceOf(ApiError);
    await expect(none.session()).rejects.toMatchObject({ status: 401 });
    const rogue = await makeIdp('https://evil.example');
    const token = await rogue.sign({ sub: subjectOf(s.a.groupAdmin) });
    const api = createHttpApi({ baseUrl: base, getToken: () => token });
    await expect(api.people()).rejects.toMatchObject({ status: 401 });
  });

  it('CORS: the configured console origin is allowed, others are not, and credentials are never enabled', async () => {
    const ok = await fetch(`${base}/v1/me`, { method: 'OPTIONS', headers: { origin: ORIGIN, 'access-control-request-method': 'GET', 'access-control-request-headers': 'authorization' } });
    expect(ok.status).toBeLessThan(300);
    expect(ok.headers.get('access-control-allow-origin')).toBe(ORIGIN);
    expect(ok.headers.get('access-control-allow-credentials')).toBeNull();
    const bad = await fetch(`${base}/v1/me`, { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'GET' } });
    expect(bad.headers.get('access-control-allow-origin')).toBeNull();
  });
});
