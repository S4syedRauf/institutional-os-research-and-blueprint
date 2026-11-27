import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import { seedDrillData } from '../../scripts/drill-seed.js';
import {
  LocalDirectoryPublisher, generateAnchorKeyPair, produceAnchor, sha256Hex, verifyAnchors, verifyManifestSignature,
} from '../../scripts/anchor-lib.js';
import { ADMIN_URL, APP_PASSWORD } from './env.js';

/**
 * T-1.4 audit anchor, end to end against the CI Postgres (ADR-0012).
 *
 * The brief asks for "the 8 proofs listed in section 5 of the review". That review text is not available in
 * this session, so the eight proofs below are the ones the brief itself implies plus the central one it names
 * explicitly; each is labelled with what it proves. If the review's list differs, this file is where to add.
 *
 * Three private databases, because the destructive proofs must not share state:
 *   ios_anchor_src       happy path, incremental anchor, signature, manifest chain, staleness, tenant_missing
 *   ios_anchor_edit      one audit row edited (hash left alone): producer refuses, verifier catches
 *   ios_anchor_rehashed  the whole chain rewritten and re-hashed: verify_audit_chain passes, anchor fails
 */
const ROOT = resolve(import.meta.dirname, '../..');
const SRC_DB = 'ios_anchor_src';
const EDIT_DB = 'ios_anchor_edit';
const REHASH_DB = 'ios_anchor_rehashed';
const tmp = mkdtempSync(join(tmpdir(), 'ios-anchor-test-'));
const keysDir = join(tmp, 'keys');
const privateKeyFile = join(keysDir, 'test.pem');
const KEY_ID = 'test-key-1';

const dbUrl = (db: string): string => {
  const u = new URL(ADMIN_URL);
  u.pathname = `/${db}`;
  return u.toString();
};

async function admin(sql: string, params: unknown[] = []): Promise<void> {
  const c = new pg.Client({ connectionString: ADMIN_URL });
  await c.connect();
  try {
    await c.query(sql, params);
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
  await seedDrillData(dbUrl(db), { persons: 40, auditEvents: 6, label: db });
}

/** A store directory of its own per test group, so one test's manifests cannot mask another's. */
const storeFor = (name: string): string => {
  const dir = join(tmp, name);
  mkdirSync(dir, { recursive: true });
  return dir;
};

const produce = (db: string, storeDir: string, extra: { now?: Date } = {}) =>
  produceAnchor({ databaseUrl: dbUrl(db), store: new LocalDirectoryPublisher(storeDir), privateKeyPem: readFileSync(privateKeyFile, 'utf8'), keyId: KEY_ID, ...extra });

const verify = (db: string, storeDir: string, extra: { now?: Date; stalenessLimitMs?: number } = {}) =>
  verifyAnchors({ databaseUrl: dbUrl(db), store: new LocalDirectoryPublisher(storeDir), publicKeysDir: keysDir, ...extra });

const tenantA = async (db: string): Promise<string> =>
  (await query<{ id: string }>(dbUrl(db), 'select id::text from tenant order by id limit 1'))[0]!.id;

beforeAll(async () => {
  mkdirSync(keysDir, { recursive: true });
  const pair = generateAnchorKeyPair();
  writeFileSync(privateKeyFile, pair.privateKeyPem);
  writeFileSync(join(keysDir, `${KEY_ID}.pub.pem`), pair.publicKeyPem);
  await buildDatabase(SRC_DB);
  await buildDatabase(EDIT_DB);
  await buildDatabase(REHASH_DB);
}, 180_000);

afterAll(async () => {
  for (const db of [SRC_DB, EDIT_DB, REHASH_DB]) await admin(`drop database if exists ${db} with (force)`).catch(() => undefined);
});

describe('audit anchor: the role boundary', () => {
  it('proof 1: ios_app cannot call app.audit_heads() (only ios_anchor can)', async () => {
    const u = new URL(dbUrl(SRC_DB));
    u.username = 'ios_app';
    u.password = APP_PASSWORD;
    const c = new pg.Client({ connectionString: u.toString() });
    await c.connect();
    try {
      await expect(c.query('select * from app.audit_heads()')).rejects.toThrow(/permission denied/i);
      await expect(c.query("select app.audit_hash_at(gen_random_uuid(), 1)")).rejects.toThrow(/permission denied/i);
      await expect(c.query("select app.verify_audit_chain_from(gen_random_uuid(), 0, '\\x'::bytea)")).rejects.toThrow(/permission denied/i);
    } finally {
      await c.end();
    }
  }, 60_000);
});

describe('audit anchor: the happy path and the manifest chain', () => {
  const store = storeFor('happy');

  it('proof 2: a manifest is produced and verified, then the next one chains to it', async () => {
    const first = await produce(SRC_DB, store);
    expect(first.ok).toBe(true);
    expect(first.manifest?.prevManifestSha256).toBeNull();
    expect(first.manifest?.tenants.length).toBe(2);
    expect(first.manifest?.keyId).toBe(KEY_ID);
    // Each tenant was verified from genesis on the first run (fromSeq 0).
    expect(first.verified.every((v) => v.fromSeq === 0)).toBe(true);

    const verified = await verify(SRC_DB, store);
    expect(verified.ok).toBe(true);
    expect(verified.failures).toEqual([]);
    expect(verified.tenants.every((t) => t.status === 'ok')).toBe(true);

    const second = await produce(SRC_DB, store);
    expect(second.ok).toBe(true);
    // The chain between manifests is the sha256 of the previous FILE, not of its signature.
    const firstBytes = readFileSync(join(store, first.key!));
    expect(second.manifest?.prevManifestSha256).toBe(sha256Hex(firstBytes));
    // Incremental: the second run verified from the anchored head, not from genesis.
    expect(second.verified.every((v) => v.fromSeq === first.verified.find((f) => f.tenantId === v.tenantId)?.toSeq)).toBe(true);

    const again = await verify(SRC_DB, store);
    expect(again.ok).toBe(true);
    expect(again.manifests).toBe(2);
  }, 120_000);

  it('proof 3: a manifest whose body was edited fails its signature', async () => {
    const tampered = storeFor('tampered-sig');
    cpSync(store, tampered, { recursive: true });
    const key = readdirSync(join(tampered, 'anchors'))[0]!;
    const path = join(tampered, 'anchors', key);
    const manifest = JSON.parse(readFileSync(path, 'utf8')) as { tenants: { seq: number }[]; signature: string };
    manifest.tenants[0]!.seq += 1; // a head that was never anchored
    writeFileSync(path, JSON.stringify(manifest, null, 2));

    expect(verifyManifestSignature(manifest as never, keysDir)).toEqual({ ok: false, reason: 'signature_invalid' });
    const result = await verify(SRC_DB, tampered);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain('signature_invalid');
  }, 120_000);

  it('proof 4: deleting a manifest breaks the chain between manifests', async () => {
    const broken = storeFor('broken-chain');
    cpSync(store, broken, { recursive: true });
    const keys = readdirSync(join(broken, 'anchors')).sort();
    expect(keys.length).toBeGreaterThan(1);
    rmSync(join(broken, 'anchors', keys[0]!)); // remove the oldest; the next one points at it

    const result = await verify(SRC_DB, broken);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain('manifest_chain_broken');
  }, 120_000);

  it('proof 5: an anchor older than the staleness bound is a finding, not a pass', async () => {
    const latest = JSON.parse(readFileSync(join(store, 'anchors', readdirSync(join(store, 'anchors')).sort().at(-1)!), 'utf8')) as { generatedAt: string };
    const threeHoursLater = new Date(new Date(latest.generatedAt).getTime() + 3 * 60 * 60 * 1000);

    const fresh = await verify(SRC_DB, store, { now: new Date(new Date(latest.generatedAt).getTime() + 60 * 60 * 1000) });
    expect(fresh.failures.join(' ')).not.toContain('stale');

    const stale = await verify(SRC_DB, store, { now: threeHoursLater });
    expect(stale.ok).toBe(false);
    expect(stale.failures.join(' ')).toContain('stale');
  }, 120_000);

  it('proof 6: a tenant that appears after the last anchor is reported, not ignored', async () => {
    // Last, because it changes the set of tenants in this database.
    const c = new pg.Client({ connectionString: dbUrl(SRC_DB) });
    await c.connect();
    let newTenant: string;
    try {
      const { rows } = await c.query<{ id: string }>(
        "insert into tenant (name, slug) values ('Late Tenant', 'late-tenant') returning id::text");
      newTenant = rows[0]!.id;
      // One event in it, so it has a head: an unwitnessed tenant with history.
      const { rows: acc } = await c.query<{ id: string }>(
        "insert into account (tenant_id, issuer, subject, kind) values ($1, 'https://idp.test', 'late-1', 'staff') returning id::text", [newTenant]);
      await c.query('begin');
      await c.query("select set_config('app.tenant_id', $1, true), set_config('app.account_id', $2, true)", [newTenant, acc[0]!.id]);
      await c.query("select app.audit('tenant.created', 'tenant', $1)", [newTenant]);
      await c.query('commit');
    } finally {
      await c.end();
    }

    const result = await verify(SRC_DB, store);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain(`tenant_missing:${newTenant}`);
  }, 120_000);
});

describe('audit anchor: an edited row', () => {
  const store = storeFor('edited');

  it('proof 7: an audit row edited with its hash left alone is refused by the producer and caught by the verifier', async () => {
    const before = await produce(EDIT_DB, store);
    expect(before.ok).toBe(true);

    const tenant = await tenantA(EDIT_DB);
    const c = new pg.Client({ connectionString: dbUrl(EDIT_DB) });
    await c.connect();
    try {
      // The HEAD row: the anchor holds its hash, and the hash is not recomputed. Nothing but a full chain
      // walk can notice that the row's content no longer hashes to the value that was anchored.
      const { rows } = await c.query<{ seq: string }>('select max(seq)::text as seq from audit_event where tenant_id = $1', [tenant]);
      const headSeq = Number(rows[0]!.seq);
      await c.query('alter table audit_event disable trigger audit_event_no_update');
      await c.query("update audit_event set detail = '{\"forged\":true}'::jsonb where tenant_id = $1 and seq = $2", [tenant, headSeq]);
      await c.query('alter table audit_event enable trigger audit_event_no_update');
    } finally {
      await c.end();
    }

    const manifestsBefore = readdirSync(join(store, 'anchors')).length;
    const refused = await produce(EDIT_DB, store);
    expect(refused.ok).toBe(false);
    expect(refused.failures.join(' ')).toMatch(/audit_chain_broken:/);
    // Nothing was written: a producer that signs a broken chain is worse than no producer.
    expect(readdirSync(join(store, 'anchors')).length).toBe(manifestsBefore);

    const result = await verify(EDIT_DB, store);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toMatch(/chain_broken:/);
  }, 120_000);
});

describe('audit anchor: the central proof', () => {
  const store = storeFor('rehashed');

  it('proof 8: a fully re-hashed rewrite passes verify_audit_chain() and still fails the anchor check', async () => {
    const first = await produce(REHASH_DB, store);
    expect(first.ok).toBe(true);
    const tenant = await tenantA(REHASH_DB);

    // What a database superuser with intent does: edit history, then recompute every later hash so the chain
    // is internally consistent again. The triggers are disabled for the rewrite and put back afterwards.
    const c = new pg.Client({ connectionString: dbUrl(REHASH_DB) });
    await c.connect();
    try {
      await c.query('alter table audit_event disable trigger audit_event_no_update');
      await c.query(`update audit_event set detail = '{"forged":"rewritten"}'::jsonb where tenant_id = $1 and seq = 3`, [tenant]);
      await c.query(`
        do $$
        declare e audit_event; prev bytea := null; h bytea;
        begin
          for e in select * from audit_event where tenant_id = '${tenant}' order by seq loop
            h := digest(coalesce(prev, '\\x'::bytea) || app.audit_canonical(e), 'sha256');
            update audit_event set prev_hash = prev, hash = h where id = e.id;
            prev := h;
          end loop;
        end $$;`);
      await c.query('alter table audit_event enable trigger audit_event_no_update');
    } finally {
      await c.end();
    }

    // The rewrite is complete: the database's own verification says the chain is intact.
    const { rows: own } = await (async () => {
      const client = new pg.Client({ connectionString: dbUrl(REHASH_DB) });
      await client.connect();
      try {
        return await client.query<{ broken: string | null }>('select app.verify_audit_chain($1)::text as broken', [tenant]);
      } finally {
        await client.end();
      }
    })();
    expect(own[0]?.broken).toBeNull();

    // ... and the anchor disagrees, because the head it recorded is not the head that now exists.
    const result = await verify(REHASH_DB, store);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toMatch(/anchored_row_mismatch:/);
    // The producer must refuse to bless the rewritten chain as well.
    const refused = await produce(REHASH_DB, store);
    expect(refused.ok).toBe(false);
    expect(refused.failures.join(' ')).toMatch(/anchored_row_mismatch:|audit_chain_broken:/);
  }, 180_000);
});
