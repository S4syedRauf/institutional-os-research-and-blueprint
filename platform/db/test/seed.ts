import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { OWNER_URL } from './env.js';

/**
 * Seeds two tenants as superuser (bypassing RLS) so tests can prove the app
 * role sees only what it should.
 *
 * Tenant A: group "grp" > institution "inst" > campuses "c1", "c2"
 *   groupAdmin  group_admin  @ grp
 *   bursarC1    bursar       @ grp.inst.c1
 *   teacherC2   teacher      @ grp.inst.c2
 *   guardian    (no grants)  guardian_of childC1
 *   support     (no grants)  support account
 *   students: childC1, otherC1 @ c1; childC2 @ c2
 * Tenant B: group "grp" (same labels on purpose) with studentB
 */
export interface Seed {
  a: { tenantId: string; groupAdmin: string; bursarC1: string; teacherC2: string; guardian: string;
       support: string; childC1: string; otherC1: string; childC2: string; guardianPerson: string };
  b: { tenantId: string; admin: string; studentB: string };
  issuerA: string;
  issuerB: string;
}

export async function seed(): Promise<Seed> {
  const c = new pg.Client({ connectionString: OWNER_URL });
  await c.connect();
  const id = () => randomUUID();
  const suffix = randomUUID().slice(0, 8);
  const issuerA = `https://idp.test/realms/a-${suffix}`;
  const issuerB = `https://idp.test/realms/b-${suffix}`;
  try {
    const tA = id(), tB = id();
    await c.query('insert into tenant (id, slug, name) values ($1,$2,$3),($4,$5,$6)',
      [tA, `a-${suffix}`, 'Tenant A', tB, `b-${suffix}`, 'Tenant B']);
    await c.query('insert into tenant_idp values ($1,$2,$3),($4,$5,$6)',
      [tA, issuerA, 'institution-os', tB, issuerB, 'institution-os']);
    const org = async (t: string, kind: string, name: string, path: string) =>
      c.query('insert into org_unit (tenant_id, kind, name, path) values ($1,$2,$3,$4)', [t, kind, name, path]);
    await org(tA, 'group', 'Group A', 'grp');
    await org(tA, 'institution', 'Inst A', 'grp.inst');
    await org(tA, 'campus', 'Campus 1', 'grp.inst.c1');
    await org(tA, 'campus', 'Campus 2', 'grp.inst.c2');
    await org(tB, 'group', 'Group B', 'grp');

    const person = async (t: string, path: string, name: string, dob = '2015-06-01') => {
      const pid = id();
      await c.query('insert into person (id, tenant_id, org_path, given_name, family_name, date_of_birth) values ($1,$2,$3,$4,$5,$6)',
        [pid, t, path, name, 'Test', dob]);
      return pid;
    };
    const childC1 = await person(tA, 'grp.inst.c1', 'ChildC1');
    const otherC1 = await person(tA, 'grp.inst.c1', 'OtherC1');
    const childC2 = await person(tA, 'grp.inst.c2', 'ChildC2');
    const guardianPerson = await person(tA, 'grp.inst.c1', 'Guardian', '1985-01-01');
    const studentB = await person(tB, 'grp', 'StudentB');

    const account = async (t: string, issuer: string, kind: string, personId: string | null = null) => {
      const aid = id();
      await c.query('insert into account (id, tenant_id, issuer, subject, kind, person_id) values ($1,$2,$3,$4,$5,$6)',
        [aid, t, issuer, `sub-${aid}`, kind, personId]);
      return aid;
    };
    const grant = (t: string, acc: string, role: string, scope: string) =>
      c.query('insert into role_grant (tenant_id, account_id, role, scope_path) values ($1,$2,$3,$4)', [t, acc, role, scope]);

    const groupAdmin = await account(tA, issuerA, 'staff');
    await grant(tA, groupAdmin, 'group_admin', 'grp');
    const bursarC1 = await account(tA, issuerA, 'staff');
    await grant(tA, bursarC1, 'bursar', 'grp.inst.c1');
    const teacherC2 = await account(tA, issuerA, 'staff');
    await grant(tA, teacherC2, 'teacher', 'grp.inst.c2');
    const guardian = await account(tA, issuerA, 'guardian', guardianPerson);
    await c.query(`insert into relationship (tenant_id, subject_person_id, relation, object_person_id) values ($1,$2,'guardian_of',$3)`,
      [tA, guardianPerson, childC1]);
    const support = await account(tA, issuerA, 'support');
    const adminB = await account(tB, issuerB, 'staff');
    await grant(tB, adminB, 'group_admin', 'grp');

    return {
      a: { tenantId: tA, groupAdmin, bursarC1, teacherC2, guardian, support, childC1, otherC1, childC2, guardianPerson },
      b: { tenantId: tB, admin: adminB, studentB },
      issuerA, issuerB,
    };
  } finally {
    await c.end();
  }
}
