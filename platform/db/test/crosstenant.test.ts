import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { withTenant } from '../../packages/db/src/tenant.js';
import { APP_URL } from './env.js';
import { seed, type Seed } from './seed.js';

/**
 * Red-team finding (SPEC-authz-http §4): foreign-key checks bypass RLS, so a row
 * in tenant A must not be able to reference a row that belongs to tenant B.
 * Migration 0005 makes every such reference tenant-scoped.
 */
let s: Seed;
const app = new pg.Pool({ connectionString: APP_URL, max: 2 });
beforeAll(async () => { s = await seed(); });
afterAll(async () => { await app.end(); });

const asA = (fn: (tx: pg.PoolClient) => Promise<unknown>) =>
  withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.groupAdmin }, fn);

describe('references cannot cross tenants', () => {
  it('a tenant-A grant cannot point at a tenant-B account', async () => {
    await expect(asA((tx) => tx.query(
      `insert into role_grant (tenant_id, account_id, role, scope_path) values ($1,$2,'teacher','grp.inst.c1')`,
      [s.a.tenantId, s.b.admin]))).rejects.toMatchObject({ code: '23503' });
  });

  it('a tenant-A relationship cannot use a tenant-B person as the object', async () => {
    // The relationship_insert policy refuses first (42501): the object must be visible in reach.
    // An absent id is refused the same way, so foreign and absent are indistinguishable.
    for (const object of [s.b.studentB, '00000000-0000-4000-8000-000000000000']) {
      await expect(asA((tx) => tx.query(
        `insert into relationship (tenant_id, subject_person_id, relation, object_person_id) values ($1,$2,'guardian_of',$3)`,
        [s.a.tenantId, s.a.guardianPerson, object]))).rejects.toMatchObject({ code: '42501' });
    }
  });

  it('a tenant-A relationship cannot use a tenant-B person as the subject', async () => {
    await expect(asA((tx) => tx.query(
      `insert into relationship (tenant_id, subject_person_id, relation, object_person_id) values ($1,$2,'guardian_of',$3)`,
      [s.a.tenantId, s.b.studentB, s.a.childC1]))).rejects.toMatchObject({ code: '23503' });
  });

  it('a tenant-A account cannot be linked to a tenant-B person', async () => {
    await expect(asA((tx) => tx.query(
      `insert into account (tenant_id, issuer, subject, kind, person_id) values ($1,$2,'x-cross','staff',$3)`,
      [s.a.tenantId, s.issuerA, s.b.studentB]))).rejects.toMatchObject({ code: '23503' });
  });

  it('same-tenant references still work', async () => {
    await asA((tx) => tx.query(
      `insert into role_grant (tenant_id, account_id, role, scope_path) values ($1,$2,'teacher','grp.inst.c1')`,
      [s.a.tenantId, s.a.teacherC2]));
  });
});
