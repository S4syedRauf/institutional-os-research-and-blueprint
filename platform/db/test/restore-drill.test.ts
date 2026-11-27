import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import { seedDrillData } from '../../scripts/drill-seed.js';
import { ADMIN_URL, APP_PASSWORD } from './env.js';

/**
 * T-1.3 restore drill, exercised end to end against the CI Postgres service.
 *
 * The drill script (ops/backup-restore-drill.sh) is what the scheduled workflow runs; these tests run the
 * SAME script, so the trust check "restore-drill" is proven by the real thing and not by a re-implementation.
 *
 * Two databases are built here, not taken from the shared test database: a drill must never be able to
 * damage the fixtures other tests depend on.
 *   ios_drill_src       clean synthetic data (happy path, corrupted dump, empty dump)
 *   ios_drill_tampered  same data, one audit row edited by a superuser (the silent-corruption proof)
 */
const ROOT = resolve(import.meta.dirname, '../..');
const SRC_DB = 'ios_drill_src';
const TAMPERED_DB = 'ios_drill_tampered';
const EMPTY_DB = 'ios_drill_empty';
const tmp = mkdtempSync(join(tmpdir(), 'ios-drill-test-'));

const dbUrl = (db: string): string => {
  const u = new URL(ADMIN_URL);
  u.pathname = `/${db}`;
  return u.toString();
};

async function admin(sql: string): Promise<void> {
  const c = new pg.Client({ connectionString: ADMIN_URL });
  await c.connect();
  try {
    await c.query(sql);
  } finally {
    await c.end();
  }
}

async function buildDatabase(db: string): Promise<void> {
  await admin(`drop database if exists ${db} with (force)`);
  await admin(`create database ${db}`);
  await migrate(dbUrl(db), resolve(ROOT, 'db/migrations'));
  await seedDrillData(dbUrl(db), { persons: 220, auditEvents: 20, label: db });
}

interface DrillRun { status: number | null; output: string; result: Record<string, unknown> | null }

function runDrill(args: string[], resultFile: string): DrillRun {
  const r = spawnSync('bash', ['ops/backup-restore-drill.sh', ...args, '--result', resultFile], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 240_000,
    env: { ...process.env, DRILL_PG_CLIENT: process.env.DRILL_PG_CLIENT ?? 'auto' },
  });
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  let result: Record<string, unknown> | null = null;
  try {
    result = JSON.parse(readFileSync(resultFile, 'utf8')) as Record<string, unknown>;
  } catch {
    // No result file: the drill failed before it reached the checks (restore_failed, bad usage).
  }
  return { status: r.status, output, result };
}

const commonArgs = (db: string): string[] => [
  '--source-url', dbUrl(db),
  '--admin-url', ADMIN_URL,
  '--app-password', APP_PASSWORD,
];

beforeAll(async () => {
  await buildDatabase(SRC_DB);
  await buildDatabase(TAMPERED_DB);
  await admin(`drop database if exists ${EMPTY_DB} with (force)`);
  await admin(`create database ${EMPTY_DB}`);
  // A superuser can always defeat the append-only triggers; what must not survive is the CHAIN. Disable the
  // guard for one statement, edit one row's business fields, re-enable it: the hashes no longer match, so a
  // restore that "succeeds" must still be rejected by verify_audit_chain.
  const c = new pg.Client({ connectionString: dbUrl(TAMPERED_DB) });
  await c.connect();
  try {
    await c.query('alter table audit_event disable trigger audit_event_no_update');
    await c.query(`update audit_event set detail = '{"forged":true}'::jsonb where seq = 5 and tenant_id = (select id from tenant order by id limit 1)`);
    await c.query('alter table audit_event enable trigger audit_event_no_update');
  } finally {
    await c.end();
  }
}, 180_000);

afterAll(async () => {
  for (const db of [SRC_DB, TAMPERED_DB, EMPTY_DB]) await admin(`drop database if exists ${db} with (force)`).catch(() => undefined);
});

describe('restore drill', () => {
  it('happy path: dump, restore into an empty database, every check holds', () => {
    const r = runDrill(commonArgs(SRC_DB), join(tmp, 'happy.json'));
    expect(r.output).toContain('DRILL CHECK OK');
    expect(r.status).toBe(0);
    const res = r.result as { ok: boolean; tables: Record<string, number>; rlsForced: Record<string, boolean>; chain: Record<string, { verified: boolean }>; newAuditEvent: { seq: number; verified: boolean }; dump: { bytes: number }; durationMs: number };
    expect(res.ok).toBe(true);
    expect(res.tables.person).toBe(242); // 220 in tenant A + 22 (a tenth) in tenant B
    expect(res.tables.audit_event).toBe(40);
    expect(Object.values(res.rlsForced).every(Boolean)).toBe(true);
    expect(Object.keys(res.rlsForced)).toHaveLength(8);
    expect(Object.values(res.chain).every((c) => c.verified)).toBe(true);
    expect(res.newAuditEvent.verified).toBe(true);
    expect(res.newAuditEvent.seq).toBe(21); // 20 seeded events, chain continues at 21
    expect(res.dump.bytes).toBeGreaterThan(10_000);
    expect(res.durationMs).toBeGreaterThan(0);
  }, 300_000);

  it('a byte-corrupted dump fails the drill (restore_failed)', () => {
    const good = join(tmp, 'good.dump');
    const dumpOnly = runDrill(['--source-url', dbUrl(SRC_DB), '--dump-only', good], join(tmp, 'dump-only.json'));
    expect(dumpOnly.status).toBe(0);
    const bytes = readFileSync(good);
    // Offset 0 is the format magic ("PGDMP"): flipping a byte there fails deterministically. A flip at len/2
    // is NOT deterministic — pg_restore only checksums the data blocks it reads, and some offsets land in
    // padding. This test went red in CI for exactly that reason, on a dump that restored perfectly. A flaky
    // failing proof is worse than none, so both offsets are flipped: magic first, then a data block.
    bytes[0] ^= 0xff;
    const mid = Math.floor(bytes.length / 2);
    for (let k = 0; k < 4; k += 1) bytes[mid + k] ^= 0xff;
    const bad = join(tmp, 'bad.dump');
    writeFileSync(bad, bytes);

    const r = runDrill([...commonArgs(SRC_DB), '--dump-in', bad], join(tmp, 'corrupt.json'));
    expect(r.status).toBe(4);
    expect(r.output).toContain('DRILL FAILED [restore_failed]');
  }, 300_000);

  it('an audit row edited by a superuser before the dump fails the chain check', () => {
    const r = runDrill(commonArgs(TAMPERED_DB), join(tmp, 'tampered.json'));
    expect(r.status).toBe(3);
    expect(r.output).toMatch(/audit_chain_broken:[0-9a-f-]+:5/);
    expect((r.result as { ok: boolean }).ok).toBe(false);
  }, 300_000);

  it('an empty dump fails instead of passing vacuously', () => {
    const empty = join(tmp, 'empty.dump');
    const dumpOnly = runDrill(['--source-url', dbUrl(EMPTY_DB), '--dump-only', empty], join(tmp, 'empty-dump.json'));
    expect(dumpOnly.status).toBe(0);
    const r = runDrill([...commonArgs(SRC_DB), '--dump-in', empty], join(tmp, 'empty.json'));
    expect(r.status).toBe(3);
    expect(r.output).toMatch(/table_missing:|count_mismatch:/);
  }, 300_000);
});
