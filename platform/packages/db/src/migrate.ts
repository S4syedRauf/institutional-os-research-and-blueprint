import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pg from 'pg';

/**
 * Migration runner (T-1.2). Applies numbered SQL files (db/migrations/NNNN_name.sql) in order, each in its
 * own transaction, recorded in `schema_migrations(name, checksum, applied_at)`.
 *
 * It is idempotent (a second run is a no-op) and FAILS LOUDLY — it never "repairs" — when:
 *   • file numbers are not exactly 0001, 0002, … with no gap and no duplicate number;
 *   • the ledger lists a migration whose file is gone;
 *   • an applied file's content no longer matches the SHA-256 recorded when it was applied
 *     (an applied migration was edited: write a new numbered migration instead);
 *   • an unapplied file is numbered below one that is already applied (out-of-order);
 *   • another runner holds the advisory lock.
 * Ledger rows written before checksums existed (checksum IS NULL) are stamped from the file on disk the first
 * time the new runner sees them: trust-on-first-use, reported in `MigrateResult.backfilled`.
 *
 * Must run as a superuser (or CREATEROLE + BYPASSRLS), never as ios_app. After migrating it lets ios_app READ
 * the ledger so /health/ready can check the schema version, and sets the ios_app password from APP_DB_PASSWORD.
 */
export class MigrationError extends Error {
  constructor(readonly code: 'bad_numbering' | 'missing_file' | 'checksum_mismatch' | 'out_of_order' | 'locked' | 'failed', message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'MigrationError';
  }
}

export interface MigrationFile { name: string; checksum: string; sql: string }
export interface MigrateResult { applied: string[]; backfilled: string[] }

const FILE = /^(\d{4})_[a-z0-9_]+\.sql$/;
/** Arbitrary constant; only used so two runners cannot interleave. */
const LOCK_KEY = 7_330_042_001;

export const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

/** Reads and validates the migration directory (numbering only; no database needed). */
export async function loadMigrationFiles(dir: string): Promise<MigrationFile[]> {
  const names = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  const bad = names.filter((f) => !FILE.test(f));
  if (bad.length) throw new MigrationError('bad_numbering', `migration file name must look like 0001_name.sql: ${bad.join(', ')}`);
  names.forEach((name, i) => {
    const n = Number(name.slice(0, 4));
    if (n !== i + 1) {
      throw new MigrationError('bad_numbering', `migration numbering must be 0001, 0002, … with no gap or duplicate: expected ${String(i + 1).padStart(4, '0')}, found ${name}`);
    }
  });
  return Promise.all(names.map(async (name) => {
    const sql = await readFile(join(dir, name), 'utf8');
    return { name, checksum: sha256(sql), sql };
  }));
}

export async function migrate(databaseUrl: string, dir: string): Promise<string[]> {
  return (await migrateDetailed(databaseUrl, dir)).applied;
}

export async function migrateDetailed(databaseUrl: string, dir: string): Promise<MigrateResult> {
  const files = await loadMigrationFiles(dir); // numbering problems fail before touching the database
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  const result: MigrateResult = { applied: [], backfilled: [] };
  let locked = false;
  try {
    const lock = await client.query<{ ok: boolean }>('select pg_try_advisory_lock($1) as ok', [LOCK_KEY]);
    if (!lock.rows[0]?.ok) throw new MigrationError('locked', 'another migration run holds the lock; refusing to run concurrently');
    locked = true;

    await client.query(`create table if not exists schema_migrations (
      name text primary key, applied_at timestamptz not null default now())`);
    await client.query('alter table schema_migrations add column if not exists checksum text');

    const ledger = (await client.query<{ name: string; checksum: string | null }>('select name, checksum from schema_migrations order by name')).rows;
    const byName = new Map(files.map((f) => [f.name, f]));

    for (const row of ledger) {
      const file = byName.get(row.name);
      if (!file) throw new MigrationError('missing_file', `applied migration ${row.name} has no file in ${dir}; the migration history was altered`);
      if (row.checksum === null) {
        await client.query('update schema_migrations set checksum = $2 where name = $1 and checksum is null', [row.name, file.checksum]);
        result.backfilled.push(row.name);
      } else if (row.checksum !== file.checksum) {
        throw new MigrationError('checksum_mismatch', `applied migration ${row.name} was edited after it was applied (recorded sha256 ${row.checksum.slice(0, 12)}…, file ${file.checksum.slice(0, 12)}…); never edit an applied migration, add a new numbered one`);
      }
    }

    const done = new Set(ledger.map((r) => r.name));
    const highestApplied = ledger.length ? ledger[ledger.length - 1]!.name : '';
    const pending = files.filter((f) => !done.has(f.name));
    const stray = pending.find((f) => f.name < highestApplied);
    if (stray) throw new MigrationError('out_of_order', `${stray.name} is not applied but ${highestApplied} is; migrations must be applied in order`);

    for (const file of pending) {
      await client.query('begin');
      try {
        await client.query(file.sql);
        await client.query('insert into schema_migrations (name, checksum) values ($1, $2)', [file.name, file.checksum]);
        await client.query('commit');
        result.applied.push(file.name);
      } catch (err) {
        await client.query('rollback');
        throw new MigrationError('failed', `migration ${file.name} failed: ${(err as Error).message}`, { cause: err });
      }
    }

    // The API's readiness check reads the ledger as ios_app (it can read, never write).
    await client.query(`do $$ begin
      if exists (select 1 from pg_roles where rolname = 'ios_app') then
        grant select on schema_migrations to ios_app;
      end if; end $$`);
    // The app role's password is configuration, never part of a migration.
    const appPassword = process.env.APP_DB_PASSWORD;
    if (appPassword) {
      await client.query(`alter role ios_app password ${client.escapeLiteral(appPassword)}`);
    }
  } finally {
    if (locked) await client.query('select pg_advisory_unlock($1)', [LOCK_KEY]).catch(() => undefined);
    await client.end();
  }
  return result;
}
