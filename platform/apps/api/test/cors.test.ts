import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { APP_URL } from '../../../db/test/env.js';
import { makeIdp, StaticJwksProvider } from './helpers.js';

/** SPEC-web-http-adapter §4: cross-origin access is off unless an exact origin is listed. */
const LISTED = 'https://console.example';
const pool = new pg.Pool({ connectionString: APP_URL, max: 1 });
const quiet = { log: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined, verbose: () => undefined };
let open: NestFastifyApplication; // CORS_ORIGINS = LISTED and one more
let closed: NestFastifyApplication; // default: no origins

beforeAll(async () => {
  const idp = await makeIdp('https://idp.test/realms/cors');
  const jwks = new StaticJwksProvider([idp]);
  open = await createApp({ pool, jwks, logger: quiet, corsOrigins: [LISTED, 'http://localhost:5173'] });
  closed = await createApp({ pool, jwks, logger: quiet });
  for (const a of [open, closed]) { await a.init(); await a.getHttpAdapter().getInstance().ready(); }
});
afterAll(async () => { await open.close(); await closed.close(); await pool.end(); });

const withOrigin = (app: NestFastifyApplication, origin: string, url = '/health') =>
  app.inject({ method: 'GET', url, headers: { origin } });
const preflight = (app: NestFastifyApplication, origin: string, extra: Record<string, string> = {}) =>
  app.inject({
    method: 'OPTIONS', url: '/v1/persons',
    headers: { origin, 'access-control-request-method': 'GET', 'access-control-request-headers': 'authorization', ...extra },
  });

describe('CORS', () => {
  it('is off by default: no origin is allowed and nothing is echoed', async () => {
    const res = await withOrigin(closed, LISTED);
    expect(res.statusCode).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect((await preflight(closed, LISTED)).statusCode).toBe(403);
  });
  it('echoes exactly a listed origin, with Vary: Origin and never credentials', async () => {
    const res = await withOrigin(open, LISTED);
    expect(res.headers['access-control-allow-origin']).toBe(LISTED);
    expect(String(res.headers.vary)).toMatch(/origin/i);
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
    expect((await withOrigin(open, 'http://localhost:5173')).headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
  it('error responses carry the header too, so the console can read a 401', async () => {
    const res = await withOrigin(open, LISTED, '/v1/me');
    expect(res.statusCode).toBe(401);
    expect(res.headers['access-control-allow-origin']).toBe(LISTED);
  });
  it.each([
    'https://console.example.evil.com', 'http://console.example', 'https://console.example:8443', 'https://CONSOLE.example',
    'https://console.example/', 'null', '*', 'https://evil.example', '',
  ])('does not allow near-miss origin %j', async (origin) => {
    const res = await withOrigin(open, origin);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
  it('answers a preflight from a listed origin with 204 and a tight allow-list', async () => {
    const res = await preflight(open, LISTED);
    expect(res.statusCode).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(LISTED);
    expect(res.headers['access-control-allow-methods']).toBe('GET, POST');
    expect(res.headers['access-control-allow-headers']).toBe('Authorization, Content-Type');
    expect(res.headers['access-control-max-age']).toBe('600');
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });
  it('refuses a preflight from an unlisted origin or asking for an unlisted method', async () => {
    expect((await preflight(open, 'https://evil.example')).statusCode).toBe(403);
    expect((await preflight(open, LISTED, { 'access-control-request-method': 'DELETE' })).statusCode).toBe(403);
    expect((await preflight(open, LISTED, { 'access-control-request-headers': 'x-admin' })).statusCode).toBe(403);
  });
  it('a plain OPTIONS without Origin is not a preflight and gets no CORS headers', async () => {
    const res = await open.inject({ method: 'OPTIONS', url: '/v1/persons' });
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('CORS_ORIGINS configuration', () => {
  const base = { DATABASE_URL: 'postgres://ios_app:x@localhost/db' };
  it('parses a comma-separated list of exact origins; default is empty', () => {
    expect(loadConfig(base).CORS_ORIGINS).toEqual([]);
    expect(loadConfig({ ...base, CORS_ORIGINS: 'https://a.example, http://localhost:5173' }).CORS_ORIGINS).toEqual(['https://a.example', 'http://localhost:5173']);
  });
  it.each(['*', 'https://*.example', 'https://a.example/', 'https://a.example/path', 'ftp://a.example', 'a.example', 'https://a.example,*'])(
    'rejects %j', (v) => {
      expect(() => loadConfig({ ...base, CORS_ORIGINS: v })).toThrow(/CORS_ORIGINS/);
    });
});
