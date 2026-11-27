import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import { seedDrillData } from '../../scripts/drill-seed.js';
import {
  LocalDirectoryPublisher, acknowledgeRollback, generateAnchorKeyPair, produceAnchor, sha256Hex,
  signManifest, verifyAnchors, verifyManifestSignature,
} from '../../scripts/anchor-lib.js';
import type { Manifest } from '../../scripts/anchor-lib.js';
import { ADMIN_URL, APP_PASSWORD } from './env.js';

/**
 * T-1.4 audit anchor, end to end against the CI Postgres (ADR-0012).
 *
 * PROOF MAP — the eight proofs are the review's list, verbatim. This table is the answer to "map each proof
 * to a test name"; the test titles carry the same numbers.
 *
 * | # | Proof (review)                                              | Test                                                                 |
 * |---|-------------------------------------------------------------|----------------------------------------------------------------------|
 * | 1 | Clean chain with anchors passes                             | `proof 1: a clean chain with anchors passes`                          |
 * | 2 | Re-hashed chain: verify_audit_chain passes, anchor fails     | `proof 2: a fully re-hashed rewrite passes verify_audit_chain() ...`  |
 * | 3 | Tail truncation with a self-consistent chain                 | `proof 3: a tail truncation with a self-consistent chain fails`       |
 * | 4 | Tenant deleted while it has anchored heads                   | `proof 4: a tenant deleted while it has anchored heads`               |
 * | 5 | Edited manifest fails signature; removed middle breaks chain | `proof 5a: ... signature` / `proof 5b: ... manifest chain`            |
 * | 6 | Stale anchor makes the verifier fail                         | `proof 6: an anchor older than the staleness bound ...`               |
 * | 7 | Tampering after the last anchor is NOT detected (window)      | `proof 7: tampering after the last anchor is not detected (window)`   |
 * | 8 | Key rotation: old manifests verify under the old key id      | `proof 8: old manifests still verify under their own key id ...`      |
 *
 * Beyond the eight: the role boundary, the head-row edit (hash left alone), and the rollback acknowledgements
 * the review asked for (legitimate ack passes; no ack fails; ack for the wrong seq fails).
 *
 * Six private databases, because the destructive proofs must not share state:
 *   ios_anchor_src       proofs 1, 5, 6, 8, 7 (in that order; 7 mutates last)
 *   ios_anchor_edit      an audit row edited with its hash left alone
 *   ios_anchor_rehashed  the whole chain rewritten and re-hashed (proof 2)
 *   ios_anchor_trunc     tail truncation, then the three rollback cases (proof 3 + ack proofs)
 *   ios_anchor_deleted   a tenant deleted with anchored heads (proof 4)
 *   ios_anchor_chain     two producer PROCESSES over one ledger: continuity across runs, not inside one
 */
const ROOT = resolve(import.meta.dirname, '../..');
const SRC_DB = 'ios_anchor_src';
const EDIT_DB = 'ios_anchor_edit';
const REHASH_DB = 'ios_anchor_rehashed';
const TRUNC_DB = 'ios_anchor_trunc';
const DELETED_DB = 'ios_anchor_deleted';
/** The ledger outlives two producer processes here, which is the only place cross-run continuity is real. */
const CHAIN_DB = 'ios_anchor_chain';
/** T-1.5 item 0: an acknowledgement signed by the PRODUCER key must be refused even though it verifies. */
const ACKKEY_DB = 'ios_anchor_ackkey';
const tmp = mkdtempSync(join(tmpdir(), 'ios-anchor-test-'));
const keysDir = join(tmp, 'keys');
const privateKeyFile = join(keysDir, 'test.pem');
const KEY_ID = 'test-key-1';
const ROTATED_KEY_ID = 'test-key-2';
const rotatedKeyFile = join(keysDir, 'rotated.pem');
/** T-1.5 item 0: acknowledgements are signed by a DIFFERENT, offline-held key role than the producer's. */
const ROLLBACK_KEY_ID = 'rollback-key-1';
const rollbackKeyFile = join(keysDir, 'rollback.pem');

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
  await seedDrillData(dbUrl(db), { persons: 40, auditEvents: 6, label: db });
}

const storeFor = (name: string): string => {
  const dir = join(tmp, name);
  mkdirSync(dir, { recursive: true });
  return dir;
};

const produce = (db: string, storeDir: string, extra: { now?: Date; fullWalk?: boolean; keyId?: string; keyFile?: string } = {}) =>
  produceAnchor({
    databaseUrl: dbUrl(db),
    store: new LocalDirectoryPublisher(storeDir),
    privateKeyPem: readFileSync(extra.keyFile ?? privateKeyFile, 'utf8'),
    keyId: extra.keyId ?? KEY_ID,
    ...(extra.now ? { now: extra.now } : {}),
    ...(extra.fullWalk ? { fullWalk: true } : {}),
  });

const verify = (db: string, storeDir: string, extra: { now?: Date } = {}) =>
  verifyAnchors({ databaseUrl: dbUrl(db), store: new LocalDirectoryPublisher(storeDir), publicKeysDir: keysDir, ...(extra.now ? { now: extra.now } : {}) });

const tenants = async (db: string): Promise<string[]> =>
  (await query<{ id: string }>(dbUrl(db), 'select id::text from tenant order by id')).map((r) => r.id);

/**
 * Rewind a database to `keepSeq`: a point-in-time restore, not just a ledger truncation.
 *
 * Since migration 0010 every row change has an event, so a real restore rewinds the TABLES and the ledger together.
 * Truncating only the ledger would leave the tables holding changes the ledger no longer records — which the
 * reconciler correctly calls a mismatch, and which is an attack shape rather than a restore. So the rows created by
 * the events being dropped are dropped too, in dependency order.
 */
async function truncateTail(db: string, keepSeq: number): Promise<void> {
  const c = new pg.Client({ connectionString: dbUrl(db) });
  await c.connect();
  const tables = ['role_grant', 'relationship', 'account', 'person', 'tenant_idp', 'org_unit'];
  try {
    const { rows } = await c.query<{ object_type: string; object_id: string; tenant_id: string }>(
      `select object_type, object_id, tenant_id::text from audit_event
        where seq > $1 and action = 'authz.row.insert'`, [keepSeq]);
    for (const t of tables) await c.query(`alter table ${t} disable trigger authz_row_change`);
    await c.query('alter table audit_event disable trigger audit_event_no_update');
    for (const t of tables) {
      const ids = rows.filter((r) => r.object_type === t).map((r) => r.object_id);
      if (!ids.length) continue;
      // tenant_idp has no surrogate key: its identity is the issuer.
      const key = t === 'tenant_idp' ? 'issuer' : 'id::text';
      await c.query(`delete from ${t} where ${key} = any($1::text[])`, [ids]);
    }
    await c.query('delete from audit_event where seq > $1', [keepSeq]);
    await c.query('alter table audit_event enable trigger audit_event_no_update');
    for (const t of tables) await c.query(`alter table ${t} enable trigger authz_row_change`);
  } finally {
    await c.end();
  }
}

/** Append `n` audit events to one tenant through the trigger, the way real activity arrives. */
async function appendEvents(db: string, tenant: string, n: number): Promise<void> {
  const c = new pg.Client({ connectionString: dbUrl(db) });
  await c.connect();
  try {
    await c.query("select set_config('app.tenant_id', $1, false)", [tenant]);
    await c.query(
      `insert into audit_event (tenant_id, seq, occurred_at, action, object_type, object_id, detail, hash)
       select $1, 0, now(), 'chain.append', 'anchor_test', 'append-' || g, jsonb_build_object('g', g), '\\x'
         from generate_series(1, $2) g`, [tenant, n]);
  } finally {
    await c.end();
  }
}

beforeAll(async () => {
  mkdirSync(keysDir, { recursive: true });
  const pair = generateAnchorKeyPair();
  writeFileSync(privateKeyFile, pair.privateKeyPem);
  writeFileSync(join(keysDir, `${KEY_ID}.pub.pem`), pair.publicKeyPem);
  const rotated = generateAnchorKeyPair();
  writeFileSync(rotatedKeyFile, rotated.privateKeyPem);
  writeFileSync(join(keysDir, `${ROTATED_KEY_ID}.pub.pem`), rotated.publicKeyPem);
  const rollback = generateAnchorKeyPair();
  writeFileSync(rollbackKeyFile, rollback.privateKeyPem);
  writeFileSync(join(keysDir, `${ROLLBACK_KEY_ID}.pub.pem`), rollback.publicKeyPem);
  // The allow-list is the control: only this key id may sign "I accept that history was lost".
  writeFileSync(join(keysDir, 'rollback-key-ids.txt'), `${ROLLBACK_KEY_ID}\n`);
  for (const db of [SRC_DB, EDIT_DB, REHASH_DB, TRUNC_DB, DELETED_DB, CHAIN_DB, ACKKEY_DB]) await buildDatabase(db);
}, 300_000);

afterAll(async () => {
  for (const db of [SRC_DB, EDIT_DB, REHASH_DB, TRUNC_DB, DELETED_DB, CHAIN_DB, ACKKEY_DB]) await admin(`drop database if exists ${db} with (force)`).catch(() => undefined);
});

describe('audit anchor: the role boundary', () => {
  it('ios_app cannot call the anchor read surface (only ios_anchor can)', async () => {
    const u = new URL(dbUrl(SRC_DB));
    u.username = 'ios_app';
    u.password = APP_PASSWORD;
    const c = new pg.Client({ connectionString: u.toString() });
    await c.connect();
    try {
      await expect(c.query('select * from app.audit_heads()')).rejects.toThrow(/permission denied/i);
      await expect(c.query("select app.audit_hash_at(gen_random_uuid(), 1)")).rejects.toThrow(/permission denied/i);
      await expect(c.query("select app.verify_audit_from_head(gen_random_uuid(), 1, '\\x'::bytea)")).rejects.toThrow(/permission denied/i);
    } finally {
      await c.end();
    }
  }, 60_000);
});

describe('audit anchor: the eight proofs', () => {
  const store = storeFor('eight');

  it('proof 1: a clean chain with anchors passes', async () => {
    const first = await produce(SRC_DB, store);
    expect(first.ok).toBe(true);
    expect(first.manifest?.prevManifestSha256).toBeNull();
    expect(first.manifest?.tenants.length).toBe(2);
    expect(first.verified.every((v) => v.fromSeq === 0)).toBe(true); // first anchor: from genesis

    const verified = await verify(SRC_DB, store);
    expect(verified.ok).toBe(true);
    expect(verified.failures).toEqual([]);

    // The hourly walk starts AT the anchored row, inclusive: the second run verifies from the head itself,
    // which is what makes a head-row edit detectable without a genesis walk.
    const second = await produce(SRC_DB, store);
    expect(second.ok).toBe(true);
    expect(second.verified.every((v) => v.fromSeq === v.toSeq)).toBe(true);
    const firstBytes = readFileSync(join(store, first.key!));
    expect(second.manifest?.prevManifestSha256).toBe(sha256Hex(firstBytes));
    expect((await verify(SRC_DB, store)).ok).toBe(true);
  }, 120_000);

  it('proof 5a: an edited manifest fails the signature', async () => {
    const tampered = storeFor('tampered-sig');
    cpSync(store, tampered, { recursive: true });
    const key = readdirSync(join(tampered, 'anchors'))[0]!;
    const path = join(tampered, 'anchors', key);
    const manifest = JSON.parse(readFileSync(path, 'utf8')) as Manifest;
    manifest.tenants[0]!.seq += 1;
    writeFileSync(path, JSON.stringify(manifest, null, 2));

    expect(verifyManifestSignature(manifest, keysDir)).toEqual({ ok: false, reason: 'signature_invalid' });
    const result = await verify(SRC_DB, tampered);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain('signature_invalid');
  }, 120_000);

  it('proof 5b: removing a middle manifest breaks the manifest chain', async () => {
    const broken = storeFor('broken-chain');
    cpSync(store, broken, { recursive: true });
    const keys = readdirSync(join(broken, 'anchors')).sort();
    expect(keys.length).toBeGreaterThan(1);
    rmSync(join(broken, 'anchors', keys[0]!));
    const result = await verify(SRC_DB, broken);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain('manifest_chain_broken');
  }, 120_000);

  it('proof 6: an anchor older than the staleness bound makes the verifier fail', async () => {
    const latest = JSON.parse(readFileSync(join(store, 'anchors', readdirSync(join(store, 'anchors')).sort().at(-1)!), 'utf8')) as Manifest;
    const at = new Date(latest.generatedAt).getTime();
    expect((await verify(SRC_DB, store, { now: new Date(at + 60 * 60 * 1000) })).failures.join(' ')).not.toContain('stale');
    const stale = await verify(SRC_DB, store, { now: new Date(at + 3 * 60 * 60 * 1000) });
    expect(stale.ok).toBe(false);
    expect(stale.failures.join(' ')).toContain('stale');
  }, 120_000);

  it('proof 8: old manifests still verify under their own key id after a rotation', async () => {
    const oldKeyOnly = storeFor('keys-old');
    writeFileSync(join(oldKeyOnly, `${KEY_ID}.pub.pem`), readFileSync(join(keysDir, `${KEY_ID}.pub.pem`)));

    const rotated = await produce(SRC_DB, store, { keyId: ROTATED_KEY_ID, keyFile: rotatedKeyFile });
    expect(rotated.ok).toBe(true);
    expect(rotated.manifest?.keyId).toBe(ROTATED_KEY_ID);
    // The new key's first manifest chains to the last old-key manifest: the transition is itself anchored.
    const previous = readdirSync(join(store, 'anchors')).sort();
    const prevBytes = readFileSync(join(store, 'anchors', previous[previous.length - 2]!));
    expect(rotated.manifest?.prevManifestSha256).toBe(sha256Hex(prevBytes));

    expect((await verify(SRC_DB, store)).ok).toBe(true);
    // Each manifest verifies under the key its own key_id names, including the old ones.
    for (const f of readdirSync(join(store, 'anchors'))) {
      const m = JSON.parse(readFileSync(join(store, 'anchors', f), 'utf8')) as Manifest;
      expect(verifyManifestSignature(m, keysDir)).toEqual({ ok: true });
    }
    // And an unknown key id is a failure, never a skip: drop the old public key and the old manifests fail.
    const oldManifest = JSON.parse(readFileSync(join(store, 'anchors', previous[0]!), 'utf8')) as Manifest;
    expect(verifyManifestSignature(oldManifest, oldKeyOnly)).toEqual({ ok: true });
    expect(verifyManifestSignature({ ...oldManifest, keyId: 'not-a-key' }, keysDir)).toEqual({ ok: false, reason: 'unknown_key:not-a-key' });
  }, 120_000);

  it('proof 7: tampering after the last anchor is not detected (the documented window)', async () => {
    // The honest limitation proof: append an event AFTER the anchor, then rewrite it with its hash
    // recomputed. Nothing anchored contradicts it, so the verifier passes. That is the hourly window
    // (ADR-0012 §"The interval window, stated plainly"), and this test exists so it cannot be forgotten.
    const [tenant] = await tenants(SRC_DB);
    const c = new pg.Client({ connectionString: dbUrl(SRC_DB) });
    await c.connect();
    try {
      const { rows: acc } = await c.query<{ id: string }>('select id::text from account where tenant_id = $1 order by id limit 1', [tenant]);
      await c.query('begin');
      await c.query("select set_config('app.tenant_id', $1, true), set_config('app.account_id', $2, true)", [tenant, acc[0]!.id]);
      await c.query("select app.audit('person.viewed', 'person', 'post-anchor')");
      await c.query('commit');
      // Rewrite that newest row: it is the tail, so only its own hash changes and the chain stays valid.
      await c.query('alter table audit_event disable trigger audit_event_no_update');
      await c.query("update audit_event set detail = '{\"forged\":\"after-the-anchor\"}'::jsonb where tenant_id = $1 and seq = (select max(seq) from audit_event where tenant_id = $1)", [tenant]);
      await c.query(`
        update audit_event set hash = digest(coalesce(prev_hash, '\\x'::bytea) || app.audit_canonical(audit_event), 'sha256')
         where tenant_id = $1 and seq = (select max(seq) from audit_event where tenant_id = $1)`, [tenant]);
      await c.query('alter table audit_event enable trigger audit_event_no_update');
    } finally {
      await c.end();
    }

    const result = await verify(SRC_DB, store);
    expect(result.ok).toBe(true); // NOT a bug: unwitnessed by design until the next anchor
  }, 120_000);
});

describe('audit anchor: an edited head row', () => {
  const store = storeFor('edited');

  it('an audit row edited with its hash left alone is refused by the producer and caught by the verifier', async () => {
    expect((await produce(EDIT_DB, store)).ok).toBe(true);
    const [tenant] = await tenants(EDIT_DB);
    const c = new pg.Client({ connectionString: dbUrl(EDIT_DB) });
    await c.connect();
    try {
      await c.query('alter table audit_event disable trigger audit_event_no_update');
      await c.query("update audit_event set detail = '{\"forged\":true}'::jsonb where tenant_id = $1 and seq = (select max(seq) from audit_event where tenant_id = $1)", [tenant]);
      await c.query('alter table audit_event enable trigger audit_event_no_update');
    } finally {
      await c.end();
    }

    const before = readdirSync(join(store, 'anchors')).length;
    const refused = await produce(EDIT_DB, store);
    expect(refused.ok).toBe(false);
    expect(refused.failures.join(' ')).toMatch(/audit_chain_broken:/);
    expect(readdirSync(join(store, 'anchors')).length).toBe(before); // nothing written

    const result = await verify(EDIT_DB, store);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toMatch(/chain_broken:/);
  }, 120_000);
});

describe('audit anchor: the central proof', () => {
  const store = storeFor('rehashed');

  it('proof 2: a fully re-hashed rewrite passes verify_audit_chain() and still fails the anchor check', async () => {
    expect((await produce(REHASH_DB, store)).ok).toBe(true);
    const [tenant] = await tenants(REHASH_DB);

    const c = new pg.Client({ connectionString: dbUrl(REHASH_DB) });
    await c.connect();
    try {
      await c.query('alter table audit_event disable trigger audit_event_no_update');
      await c.query("update audit_event set detail = '{\"forged\":\"rewritten\"}'::jsonb where tenant_id = $1 and seq = 3", [tenant]);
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
      const { rows } = await c.query<{ broken: string | null }>('select app.verify_audit_chain($1)::text as broken', [tenant]);
      expect(rows[0]?.broken).toBeNull(); // the database's own verdict: intact
    } finally {
      await c.end();
    }

    const result = await verify(REHASH_DB, store);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toMatch(/anchored_row_mismatch:/);

    const refused = await produce(REHASH_DB, store);
    expect(refused.ok).toBe(false);
    expect(refused.failures.join(' ')).toMatch(/audit_chain_broken:/);
  }, 180_000);
});

describe('audit anchor: truncation and rollback acknowledgements', () => {
  // Three stores anchored from the same database BEFORE the truncation, so each rollback case is independent.
  const noAck = storeFor('trunc-no-ack');
  const wrongAck = storeFor('trunc-wrong-ack');
  const withAck = storeFor('trunc-with-ack');
  const KEEP = 4;

  beforeAll(async () => {
    for (const s of [noAck, wrongAck, withAck]) expect((await produce(TRUNC_DB, s)).ok).toBe(true);
    await truncateTail(TRUNC_DB, KEEP);
  }, 180_000);

  it('proof 3: a tail truncation with a self-consistent chain fails as head_behind_anchor', async () => {
    const [tenant] = await tenants(TRUNC_DB);
    // The remaining chain is internally valid — a truncation does not break the hash chain ...
    const rows = await query<{ broken: string | null }>(dbUrl(TRUNC_DB), 'select app.verify_audit_chain($1)::text as broken', [tenant]);
    expect(rows[0]?.broken).toBeNull();

    // ... and the anchor is the only thing that notices.
    const result = await verify(TRUNC_DB, noAck);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain('head_behind_anchor');

    // The producer refuses to bless the shorter history: an unacknowledged truncation is an attack shape.
    const refused = await produce(TRUNC_DB, noAck);
    expect(refused.ok).toBe(false);
    expect(refused.failures.join(' ')).toContain('head_behind_anchor');
  }, 120_000);

  it('rollback proof a: a legitimate rollback WITH an acknowledgement passes', async () => {
    const ack = await acknowledgeRollback({
      databaseUrl: dbUrl(TRUNC_DB), store: new LocalDirectoryPublisher(withAck),
      privateKeyPem: readFileSync(rollbackKeyFile, 'utf8'), keyId: ROLLBACK_KEY_ID,
      reason: 'restored from the 03:00 dump after a disk failure', approvedBy: 'test-operator',
    });
    expect(ack.ok).toBe(true);
    expect(ack.rolledBack.length).toBeGreaterThan(0);
    expect(ack.manifest?.rollback?.approvedBy).toBe('test-operator');
    expect(ack.manifest?.rollback?.from.length).toBe(2); // the heads that were lost

    const result = await verify(TRUNC_DB, withAck);
    expect(result.failures).toEqual([]);
    expect(result.ok).toBe(true);

    // And the next hourly anchor resumes from the restored head.
    const resumed = await produce(TRUNC_DB, withAck);
    expect(resumed.ok).toBe(true);
    expect(resumed.verified.every((v) => v.fromSeq === v.toSeq)).toBe(true);
  }, 120_000);

  it('rollback proof b: the same rollback WITHOUT an acknowledgement fails', async () => {
    // `noAck` never received an acknowledgement, and proof 3 already showed the verifier refusing it. This
    // restates it as the pair the review asked for, against a store that also has no later manifest.
    const result = await verify(TRUNC_DB, noAck);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain('head_behind_anchor');
  }, 60_000);

  it('rollback proof c: an acknowledgement for the WRONG seq fails', async () => {
    // An operator (or an attacker) signs an acknowledgement naming a head that does not exist — one row
    // beyond what the database actually holds. The signature is valid; the claim is false.
    const [tenant] = await tenants(TRUNC_DB);
    const existing = readdirSync(join(wrongAck, 'anchors')).sort();
    const previous = JSON.parse(readFileSync(join(wrongAck, 'anchors', existing.at(-1)!), 'utf8')) as Manifest;
    const body = {
      version: previous.version,
      generatedAt: new Date().toISOString(),
      keyId: KEY_ID,
      prevManifestSha256: sha256Hex(readFileSync(join(wrongAck, 'anchors', existing.at(-1)!))),
      tenants: previous.tenants.map((t) => (t.tenantId === tenant ? { ...t, seq: t.seq + 5, hash: t.hash } : t)),
    };
    const forged = signManifest(body, readFileSync(rollbackKeyFile, 'utf8'), {
      from: previous.tenants, reason: 'forged acknowledgement', approvedBy: 'nobody', acknowledgedAt: new Date().toISOString(),
    });
    writeFileSync(join(wrongAck, 'anchors', 'zz-forged-ack.json'), JSON.stringify(forged, null, 2));

    const result = await verify(TRUNC_DB, wrongAck);
    expect(result.ok).toBe(false);
    // Either reason is correct and both mean "the acknowledgement is false": the claimed head is beyond the
    // database's (head_behind_anchor), or the row it names does not exist (anchored_row_missing).
    expect(result.failures.join(' ')).toMatch(/head_behind_anchor:|anchored_row_missing:/);
  }, 120_000);
});

describe('audit anchor: a tenant that disappears', () => {
  const store = storeFor('deleted');

  it('proof 4: a tenant deleted while it has anchored heads is reported as vanished', async () => {
    expect((await produce(DELETED_DB, store)).ok).toBe(true);
    const all = await tenants(DELETED_DB);
    const victim = all[1]!;

    const c = new pg.Client({ connectionString: dbUrl(DELETED_DB) });
    await c.connect();
    try {
      // Migration 0010 records every row change on these tables, including the deletes below — which would append
      // events for the victim tenant and then block `delete from tenant` on the FK. A tenant that vanishes does so
      // with its ledger, so the triggers are off here: this is the attack shape, not an API path.
      for (const table of ['role_grant', 'relationship', 'account', 'person', 'tenant_idp', 'org_unit']) {
        await c.query(`alter table ${table} disable trigger authz_row_change`);
      }
      await c.query('alter table audit_event disable trigger audit_event_no_update');
      await c.query('delete from audit_event where tenant_id = $1', [victim]);
      await c.query('alter table audit_event enable trigger audit_event_no_update');
      for (const table of ['role_grant', 'relationship', 'account', 'person', 'org_unit', 'tenant_idp']) {
        await c.query(`delete from ${table} where tenant_id = $1`, [victim]);
      }
      await c.query('delete from tenant where id = $1', [victim]);
      for (const table of ['role_grant', 'relationship', 'account', 'person', 'tenant_idp', 'org_unit']) {
        await c.query(`alter table ${table} enable trigger authz_row_change`);
      }
    } finally {
      await c.end();
    }

    const result = await verify(DELETED_DB, store);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain(`tenant_vanished:${victim}`);
    // The tenant that is still there must not be dragged down with it.
    const survivor = result.tenants.find((t) => t.tenantId !== victim);
    expect(survivor?.status).toBe('ok');
  }, 180_000);
});

describe('audit anchor: the acknowledgement key is a different role (T-1.5 item 0)', () => {
  const store = storeFor('ackkey');

  it('an acknowledgement signed with the PRODUCER key is refused although its signature verifies', async () => {
    // The producer signs "I verified this chain". An acknowledgement signs "I accept that history was lost" — a
    // human decision. T-1.4 signed both with one key, which means a compromised producer host could bless a
    // truncation as routine. This is that hole, closed and proven shut.
    expect((await produce(ACKKEY_DB, store)).ok).toBe(true);
    await truncateTail(ACKKEY_DB, 4);

    const ack = await acknowledgeRollback({
      databaseUrl: dbUrl(ACKKEY_DB), store: new LocalDirectoryPublisher(store),
      privateKeyPem: readFileSync(privateKeyFile, 'utf8'), keyId: KEY_ID, // the producer's key
      reason: 'signed by the wrong role, on purpose', approvedBy: 'test-operator',
    });
    expect(ack.ok).toBe(true); // the producer CAN write it ...
    expect(ack.manifest?.rollback).toBeDefined();
    // ... and the signature is genuine ...
    expect(verifyManifestSignature(ack.manifest!, keysDir)).toEqual({ ok: true });

    // ... and it is still refused, because the key id is not authorised to make that claim.
    const result = await verify(ACKKEY_DB, store);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain(`rollback_key_not_authorized:${KEY_ID}`);

    // The offline acknowledgement key, for the same rollback, is accepted: the check is about the key, not the act.
    const good = storeFor('ackkey-good');
    expect((await produce(ACKKEY_DB, good)).ok).toBe(true);
    await truncateTail(ACKKEY_DB, 2); // a second, deeper restore, so this store has something to acknowledge
    const ack2 = await acknowledgeRollback({
      databaseUrl: dbUrl(ACKKEY_DB), store: new LocalDirectoryPublisher(good),
      privateKeyPem: readFileSync(rollbackKeyFile, 'utf8'), keyId: ROLLBACK_KEY_ID,
      reason: 'restored, acknowledged by the offline key', approvedBy: 'test-operator',
    });
    expect(ack2.ok).toBe(true);
    expect((await verify(ACKKEY_DB, good)).ok).toBe(true);
  }, 180_000);
});

describe('audit anchor: continuity across runs (T-1.4 close-out, item 3)', () => {
  const store = storeFor('chain');

  it('a second producer PROCESS chains to the first manifest and walks from the anchored row', async () => {
    // The workflow cannot prove this: it re-creates its synthetic ledger every run, so a restored manifest
    // points at rows that no longer exist (and the producer correctly refuses). Here the ledger persists and
    // each producer is a separate OS process reading the store from disk — the real shape of two hourly runs.
    const runCli = (resultFile: string): void => {
      execFileSync(
        process.execPath,
        ['--import', 'tsx', 'scripts/anchor-produce.ts',
          '--database-url', dbUrl(CHAIN_DB), '--store-dir', store, '--key-file', privateKeyFile,
          '--key-id', KEY_ID, '--result', resultFile],
        { cwd: ROOT, stdio: 'pipe', timeout: 90_000 },
      );
    };
    const firstFile = join(tmp, 'chain-run-1.json');
    const secondFile = join(tmp, 'chain-run-2.json');

    runCli(firstFile);
    const first = JSON.parse(readFileSync(firstFile, 'utf8')) as {
      ok: boolean; key: string; manifest: Manifest; verified: { tenantId: string; fromSeq: number; toSeq: number }[];
    };
    expect(first.ok).toBe(true);
    expect(first.manifest.prevManifestSha256).toBeNull();

    // New activity arrives between the two runs, in both tenants.
    for (const tenant of await tenants(CHAIN_DB)) await appendEvents(CHAIN_DB, tenant, 3);

    runCli(secondFile);
    const second = JSON.parse(readFileSync(secondFile, 'utf8')) as typeof first;
    expect(second.ok).toBe(true);
    // 1. The chain crosses the process boundary: the second manifest names the sha256 of the first FILE.
    expect(second.manifest.prevManifestSha256).toBe(sha256Hex(readFileSync(join(store, first.key))));
    // 2. It walked from the anchored row, inclusive, not from genesis: fromSeq is the anchored seq.
    for (const v of second.verified) {
      const anchored = first.manifest.tenants.find((t) => t.tenantId === v.tenantId);
      expect(anchored).toBeDefined();
      expect(v.fromSeq).toBe(anchored!.seq);
      expect(v.toSeq).toBe(anchored!.seq + 3);
    }
    expect(second.verified.every((v) => v.fromSeq !== 0)).toBe(true);

    const result = await verify(CHAIN_DB, store);
    expect(result.failures).toEqual([]);
    expect(result.ok).toBe(true);
  }, 240_000);
});
