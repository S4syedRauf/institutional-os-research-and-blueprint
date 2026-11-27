import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { withTenant } from '../../packages/db/src/tenant.js';
import { APP_URL, OWNER_URL } from './env.js';
import { seed, type Seed } from './seed.js';

/**
 * Red-team finding (SPEC-authz-http §4a): relationship_read used to show every
 * link whose OBJECT the caller could see. A guardian can see their child, so
 * they also saw every OTHER guardian of that child (custody / safeguarding
 * risk). A guardian must see only their own link; staff with the child's campus
 * in reach still see all of them.
 */
let s: Seed;
let guardian2: string;
const app = new pg.Pool({ connectionString: APP_URL, max: 2 });

beforeAll(async () => {
  s = await seed();
  const c = new pg.Client({ connectionString: OWNER_URL });
  await c.connect();
  try {
    const p = await c.query<{ id: string }>(
      `insert into person (tenant_id, org_path, given_name) values ($1,'grp.inst.c1','Guardian2') returning id`, [s.a.tenantId]);
    const personId = p.rows[0]!.id;
    const a = await c.query<{ id: string }>(
      `insert into account (tenant_id, issuer, subject, kind, person_id) values ($1,$2,'g2','guardian',$3) returning id`,
      [s.a.tenantId, s.issuerA, personId]);
    guardian2 = a.rows[0]!.id;
    await c.query(`insert into relationship (tenant_id, subject_person_id, relation, object_person_id) values ($1,$2,'guardian_of',$3)`,
      [s.a.tenantId, personId, s.a.childC1]);
  } finally { await c.end(); }
});
afterAll(async () => { await app.end(); });

const links = (accountId: string) =>
  withTenant(app, { tenantId: s.a.tenantId, accountId }, async (tx) =>
    (await tx.query<{ subject_person_id: string }>('select subject_person_id from relationship where object_person_id = $1', [s.a.childC1])).rows);

describe('relationship visibility', () => {
  it('a guardian sees only their own link to their child, not the other guardian', async () => {
    const rows = await links(s.a.guardian);
    expect(rows.map((r) => r.subject_person_id)).toEqual([s.a.guardianPerson]);
  });
  it('the other guardian likewise sees only their own link', async () => {
    const rows = await links(guardian2);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.subject_person_id).not.toBe(s.a.guardianPerson);
  });
  it('campus staff with the child in reach see every link', async () => {
    expect(await links(s.a.bursarC1)).toHaveLength(2);
    expect(await links(s.a.groupAdmin)).toHaveLength(2);
  });
  it('staff of another campus see none', async () => {
    expect(await links(s.a.teacherC2)).toHaveLength(0);
  });
});
