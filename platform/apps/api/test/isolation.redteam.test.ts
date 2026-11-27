import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApp } from '../src/app.js';
import { APP_URL, OWNER_URL } from '../../../db/test/env.js';
import { seed, type Seed } from '../../../db/test/seed.js';
import { makeIdp, StaticJwksProvider, type TestIdp } from './helpers.js';

/**
 * Gate 0 red team over HTTP (SPEC-authz-http). Goal of the attacker in every
 * test: read or change something outside their grant. A single-connection pool
 * proves no request context leaks into the next request.
 */
let s: Seed;
let idpA: TestIdp;
let idpB: TestIdp;
let app: NestFastifyApplication;
let owner: pg.Pool;
const pool = new pg.Pool({ connectionString: APP_URL, max: 1 });

// extra accounts created for the write tests
const x = { campusAdminC1: '', revokee: '', target: '' };
const subjectOf = (accountId: string) => `sub-${accountId}`; // see db/test/seed.ts
const tokens = new Map<string, string>();

async function tokenFor(accountId: string, idp: TestIdp): Promise<string> {
  const hit = tokens.get(accountId);
  if (hit) return hit;
  const t = await idp.sign({ sub: subjectOf(accountId) });
  tokens.set(accountId, t);
  return t;
}
interface Who { id: string; idp: () => TestIdp }
const A = (id: string): Who => ({ id, idp: () => idpA });
const B = (id: string): Who => ({ id, idp: () => idpB });

async function call(method: 'GET' | 'POST', url: string, who: Who | null, body?: unknown) {
  const headers: Record<string, string> = {};
  if (who) headers.authorization = `Bearer ${await tokenFor(who.id, who.idp())}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  return app.inject({ method, url, headers, ...(body !== undefined ? { payload: JSON.stringify(body) } : {}) });
}
/** Parsed JSON body of a response; `items` is the page of a list endpoint. */
interface Body {
  /** Fields are optional: each suite reads only the ones its endpoint returns. */
  items: Array<{ id: string; seq?: number; action?: string; hash?: string; prevHash?: string | null; actorId?: string | null;
    givenName?: string; path?: string; subjectPersonId?: string; detail?: unknown; [key: string]: unknown }>;
  nextCursor: string | null;
  error: { code: string; details?: unknown };
  checked: number;
  verifiedAt: string;
  [key: string]: unknown;
}
const j = (r: { json(): unknown }): Body => r.json() as Body;
const names = (r: { json(): unknown }) => (j(r).items as Array<{ givenName: string }>).map((p) => p.givenName).sort();
const NOT_FOUND = { error: { code: 'NOT_FOUND', message: 'Not found' } };
const ZERO = '00000000-0000-4000-8000-000000000000';

async function auditRows(tenantId: string) {
  const { rows } = await owner.query('select seq, action, object_type, object_id, actor_id from audit_event where tenant_id = $1 order by seq', [tenantId]);
  return rows as Array<{ seq: string; action: string; object_type: string; object_id: string; actor_id: string }>;
}
/**
 * Since migration 0010 (T-1.5) every write also produces a row-change event from the trigger. These tests are
 * about what the APPLICATION records, so the two are separated instead of the totals being adjusted blindly:
 * a change that wrote two events where one is expected, or a row-change event with no application event, still
 * fails.
 */
async function auditSplit(tenantId: string) {
  const rows = await auditRows(tenantId);
  return { app: rows.filter((r) => !r.action.startsWith('authz.row.')), row: rows.filter((r) => r.action.startsWith('authz.row.')) };
}
const grantCount = async (tenantId: string) =>
  (await owner.query('select count(*)::int n from role_grant where tenant_id = $1', [tenantId])).rows[0].n as number;

beforeAll(async () => {
  s = await seed();
  owner = new pg.Pool({ connectionString: OWNER_URL, max: 2 });
  const acct = async (grant?: [string, string]) => {
    const r = await owner.query<{ id: string }>(
      `insert into account (tenant_id, issuer, subject, kind) values ($1,$2,'tmp','staff') returning id`, [s.a.tenantId, s.issuerA]);
    const id = r.rows[0]!.id;
    await owner.query('update account set subject = $1 where id = $2', [subjectOf(id), id]);
    if (grant) await owner.query(`insert into role_grant (tenant_id, account_id, role, scope_path) values ($1,$2,$3,$4)`, [s.a.tenantId, id, grant[0], grant[1]]);
    return id;
  };
  x.campusAdminC1 = await acct(['campus_admin', 'grp.inst.c1']);
  x.revokee = await acct(['campus_admin', 'grp.inst.c1']);
  x.target = await acct();
  idpA = await makeIdp(s.issuerA);
  idpB = await makeIdp(s.issuerB);
  app = await createApp({
    pool,
    jwks: new StaticJwksProvider([idpA, idpB]),
    logger: { log: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined, verbose: () => undefined },
  });
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
});
afterAll(async () => { await app.close(); await pool.end(); await owner.end(); });

describe('default deny', () => {
  const routes: Array<['GET' | 'POST', string]> = [
    ['GET', '/v1/org-units'], ['GET', '/v1/persons'], ['GET', `/v1/persons/${ZERO}`],
    ['GET', `/v1/persons/${ZERO}/relationships`], ['GET', '/v1/role-grants'],
    ['POST', '/v1/role-grants'], ['POST', `/v1/role-grants/${ZERO}/revoke`], ['POST', '/v1/relationships'],
  ];
  it.each(routes)('%s %s without a token is 401', async (method, url) => {
    const res = await call(method, url, null, method === 'POST' ? {} : undefined);
    expect(res.statusCode).toBe(401);
  });
});

describe('reads: campus, group and teacher reach (T5-1, T5-2)', () => {
  it('a campus bursar lists only their own campus', async () => {
    const res = await call('GET', '/v1/persons', A(s.a.bursarC1));
    expect(res.statusCode).toBe(200);
    expect(names(res)).toEqual(['ChildC1', 'Guardian', 'OtherC1']);
  });
  it('a campus bursar gets 404 for a person on another campus, identical to a missing id', async () => {
    const other = await call('GET', `/v1/persons/${s.a.childC2}`, A(s.a.bursarC1));
    const missing = await call('GET', `/v1/persons/${ZERO}`, A(s.a.bursarC1));
    expect(other.statusCode).toBe(404);
    expect(j(other)).toEqual(NOT_FOUND);
    expect(j(missing)).toEqual(j(other));
  });
  it('a campus bursar sees their campus and its ancestors in the org tree, not the sibling campus', async () => {
    const res = await call('GET', '/v1/org-units', A(s.a.bursarC1));
    expect((j(res).items as Array<{ path: string }>).map((o) => o.path).sort()).toEqual(['grp', 'grp.inst', 'grp.inst.c1']);
  });
  it('a teacher on campus 2 sees only campus 2', async () => {
    const res = await call('GET', '/v1/persons', A(s.a.teacherC2));
    expect(names(res)).toEqual(['ChildC2']);
  });
  it('a group admin reads every campus of their tenant', async () => {
    const res = await call('GET', '/v1/persons', A(s.a.groupAdmin));
    expect(names(res)).toEqual(['ChildC1', 'ChildC2', 'Guardian', 'OtherC1']);
    const orgs = await call('GET', '/v1/org-units', A(s.a.groupAdmin));
    expect(j(orgs).items).toHaveLength(4);
  });
  it('person payloads never carry restricted or internal fields (classification arrives in T7)', async () => {
    const res = await call('GET', `/v1/persons/${s.a.childC1}`, A(s.a.groupAdmin));
    expect(res.statusCode).toBe(200);
    const body = j(res);
    expect(Object.keys(body).sort()).toEqual(['createdAt', 'familyName', 'givenName', 'id', 'orgPath']);
    expect(res.body).not.toMatch(/date_?of_?birth|tenant_?id|2015-06-01/i);
  });
});

describe('reads: guardian and relationship access (T5-3)', () => {
  const g = () => A(s.a.guardian);
  it('a guardian reads their own child', async () => {
    const res = await call('GET', `/v1/persons/${s.a.childC1}`, g());
    expect(res.statusCode).toBe(200);
    expect(j(res).givenName).toBe('ChildC1');
  });
  it('a guardian gets 404 for a classmate and for a child on another campus', async () => {
    for (const id of [s.a.otherC1, s.a.childC2]) {
      const res = await call('GET', `/v1/persons/${id}`, g());
      expect(res.statusCode).toBe(404);
      expect(j(res)).toEqual(NOT_FOUND);
    }
  });
  it('a guardian lists only their child and themselves', async () => {
    expect(names(await call('GET', '/v1/persons', g()))).toEqual(['ChildC1', 'Guardian']);
  });
  it('a guardian sees the relationships of their child, and 404 for any other child', async () => {
    const own = await call('GET', `/v1/persons/${s.a.childC1}/relationships`, g());
    expect(own.statusCode).toBe(200);
    expect(j(own).items).toHaveLength(1);
    expect(j(own).items[0]).toMatchObject({ subjectPersonId: s.a.guardianPerson, relation: 'guardian_of', objectPersonId: s.a.childC1 });
    const other = await call('GET', `/v1/persons/${s.a.otherC1}/relationships`, g());
    expect(other.statusCode).toBe(404);
    expect(j(other)).toEqual(NOT_FOUND);
  });
  it('a guardian has no org tree and no grants to see', async () => {
    expect(j(await call('GET', '/v1/org-units', g())).items).toEqual([]);
    expect(j(await call('GET', '/v1/role-grants', g())).items).toEqual([]);
  });
});

describe('reads: tenant isolation (T5-4)', () => {
  it("tenant B's admin lists only tenant B", async () => {
    const res = await call('GET', '/v1/persons', B(s.b.admin));
    expect(names(res)).toEqual(['StudentB']);
    const orgs = await call('GET', '/v1/org-units', B(s.b.admin));
    expect(j(orgs).items).toHaveLength(1);
    const grants = await call('GET', '/v1/role-grants', B(s.b.admin));
    expect(j(grants).items).toHaveLength(1);
  });
  it("tenant B's admin gets 404 for every tenant A person and relationship list, even with a same-path group", async () => {
    for (const id of [s.a.childC1, s.a.otherC1, s.a.childC2, s.a.guardianPerson]) {
      expect((await call('GET', `/v1/persons/${id}`, B(s.b.admin))).statusCode).toBe(404);
      expect((await call('GET', `/v1/persons/${id}/relationships`, B(s.b.admin))).statusCode).toBe(404);
    }
  });
  it("tenant A's group admin cannot read tenant B's student", async () => {
    expect((await call('GET', `/v1/persons/${s.b.studentB}`, A(s.a.groupAdmin))).statusCode).toBe(404);
  });
  it('a tenant id in the query is rejected, and one in a header is ignored', async () => {
    const auth = `Bearer ${await tokenFor(s.a.bursarC1, idpA)}`;
    const inQuery = await app.inject({ method: 'GET', url: `/v1/persons?tenantId=${s.b.tenantId}`, headers: { authorization: auth } });
    expect(inQuery.statusCode).toBe(422);
    const inHeader = await app.inject({ method: 'GET', url: '/v1/persons', headers: { authorization: auth, 'x-tenant-id': s.b.tenantId } });
    expect(names(inHeader)).toEqual(['ChildC1', 'Guardian', 'OtherC1']);
  });
});

describe('reads: a support account without a grant sees nothing (T5-5)', () => {
  const sup = () => A(s.a.support);
  it('every list is empty and every id is 404', async () => {
    for (const url of ['/v1/persons', '/v1/org-units', '/v1/role-grants']) {
      const res = await call('GET', url, sup());
      expect(res.statusCode).toBe(200);
      expect(j(res).items).toEqual([]);
    }
    for (const id of [s.a.childC1, s.a.childC2, s.a.guardianPerson, s.b.studentB]) {
      expect((await call('GET', `/v1/persons/${id}`, sup())).statusCode).toBe(404);
      expect((await call('GET', `/v1/persons/${id}/relationships`, sup())).statusCode).toBe(404);
    }
  });
  it('and cannot write', async () => {
    const res = await call('POST', '/v1/role-grants', sup(), { accountId: sup().id, role: 'group_admin', scopePath: 'grp' });
    expect(res.statusCode).toBe(403);
  });
});

describe('reads: input hygiene (T5-13)', () => {
  it('malformed ids, limits and cursors are 422, never 500', async () => {
    const w = A(s.a.groupAdmin);
    for (const url of ['/v1/persons/not-a-uuid', '/v1/persons/not-a-uuid/relationships', '/v1/persons?limit=0', '/v1/persons?limit=101',
      '/v1/persons?limit=abc', '/v1/persons?cursor=zzz', "/v1/persons?cursor=' or 1=1 --"]) {
      const res = await call('GET', url, w);
      expect(res.statusCode, url).toBe(422);
      expect(j(res).error.code).toBe('VALIDATION_ERROR');
    }
  });
  it('keyset pagination walks every visible person exactly once', async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    for (let i = 0; i < 10; i++) {
      const res: Awaited<ReturnType<typeof call>> = await call('GET', `/v1/persons?limit=1${cursor ? `&cursor=${cursor}` : ''}`, A(s.a.groupAdmin));
      expect(res.statusCode).toBe(200);
      for (const p of j(res).items) seen.push(p.id);
      cursor = j(res).nextCursor;
      if (!cursor) break;
    }
    expect(new Set(seen).size).toBe(4);
    expect(seen).toHaveLength(4);
  });
});

describe('writes: grants (T5-6, T5-7, T5-9, T5-11, T5-12)', () => {
  it('a group admin grants a role; the grant is visible and exactly one audit row records it', async () => {
    const before = await auditSplit(s.a.tenantId);
    const res = await call('POST', '/v1/role-grants', A(s.a.groupAdmin), { accountId: x.target, role: 'auditor', scopePath: 'grp.inst' });
    expect(res.statusCode).toBe(201);
    expect(j(res)).toMatchObject({ accountId: x.target, role: 'auditor', scopePath: 'grp.inst', validTo: null });
    const after = await auditSplit(s.a.tenantId);
    expect(after.app).toHaveLength(before.app.length + 1);
    expect(after.app.at(-1)).toMatchObject({ action: 'authz.grant.create', object_type: 'role_grant', object_id: j(res).id, actor_id: s.a.groupAdmin });
    // ... and exactly one row-change event, written by the trigger, for the same row.
    expect(after.row).toHaveLength(before.row.length + 1);
    expect(after.row.at(-1)).toMatchObject({ action: 'authz.row.insert', object_type: 'role_grant', object_id: j(res).id });
    const list = await call('GET', '/v1/role-grants', A(s.a.groupAdmin));
    expect((j(list).items as Array<{ id: string }>).some((g) => g.id === j(res).id)).toBe(true);
    const chain = await owner.query('select app.verify_audit_chain($1) as broken', [s.a.tenantId]);
    expect(chain.rows[0].broken).toBeNull();
  });
  it('a campus admin cannot escalate above their campus; nothing is written or audited', async () => {
    const rows = (await auditRows(s.a.tenantId)).length;
    const grants = await grantCount(s.a.tenantId);
    const w = A(x.campusAdminC1);
    for (const scopePath of ['grp', 'grp.inst', 'grp.inst.c2']) {
      const role = scopePath === 'grp' ? 'group_admin' : 'campus_admin';
      const res = await call('POST', '/v1/role-grants', w, { accountId: x.target, role, scopePath });
      expect(res.statusCode, scopePath).toBe(403);
      expect(j(res).error.code).toBe('FORBIDDEN');
    }
    expect(await grantCount(s.a.tenantId)).toBe(grants);
    expect((await auditRows(s.a.tenantId)).length).toBe(rows);
  });
  it('a campus admin can grant inside their own campus', async () => {
    const res = await call('POST', '/v1/role-grants', A(x.campusAdminC1), { accountId: x.target, role: 'teacher', scopePath: 'grp.inst.c1' });
    expect(res.statusCode).toBe(201);
  });
  it('non-admins (bursar, teacher, guardian) cannot grant anything', async () => {
    for (const who of [s.a.bursarC1, s.a.teacherC2, s.a.guardian]) {
      const res = await call('POST', '/v1/role-grants', A(who), { accountId: x.target, role: 'teacher', scopePath: 'grp.inst.c1' });
      expect(res.statusCode).toBe(403);
    }
  });
  it('a grant pointing at another tenant looks exactly like a grant pointing at nothing', async () => {
    const foreign = await call('POST', '/v1/role-grants', A(s.a.groupAdmin), { accountId: s.b.admin, role: 'teacher', scopePath: 'grp.inst.c1' });
    const absent = await call('POST', '/v1/role-grants', A(s.a.groupAdmin), { accountId: ZERO, role: 'teacher', scopePath: 'grp.inst.c1' });
    expect(foreign.statusCode).toBe(422);
    expect(j(foreign)).toEqual(j(absent));
    expect(foreign.body).not.toContain(s.b.admin);
  });
  it('rejects smuggled fields and malformed values with 422', async () => {
    const w = A(s.a.groupAdmin);
    const ok = { accountId: x.target, role: 'teacher', scopePath: 'grp.inst.c1' };
    const bad: unknown[] = [
      { ...ok, tenantId: s.b.tenantId }, { ...ok, id: ZERO }, { ...ok, role: 'superuser' }, { ...ok, scopePath: 'grp; drop table person' },
      { ...ok, scopePath: '' }, { ...ok, scopePath: 'a'.repeat(300) }, { ...ok, accountId: 'nope' },
      { ...ok, validFrom: '2030-01-01T00:00:00Z', validTo: '2029-01-01T00:00:00Z' }, { ...ok, validTo: 'yesterday' }, {}, [],
    ];
    for (const body of bad) {
      const res = await call('POST', '/v1/role-grants', w, body);
      expect(res.statusCode, JSON.stringify(body)).toBe(422);
    }
    expect((await call('POST', '/v1/role-grants', w, undefined)).statusCode).toBeGreaterThanOrEqual(400);
  });
  it('a revoked admin loses their power on the very next request (and the revoke is audited)', async () => {
    const mine = await call('GET', '/v1/role-grants', A(x.revokee));
    const grant = (j(mine).items as Array<{ id: string; role: string }>).find((g) => g.role === 'campus_admin')!;
    const can = await call('POST', '/v1/role-grants', A(x.revokee), { accountId: x.target, role: 'teacher', scopePath: 'grp.inst.c1' });
    expect(can.statusCode).toBe(201);
    const before = await auditSplit(s.a.tenantId);
    const rev = await call('POST', `/v1/role-grants/${grant.id}/revoke`, A(s.a.groupAdmin));
    expect(rev.statusCode).toBe(200);
    expect(j(rev).validTo).not.toBeNull();
    const after = await auditSplit(s.a.tenantId);
    expect(after.app).toHaveLength(before.app.length + 1);
    expect(after.app.at(-1)).toMatchObject({ action: 'authz.grant.revoke', object_id: grant.id });
    expect(after.row).toHaveLength(before.row.length + 1);
    expect(after.row.at(-1)).toMatchObject({ action: 'authz.row.update', object_type: 'role_grant', object_id: grant.id });
    const cannot = await call('POST', '/v1/role-grants', A(x.revokee), { accountId: x.target, role: 'teacher', scopePath: 'grp.inst.c1' });
    expect(cannot.statusCode).toBe(403);
    // Revoking again is a 404: no second audit row and the recorded end date is not rewritten.
    const endedAt = (await owner.query('select valid_to from role_grant where id = $1', [grant.id])).rows[0].valid_to as Date;
    const again = await call('POST', `/v1/role-grants/${grant.id}/revoke`, A(s.a.groupAdmin));
    expect(again.statusCode).toBe(404);
    expect((await auditSplit(s.a.tenantId)).app.length).toBe(before.app.length + 1);
    expect((await owner.query('select valid_to from role_grant where id = $1', [grant.id])).rows[0].valid_to).toEqual(endedAt);
  });
  it("another tenant's admin, a non-admin and a missing id all get an identical 404 on revoke, and nothing changes", async () => {
    const list = await call('GET', '/v1/role-grants', A(s.a.groupAdmin));
    const grant = (j(list).items as Array<{ id: string; accountId: string; validTo: string | null }>).find((g) => g.accountId === s.a.bursarC1)!;
    for (const [who, id] of [[B(s.b.admin), grant.id], [A(s.a.bursarC1), grant.id], [A(s.a.groupAdmin), ZERO]] as const) {
      const res = await call('POST', `/v1/role-grants/${id}/revoke`, who);
      expect(res.statusCode).toBe(404);
      expect(j(res)).toEqual(NOT_FOUND);
    }
    const still = await owner.query('select valid_to from role_grant where id = $1', [grant.id]);
    expect(still.rows[0].valid_to).toBeNull();
  });
});

describe('writes: relationships (T5-8, T5-10)', () => {
  const body = (o: Partial<Record<string, string>> = {}) => ({ subjectPersonId: s.a.guardianPerson, relation: 'guardian_of', objectPersonId: s.a.otherC1, ...o });
  it('a guardian cannot give themselves access to another child', async () => {
    const res = await call('POST', '/v1/relationships', A(s.a.guardian), body());
    expect(res.statusCode).toBe(403);
    expect((await call('GET', `/v1/persons/${s.a.otherC1}`, A(s.a.guardian))).statusCode).toBe(404);
  });
  it('a support account cannot create relationships', async () => {
    expect((await call('POST', '/v1/relationships', A(s.a.support), body())).statusCode).toBe(403);
  });
  it('tenant B cannot create a relationship onto tenant A people', async () => {
    const res = await call('POST', '/v1/relationships', B(s.b.admin), body());
    expect(res.statusCode).toBe(403);
    const n = await owner.query(`select count(*)::int n from relationship where tenant_id = $1`, [s.b.tenantId]);
    expect(n.rows[0].n).toBe(0);
  });
  it('a relationship to a person of another tenant looks exactly like one to nobody', async () => {
    const w = A(s.a.groupAdmin);
    const foreignObject = await call('POST', '/v1/relationships', w, body({ objectPersonId: s.b.studentB }));
    const absentObject = await call('POST', '/v1/relationships', w, body({ objectPersonId: ZERO }));
    expect(foreignObject.statusCode).toBe(403);
    expect(j(foreignObject)).toEqual(j(absentObject));
    const foreignSubject = await call('POST', '/v1/relationships', w, body({ subjectPersonId: s.b.studentB }));
    const absentSubject = await call('POST', '/v1/relationships', w, body({ subjectPersonId: ZERO }));
    expect(foreignSubject.statusCode).toBe(422);
    expect(j(foreignSubject)).toEqual(j(absentSubject));
    expect(foreignSubject.body).not.toContain(s.b.studentB);
  });
  it('rejects a self-relationship, an unknown relation and smuggled fields with 422', async () => {
    const w = A(s.a.groupAdmin);
    for (const b of [body({ subjectPersonId: s.a.otherC1 }), body({ relation: 'owner_of' }), { ...body(), tenantId: s.b.tenantId }, { ...body(), provenance: 'import' }]) {
      expect((await call('POST', '/v1/relationships', w, b)).statusCode, JSON.stringify(b)).toBe(422);
    }
  });
  it('a group admin records a guardian link: it is audited, and the guardian can then read that child and no other', async () => {
    const before = await auditSplit(s.a.tenantId);
    const res = await call('POST', '/v1/relationships', A(s.a.groupAdmin), body());
    expect(res.statusCode).toBe(201);
    expect(j(res)).toMatchObject({ subjectPersonId: s.a.guardianPerson, relation: 'guardian_of', objectPersonId: s.a.otherC1, validTo: null });
    const after = await auditSplit(s.a.tenantId);
    expect(after.app).toHaveLength(before.app.length + 1);
    expect(after.app.at(-1)).toMatchObject({ action: 'authz.relationship.create', object_id: j(res).id });
    expect(after.row).toHaveLength(before.row.length + 1);
    expect(after.row.at(-1)).toMatchObject({ action: 'authz.row.insert', object_type: 'relationship', object_id: j(res).id });
    expect((await call('GET', `/v1/persons/${s.a.otherC1}`, A(s.a.guardian))).statusCode).toBe(200);
    expect((await call('GET', `/v1/persons/${s.a.childC2}`, A(s.a.guardian))).statusCode).toBe(404);
  });
});

describe('safeguarding: co-guardians and error hygiene', () => {
  it('a guardian does not learn who else is linked to their child', async () => {
    const p = await owner.query<{ id: string }>(
      `insert into person (tenant_id, org_path, given_name) values ($1,'grp.inst.c1','Guardian2') returning id`, [s.a.tenantId]);
    const other = p.rows[0]!.id;
    await owner.query(`insert into relationship (tenant_id, subject_person_id, relation, object_person_id) values ($1,$2,'guardian_of',$3)`,
      [s.a.tenantId, other, s.a.childC1]);
    const asGuardian = await call('GET', `/v1/persons/${s.a.childC1}/relationships`, A(s.a.guardian));
    expect((j(asGuardian).items as Array<{ subjectPersonId: string }>).map((r) => r.subjectPersonId)).toEqual([s.a.guardianPerson]);
    expect(asGuardian.body).not.toContain(other);
    const asStaff = await call('GET', `/v1/persons/${s.a.childC1}/relationships`, A(s.a.bursarC1));
    expect(j(asStaff).items.length).toBeGreaterThanOrEqual(2);
  });
  it('validation details from one request never appear on a later database refusal', async () => {
    const bad = await call('POST', '/v1/role-grants', A(s.a.groupAdmin), { role: 'nope' });
    expect(bad.statusCode).toBe(422);
    expect(j(bad).error.details).toBeDefined();
    const foreign = await call('POST', '/v1/role-grants', A(s.a.groupAdmin), { accountId: s.b.admin, role: 'teacher', scopePath: 'grp.inst.c1' });
    expect(foreign.statusCode).toBe(422);
    expect(j(foreign)).toEqual({ error: { code: 'VALIDATION_ERROR', message: 'Validation failed' } });
  });
  it('no response ever carries a driver message, table or constraint name', async () => {
    const res = await call('POST', '/v1/role-grants', A(s.a.groupAdmin), { accountId: s.b.admin, role: 'teacher', scopePath: 'grp.inst.c1' });
    expect(res.body).not.toMatch(/constraint|violates|role_grant|foreign key|relation "/i);
  });
});
