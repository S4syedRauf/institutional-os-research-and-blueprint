import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { resolve } from 'node:path';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { loadMigrationFiles } from '@ios/db';
import { createApp } from '../src/app.js';
import type { ExpectedMigration } from '../src/health/health.controller.js';
import { APP_URL } from '../../../db/test/env.js';
import { StaticJwksProvider } from './helpers.js';

/** /health/ready is a real dependency check: the database answers AND it has this build's migrations. */
const MIGRATIONS = resolve(import.meta.dirname, '../../../db/migrations');
let expected: ExpectedMigration[];
const pool = new pg.Pool({ connectionString: APP_URL, max: 2 });
const apps: NestFastifyApplication[] = [];
const logs: string[] = [];

async function appWith(p: pg.Pool, expectedMigrations?: ExpectedMigration[]) {
  const app = await createApp({
    pool: p,
    jwks: new StaticJwksProvider([]),
    ...(expectedMigrations ? { expectedMigrations } : {}),
    logger: { log: () => undefined, warn: (m) => logs.push(String(m)), error: () => undefined, debug: () => undefined, verbose: () => undefined },
  });
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  apps.push(app);
  return app;
}
const ready = (app: NestFastifyApplication) => app.inject({ method: 'GET', url: '/health/ready' });

beforeAll(async () => {
  expected = (await loadMigrationFiles(MIGRATIONS)).map(({ name, checksum }) => ({ name, checksum }));
});
afterAll(async () => {
  for (const a of apps) await a.close();
  await pool.end();
});

describe('GET /health/ready', () => {
  it('is 200 when the database has exactly the migrations this build shipped with', async () => {
    const res = await ready(await appWith(pool, expected));
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok', schema: expected.at(-1)?.name });
  });

  it('is 503 when a migration this build needs has not been applied (migrations_pending)', async () => {
    logs.length = 0;
    const res = await ready(await appWith(pool, [...expected, { name: '9999_not_applied.sql', checksum: 'x' }]));
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: { code: 'UNAVAILABLE', message: 'Service unavailable' } });
    expect(logs.join('\n')).toContain('migrations_pending 9999_not_applied.sql');
  });

  it('is 503 when an applied migration has different content than this build ships (migrations_mismatch)', async () => {
    logs.length = 0;
    const tampered = expected.map((m, i) => (i === 0 ? { ...m, checksum: 'f'.repeat(64) } : m));
    const res = await ready(await appWith(pool, tampered));
    expect(res.statusCode).toBe(503);
    expect(logs.join('\n')).toContain(`migrations_mismatch ${expected[0]?.name}`);
  });

  it('is 503 when the database is unreachable (database_unreachable)', async () => {
    logs.length = 0;
    // The app starts (least-privilege check passes), then the database goes away.
    const dying = new pg.Pool({ connectionString: APP_URL, max: 1 });
    const app = await appWith(dying, expected);
    expect((await ready(app)).statusCode).toBe(200);
    await dying.end();
    const res = await ready(app);
    expect(res.statusCode).toBe(503);
    expect(logs.join('\n')).toContain('database_unreachable');
  });

  it('never leaks the reason, a migration name or a checksum in the response body', async () => {
    const res = await ready(await appWith(pool, [...expected, { name: '9999_secret.sql', checksum: 'x' }]));
    expect(res.body).not.toContain('9999');
    expect(res.body).not.toContain(expected[0]?.checksum ?? '?');
  });

  it('liveness (/health) stays 200 even when readiness fails', async () => {
    const app = await appWith(pool, [...expected, { name: '9999_not_applied.sql', checksum: 'x' }]);
    expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(200);
    expect((await ready(app)).statusCode).toBe(503);
  });
});
