import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pg from 'pg';

/**
 * Applies numbered SQL migrations (db/migrations/NNNN_name.sql) in order.
 * Each file runs in its own transaction and is recorded in schema_migrations,
 * so re-running is a no-op. Must run as a superuser (or CREATEROLE+BYPASSRLS),
 * never as ios_app.
 */
export async function migrate(databaseUrl: string, dir: string): Promise<string[]> {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  const applied: string[] = [];
  try {
    await client.query(`create table if not exists schema_migrations (
      name text primary key, applied_at timestamptz not null default now())`);
    const done = new Set(
      (await client.query<{ name: string }>('select name from schema_migrations')).rows.map((r) => r.name),
    );
    const files = (await readdir(dir)).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();
    for (const file of files) {
      if (done.has(file)) continue;
      const sql = await readFile(join(dir, file), 'utf8');
      await client.query('begin');
      try {
        await client.query(sql);
        await client.query('insert into schema_migrations (name) values ($1)', [file]);
        await client.query('commit');
        applied.push(file);
      } catch (err) {
        await client.query('rollback');
        throw new Error(`migration ${file} failed: ${(err as Error).message}`, { cause: err });
      }
    }
    // The app role's password is configuration, never part of a migration.
    const appPassword = process.env.APP_DB_PASSWORD;
    if (appPassword) {
      await client.query(`alter role ios_app password ${client.escapeLiteral(appPassword)}`);
    }
  } finally {
    await client.end();
  }
  return applied;
}
