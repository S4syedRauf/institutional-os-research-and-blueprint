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
 * T-1.5 / A4 authorization-state integrity (ADR-0013, ADR-0015).
 *
 * MAP OF THE OWNER'S TEN PROOFS (MASTER-BRIEF §6, verbatim in tasks/REVIEW-NOTES.md) TO TESTS.
 *
 * | # | The owner's proof (section 6)                                              | Test that proves it | Where |
 * |---|---------------------------------------------------------------------------|---------------------|-------|
 * | 1 | A clean ledger reconciles.                                                 | `proof 1: a clean database reconciles, and the two digests agree` | this file |
 * | 2 | Superuser inserts a role_grant with triggers disabled → fails.             | `proof 3: a row inserted with the trigger disabled is a missing_event` | this file |
 * | 3 | Same with triggers enabled but no actor → recorded, flagged unattributed.  | `proof 2: a superuser insert with the trigger ON is recorded but reported as unattributed` | this file |
 * | 4 | Superuser registers a rogue tenant_idp row → fails.                        | `owner proof 4: a rogue tenant_idp row registered behind the trigger's back fails reconciliation` | this file |
 * | 5 | Superuser reparents an org_unit → fails.                                   | `owner proof 5: reparenting an org_unit behind the trigger's back fails reconciliation` | this file |
 * | 6 | Alter the chain to hide a change AND re-hash → verify_audit_chain passes, the digest at the anchored seq fails. | `proof 2: a fully re-hashed rewrite passes verify_audit_chain() and still fails the anchor check` (the anchored ROW hash fails; see the note below) + `proof 8: the manifest carries the digest, and a manifest with a wrong digest is refused` (the anchored DIGEST fails) | anchor.test.ts + this file |
 * | 7 | Fingerprint changes when a SECURITY DEFINER function body or a policy is altered. | `owner proof 7: altering a SECURITY DEFINER function body ...`, `owner proof 7b: altering a row-level-security policy ...`, plus `proof 9: disabling the trigger changes the schema fingerprint ...` | this file |
 * | 8 | Documented limit: change + matching forged event inside the open anchor window is not detected. | `proof 7: tampering after the last anchor is not detected (the documented window)` | anchor.test.ts |
 * | 9 | The restore drill runs reconciliation after restore.                       | `happy path: dump, restore into an empty database, every check holds` (asserts `authz.ok`) and `a role_grant with no event behind it fails the drill even though the dump and the restore agree` | restore-drill.test.ts |
 * | 10 | The verifier rejects a rollback acknowledgement signed with the producer key id. | `an acknowledgement signed with the PRODUCER key is refused although its signature verifies` | anchor.test.ts |
 *
 * TWO HONEST DIFFERENCES, stated rather than papered over:
 *   - Proof 6 as written asks for "the digest at the anchored seq fails". The anchor test that re-hashes the whole
 *     chain asserts `anchored_row_mismatch` (the anchored ROW's hash), because that rewrite targets an arbitrary
 *     event. The DIGEST half of proof 6 is proven separately: a manifest whose `authzDigest` is false is refused with
 *     `authz_state_mismatch` (proof 8 here), which is the same comparison the verifier runs at the anchored seq.
 *     Both halves exist; they are two tests, not one, and neither is relabelled.
 *   - Proof 2 and the file's own `proof 3` are numbered differently on purpose: the derived tests were written
 *     before the owner's list arrived and are kept under their original names so past audit evidence stays valid.
 *
 * The nine "derived" tests below predate the owner's list and check the same properties from the brief's clauses;
 * the four `owner proof …` tests were added in A4 for the clauses that had no test of their own.
 */
const ROOT = resolve(import.meta.dirname, '../..');
const CLEAN_DB = 'ios_authz_clean';
const UNATTR_DB = 'ios_authz_unattributed';
const INS_DB = 'ios_authz_missing_insert';
const UPD_DB = 'ios_authz_missing_update';
const DEL_DB = 'ios_authz_missing_delete';
const BASE_DB = 'ios_authz_baseline';
const FP_DB = 'ios_authz_fingerprint';
/** A4: the owner's proofs that had no test of their own. */
const IDP_DB = 'ios_authz_rogue_idp';
const ORG_DB = 'ios_authz_reparent';
const FN_DB = 'ios_authz_fn_body';
const POL_DB = 'ios_authz_policy';
const ALL_DBS = [CLEAN_DB, UNATTR_DB, INS_DB, UPD_DB, DEL_DB, BASE_DB, FP_DB, IDP_DB, ORG_DB, FN_DB, POL_DB];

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

describe('authz state: the nine derived proofs', () => {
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

/**
 * A4: the owner's ten proofs, the three that had no test of their own.
 *
 * Each is the same shape as the derived proofs — mutate the tables behind the trigger's back, then ask the
 * reconciler — but on the table the owner named, because "reconciliation catches a direct write" is a claim about
 * all six scoped tables, not about role_grant.
 */
describe('authz state: the owner\'s proofs 4, 5 and 7', () => {
  it("owner proof 4: a rogue tenant_idp row registered behind the trigger's back fails reconciliation", async () => {
    const [tenant] = await tenants(IDP_DB);
    const clean = await reconcile(IDP_DB, tenant);
    expect(clean.ok).toBe(true); // the control: the database reconciles before the attack
    await withoutTriggers(IDP_DB, ['tenant_idp'], async (c) => {
      // tenant_idp has no surrogate key: its identity is the issuer, which is why the ledger keys on that.
      await c.query(
        "insert into tenant_idp (tenant_id, issuer, audience) values ($1, 'https://rogue.invalid/realms/x', 'institution-os')",
        [tenant]);
    });
    const result = await reconcile(IDP_DB, tenant);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain(`missing_event:${tenant}`);
    const d = result.tenants[0]!.diffs[0]!;
    expect(d.kind).toBe('missing_event');
    expect(d.tbl).toBe('tenant_idp');
    // A rogue issuer is an authentication bypass, so it must be a finding, not a warning.
    expect(result.tenants[0]!.digest).not.toBe(result.tenants[0]!.replayDigest);
  }, 120_000);

  it("owner proof 5: reparenting an org_unit behind the trigger's back fails reconciliation", async () => {
    const [tenant] = await tenants(ORG_DB);
    expect((await reconcile(ORG_DB, tenant)).ok).toBe(true);
    await withoutTriggers(ORG_DB, ['org_unit'], async (c) => {
      // Move a campus under a different parent: the row keeps its id, so only a content comparison sees it.
      const { rows } = await c.query<{ child: string; other: string; n: string }>(
        `select (select id from org_unit where tenant_id = $1 order by id limit 1) as child,
                (select id from org_unit where tenant_id = $1 order by id desc limit 1) as other,
                (select count(*)::text from org_unit where tenant_id = $1) as n`,
        [tenant]);
      // The proof must be able to fail: if the seed has fewer than two org units there is nothing to reparent.
      expect(Number(rows[0]!.n)).toBeGreaterThanOrEqual(2);
      const upd = await c.query('update org_unit set parent_id = $2 where id = $1', [rows[0]!.child, rows[0]!.other]);
      expect(upd.rowCount, 'the reparent must have changed a row').toBe(1);
    });
    const result = await reconcile(ORG_DB, tenant);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain(`content_mismatch:${tenant}`);
    expect(result.tenants[0]!.diffs[0]?.tbl).toBe('org_unit');
  }, 120_000);

  it("owner proof 7: altering a SECURITY DEFINER function body changes the fingerprint and the verifier says so", async () => {
    const store = storeFor('owner-proof-7-fn');
    const produced = await produceAnchor({
      databaseUrl: dbUrl(FN_DB), store: new LocalDirectoryPublisher(store),
      privateKeyPem: readFileSync(keyFile, 'utf8'), keyId: KEY_ID,
    });
    expect(produced.ok).toBe(true);
    const before = await query<{ fp: string }>(dbUrl(FN_DB), 'select app.schema_fingerprint() as fp');
    const c = new pg.Client({ connectionString: dbUrl(FN_DB) });
    await c.connect();
    let after: string;
    let result: Awaited<ReturnType<typeof verifyAnchors>>;
    try {
      // A SECURITY DEFINER function is the place a quiet privilege lives: its body is what runs with ios_definer's
      // rights. `authz_state_diff` is used by the drill, not by the verifier, so changing it proves the fingerprint
      // without also breaking the run it is measured in.
      await c.query(`create or replace function app.authz_state_diff(p_tenant uuid)
        returns table (kind text, tbl text, row_id text, expected jsonb, actual jsonb)
        language sql stable security definer set search_path = public, app as
        $$ select 'tampered'::text, ''::text, ''::text, null::jsonb, null::jsonb where false $$`);
      after = (await c.query<{ fp: string }>('select app.schema_fingerprint() as fp')).rows[0]!.fp;
      result = await verifyAnchors({
        databaseUrl: dbUrl(FN_DB), store: new LocalDirectoryPublisher(store), publicKeysDir: keysDir,
      });
    } finally {
      await c.end();
    }
    expect(after).not.toBe(before[0]!.fp);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain('schema_fingerprint_mismatch');
  }, 180_000);

  it("owner proof 7b: altering a row-level-security policy changes the fingerprint and the verifier says so", async () => {
    const store = storeFor('owner-proof-7-policy');
    const produced = await produceAnchor({
      databaseUrl: dbUrl(POL_DB), store: new LocalDirectoryPublisher(store),
      privateKeyPem: readFileSync(keyFile, 'utf8'), keyId: KEY_ID,
    });
    expect(produced.ok).toBe(true);
    const before = await query<{ fp: string }>(dbUrl(POL_DB), 'select app.schema_fingerprint() as fp');
    const c = new pg.Client({ connectionString: dbUrl(POL_DB) });
    await c.connect();
    let after: string;
    let result: Awaited<ReturnType<typeof verifyAnchors>>;
    try {
      // The policy that keeps one tenant out of another's rows: widening it is the quietest possible escalation.
      const { rows } = await c.query<{ schemaname: string; tablename: string; policyname: string; qual: string }>(
        "select schemaname, tablename, policyname, coalesce(qual, '') as qual from pg_policies where schemaname = 'public' order by tablename limit 1");
      const pol = rows[0]!;
      await c.query(`alter policy "${pol.policyname}" on ${pol.schemaname}.${pol.tablename} using (true)`);
      after = (await c.query<{ fp: string }>('select app.schema_fingerprint() as fp')).rows[0]!.fp;
      result = await verifyAnchors({
        databaseUrl: dbUrl(POL_DB), store: new LocalDirectoryPublisher(store), publicKeysDir: keysDir,
      });
    } finally {
      await c.end();
    }
    expect(after).not.toBe(before[0]!.fp);
    expect(result.ok).toBe(false);
    expect(result.failures.join(' ')).toContain('schema_fingerprint_mismatch');
  }, 180_000);
});
