import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApp } from '../src/app.js';
import { RemoteJwksProvider } from '../src/identity/jwks.js';
import { APP_URL, OWNER_URL } from '../../../db/test/env.js';
import { seed, type Seed } from '../../../db/test/seed.js';
import { makeIdp, type TestIdp } from './helpers.js';

// The real discovery + JWKS path (no test double), against a tiny local IdP.
let s: Seed;
let server: Server;
let base: string;
const idps = new Map<string, TestIdp>();
const pool = new pg.Pool({ connectionString: APP_URL, max: 2 });
const apps: NestFastifyApplication[] = [];

async function appWith(allowInsecureHttp: boolean, discoveryTtlMs?: number): Promise<NestFastifyApplication> {
  const a = await createApp({ pool, jwks: new RemoteJwksProvider({ allowInsecureHttp, timeoutMs: 1500, discoveryTtlMs }), logger: [] });
  await a.init();
  await a.getHttpAdapter().getInstance().ready();
  apps.push(a);
  return a;
}
const call = (a: NestFastifyApplication, token: string) =>
  a.inject({ method: 'GET', url: '/v1/me', headers: { authorization: `Bearer ${token}` } });

async function register(issuer: string, subject: string): Promise<void> {
  const c = new pg.Client({ connectionString: OWNER_URL });
  await c.connect();
  try {
    await c.query('insert into tenant_idp (tenant_id, issuer, audience) values ($1,$2,$3)', [s.a.tenantId, issuer, 'institution-os']);
    await c.query(`insert into account (tenant_id, issuer, subject, kind) values ($1,$2,$3,'staff')`, [s.a.tenantId, issuer, subject]);
  } finally {
    await c.end();
  }
}

beforeAll(async () => {
  s = await seed();
  server = createServer((req, res) => {
    const [, which, ...rest] = (req.url ?? '').split('/');
    const idp = idps.get(`/${which}`);
    const path = `/${rest.join('/')}`;
    if (!idp) { res.writeHead(404).end(); return; }
    if (which === 'redirect' && path === '/.well-known/openid-configuration') {
      res.writeHead(302, { location: `${base}/ok/.well-known/openid-configuration` }).end(); return;
    }
    if (path === '/.well-known/openid-configuration') {
      const issuer = which === 'mismatch' ? 'http://somewhere-else.example' : idp.issuer;
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ issuer, jwks_uri: `${base}/${which}/jwks` })); return;
    }
    if (path === '/jwks') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ keys: [idp.publicJwk] })); return; }
    res.writeHead(404).end();
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const name of ['ok', 'mismatch', 'redirect']) {
    const idp = await makeIdp(`${base}/${name}`);
    idps.set(`/${name}`, idp);
    await register(idp.issuer, `user-${name}`);
  }
});
afterAll(async () => {
  for (const a of apps) await a.close();
  await pool.end();
  await new Promise((r) => server.close(r));
});

describe('RemoteJwksProvider (real OIDC discovery over HTTP)', () => {
  it('verifies a token against keys found through discovery', async () => {
    const a = await appWith(true);
    const res = await call(a, await idps.get('/ok')!.sign({ sub: 'user-ok' }));
    expect(res.statusCode).toBe(200);
    expect(res.json().tenant.id).toBe(s.a.tenantId);
  });

  it('refuses http issuers unless insecure mode is explicitly allowed', async () => {
    const a = await appWith(false);
    expect((await call(a, await idps.get('/ok')!.sign({ sub: 'user-ok' }))).statusCode).toBe(401);
  });

  it('rejects a discovery document that names a different issuer', async () => {
    const a = await appWith(true);
    expect((await call(a, await idps.get('/mismatch')!.sign({ sub: 'user-mismatch' }))).statusCode).toBe(401);
  });

  it('does not follow redirects from the discovery endpoint (SSRF hardening)', async () => {
    const a = await appWith(true);
    expect((await call(a, await idps.get('/redirect')!.sign({ sub: 'user-redirect' }))).statusCode).toBe(401);
  });

  it('fails closed (401, not 500) when the IdP is unreachable', async () => {
    const dead = await makeIdp('http://127.0.0.1:9/realm');
    await register(dead.issuer, 'user-dead');
    const a = await appWith(true);
    expect((await call(a, await dead.sign({ sub: 'user-dead' }))).statusCode).toBe(401);
  });

  it('caches discovery: a second request does not refetch while the entry is fresh', async () => {
    const a = await appWith(true, 60_000);
    const token = await idps.get('/ok')!.sign({ sub: 'user-ok' });
    expect((await call(a, token)).statusCode).toBe(200);
    // Take the IdP away; the cached key set still verifies (its key cache is fresh too).
    const saved = server;
    await new Promise((r) => saved.close(r));
    try {
      expect((await call(a, token)).statusCode).toBe(200);
    } finally {
      await new Promise<void>((r) => saved.listen(Number(new URL(base).port), '127.0.0.1', r));
    }
  });
});
