import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import { seedDrillData } from '../../scripts/drill-seed.js';
import { reconcileAuthzState, AUTHZ_DIGEST_VERSION } from '../../scripts/authz-state-lib.js';
import {
  LocalDirectoryPublisher, generateAnchorKeyPair, produceAnchor, sha256Hex, signManifest, verifyAnchors,
} from '../../scripts/anchor-lib.js';
import { ADMIN_URL, APP_PASSWORD } from './env.js';

/**
 * T-1.5 authorization-state integrity (ADR-0013).
 *
 * PROOF MAP — the brief for T-1.5 refers to "the ten proofs in the review". That list was NOT in this session (the
 * review text available here states the T-1.5 requirement in five sentences, without a numbered proof list), so
 * these ten are DERIVED from the brief's own clauses, one per clause, and labelled as derived rather than presented
 * as the reviewer's numbering. Each title quotes the clause it comes from.
 *
 * | # | Proof (derived from the brief)                                                       | Test |
 * |---|--------------------------------------------------------------------------------------|------|
 * | 0 | "an acknowledgement signed with the producer key id is rejected" (item 0)             | anchor.test.ts `an acknowledgement signed with the PRODUCER key is refused …` |
 * | 1 | "replay events -> expected state; compare to live tables" on a clean database         | `proof 1: a clean database reconciles …` |
 * | 2 | "report … unattributed changes" — a direct superuser insert with the trigger on       | `proof 2: a superuser insert … is reported as unattributed` |
 * | 3 | "any difference means a change with no event" — insert with the trigger disabled      | `proof 3: a row inserted with the trigger disabled …` |
 * | 4 | same, for an UPDATE (the case the review called out for `person`)                     | `proof 4: a row updated with the trigger disabled …` |
 * | 5 | same, for a DELETE                                                                   | `proof 5: a row deleted with the trigger disabled …` |
 * | 6 | the check must not fire on legitimate application writes                              | `proof 6: a legitimate ios_app write …` |
 * | 7 | rows that predate the trigger are accounted for by the baseline                       | `proof 7: the baseline accounts for rows that predate the trigger` |
 * | 8 | "a per-tenant sha256 digest … in each anchored manifest" + verifier replay check       | `proof 8: the manifest carries … and a manifest with a wrong digest is refused` |
 * | 9 | "schema fingerprint (policies, function bodies, trigger defs, role grants)"           | `proof 9: disabling the trigger changes the schema fingerprint …` |
 *
 * Six private databases: the attacks mutate state that must not leak between proofs.
 */
const ROOT = resolve(import.meta.dirname, '../..');
const CLEAN_DB = 'ios_authz_clean';
const UNATTR_DB = 'ios_authz_unattributed';
const INS_DB = 'ios_authz_missing_insert';
const UPD_DB = 'ios_authz_missing_update';
const DEL_DB = 'ios_authz_missing_delete';
const BASE_DB = 'ios_authz_baseline';
const FP_DB = 'ios_authz_fingerprint';
const ALL_DBS = [CLEAN_DB, UNATTR_DB, INS_DB, UPD_DB, DEL_DB, BASE_DB, FP_DB];

const tmp = mkdtempSync(join(tmpdir(), 'ios-authz-test-'));
const keysDir = join(tmp, 'keys');
const keyFile = join(keysDir, 'producer.pem');
const KEY_ID = 'authz-test-key';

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

async function query<T extends pg.QueryResultRow>(url: string, sql: string, params: unknown[] = []): Promise<T[]> {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const { rows } = await c.query<T>(sql, params);
    return rows;
  } finally {
    await c.end();
  }
}

async function buildDatabase(db: string): Promise<void> {
  await admin(`drop database if exists ${db} with (force)`);
  await admin(`create database ${db}`);
  await migrate(dbUrl(db), resolve(ROOT, 'db/migrations'));
  // A small ledger: the proofs are about rows and events, not volume.
  await seedDrillData(dbUrl(db), { persons: 8, auditEvents: 2, label: db });
}

const tenants = async (db: string): Promise<string[]> =>
  (await query<{ id: string }>(dbUrl(db), 'select id::text from tenant order by id')).map((r) => r.id);

/** Run a statement with the authz triggers switched off — what an attacker with psql, or a careless DBA, does. */
async function withoutTriggers(db: string, tables: string[], fn: (c: pg.Client) => Promise<void>): Promise<void> {
  const c = new pg.Client({ connectionString: dbUrl(db) });
  await c.connect();
  try {
    for (const t of tables) await c.query(`alter table ${t} disable trigger authz_row_change`);
    await fn(c);
  } finally {
    for (const t of tables) await c.query(`alter table ${t} enable trigger authz_row_change`).catch(() => undefined);
    await c.end();
  }
}

const reconcile = (db: string, tenantId?: string) =>
  reconcileAuthzState({ databaseUrl: dbUrl(db), ...(tenantId ? { tenantId } : {}) });

const storeFor = (name: string): string => {
  const dir = join(tmp, name);
  mkdirSync(dir, { recursive: true });
  return dir;
};

beforeAll(async () => {
  mkdirSync(keysDir, { recursive: true });
  const pair = generateAnchorKeyPair();
  writeFileSync(keyFile, pair.privateKeyPem);
  writeFileSync(join(keysDir, `${KEY_ID}.pub.pem`), pair.publicKeyPem);
  for (const db of ALL_DBS) await buildDatabase(db);
}, 300_000);

afterAll(async () => {
  for (const db of ALL_DBS) await admin(`drop database if exists ${db} with (force)`).catch(() => undefined);
});

describe('authz state: the ten derived proofs', () => {
  it('proof 1: a clean database reconciles, and the two digests agree', async () => {
    const [tenant] = await tenants(CLEAN_DB);
    const result = await reconcile(CLEAN_DB);
    expect(result.failures).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.digestVersion).toBe(AUTHZ_DIGEST_VERSION);
    expect(result.schemaFingerprint).toMatch(/^[0-9a-f]{64}$/);

    const t = result.tenants.find((x) => x.tenantId === tenant)!;
    expect(t.status).toBe('ok');
    expect(t.rows).toBeGreaterThan(0);
    // The live tables and the state the ledger implies are the same claim measured twice.
    expect(t.digest).toBe(t.replayDigest);
    expect(t.digest).toMatch(/^[0-9a-f]{64}$/);
    expect(t.headSeq).toBeGreaterThan(0);
  }, 120_000);

  it('proof 2: a superuser insert with the trigger ON is recorded but reported as unattributed', async () => {
    const [tenant] = await tenants(UNATTR_DB);
    // No request context at all: the trigger still writes the event, with actor null and source "unattributed".
    await query(dbUrl(UNATTR_DB), `
      insert into role_grant (tenant_id, account_id, role, scope_path)
      select $1, id, 'it_admin', 'grp'::ltree from account where tenant_id = $1 order by id limit 1`, [tenant]);

    const result = await reconcile(UNATTR_DB, tenant);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain(`unattributed_change:${tenant}`);
    const t = result.tenants[0]!;
    expect(t.unattributed.length).toBeGreaterThan(0);
    expect(t.unattributed[0]!.action).toBe('authz.row.insert');
    expect(t.unattributed[0]!.tbl).toBe('role_grant');
    // The tables and the ledger still agree — this is a different failure from a missing event, and is reported
    // as one. A single conflated "reconciliation failed" would hide which of the two happened.
    expect(t.digest).toBe(t.replayDigest);
    expect(t.diffCounts).toEqual({});
  }, 120_000);

  it('proof 3: a row inserted with the trigger disabled is a missing_event', async () => {
    const [tenant] = await tenants(INS_DB);
    await withoutTriggers(INS_DB, ['role_grant'], async (c) => {
      await c.query(`
        insert into role_grant (tenant_id, account_id, role, scope_path)
        select $1, id, 'group_admin', 'grp'::ltree from account where tenant_id = $1 order by id limit 1`, [tenant]);
    });

    const result = await reconcile(INS_DB, tenant);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain(`missing_event:${tenant}:1`);
    expect(result.tenants[0]!.diffs[0]?.kind).toBe('missing_event');
    expect(result.tenants[0]!.diffs[0]?.tbl).toBe('role_grant');
    // The digest disagreement is the machine-readable form of the same finding.
    expect(result.tenants[0]!.digest).not.toBe(result.tenants[0]!.replayDigest);
  }, 120_000);

  it('proof 4: a row updated with the trigger disabled is a content_mismatch', async () => {
    const [tenant] = await tenants(UPD_DB);
    await withoutTriggers(UPD_DB, ['person'], async (c) => {
      await c.query(`update person set family_name = 'forged' where tenant_id = $1 and id = (select id from person where tenant_id = $1 order by id limit 1)`, [tenant]);
    });

    const result = await reconcile(UPD_DB, tenant);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain(`content_mismatch:${tenant}:1`);
    const d = result.tenants[0]!.diffs[0]!;
    expect(d.kind).toBe('content_mismatch');
    expect(d.tbl).toBe('person');
  }, 120_000);

  it('proof 5: a row deleted with the trigger disabled is a missing_row', async () => {
    const [tenant] = await tenants(DEL_DB);
    await withoutTriggers(DEL_DB, ['role_grant'], async (c) => {
      await c.query(`delete from role_grant where tenant_id = $1 and id = (select id from role_grant where tenant_id = $1 order by id limit 1)`, [tenant]);
    });

    const result = await reconcile(DEL_DB, tenant);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain(`missing_row:${tenant}:1`);
    expect(result.tenants[0]!.diffs[0]?.kind).toBe('missing_row');
    expect(result.tenants[0]!.diffs[0]?.tbl).toBe('role_grant');
  }, 120_000);

  it('proof 6: a legitimate ios_app write is attributed and reconciles clean', async () => {
    const [tenant] = await tenants(CLEAN_DB);
    const u = new URL(dbUrl(CLEAN_DB));
    u.username = 'ios_app';
    u.password = APP_PASSWORD;
    // The account id is read as the superuser: ios_app cannot read `account` before it has a context, which is the
    // point of RLS, and this test is about the write path rather than about bootstrapping a session.
    // The actor must hold a grant that reaches the scope being written, or RLS refuses the insert — which is the
    // policy doing its job, not the thing under test here.
    const actor = (await query<{ id: string }>(
      dbUrl(CLEAN_DB),
      `select g.account_id::text as id from role_grant g
        where g.tenant_id = $1 and g.role = 'group_admin' order by g.account_id limit 1`, [tenant]))[0]!.id;
    const c = new pg.Client({ connectionString: u.toString() });
    await c.connect();
    try {
      const rows = [{ id: actor }];
      await c.query('begin');
      await c.query("select set_config('app.tenant_id', $1, true), set_config('app.account_id', $2, true)", [tenant, rows[0]!.id]);
      await c.query(`insert into role_grant (tenant_id, account_id, role, scope_path)
                     values ($1, $2, 'teacher', 'grp.c1'::ltree)`, [tenant, rows[0]!.id]);
      await c.query('commit');
    } finally {
      await c.end();
    }

    const result = await reconcile(CLEAN_DB, tenant);
    expect(result.failures).toEqual([]);
    expect(result.ok).toBe(true);
    // The event exists, is attributed, and is not counted as unattributed.
    const events = await query<{ action: string; actor_id: string | null; source: string }>(
      dbUrl(CLEAN_DB),
      `select action, actor_id::text, detail->>'source' as source from audit_event
        where tenant_id = $1 and action = 'authz.row.insert' and object_type = 'role_grant' order by seq desc limit 1`,
      [tenant]);
    expect(events[0]?.actor_id).not.toBeNull();
    expect(events[0]?.source).toBe('api');
  }, 120_000);

  it('proof 7: the baseline accounts for rows that predate the trigger', async () => {
    const [tenant] = await tenants(BASE_DB);
    // A database that had rows before migration 0010 existed: the rows are there, no event mentions them.
    await withoutTriggers(BASE_DB, ['person', 'account'], async (c) => {
      await c.query(`insert into person (tenant_id, org_path, given_name) values ($1, 'grp.c1'::ltree, 'Legacy')`, [tenant]);
      await c.query(`insert into account (tenant_id, issuer, subject, kind)
                     select $1, issuer, 'legacy-sub', 'staff' from tenant_idp where tenant_id = $1 limit 1`, [tenant]);
    });
    const before = await reconcile(BASE_DB, tenant);
    expect(before.ok).toBe(false);
    expect(before.failures.join(' ')).toContain('missing_event');

    // One call, the same function the migration uses, and replay can now account for every row.
    const written = await query<{ n: string }>(dbUrl(BASE_DB), 'select app.authz_baseline($1)::text as n', [tenant]);
    expect(Number(written[0]!.n)).toBeGreaterThanOrEqual(2);

    const after = await reconcile(BASE_DB, tenant);
    expect(after.failures).toEqual([]);
    expect(after.ok).toBe(true);
    // The baseline is labelled, so it is never mistaken for an unattributed change.
    const baseline = await query<{ source: string }>(
      dbUrl(BASE_DB), `select detail->>'source' as source from audit_event
                        where tenant_id = $1 and action = 'authz.row.baseline' limit 1`, [tenant]);
    expect(baseline[0]?.source).toBe('baseline');
  }, 120_000);

  it('proof 8: the manifest carries the digest, and a manifest with a wrong digest is refused', async () => {
    const [tenant] = await tenants(CLEAN_DB);
    const store = storeFor('authz-anchor');
    const produced = await produceAnchor({
      databaseUrl: dbUrl(CLEAN_DB), store: new LocalDirectoryPublisher(store),
      privateKeyPem: readFileSync(keyFile, 'utf8'), keyId: KEY_ID,
    });
    expect(produced.ok).toBe(true);
    const head = produced.manifest!.tenants.find((t) => t.tenantId === tenant)!;
    expect(produced.manifest!.version).toBe(2);
    expect(head.authzDigest).toMatch(/^[0-9a-f]{64}$/);
    expect(head.authzRows).toBeGreaterThan(0);
    expect(produced.manifest!.schemaFingerprint).toMatch(/^[0-9a-f]{64}$/);
    // The filed digest is the digest of the state at the filed seq — measured independently here.
    const live = await query<{ digest: string; head_seq: string }>(
      dbUrl(CLEAN_DB), 'select digest, head_seq::text from app.authz_state_digest($1)', [tenant]);
    expect(head.authzDigest).toBe(live[0]!.digest);
    expect(head.seq).toBe(Number(live[0]!.head_seq));

    const verified = await verifyAnchors({
      databaseUrl: dbUrl(CLEAN_DB), store: new LocalDirectoryPublisher(store), publicKeysDir: keysDir,
    });
    expect(verified.failures).toEqual([]);
    expect(verified.ok).toBe(true);

    // A manifest with a valid signature and a false state claim: the digest is the only thing wrong with it.
    const forged = signManifest(
      {
        version: 2,
        generatedAt: new Date().toISOString(),
        keyId: KEY_ID,
        prevManifestSha256: null,
        tenants: produced.manifest!.tenants.map((t) => ({ ...t, authzDigest: 'f'.repeat(64) })),
        schemaFingerprint: produced.manifest!.schemaFingerprint,
      },
      readFileSync(keyFile, 'utf8'),
    );
    const forgedStore = storeFor('authz-forged');
    const bytes = Buffer.from(`${JSON.stringify(forged, null, 2)}\n`);
    await new LocalDirectoryPublisher(forgedStore).put(`anchors/${new Date().toISOString().replace(/[:.]/g, '-')}-${sha256Hex(bytes).slice(0, 16)}.json`, bytes);

    const refused = await verifyAnchors({
      databaseUrl: dbUrl(CLEAN_DB), store: new LocalDirectoryPublisher(forgedStore), publicKeysDir: keysDir,
    });
    expect(refused.ok).toBe(false);
    expect(refused.failures.join(' ')).toContain(`authz_state_mismatch:${tenant}`);
  }, 180_000);

  it('proof 9: disabling the trigger changes the schema fingerprint, and the verifier says so', async () => {
    const [tenant] = await tenants(FP_DB);
    const store = storeFor('authz-fingerprint');
    const produced = await produceAnchor({
      databaseUrl: dbUrl(FP_DB), store: new LocalDirectoryPublisher(store),
      privateKeyPem: readFileSync(keyFile, 'utf8'), keyId: KEY_ID,
    });
    expect(produced.ok).toBe(true);
    const anchoredFp = produced.manifest!.schemaFingerprint!;

    const before = await verifyAnchors({ databaseUrl: dbUrl(FP_DB), store: new LocalDirectoryPublisher(store), publicKeysDir: keysDir });
    expect(before.failures).toEqual([]);

    // The move this fingerprint exists for: turn the evidence off, then edit a row. The tables would then agree
    // with a ledger that never saw the change — a table digest alone would pass.
    const c = new pg.Client({ connectionString: dbUrl(FP_DB) });
    await c.connect();
    let after: { fp: string };
    let result: Awaited<ReturnType<typeof verifyAnchors>>;
    try {
      await c.query('alter table role_grant disable trigger authz_row_change');
      const { rows } = await c.query<{ fp: string }>('select app.schema_fingerprint() as fp');
      after = rows[0]!;
      await c.query(`update role_grant set role = 'group_admin' where tenant_id = $1 and id = (select id from role_grant where tenant_id = $1 order by id limit 1)`, [tenant]);
      // Verified WHILE the trigger is off: re-enabling it first would restore the fingerprint and prove nothing.
      result = await verifyAnchors({ databaseUrl: dbUrl(FP_DB), store: new LocalDirectoryPublisher(store), publicKeysDir: keysDir });
    } finally {
      await c.query('alter table role_grant enable trigger authz_row_change').catch(() => undefined);
      await c.end();
    }
    expect(after.fp).not.toBe(anchoredFp);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain('schema_fingerprint_mismatch');

    // Re-enabling the trigger restores the fingerprint: the check tracks the schema, not the incident.
    const restored = await query<{ fp: string }>(dbUrl(FP_DB), 'select app.schema_fingerprint() as fp');
    expect(restored[0]!.fp).toBe(anchoredFp);
  }, 180_000);
});
