/**
 * migrate.test.ts — the migration runner fails loudly (T-1.2).
 * Each test migrates a scratch database created for that test, using tiny temporary migration directories
 * (plus one run of the real db/migrations). Nothing here touches the shared ios_test database.
 */
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import pg from 'pg';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { MigrationError, loadMigrationFiles, migrateDetailed, sha256 } from '../../packages/db/src/migrate.js';
import { ADMIN_URL, APP_PASSWORD } from './env.js';

const REAL_DIR = resolve(import.meta.dirname, '../migrations');
const urlFor = (db: string) => { const u = new URL(ADMIN_URL); u.pathname = `/${db}`; return u.toString(); };

const created: string[] = [];
const tmpDirs: string[] = [];
let db = '';
let dbUrl = '';
let dir = '';

const sqlDir = async (files: Record<string, string>) => {
  const d = await mkdtemp(join(tmpdir(), 'ios-mig-'));
  tmpDirs.push(d);
  await mkdir(d, { recursive: true });
  for (const [name, sql] of Object.entries(files)) await writeFile(join(d, name), sql);
  return d;
};
const q = async <T extends pg.QueryResultRow>(sql: string, params: unknown[] = []) => {
  const c = new pg.Client({ connectionString: dbUrl });
  await c.connect();
  try { return (await c.query<T>(sql, params)).rows; } finally { await c.end(); }
};
const A = 'create table mig_a (id int);\n';
const B = 'create table mig_b (id int);\n';
const C = 'create table mig_c (id int);\n';

beforeEach(async () => {
  db = `ios_mig_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`create database ${db}`);
  await admin.end();
  created.push(db);
  dbUrl = urlFor(db);
  dir = await sqlDir({ '0001_a.sql': A, '0002_b.sql': B });
});

afterAll(async () => {
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  for (const d of created) await admin.query(`drop database if exists ${d} with (force)`);
  await admin.end();
  await Promise.all(tmpDirs.map((d) => rm(d, { recursive: true, force: true })));
});

const expectCode = async (p: Promise<unknown>, code: MigrationError['code']) => {
  const err = await p.then(() => null, (e: unknown) => e);
  expect(err).toBeInstanceOf(MigrationError);
  expect((err as MigrationError).code).toBe(code);
  return err as MigrationError;
};

describe('migration runner', () => {
  it('applies in order, records a checksum per file, and a second run is a no-op', async () => {
    const first = await migrateDetailed(dbUrl, dir);
    expect(first.applied).toEqual(['0001_a.sql', '0002_b.sql']);
    expect(await q('select name, checksum from schema_migrations order by name')).toEqual([
      { name: '0001_a.sql', checksum: sha256(A) },
      { name: '0002_b.sql', checksum: sha256(B) },
    ]);
    const second = await migrateDetailed(dbUrl, dir);
    expect(second).toEqual({ applied: [], backfilled: [] });
    expect(await q('select count(*)::int as n from schema_migrations')).toEqual([{ n: 2 }]);
  });

  it('applies new files later and stays idempotent', async () => {
    await migrateDetailed(dbUrl, dir);
    await writeFile(join(dir, '0003_c.sql'), C);
    expect((await migrateDetailed(dbUrl, dir)).applied).toEqual(['0003_c.sql']);
    expect((await migrateDetailed(dbUrl, dir)).applied).toEqual([]);
  });

  it('FAILS when an applied migration was edited (checksum), and changes nothing', async () => {
    await migrateDetailed(dbUrl, dir);
    await writeFile(join(dir, '0002_b.sql'), `${B}-- sneaky edit\n`);
    await writeFile(join(dir, '0003_c.sql'), C);
    const err = await expectCode(migrateDetailed(dbUrl, dir), 'checksum_mismatch');
    expect(err.message).toMatch(/0002_b\.sql was edited after it was applied/);
    // the pending 0003 was NOT applied: the run stopped before doing any work
    expect(await q(`select to_regclass('mig_c') as t`)).toEqual([{ t: null }]);
  });

  it('FAILS when an applied migration file has disappeared', async () => {
    await migrateDetailed(dbUrl, dir);
    await rm(join(dir, '0002_b.sql'));
    const err = await expectCode(migrateDetailed(dbUrl, dir), 'missing_file');
    expect(err.message).toMatch(/0002_b\.sql has no file/);
  });

  it('FAILS on a numbering gap or a duplicate number, before touching the database', async () => {
    const gap = await sqlDir({ '0001_a.sql': A, '0003_c.sql': C });
    const e1 = await expectCode(migrateDetailed(dbUrl, gap), 'bad_numbering');
    expect(e1.message).toMatch(/expected 0002, found 0003_c\.sql/);
    const dup = await sqlDir({ '0001_a.sql': A, '0002_b.sql': B, '0002_other.sql': C });
    await expectCode(migrateDetailed(dbUrl, dup), 'bad_numbering');
    const badName = await sqlDir({ '0001_a.sql': A, 'two_b.sql': B });
    await expectCode(migrateDetailed(dbUrl, badName), 'bad_numbering');
    expect(await q(`select to_regclass('schema_migrations') as t`)).toEqual([{ t: null }]);
  });

  it('FAILS when an unapplied migration is numbered below an applied one (out of order)', async () => {
    await migrateDetailed(dbUrl, dir);
    await q(`delete from schema_migrations where name = '0001_a.sql'`);
    await expectCode(migrateDetailed(dbUrl, dir), 'out_of_order');
  });

  it('stamps checksums on legacy ledger rows (trust-on-first-use) and then enforces them', async () => {
    await q('create table schema_migrations (name text primary key, applied_at timestamptz not null default now())');
    await q(`insert into schema_migrations (name) values ('0001_a.sql'), ('0002_b.sql')`);
    const r = await migrateDetailed(dbUrl, dir);
    expect(r).toEqual({ applied: [], backfilled: ['0001_a.sql', '0002_b.sql'] });
    expect(await q('select checksum from schema_migrations order by name')).toEqual([{ checksum: sha256(A) }, { checksum: sha256(B) }]);
    await writeFile(join(dir, '0001_a.sql'), `${A}-- changed\n`);
    await expectCode(migrateDetailed(dbUrl, dir), 'checksum_mismatch');
  });

  it('rolls a failing migration back completely and reports it as failed (with the cause)', async () => {
    const bad = await sqlDir({ '0001_a.sql': A, '0002_boom.sql': 'create table mig_half (id int);\nselect 1/0;\n' });
    const err = await expectCode(migrateDetailed(dbUrl, bad), 'failed');
    expect(err.message).toMatch(/0002_boom\.sql failed: division by zero/);
    expect(err.cause).toBeDefined();
    expect(await q(`select to_regclass('mig_half') as t`)).toEqual([{ t: null }]);
    expect(await q('select name from schema_migrations')).toEqual([{ name: '0001_a.sql' }]);
  });

  it('refuses to run while another runner holds the lock', async () => {
    await migrateDetailed(dbUrl, dir);
    const holder = new pg.Client({ connectionString: dbUrl });
    await holder.connect();
    await holder.query('select pg_advisory_lock(7330042001)');
    try {
      await expectCode(migrateDetailed(dbUrl, dir), 'locked');
    } finally {
      await holder.end();
    }
  });

  it('the real migrations apply from zero, twice, and ios_app can read the ledger (for /health/ready) but not write it', async () => {
    const prev = process.env.APP_DB_PASSWORD;
    process.env.APP_DB_PASSWORD = APP_PASSWORD;
    try {
      const files = await loadMigrationFiles(REAL_DIR);
      const first = await migrateDetailed(dbUrl, REAL_DIR);
      expect(first.applied).toEqual(files.map((f) => f.name));
      expect((await migrateDetailed(dbUrl, REAL_DIR)).applied).toEqual([]);
    } finally {
      if (prev === undefined) delete process.env.APP_DB_PASSWORD; else process.env.APP_DB_PASSWORD = prev;
    }
    const u = new URL(dbUrl); u.username = 'ios_app'; u.password = APP_PASSWORD;
    const app = new pg.Client({ connectionString: u.toString() });
    await app.connect();
    try {
      const { rows } = await app.query<{ n: number }>('select count(*)::int as n from schema_migrations');
      expect(rows[0]!.n).toBeGreaterThan(0);
      await expect(app.query(`delete from schema_migrations`)).rejects.toThrow(/permission denied/);
      await expect(app.query(`update schema_migrations set checksum = 'x'`)).rejects.toThrow(/permission denied/);
    } finally {
      await app.end();
    }
  });

  it('the CLI exits non-zero with a MIGRATION FAILED line when the history was edited', async () => {
    await migrateDetailed(dbUrl, dir);
    await writeFile(join(dir, '0001_a.sql'), `${A}-- edited\n`);
    const cli = resolve(import.meta.dirname, '../../packages/db/src/migrate-cli.ts');
    const run = spawnSync(process.execPath, ['--import', 'tsx', cli], { env: { ...process.env, DATABASE_URL: dbUrl, MIGRATIONS_DIR: dir }, encoding: 'utf8' });
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/MIGRATION FAILED \[checksum_mismatch\].*0001_a\.sql was edited/);
    const missing = spawnSync(process.execPath, ['--import', 'tsx', cli], { env: { ...process.env, DATABASE_URL: dbUrl, MIGRATIONS_DIR: join(dir, 'does-not-exist') }, encoding: 'utf8' });
    expect(missing.status).toBe(1);
    expect(missing.stderr).toMatch(/MIGRATION FAILED/);
  });
});
