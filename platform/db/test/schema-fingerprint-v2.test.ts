import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import {
  LocalDirectoryPublisher, generateAnchorKeyPair, produceAnchor, readManifests, signManifest, verifyAnchors,
} from '../../scripts/anchor-lib.js';
import { ADMIN_URL } from './env.js';
/**
 * A3 (MASTER-BRIEF): the schema fingerprint must see the three ways to widen power that v1 could not.
 *
 * Each proof is written as "change one thing, the fingerprint must move" AND "the fingerprint is stable when
 * nothing changes" — a fingerprint that moves on every call would pass the first half of each proof and be useless.
 * The three changes are the ones the brief names:
 *   1. `grant ios_anchor to a new role`               (a membership whose other side is not named `ios_*`)
 *   2. `alter role … bypassrls / login / …`           (role attributes, printed explicitly in v2)
 *   3. `grant execute on <anchor function> to ios_app` (function ACLs: `proacl`, never read by v1)
 *
 * These tests FAIL against migration 0010 (v1) and pass against 0013 (v2) — the red run is in AUDIT-A3.md.
 */
const ROOT = resolve(import.meta.dirname, '../..');
const DB = 'ios_fp_v2';
const dbUrl = (db: string): string => {
  const u = new URL(ADMIN_URL);
  u.pathname = `/${db}`;
  return u.toString();
};
async function admin(sql: string): Promise<void> {
  const c = new pg.Client({ connectionString: ADMIN_URL });
  await c.connect();
  try { await c.query(sql); } finally { await c.end(); }
}
async function withClient<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = new pg.Client({ connectionString: dbUrl(DB) });
  await c.connect();
  try { return await fn(c); } finally { await c.end(); }
}
const fp = (): Promise<string> => withClient(async (c) =>
  (await c.query<{ f: string }>('select app.schema_fingerprint() as f')).rows[0]!.f);
beforeAll(async () => {
  await admin(`drop database if exists ${DB} with (force)`);
  await admin(`create database ${DB}`);
  await migrate(dbUrl(DB), resolve(ROOT, 'db/migrations'));
}, 180_000);
afterAll(async () => { await admin(`drop database if exists ${DB} with (force)`).catch(() => undefined); });
describe('A3: schema fingerprint v2', () => {
  it('is stable when nothing changes, and reports its version', async () => {
    const a = await fp();
    const b = await fp();
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    const v = await withClient(async (c) =>
      (await c.query<{ v: number }>('select app.schema_fingerprint_version() as v')).rows[0]!.v);
    expect(v).toBe(2);
    // v1 is still computable: a manifest without a version field is verified with it (see the verifier test).
    const v1 = await withClient(async (c) =>
      (await c.query<{ f: string }>('select app.schema_fingerprint_v1() as f')).rows[0]!.f);
    expect(v1).toMatch(/^[0-9a-f]{64}$/);
    expect(v1).not.toBe(a);
  });
  /**
   * The next three proofs mutate CLUSTER-GLOBAL state (roles, memberships) or database ACLs. They run inside a
   * transaction that is rolled back, for two reasons: a leaked membership would change the fingerprint of every
   * database on the cluster and make an unrelated test's dump/restore comparison fail (that is exactly how CI run
   * 46074064927 failed, before this was fixed), and a rollback is a stronger cleanup than a compensating REVOKE.
   * `GRANT role` and `ALTER ROLE` are transactional in PostgreSQL, and the fingerprint is read in the same
   * transaction, so it sees the uncommitted change.
   */
  it('moves when ios_anchor is granted to a role that is not named ios_*', async () => {
    const before = await fp();
    await withClient(async (c) => {
      await c.query('begin');
      try {
        await c.query('savepoint s');
        try {
          await c.query('create role fp_probe_role nologin');
        } catch {
          // The role may exist from an earlier interrupted run; a membership is what this proof needs.
          await c.query('rollback to savepoint s');
        }
        await c.query('grant ios_anchor to fp_probe_role');
        const after = (await c.query<{ f: string }>('select app.schema_fingerprint() as f')).rows[0]!.f;
        expect(after).not.toBe(before);
      } finally {
        await c.query('rollback');
      }
    });
    expect(await fp()).toBe(before);
  });
  it('moves when a role attribute changes (and back when it is restored)', async () => {
    const before = await fp();
    await withClient(async (c) => {
      await c.query('begin');
      try {
        await c.query('alter role ios_app bypassrls');
        const after = (await c.query<{ f: string }>('select app.schema_fingerprint() as f')).rows[0]!.f;
        expect(after).not.toBe(before);
      } finally {
        await c.query('rollback');
      }
    });
    expect(await fp()).toBe(before);
  });
  it('moves when EXECUTE on an anchor function is granted to ios_app', async () => {
    const before = await fp();
    await withClient(async (c) => {
      await c.query('begin');
      try {
        // The exact move that would give the application a second, unlogged read path over a whole tenant.
        await c.query('grant execute on function app.authz_state_digest(uuid) to ios_app');
        const after = (await c.query<{ f: string }>('select app.schema_fingerprint() as f')).rows[0]!.f;
        expect(after).not.toBe(before);
      } finally {
        await c.query('rollback');
      }
    });
    expect(await fp()).toBe(before);
  });
  it('a v1 manifest (no schemaFingerprintVersion) is verified as v1 and says so', async () => {
    // The compatibility half of A3. A manifest written before 0013 has no version field; comparing its fingerprint
    // against the v2 digest would produce a permanent false alarm, and comparing it against nothing would be a
    // silent pass. It is verified with the algorithm that produced it, and the result names that algorithm.
    const tmp = mkdtempSync(join(tmpdir(), 'ios-fp-v1-'));
    const store = join(tmp, 'store');
    const keys = join(tmp, 'keys');
    mkdirSync(keys, { recursive: true });
    const pair = generateAnchorKeyPair();
    // The verifier reads the producer public key and the rollback allow-list from a directory, as in production.
    writeFileSync(join(keys, 'fp-key.pub.pem'), pair.publicKeyPem);
    writeFileSync(join(keys, 'rollback-key-ids.txt'), 'fp-rollback\n');
    await withClient(async (c) => {
      await c.query("select set_config('app.write_source', 'fp-v1', false)");
      const t = await c.query<{ id: string }>(
        "insert into tenant (id, slug, name) values (gen_random_uuid(), 'fp-v1', 'fp v1') returning id");
      await c.query("insert into tenant_idp (tenant_id, issuer, audience) values ($1, 'https://idp.fp.invalid/r', 'ios')", [t.rows[0]!.id]);
    });
    const produced = await produceAnchor({
      databaseUrl: dbUrl(DB), store: new LocalDirectoryPublisher(store), privateKeyPem: pair.privateKeyPem, keyId: 'fp-key',
    });
    expect(produced.ok).toBe(true);
    const v2 = await verifyAnchors({ databaseUrl: dbUrl(DB), store: new LocalDirectoryPublisher(store), publicKeysDir: keys });
    expect(v2.ok).toBe(true);
    expect(v2.fingerprintVersion).toBe(2);

    // Rewrite the ONE manifest as a v1 manifest: v1 digest, no version field, re-signed with the same key.
    const [entry] = await readManifests(new LocalDirectoryPublisher(store));
    const v1Digest = await withClient(async (c) =>
      (await c.query<{ f: string }>('select app.schema_fingerprint_v1() as f')).rows[0]!.f);
    const body = { ...entry!.manifest, schemaFingerprint: v1Digest } as Record<string, unknown>;
    delete body.schemaFingerprintVersion;
    delete body.signature;
    const resigned = signManifest(body as never, pair.privateKeyPem);
    writeFileSync(join(store, entry!.key), JSON.stringify(resigned, null, 2) + '\n');

    const v1 = await verifyAnchors({ databaseUrl: dbUrl(DB), store: new LocalDirectoryPublisher(store), publicKeysDir: keys });
    expect(v1.failures).toEqual([]);
    expect(v1.ok).toBe(true);
    expect(v1.fingerprintVersion).toBe(1);
  });
});
