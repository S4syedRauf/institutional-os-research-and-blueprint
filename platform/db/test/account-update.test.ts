import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { withTenant } from '../../packages/db/src/tenant.js';
import { APP_URL, OWNER_URL } from './env.js';
import { seed, type Seed } from './seed.js';

/**
 * T-0.1 (audit finding F1): a campus admin could UPDATE their own account row,
 * set person_id to a person on another campus, and then read that person through
 * the person_read policy ("id = my account's person"). These tests are the
 * permanent negative tests for that class: accounts are not self-editable, and
 * no column other than `disabled` is writable by the application role at all.
 */
let s: Seed;
let campusAdminC2: string;
let campusAdminC1: string;
const app = new pg.Pool({ connectionString: APP_URL, max: 2 });
const names = (rows: { given_name: string }[]) => rows.map((r) => r.given_name).sort();

async function mkAdmin(owner: pg.Client, role: string, scope: string): Promise<string> {
  const id = randomUUID();
  await owner.query(`insert into account (id, tenant_id, issuer, subject, kind) values ($1,$2,$3,$4,'staff')`,
    [id, s.a.tenantId, s.issuerA, `sub-${id}`]);
  await owner.query(`insert into role_grant (tenant_id, account_id, role, scope_path) values ($1,$2,$3,$4)`,
    [s.a.tenantId, id, role, scope]);
  return id;
}
const as = (accountId: string) => <T>(fn: (tx: pg.PoolClient) => Promise<T>) =>
  withTenant(app, { tenantId: s.a.tenantId, accountId }, fn);

beforeAll(async () => {
  s = await seed();
  const owner = new pg.Client({ connectionString: OWNER_URL });
  await owner.connect();
  campusAdminC2 = await mkAdmin(owner, 'campus_admin', 'grp.inst.c2');
  campusAdminC1 = await mkAdmin(owner, 'campus_admin', 'grp.inst.c1');
  await owner.end();
});
afterAll(async () => { await app.end(); });

describe('account updates (T-0.1, audit finding F1)', () => {
  it('a campus admin cannot relink their own account to a person on another campus', async () => {
    const before = await as(campusAdminC2)(async (tx) => names((await tx.query('select given_name from person')).rows));
    expect(before).toEqual(['ChildC2']);
    await expect(as(campusAdminC2)((tx) =>
      tx.query('update account set person_id = $1 where id = app.account_id()', [s.a.guardianPerson]),
    )).rejects.toThrow(/permission denied/);
    const after = await as(campusAdminC2)(async (tx) => names((await tx.query('select given_name from person')).rows));
    expect(after).toEqual(['ChildC2']);
  });

  it.each(['person_id', 'kind', 'issuer', 'subject', 'tenant_id'])(
    'the application role has no UPDATE privilege on account.%s',
    async (column) => {
      const { rows } = await app.query(`select has_column_privilege('ios_app', 'account', $1, 'UPDATE') ok`, [column]);
      expect(rows[0].ok).toBe(false);
    });

  it('an admin cannot relink ANOTHER account either (no column but "disabled" is writable)', async () => {
    await expect(as(s.a.groupAdmin)((tx) =>
      tx.query('update account set person_id = $1 where id = $2', [s.a.childC1, s.a.guardian]),
    )).rejects.toThrow(/permission denied/);
  });

  it('nobody can disable their own account (no self lock-out, no self-modification)', async () => {
    const r = await as(campusAdminC2)((tx) =>
      tx.query('update account set disabled = true where id = app.account_id()'));
    expect(r.rowCount).toBe(0);
  });

  it('a campus admin cannot disable a group admin', async () => {
    const r = await as(campusAdminC2)((tx) =>
      tx.query('update account set disabled = true where id = $1', [s.a.groupAdmin]));
    expect(r.rowCount).toBe(0);
  });

  it('a campus admin cannot disable an admin of a sibling campus', async () => {
    const r = await as(campusAdminC2)((tx) =>
      tx.query('update account set disabled = true where id = $1', [campusAdminC1]));
    expect(r.rowCount).toBe(0);
  });

  it('a group admin can disable and re-enable a campus admin (the allowed path still works)', async () => {
    const off = await as(s.a.groupAdmin)((tx) =>
      tx.query('update account set disabled = true where id = $1', [campusAdminC1]));
    expect(off.rowCount).toBe(1);
    const on = await as(s.a.groupAdmin)((tx) =>
      tx.query('update account set disabled = false where id = $1', [campusAdminC1]));
    expect(on.rowCount).toBe(1);
  });

  it('a bursar, a guardian and a support account cannot update any account', async () => {
    for (const who of [s.a.bursarC1, s.a.guardian, s.a.support]) {
      const r = await as(who)((tx) => tx.query('update account set disabled = true where id <> app.account_id()'));
      expect(r.rowCount).toBe(0);
    }
  });

  it("tenant B's admin cannot disable tenant A's accounts", async () => {
    const r = await withTenant(app, { tenantId: s.b.tenantId, accountId: s.b.admin }, (tx) =>
      tx.query('update account set disabled = true where id = $1', [s.a.groupAdmin]));
    expect(r.rowCount).toBe(0);
  });
});
