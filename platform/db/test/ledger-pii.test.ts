import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import { reconcileAuthzState } from '../../scripts/authz-state-lib.js';
import { ADMIN_URL } from './env.js';
/**
 * A1 (MASTER-BRIEF): no personal value from `person` may appear in the ledger.
 *
 * The defect this file was written against, before migration 0011: `app.authz_row_change()` stored
 * `to_jsonb(NEW)` verbatim, so every person event carried `given_name`, `family_name` and `date_of_birth` in
 * plaintext — in an append-only, hash-chained table that can never honour an erasure request.
 *
 * The tests are written as SCANS over the whole ledger text, not over one known event: the guarantee is
 * "these values appear nowhere", and a scan is the only form of that sentence a test can check.
 */
const ROOT = resolve(import.meta.dirname, '../..');
const DB = 'ios_pii_ledger';
const tmp = mkdtempSync(join(tmpdir(), 'ios-pii-test-'));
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
async function query<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  const c = new pg.Client({ connectionString: dbUrl(DB) });
  await c.connect();
  try {
    const { rows } = await c.query<T>(sql, params);
    return rows;
  } finally { await c.end(); }
}
/** The whole ledger's detail column as one string: what a leaked dump of this table would hand an attacker. */
const ledgerText = async (): Promise<string> =>
  (await query<{ t: string }>("select coalesce(string_agg(action || ' ' || detail::text, E'\\n'), '') as t from audit_event"))[0]!.t;
let tenantId = '';
const GIVEN = 'Zebedee';
const FAMILY = 'Querulous';
const DOB = '2011-07-09';
const SUBJECT = 'sub-9f3a2b7c-unique';
beforeAll(async () => {
  await admin(`drop database if exists ${DB} with (force)`);
  await admin(`create database ${DB}`);
  await migrate(dbUrl(DB), resolve(ROOT, 'db/migrations'));
  const c = new pg.Client({ connectionString: dbUrl(DB) });
  await c.connect();
  try {
    await c.query("select set_config('app.write_source', 'pii-test', false)");
    const { rows } = await c.query<{ id: string }>(
      "insert into tenant (id, slug, name) values (gen_random_uuid(), 'pii-test', 'PII test tenant') returning id");
    tenantId = rows[0]!.id;
    await c.query("insert into tenant_idp (tenant_id, issuer, audience) values ($1, 'https://idp.pii.invalid/realms/t', 'institution-os')", [tenantId]);
    await c.query("insert into org_unit (tenant_id, kind, name, path) values ($1,'group','g','grp'::ltree), ($1,'campus','c','grp.c1'::ltree)", [tenantId]);
    // The person and the account that binds them: both are places personal values live.
    const p = await c.query<{ id: string }>(
      `insert into person (tenant_id, org_path, given_name, family_name, date_of_birth)
       values ($1, 'grp.c1'::ltree, $2, $3, $4) returning id`, [tenantId, GIVEN, FAMILY, DOB]);
    await c.query(
      `insert into account (tenant_id, issuer, subject, kind, person_id)
       values ($1, 'https://idp.pii.invalid/realms/t', $2, 'student', $3)`, [tenantId, SUBJECT, p.rows[0]!.id]);
  } finally { await c.end(); }
}, 180_000);
afterAll(async () => { await admin(`drop database if exists ${DB} with (force)`).catch(() => undefined); });
describe('A1: the ledger holds no personal values', () => {
  it('no given name, family name or date of birth appears in audit_event.detail', async () => {
    const text = await ledgerText();
    // The events exist (otherwise this test would pass on an empty ledger, which is the classic vacuous pass).
    expect(text).toContain('authz.row.insert');
    expect(text).toContain('person');
    expect(text).not.toContain(GIVEN);
    expect(text).not.toContain(FAMILY);
    expect(text).not.toContain(DOB);
    expect(text).not.toContain('2011');
  });
  it('an update that changes a name records the COLUMN NAME, never the new value', async () => {
    const c = new pg.Client({ connectionString: dbUrl(DB) });
    await c.connect();
    try {
      await c.query("select set_config('app.write_source', 'pii-test', false)");
      await c.query("update person set given_name = 'Zebedee2' where tenant_id = $1 and given_name = $2", [tenantId, GIVEN]);
    } finally { await c.end(); }
    const text = await ledgerText();
    expect(text).not.toContain('Zebedee2');
    expect(text).not.toContain('Zebedee');
    // The column NAME is allowed and useful: it says what changed without saying what it became.
    expect(text).toContain('given_name');
  });
  it('an account subject is stored only as a digest, not as the identifier', async () => {
    const text = await ledgerText();
    expect(text).not.toContain(SUBJECT);
  });
  it('the ledger still reconciles after the redaction (the check was not switched off)', async () => {
    const r = await reconcileAuthzState({ databaseUrl: dbUrl(DB) });
    expect(r.failures).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.tenants[0]!.rows).toBeGreaterThan(0);
  });
  it('erasure: PII and salt are nulled, the chain still verifies, reconciliation passes, and the old digest cannot be matched', async () => {
    // The digest as it stands before erasure: a value derived from the salt that lives in the row.
    const before = (await query<{ d: string; salt: string }>(
      "select app.person_pii_digest(pii_salt, given_name, family_name, date_of_birth) as d, encode(pii_salt,'hex') as salt from person where tenant_id = $1 limit 1",
      [tenantId]))[0]!;
    const c = new pg.Client({ connectionString: dbUrl(DB) });
    await c.connect();
    try {
      await c.query("select set_config('app.write_source', 'erasure', false)");
      // The full erasure protocol (ADR-0014 §5): the values, the salt, and the timestamp that records when.
      // A half-erasure is refused by the database — proven by the test after this one.
      await c.query(`update person set given_name = '', family_name = '', date_of_birth = null,
                            pii_salt = null, pii_erased_at = now()
                      where tenant_id = $1 and given_name = 'Zebedee2'`, [tenantId]);
    } finally { await c.end(); }
    // The chain is intact: erasure is a lawful write, not a rewrite.
    const broken = (await query<{ b: string | null }>('select app.verify_audit_chain($1)::text as b', [tenantId]))[0]!.b;
    expect(broken).toBeNull();
    // Reconciliation passes: the erasure event is the valid end state for that row.
    const r = await reconcileAuthzState({ databaseUrl: dbUrl(DB) });
    expect(r.failures).toEqual([]);
    // The value is gone from the table, and the digest that used to stand for it can no longer be produced:
    // the salt that made it is gone, so the old digest is unlinkable rather than merely unreadable.
    const after = (await query<{ d: string | null; salt: string | null; erased_at: string | null }>(
      `select case when pii_salt is null then null else app.person_pii_digest(pii_salt, given_name, family_name, date_of_birth) end as d,
              encode(pii_salt,'hex') as salt, pii_erased_at::text as erased_at
         from person where tenant_id = $1 limit 1`, [tenantId]))[0]!;
    expect(after.salt).toBeNull();
    expect(after.erased_at).not.toBeNull();
    expect(after.d).not.toBe(before.d);
    expect(before.salt.length).toBe(64); // a 32-byte per-row salt, not a constant
    // And the ledger itself no longer contains anything that could be matched to the old digest's inputs.
    const text = await ledgerText();
    expect(text).not.toContain('Zebedee');
    expect(text).not.toContain(DOB);
  });
  it('the erased row is not a hole: the ledger says it was erased, explicitly', async () => {
    const rows = await query<{ action: string; detail: string }>(
      "select action, detail::text from audit_event where object_type = 'person' order by seq");
    const erase = rows.find((r) => r.action === 'authz.row.erase');
    expect(erase, 'an explicit authz.row.erase event must exist').toBeDefined();
    expect(erase!.detail).toContain('"erased": true');
  });
  it('the digest is salted: the same values cannot be re-hashed from the ledger alone', async () => {
    // This is the test that fails if the digest is made unsalted. A bare sha256 of a date of birth is a 30k-value
    // search: an attacker with a dump of the ledger enumerates it. The per-row salt is what turns that search into
    // a dead end, so the property to assert is "recomputing from values alone does NOT reproduce the ledger".
    const c = new pg.Client({ connectionString: dbUrl(DB) });
    await c.connect();
    let pid = '';
    let salt = '';
    try {
      const p = await c.query<{ id: string }>(
        `insert into person (tenant_id, org_path, given_name, family_name, date_of_birth)
         values ($1, 'grp.c1'::ltree, 'Candidates', 'Everywhere', '2010-02-03') returning id`, [tenantId]);
      pid = p.rows[0]!.id;
      salt = (await c.query<{ s: string }>('select encode(pii_salt, \'hex\') as s from person where id = $1', [pid])).rows[0]!.s;
    } finally { await c.end(); }
    const inLedger = (await query<{ d: string }>(
      `select detail -> 'after' ->> 'pii' as d from audit_event
        where object_type = 'person' and object_id = $1 and action = 'authz.row.insert'`, [pid]))[0]!.d;
    const { createHash } = await import('node:crypto');
    const plain = 'Candidates|Everywhere|2010-02-03';
    const unsalted = 'sha256:' + createHash('sha256').update(plain, 'utf8').digest('hex');
    expect(inLedger).not.toBe(unsalted);
    // Not vacuous: the digest IS reproducible — but only with the salt that stays in the table, never in the ledger.
    const salted = 'sha256:' + createHash('sha256')
      .update(Buffer.concat([Buffer.from(salt, 'hex'), Buffer.from(plain, 'utf8')])).digest('hex');
    expect(inLedger).toBe(salted);
    const text = await ledgerText();
    expect(text).not.toContain('Candidates');
    expect(text).not.toContain('Everywhere');
    expect(text).not.toContain('2010-02-03');
  });
  it('a half-erasure is refused by the database, not left to the caller', async () => {
    // The failure mode that matters: values gone but the salt kept, or the salt dropped while the values stay.
    // Either leaves a row whose digests can still be matched, so the state must be unreachable, not merely
    // discouraged. person_erasure_shape is the only place that can promise it.
    const c = new pg.Client({ connectionString: dbUrl(DB) });
    await c.connect();
    let message = '';
    try {
      // A live row to attempt it on: the earlier test erased the only one.
      const p = await c.query<{ id: string }>(
        `insert into person (tenant_id, org_path, given_name, family_name)
         values ($1, 'grp.c1'::ltree, 'Half', 'Erased') returning id`, [tenantId]);
      await c.query('update person set pii_salt = null where id = $1', [p.rows[0]!.id]);
    } catch (e) { message = (e as Error).message; } finally { await c.end(); }
    expect(message).toContain('person_erasure_shape');
  });
});
