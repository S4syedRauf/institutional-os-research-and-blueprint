import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { createHmac } from 'node:crypto';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApp } from '../src/app.js';
import { APP_URL, OWNER_URL } from '../../../db/test/env.js';
import { seed, type Seed } from '../../../db/test/seed.js';
import { makeIdp, StaticJwksProvider, unsignedToken, type TestIdp } from './helpers.js';

let s: Seed;
let idpA: TestIdp;
let idpB: TestIdp;
let attacker: TestIdp;
let idpRsa: TestIdp;
let app: NestFastifyApplication;
const pool = new pg.Pool({ connectionString: APP_URL, max: 1 }); // ONE connection: proves no context leaks between requests
const logs: string[] = [];
let issuerRsa: string;
const RSA_SUBJECT = 'rsa-bursar';

const subjectOf = (accountId: string) => `sub-${accountId}`; // see db/test/seed.ts
const get = (url: string, token?: string) =>
  app.inject({ method: 'GET', url, headers: token ? { authorization: `Bearer ${token}` } : {} });

beforeAll(async () => {
  s = await seed();
  issuerRsa = `${s.issuerA}-rsa`;
  const owner = new pg.Client({ connectionString: OWNER_URL });
  await owner.connect();
  try {
    await owner.query('insert into tenant_idp (tenant_id, issuer, audience) values ($1,$2,$3)', [s.a.tenantId, issuerRsa, 'institution-os']);
    const acc = await owner.query<{ id: string }>(
      `insert into account (tenant_id, issuer, subject, kind) values ($1,$2,$3,'staff') returning id`, [s.a.tenantId, issuerRsa, RSA_SUBJECT]);
    await owner.query(`insert into role_grant (tenant_id, account_id, role, scope_path) values ($1,$2,'bursar','grp.inst.c1')`, [s.a.tenantId, acc.rows[0]?.id]);
  } finally {
    await owner.end();
  }
  idpA = await makeIdp(s.issuerA);
  idpB = await makeIdp(s.issuerB);
  attacker = await makeIdp(s.issuerA, 'institution-os', idpA.kid); // same issuer + kid, different key
  idpRsa = await makeIdp(issuerRsa, 'institution-os', undefined, { keyAlg: 'RS256' });
  app = await createApp({
    pool,
    jwks: new StaticJwksProvider([idpA, idpB, idpRsa]),
    logger: { log: (m) => logs.push(String(m)), warn: (m) => logs.push(String(m)), error: (m) => logs.push(String(m)), debug: () => undefined, verbose: () => undefined },
  });
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
});
afterAll(async () => { await app.close(); await pool.end(); });

const expectUnauthenticated = (res: { statusCode: number; headers: Record<string, unknown>; json(): unknown }) => {
  expect(res.statusCode).toBe(401);
  expect(res.headers['www-authenticate']).toBe('Bearer');
  expect(res.json()).toEqual({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } });
};

describe('health', () => {
  it('GET /health is public and returns 200', async () => {
    const res = await get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });
  it('GET /health/ready is public and checks the database', async () => {
    const res = await get('/health/ready');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });
});

describe('bearer authentication (every protected route is default-deny)', () => {
  it('no Authorization header -> 401', async () => { expectUnauthenticated(await get('/v1/me')); });
  it('wrong scheme (Basic) -> 401', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/me', headers: { authorization: 'Basic dXNlcjpwYXNz' } });
    expectUnauthenticated(res);
  });
  it('malformed token -> 401', async () => { expectUnauthenticated(await get('/v1/me', 'not.a.jwt')); });
  it('empty bearer -> 401', async () => { expectUnauthenticated(await get('/v1/me', '')); });
  it('an unknown route is a plain 404 in the standard error shape (no data, no stack)', async () => {
    const res = await get('/v1/nope');
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: { code: 'NOT_FOUND', message: 'Not found' } });
  });

  it('alg "none" (unsigned) token -> 401', async () => {
    const t = unsignedToken({ iss: s.issuerA, aud: 'institution-os', sub: subjectOf(s.a.groupAdmin), exp: Math.floor(Date.now() / 1000) + 300 }, idpA.kid);
    expectUnauthenticated(await get('/v1/me', t));
  });
  it('HS256 token signed with the public key as the secret (algorithm confusion) -> 401', async () => {
    const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT', kid: idpA.kid })).toString('base64url');
    const p = Buffer.from(JSON.stringify({ iss: s.issuerA, aud: 'institution-os', sub: subjectOf(s.a.groupAdmin), exp: Math.floor(Date.now() / 1000) + 300 })).toString('base64url');
    const sig = createHmac('sha256', JSON.stringify(idpA.publicJwk)).update(`${h}.${p}`).digest('base64url');
    expectUnauthenticated(await get('/v1/me', `${h}.${p}.${sig}`));
  });
  it('signed by a different key while claiming the trusted issuer and kid -> 401', async () => {
    const t = await attacker.sign({ sub: subjectOf(s.a.groupAdmin) });
    expectUnauthenticated(await get('/v1/me', t));
  });
  it('wrong audience -> 401', async () => {
    expectUnauthenticated(await get('/v1/me', await idpA.sign({ sub: subjectOf(s.a.groupAdmin), aud: 'some-other-api' })));
  });
  it('issuer nobody registered -> 401', async () => {
    const rogue = await makeIdp('https://evil.example/realm');
    expectUnauthenticated(await get('/v1/me', await rogue.sign({ sub: subjectOf(s.a.groupAdmin) })));
  });
  it('expired token -> 401', async () => {
    expectUnauthenticated(await get('/v1/me', await idpA.sign({ sub: subjectOf(s.a.groupAdmin) }, { expiresIn: Math.floor(Date.now() / 1000) - 3600 })));
  });
  it('not-yet-valid token (nbf in the future) -> 401', async () => {
    expectUnauthenticated(await get('/v1/me', await idpA.sign({ sub: subjectOf(s.a.groupAdmin) }, { notBefore: Math.floor(Date.now() / 1000) + 3600 })));
  });
  it('missing sub -> 401', async () => { expectUnauthenticated(await get('/v1/me', await idpA.sign({}, { omit: ['sub'] }))); });
  it('missing exp -> 401', async () => {
    expectUnauthenticated(await get('/v1/me', await idpA.sign({ sub: subjectOf(s.a.groupAdmin) }, { omit: ['exp'] })));
  });
  it('unknown subject -> 401', async () => { expectUnauthenticated(await get('/v1/me', await idpA.sign({ sub: 'sub-does-not-exist' }))); });
  it('oversized token -> 401, never a 5xx', async () => {
    expectUnauthenticated(await get('/v1/me', 'a'.repeat(20_000)));
  });
  it('a disabled account holding an otherwise valid token -> 401', async () => {
    const owner = new pg.Client({ connectionString: OWNER_URL });
    await owner.connect();
    try {
      await owner.query('update account set disabled = true where id = $1', [s.a.teacherC2]);
      expectUnauthenticated(await get('/v1/me', await idpA.sign({ sub: subjectOf(s.a.teacherC2) })));
    } finally {
      await owner.query('update account set disabled = false where id = $1', [s.a.teacherC2]);
      await owner.end();
    }
  });
});

describe('algorithm allowlist (defence in depth when a JWKS key publishes no "alg")', () => {
  it('RS256 from an RSA key without "alg" is accepted', async () => {
    const res = await get('/v1/me', await idpRsa.sign({ sub: RSA_SUBJECT }));
    expect(res.statusCode).toBe(200);
  });
  it('RS512 from the same key is refused: only RS256, PS256, ES256 and EdDSA are allowed', async () => {
    expectUnauthenticated(await get('/v1/me', await idpRsa.sign({ sub: RSA_SUBJECT }, { alg: 'RS512' })));
  });
});

describe('response hardening', () => {
  it('sets security headers on success, 401 and 404 alike', async () => {
    const responses = [await get('/health'), await get('/v1/me'), await get('/v1/nope')];
    for (const r of responses) {
      expect(r.headers['x-content-type-options']).toBe('nosniff');
      expect(r.headers['cache-control']).toBe('no-store');
      expect(r.headers['referrer-policy']).toBe('no-referrer');
      expect(r.headers['content-security-policy']).toBe("default-src 'none'; frame-ancestors 'none'");
      expect(r.headers['x-powered-by']).toBeUndefined();
    }
  });
});

describe('identity comes from the database, never from the token', () => {
  it('a valid token returns the tenant and account resolved by (iss, sub)', async () => {
    const res = await get('/v1/me', await idpA.sign({ sub: subjectOf(s.a.bursarC1) }));
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.tenant.id).toBe(s.a.tenantId);
    expect(body.account).toEqual({ id: s.a.bursarC1, kind: 'staff' });
    expect(body.roles).toEqual([expect.objectContaining({ role: 'bursar', scopePath: 'grp.inst.c1' })]);
  });

  it('forged tenant_id / account_id / roles claims are ignored', async () => {
    const t = await idpA.sign({ sub: subjectOf(s.a.bursarC1), tenant_id: s.b.tenantId, account_id: s.b.admin, roles: ['group_admin'], org_path: 'grp' });
    const body = (await get('/v1/me', t)).json();
    expect(body.tenant.id).toBe(s.a.tenantId);
    expect(body.account.id).toBe(s.a.bursarC1);
    expect(body.roles.map((r: { role: string }) => r.role)).toEqual(['bursar']);
  });

  it("a valid issuer-B token carrying a tenant-A subject -> 401 (the lookup is keyed by issuer AND subject)", async () => {
    expectUnauthenticated(await get('/v1/me', await idpB.sign({ sub: subjectOf(s.a.groupAdmin) })));
  });

  it('tenant B users see tenant B', async () => {
    const body = (await get('/v1/me', await idpB.sign({ sub: subjectOf(s.b.admin) }))).json();
    expect(body.tenant.id).toBe(s.b.tenantId);
  });
});

describe('request context cannot leak between requests on a shared pooled connection', () => {
  it('40 interleaved requests for tenants A and B on a pool of one connection each see only their own tenant', async () => {
    const tokens = [await idpA.sign({ sub: subjectOf(s.a.groupAdmin) }), await idpB.sign({ sub: subjectOf(s.b.admin) })];
    const expected = [s.a.tenantId, s.b.tenantId];
    const results = await Promise.all(Array.from({ length: 40 }, async (_, i) => {
      const res = await get('/v1/me', tokens[i % 2]);
      return { status: res.statusCode, tenant: res.json().tenant?.id, want: expected[i % 2] };
    }));
    for (const r of results) expect(r).toEqual({ status: 200, tenant: r.want, want: r.want });
    // and the connection holds no context once the dust settles
    const { rows } = await pool.query(`select current_setting('app.tenant_id', true) as t`);
    expect(rows[0].t === null || rows[0].t === '').toBe(true);
  });
});

describe('error handling and logging hygiene', () => {
  it('never logs the token or the subject', async () => {
    const sub = `sub-${s.a.groupAdmin}`;
    const bad = await idpA.sign({ sub }, { expiresIn: Math.floor(Date.now() / 1000) - 3600 });
    await get('/v1/me', bad);
    const all = logs.join('\n');
    expect(all).not.toContain(bad);
    expect(all).not.toContain(sub);
  });
  it('failures do not reveal which check failed', async () => {
    const a = (await get('/v1/me', await idpA.sign({ sub: 'x' }, { expiresIn: Math.floor(Date.now() / 1000) - 3600 }))).json();
    const b = (await get('/v1/me', await idpA.sign({ sub: 'x', aud: 'other' }))).json();
    const c = (await get('/v1/me', 'garbage')).json();
    expect(a).toEqual(b);
    expect(b).toEqual(c);
  });
});
