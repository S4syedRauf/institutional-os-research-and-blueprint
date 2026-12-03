import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import { seedDrillData } from '../../scripts/drill-seed.js';
import { compare, probeNewAuditEvent, readManifest } from '../../scripts/restore-drill-check.js';
import type { Manifest } from '../../scripts/restore-drill-check.js';
import { ADMIN_URL, APP_PASSWORD } from './env.js';

const ROOT = resolve(import.meta.dirname, '../..');
const SOURCE = `ios_f02_source_${process.pid}`;
const SCRATCH = `ios_f02_restored_${process.pid}`;
const TMP = mkdtempSync(join(tmpdir(), 'ios-f02-ordering-'));
const url = (database: string, app = false): string => {
  const u = new URL(ADMIN_URL);
  u.pathname = `/${database}`;
  if (app) { u.username = 'ios_app'; u.password = APP_PASSWORD; }
  return u.toString();
};
async function admin(sql: string): Promise<void> {
  const c = new pg.Client({ connectionString: ADMIN_URL });
  await c.connect();
  try { await c.query(sql); } finally { await c.end(); }
}
let source: Manifest;
let restored: Manifest;
let tenant: string;
let actor: string;

beforeAll(async () => {
  await admin(`create database ${SOURCE}`);
  await migrate(url(SOURCE), resolve(ROOT, 'db/migrations'));
  await seedDrillData(url(SOURCE), { persons: 120, auditEvents: 5, label: 'f02-ordering' });
  const dump = join(TMP, 'source.dump');
  const dumped = spawnSync('pg_dump', ['--format=custom', '--file', dump, url(SOURCE)], { encoding: 'utf8', timeout: 120_000 });
  expect(dumped.status, dumped.stderr).toBe(0);
  const bytes = readFileSync(dump);
  const dumpIdentity = { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
  source = (await readManifest(url(SOURCE), dumpIdentity, resolve(ROOT, 'db/migrations'))).manifest;
  await admin(`create database ${SCRATCH}`);
  const restore = spawnSync('pg_restore', ['--dbname', url(SCRATCH), '--exit-on-error', '--single-transaction', dump], { encoding: 'utf8', timeout: 120_000 });
  expect(restore.status, restore.stderr).toBe(0);
  restored = (await readManifest(url(SCRATCH), dumpIdentity, resolve(ROOT, 'db/migrations'))).manifest;
  expect(compare(source, restored)).toEqual([]);
  tenant = source.tenants[0]!;
  const c = new pg.Client({ connectionString: url(SCRATCH) });
  await c.connect();
  try {
    actor = (await c.query<{ id: string }>(`select a.id::text from public.account a
      join public.role_grant g on g.tenant_id = a.tenant_id and g.account_id = a.id
      where a.tenant_id = $1 and a.kind = 'staff' and g.role = 'group_admin' order by a.id limit 1`, [tenant])).rows[0]!.id;
  } finally { await c.end(); }
  const directory = process.env.IOS_RESTORE_DIAGNOSTICS_DIR ?? TMP;
  writeFileSync(join(directory, 'regression-source-manifest.json'), `${JSON.stringify(source, null, 2)}\n`);
  writeFileSync(join(directory, 'regression-restored-manifest.json'), `${JSON.stringify(restored, null, 2)}\n`);
  console.log(`B0_F02_SEED_MANIFEST_COMPARISON ${JSON.stringify({ sourceHead: source.chain[tenant]?.maxSeq,
    restoredHead: restored.chain[tenant]?.maxSeq, explicitSeedInput: 5, tenant, scratch: SCRATCH })}`);
}, 180_000);

afterAll(async () => {
  for (const database of [SOURCE, SCRATCH]) await admin(`drop database if exists ${database} with (force)`);
});

describe('B0-F02 restored audit-probe ordering regression', () => {
  it('a legitimate ios_app staff actor observes the newly appended numeric head, not an older row', async () => {
    // Same production checker, same ios_app DB role and unchanged assertion. A valid staff account selects
    // the branch observed in genuine run 17, without changing UUIDs, context, RLS, role attributes or SQL.
    const expectedSeq = restored.chain[tenant]?.maxSeq ?? 0;
    await expect(probeNewAuditEvent(url(SCRATCH, true), tenant, actor, expectedSeq, {
      scratchUrl: url(SCRATCH), directory: process.env.IOS_RESTORE_DIAGNOSTICS_DIR ?? TMP,
      manifestHeads: Object.fromEntries(Object.entries(source.chain).map(([t, h]) => [t, h.maxSeq])),
      restoredHeads: Object.fromEntries(Object.entries(restored.chain).map(([t, h]) => [t, h.maxSeq])),
    })).resolves.toEqual({ seq: expectedSeq + 1, verified: true });
  });
});
