import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { loadMigrationFiles } from '../../packages/db/src/index.js';
import { migrate } from '../../packages/db/src/migrate.js';
import { seedDrillData } from '../../scripts/drill-seed.js';
import { LocalDirectoryPublisher, acknowledgeRollback, generateAnchorKeyPair, produceAnchor } from '../../scripts/anchor-lib.js';
import type { Manifest } from '../../scripts/restore-drill-check.js';
import { ADMIN_URL, APP_PASSWORD } from './env.js';

/**
 * T-1.3 restore drill, exercised end to end against the CI Postgres service.
 *
 * The drill script (ops/backup-restore-drill.sh) is what the scheduled workflow runs; these tests run the
 * SAME script, so the trust check "restore-drill" is proven by the real thing and not by a re-implementation.
 *
 * Three databases are built here, not taken from the shared test database: a drill must never be able to
 * damage the fixtures other tests depend on.
 *   ios_drill_src       clean synthetic data (happy path, dump tampering, content-digest proof)
 *   ios_drill_tampered  same data, one audit row edited by a superuser (the silent-corruption proof)
 *   ios_drill_empty     no schema at all (a dump that would otherwise pass vacuously)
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

/** Record a manifest for an existing dump, exactly as the drill does at dump time. */
function manifestFor(sourceDb: string, dumpPath: string, out: string): Manifest {
  const r = spawnSync('node_modules/.bin/tsx', ['scripts/restore-drill-check.ts', '--manifest-out', out,
    '--source-url', dbUrl(sourceDb), '--dump', dumpPath], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  if (r.status !== 0) throw new Error(`manifest failed: ${r.stdout}${r.stderr}`);
  return JSON.parse(readFileSync(out, 'utf8')) as Manifest;
}

const sha256 = (path: string): string => createHash('sha256').update(readFileSync(path)).digest('hex');

/**
 * Edit one role_grant value inside an uncompressed dump, the way a tampered backup file would arrive.
 * "group_admin\tgrp\t" is the role_grant row's own bytes (role then scope_path, tab separated) and occurs
 * exactly once per tenant, so the edit hits the table we claim it hits. Same length, so the archive layout
 * is untouched: only the content, and therefore the hash, changes.
 */
function editRoleGrantInDump(from: string, to: string): void {
  const bytes = readFileSync(from);
  const needle = Buffer.from('group_admin\tgrp\t');
  const at = bytes.indexOf(needle);
  if (at < 0) throw new Error('role_grant bytes not found in the dump: the test cannot prove what it claims');
  Buffer.from('group_admin\tgrx\t').copy(bytes, at);
  writeFileSync(to, bytes);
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
  it('happy path: dump, restore into an empty database, every check holds', async () => {
    const r = runDrill(commonArgs(SRC_DB), join(tmp, 'happy.json'));
    expect(r.output).toContain('DUMP VERIFIED');
    expect(r.output).toContain('up to date'); // the migrate CLI is a no-op on the restored database
    expect(r.output).toContain('DRILL CHECK OK');
    expect(r.status).toBe(0);
    const res = r.result as {
      ok: boolean; tables: Record<string, number>; contentDigests: Record<string, string>;
      rlsForced: Record<string, boolean>; chain: Record<string, { verified: boolean }>;
      newAuditEvent: { seq: number; verified: boolean }; dump: { bytes: number; sha256: string };
      readiness: { ok: boolean; schema: string; problems: string[] };
      timings: { dumpMs: number; restoreMs: number; digestMs: number; chainVerifyMs: number; totalMs: number };
      durationMs: number; failures: string[];
    };
    expect(res.ok).toBe(true);
    expect(res.failures).toEqual([]);
    expect(res.tables.person).toBe(242); // 220 in tenant A + 22 (a tenth) in tenant B
    expect(res.tables.audit_event).toBe(40);
    expect(Object.values(res.rlsForced).every(Boolean)).toBe(true);
    expect(Object.keys(res.rlsForced)).toHaveLength(8);
    expect(Object.values(res.chain).every((c) => c.verified)).toBe(true);
    expect(res.newAuditEvent.verified).toBe(true);
    expect(res.newAuditEvent.seq).toBe(21); // 20 seeded events, chain continues at 21
    expect(res.dump.bytes).toBeGreaterThan(10_000);
    expect(res.dump.sha256).toMatch(/^[0-9a-f]{64}$/);
    // Every table came back with the same CONTENT, not merely the same row count.
    expect(Object.keys(res.contentDigests).sort()).toEqual(Object.keys(res.tables).sort());
    expect(Object.values(res.contentDigests).every((d) => /^[0-9a-f]{64}$/.test(d))).toBe(true); // sha256, not md5
    // The restored database is one the API could actually be started against.
    expect(res.readiness.ok).toBe(true);
    expect(res.readiness.problems).toEqual([]);
    // Derived from db/migrations, not hardcoded: a hardcoded name fails every time a migration is added, which
    // teaches people to edit the assertion instead of reading it (the same bug compose-e2e had).
    const newest = (await loadMigrationFiles(resolve(ROOT, 'db/migrations'))).at(-1)!.name;
    expect(res.readiness.schema).toBe(newest);
    // Timings are recorded separately so the sized run can report them separately.
    expect(res.timings.dumpMs).toBeGreaterThan(0);
    expect(res.timings.restoreMs).toBeGreaterThan(0);
    expect(res.timings.digestMs).toBeGreaterThanOrEqual(0);
    expect(res.timings.chainVerifyMs).toBeGreaterThanOrEqual(0);
    expect(res.timings.totalMs).toBeGreaterThanOrEqual(res.timings.restoreMs);
    expect(res.durationMs).toBeGreaterThan(0);
  }, 300_000);

  it('one role_grant value edited inside a dump fails before anything is restored', () => {
    // Uncompressed on purpose: the edit has to hit a value in the archive, not bytes that only mean
    // something after inflating. A tampered file can arrive in any form, so the drill must not care.
    const good = join(tmp, 'rg-good.dump');
    const d = spawnSync('pg_dump', ['--format=custom', '-Z0', '-f', good, dbUrl(SRC_DB)], { encoding: 'utf8', timeout: 120_000 });
    if (d.status !== 0) throw new Error(`pg_dump failed: ${d.stderr}`);
    const edited = join(tmp, 'rg-edited.dump');
    editRoleGrantInDump(good, edited);

    const r = runDrill([...commonArgs(SRC_DB), '--dump-in', edited], join(tmp, 'rg-edited.json'));
    expect(r.status).toBe(3);
    expect(r.output).toContain('DRILL CHECK FAILED [dump_sha256_mismatch]');
    // The point of checking the hash BEFORE restoring: the tampered file never reached a database.
    expect(r.output).not.toContain('restoring into');
  }, 300_000);

  it('a corrupted dump whose manifest hash was rewritten still fails at restore (restore_failed)', () => {
    const good = join(tmp, 'magic-good.dump');
    expect(runDrill(['--source-url', dbUrl(SRC_DB), '--dump-only', good], join(tmp, 'magic-dump.json')).status).toBe(0);
    const manifestPath = join(tmp, 'magic-manifest.json');
    const manifest = manifestFor(SRC_DB, good, manifestPath);
    // Offset 0 is the format magic ("PGDMP"): flipping a byte there fails deterministically. A flip at len/2
    // is NOT deterministic — pg_restore only checksums the data blocks it reads, and some offsets land in
    // padding. This test went red in CI for exactly that reason, on a dump that restored perfectly. A flaky
    // failing proof is worse than none, so the magic is the byte that gets flipped.
    const bytes = readFileSync(good);
    bytes[0] ^= 0xff;
    const bad = join(tmp, 'magic-bad.dump');
    writeFileSync(bad, bytes);
    // Adversary also rewrites the manifest, so the hash gate passes and the restore itself must refuse.
    manifest.dump = { bytes: bytes.length, sha256: sha256(bad) };
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

    const r = runDrill([...commonArgs(SRC_DB), '--dump-in', bad, '--manifest-in', manifestPath], join(tmp, 'magic.json'));
    expect(r.status).toBe(4);
    expect(r.output).toContain('DRILL FAILED [restore_failed]');
  }, 300_000);

  it('an audit row edited by a superuser before the dump fails the chain check', () => {
    const r = runDrill(commonArgs(TAMPERED_DB), join(tmp, 'tampered.json'));
    expect(r.status).toBe(3);
    expect(r.output).toMatch(/audit_chain_broken:[0-9a-f-]+:5/);
    expect((r.result as { ok: boolean }).ok).toBe(false);
  }, 300_000);

  it('a role_grant row changed after the manifest was recorded fails the content digest', async () => {
    // The hash gate proves the file is the file the manifest describes; it cannot prove the manifest
    // describes the database that was DUMPED. That is what the per-table content digest is for: here the
    // source changes between the manifest and the dump, and the dump's hash is (adversarially) made to
    // match, so only the digest stands between the edit and a "successful" restore.
    const before = join(tmp, 'digest-before.dump');
    expect(runDrill(['--source-url', dbUrl(SRC_DB), '--dump-only', before], join(tmp, 'digest-dump1.json')).status).toBe(0);
    const manifestPath = join(tmp, 'digest-manifest.json');
    const manifest = manifestFor(SRC_DB, before, manifestPath);

    const client = new pg.Client({ connectionString: dbUrl(SRC_DB) });
    let after: string;
    try {
      await client.connect();
      await client.query("update role_grant set scope_path = 'grx'::ltree where scope_path = 'grp'::ltree");
      after = join(tmp, 'digest-after.dump');
      const r = spawnSync('pg_dump', ['--format=custom', '-f', after, dbUrl(SRC_DB)], { encoding: 'utf8', timeout: 120_000 });
      if (r.status !== 0) throw new Error(`pg_dump failed: ${r.stderr}`);
      await client.query("update role_grant set scope_path = 'grp'::ltree where scope_path = 'grx'::ltree");
    } finally {
      await client.end();
    }

    manifest.dump = { bytes: readFileSync(after).length, sha256: sha256(after) };
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

    const r = runDrill([...commonArgs(SRC_DB), '--dump-in', after, '--manifest-in', manifestPath], join(tmp, 'digest.json'));
    expect(r.status).toBe(3);
    expect(r.output).toContain('content_digest:role_grant');
    // The row count did not change: a count-only drill would have passed this.
    expect((r.result as { tables: Record<string, number> }).tables.role_grant).toBe(2);
  }, 300_000);

  it('a restore of a truncated ledger fails the anchor check until the rollback is acknowledged', async () => {
    // The disaster scenario the review named: the ledger is shorter than what was anchored. The drill must
    // say so, and the operator must acknowledge it in the store before the restored database takes traffic.
    const store = join(tmp, 'drill-anchor-store');
    const keys = join(tmp, 'drill-anchor-keys');
    const pair = generateAnchorKeyPair();
    (await import('node:fs')).mkdirSync(keys, { recursive: true });
    writeFileSync(join(keys, 'drill.pub.pem'), pair.publicKeyPem);
    const privateKeyPem = pair.privateKeyPem;
    const produce = (db: string) => produceAnchor({
      databaseUrl: dbUrl(db), store: new LocalDirectoryPublisher(store), privateKeyPem, keyId: 'drill',
    });

    expect((await produce(SRC_DB)).ok).toBe(true);

    // Someone (or a bad restore) removes the tail of the ledger. The remaining chain is still self-consistent.
    const c = new pg.Client({ connectionString: dbUrl(SRC_DB) });
    await c.connect();
    try {
      await c.query('alter table audit_event disable trigger audit_event_no_update');
      await c.query('delete from audit_event where seq > 5');
      await c.query('alter table audit_event enable trigger audit_event_no_update');
    } finally {
      await c.end();
    }

    const anchorArgs = ['--anchor-store', store, '--anchor-keys', keys];
    const failed = runDrill([...commonArgs(SRC_DB), ...anchorArgs], join(tmp, 'anchor-before.json'));
    expect(failed.status).toBe(3);
    expect(failed.output).toContain('anchor_check:head_behind_anchor');

    const ack = await acknowledgeRollback({
      databaseUrl: dbUrl(SRC_DB), store: new LocalDirectoryPublisher(store), privateKeyPem, keyId: 'drill',
      reason: 'drill: the tail was removed on purpose', approvedBy: 'test-operator',
    });
    expect(ack.ok).toBe(true);

    const passed = runDrill([...commonArgs(SRC_DB), ...anchorArgs], join(tmp, 'anchor-after.json'));
    expect(passed.status).toBe(0);
    expect(passed.output).toContain('DRILL CHECK OK');
    expect((passed.result as { anchor?: { ok: boolean } }).anchor?.ok).toBe(true);
  }, 300_000);

  it('an empty dump fails instead of passing vacuously', () => {
    const empty = join(tmp, 'empty.dump');
    expect(runDrill(['--source-url', dbUrl(EMPTY_DB), '--dump-only', empty], join(tmp, 'empty-dump.json')).status).toBe(0);
    const manifestPath = join(tmp, 'empty-manifest.json');
    manifestFor(EMPTY_DB, empty, manifestPath);
    const r = runDrill([...commonArgs(EMPTY_DB), '--dump-in', empty, '--manifest-in', manifestPath], join(tmp, 'empty.json'));
    expect(r.status).toBe(3);
    // An empty restore has no schema at all, so it fails the readiness gate before anything else can look
    // plausible. Either reason is a failure; both mean the drill refused to call an empty database restored.
    expect(r.output).toMatch(/migrations_pending:|table_missing:|count_mismatch:/);
  }, 300_000);
});
