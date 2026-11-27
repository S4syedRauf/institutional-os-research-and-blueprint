import { afterAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { APP_URL, OWNER_URL } from '../../../db/test/env.js';
import { StaticJwksProvider } from './helpers.js';

describe('start-up guards', () => {
  const pools: pg.Pool[] = [];
  afterAll(async () => { for (const p of pools) await p.end(); });

  it('refuses to start when connected as a superuser (RLS would be bypassed)', async () => {
    const owner = new pg.Pool({ connectionString: OWNER_URL, max: 1 });
    pools.push(owner);
    await expect(createApp({ pool: owner, jwks: new StaticJwksProvider([]), logger: [] })).rejects.toThrow(/refusing to start/);
  });

  it('refuses to start as a role that owns tables', async () => {
    const admin = new pg.Client({ connectionString: OWNER_URL });
    await admin.connect();
    try {
      await admin.query(`do $$ begin
        if not exists (select from pg_roles where rolname = 'ios_probe_owner') then
          create role ios_probe_owner login nobypassrls password 'probe'; end if; end $$`);
      await admin.query('drop table if exists probe_owned_table');
      await admin.query('create table probe_owned_table (id int)');
      await admin.query('alter table probe_owned_table owner to ios_probe_owner');
      const u = new URL(OWNER_URL);
      u.username = 'ios_probe_owner';
      u.password = 'probe';
      const pool = new pg.Pool({ connectionString: u.toString(), max: 1 });
      pools.push(pool);
      await expect(createApp({ pool, jwks: new StaticJwksProvider([]), logger: [] })).rejects.toThrow(/refusing to start/);
    } finally {
      await admin.query('drop table if exists probe_owned_table');
      await admin.query('drop role if exists ios_probe_owner');
      await admin.end();
    }
  });
});

describe('configuration', () => {
  it('applies safe defaults: loopback host, port 3000, https-only issuers', () => {
    const c = loadConfig({ DATABASE_URL: 'postgres://ios_app:pw@localhost:5432/ios' });
    expect(c).toMatchObject({ PORT: 3000, HOST: '127.0.0.1', DB_POOL_MAX: 10, OIDC_ALLOW_INSECURE_HTTP: false });
  });
  it('fails fast without DATABASE_URL', () => {
    expect(() => loadConfig({})).toThrow(/invalid configuration: DATABASE_URL/);
  });
  it('never echoes a connection string with its password in the error', () => {
    try {
      loadConfig({ DATABASE_URL: 'not a url with password hunter2' });
      throw new Error('should have thrown');
    } catch (e) {
      expect((e as Error).message).not.toContain('hunter2');
    }
  });
  it('rejects out-of-range numbers', () => {
    expect(() => loadConfig({ DATABASE_URL: APP_URL, PORT: '70000' })).toThrow(/PORT/);
    expect(() => loadConfig({ DATABASE_URL: APP_URL, DB_POOL_MAX: '0' })).toThrow(/DB_POOL_MAX/);
  });
});

describe('the real entrypoint (node --import tsx src/main.ts)', () => {
  it('boots, answers /health, and rejects an unauthenticated /v1/me', async () => {
    const port = 38000 + Math.floor(Math.random() * 1000);
    const child = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], {
      cwd: resolve(import.meta.dirname, '..'),
      env: { ...process.env, DATABASE_URL: APP_URL, PORT: String(port), HOST: '127.0.0.1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (d: Buffer) => { output += d.toString(); });
    child.stderr.on('data', (d: Buffer) => { output += d.toString(); });
    try {
      let health: Response | undefined;
      for (let i = 0; i < 60 && !health; i++) {
        health = await fetch(`http://127.0.0.1:${port}/health`).catch(() => undefined);
        if (!health) await new Promise((r) => setTimeout(r, 250));
      }
      expect(health?.status, output).toBe(200);
      const me = await fetch(`http://127.0.0.1:${port}/v1/me`);
      expect(me.status).toBe(401);
      expect(await me.json()).toEqual({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } });
      expect(output).not.toContain('ios_app_test_only'); // the DB password is never printed
    } finally {
      child.kill('SIGTERM');
      await new Promise((r) => child.once('exit', r));
    }
  }, 30000);
});
