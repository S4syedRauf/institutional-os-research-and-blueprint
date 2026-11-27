import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { withTenant } from '../../packages/db/src/tenant.js';
import { APP_URL, OWNER_URL } from './env.js';
import { seed, type Seed } from './seed.js';

let s: Seed;
const app = new pg.Pool({ connectionString: APP_URL, max: 2 });
const names = (rows: { given_name: string }[]) => rows.map((r) => r.given_name).sort();

beforeAll(async () => { s = await seed(); });
afterAll(async () => { await app.end(); });

describe('tenancy RLS (Gate 0 isolation, SQL level)', () => {
  it('every table holding tenant data has RLS enabled AND forced', async () => {
    const c = new pg.Client({ connectionString: OWNER_URL });
    await c.connect();
    const { rows } = await c.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(`
      select c.relname, c.relrowsecurity, c.relforcerowsecurity
      from pg_class c join pg_attribute a on a.attrelid = c.oid
      where a.attname = 'tenant_id' and c.relkind = 'r' and c.relnamespace = 'public'::regnamespace`);
    await c.end();
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) {
      expect({ table: r.relname, rls: r.relrowsecurity, forced: r.relforcerowsecurity })
        .toEqual({ table: r.relname, rls: true, forced: true });
    }
  });

  it('the app role cannot bypass RLS and owns no tables', async () => {
    const { rows } = await app.query(`select rolbypassrls, rolsuper from pg_roles where rolname = current_user`);
    expect(rows[0]).toEqual({ rolbypassrls: false, rolsuper: false });
    const owned = await app.query(`select count(*)::int n from pg_tables where tableowner = current_user`);
    expect(owned.rows[0].n).toBe(0);
  });

  it('with no context the app role sees nothing', async () => {
    const { rows } = await app.query('select * from person');
    expect(rows).toHaveLength(0);
  });

  it('tenant B admin reads zero rows of tenant A, even with identical org labels', async () => {
    const rows = await withTenant(app, { tenantId: s.b.tenantId, accountId: s.b.admin },
      async (tx) => (await tx.query('select given_name, tenant_id from person')).rows);
    expect(names(rows)).toEqual(['StudentB']);
    expect(rows.every((r) => r.tenant_id === s.b.tenantId)).toBe(true);
  });

  it('a forged tenant context (account of A, tenant id of B) sees nothing', async () => {
    const rows = await withTenant(app, { tenantId: s.b.tenantId, accountId: s.a.groupAdmin },
      async (tx) => (await tx.query('select given_name from person')).rows);
    expect(rows).toHaveLength(0);
  });

  it('a group admin reads across all campuses of the group', async () => {
    const rows = await withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.groupAdmin },
      async (tx) => (await tx.query('select given_name from person')).rows);
    expect(names(rows)).toEqual(['ChildC1', 'ChildC2', 'Guardian', 'OtherC1']);
  });

  it('a campus bursar reads only their campus', async () => {
    const rows = await withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.bursarC1 },
      async (tx) => (await tx.query('select given_name from person')).rows);
    expect(names(rows)).toEqual(['ChildC1', 'Guardian', 'OtherC1']);
  });

  it('a guardian reads their own child and themself, nobody else', async () => {
    const rows = await withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.guardian },
      async (tx) => (await tx.query('select given_name from person')).rows);
    expect(names(rows)).toEqual(['ChildC1', 'Guardian']);
  });

  it('a support account with no grant reads no student data', async () => {
    const rows = await withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.support },
      async (tx) => (await tx.query('select given_name from person')).rows);
    expect(rows).toHaveLength(0);
  });

  it('a bursar cannot create a person on another campus', async () => {
    await expect(withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.bursarC1 }, (tx) =>
      tx.query(`insert into person (tenant_id, org_path, given_name) values ($1, 'grp.inst.c2', 'Sneaky')`, [s.a.tenantId]),
    )).rejects.toThrow(/row-level security/);
  });

  it('a campus bursar cannot grant themself a group-level role (no upward escalation)', async () => {
    await expect(withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.bursarC1 }, (tx) =>
      tx.query(`insert into role_grant (tenant_id, account_id, role, scope_path) values ($1,$2,'group_admin','grp')`,
        [s.a.tenantId, s.a.bursarC1]),
    )).rejects.toThrow(/row-level security/);
  });

  it('context never leaks across pooled connections after commit', async () => {
    const one = new pg.Pool({ connectionString: APP_URL, max: 1 });
    await withTenant(one, { tenantId: s.a.tenantId, accountId: s.a.groupAdmin }, (tx) => tx.query('select 1'));
    const { rows } = await one.query(`select current_setting('app.tenant_id', true) t, count(*)::int n from person`);
    await one.end();
    expect(rows[0].n).toBe(0);
    expect(rows[0].t ?? '').toBe('');
  });

  it('withTenant rejects malformed context values', async () => {
    await expect(withTenant(app, { tenantId: "x' or 1=1 --", accountId: s.a.groupAdmin }, async () => 1))
      .rejects.toThrow('invalid tenant context');
  });
});
