import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { withTenant } from '../../packages/db/src/tenant.js';
import { APP_URL, OWNER_URL } from './env.js';
import { seed, type Seed } from './seed.js';

/**
 * 0003 documents "read: my own events, or everything if I hold an admin or auditor
 * grant", but the policy used admin_reach(), which excludes `auditor`. The role
 * that exists to review the ledger could not read it. Migration 0006 fixes that.
 */
let s: Seed;
let auditor: string;
let expiredAuditor: string;
const app = new pg.Pool({ connectionString: APP_URL, max: 2 });

beforeAll(async () => {
  s = await seed();
  const c = new pg.Client({ connectionString: OWNER_URL });
  await c.connect();
  try {
    const mk = async (validTo: string | null) => {
      const a = await c.query<{ id: string }>(
        `insert into account (tenant_id, issuer, subject, kind) values ($1,$2,'aud-' || gen_random_uuid(),'staff') returning id`, [s.a.tenantId, s.issuerA]);
      const id = a.rows[0]!.id;
      await c.query(
        `insert into role_grant (tenant_id, account_id, role, scope_path, valid_from, valid_to) values ($1,$2,'auditor','grp', now() - interval '2 days', $3)`,
        [s.a.tenantId, id, validTo]);
      return id;
    };
    auditor = await mk(null);
    expiredAuditor = await mk(new Date(Date.now() - 3600_000).toISOString());
  } finally { await c.end(); }
  // the group admin does something audited
  await withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.groupAdmin }, (tx) =>
    tx.query(`select app.audit('test.event', 'thing', '1', null, '{}'::jsonb)`));
});
afterAll(async () => { await app.end(); });

const count = (accountId: string) =>
  withTenant(app, { tenantId: s.a.tenantId, accountId }, async (tx) =>
    (await tx.query<{ n: number }>('select count(*)::int n from audit_event')).rows[0]!.n);
const canRead = (accountId: string) =>
  withTenant(app, { tenantId: s.a.tenantId, accountId }, async (tx) =>
    (await tx.query<{ ok: boolean }>('select app.can_read_audit() as ok')).rows[0]!.ok);

describe('who may read the audit ledger', () => {
  it('an admin reads it', async () => {
    expect(await count(s.a.groupAdmin)).toBeGreaterThan(0);
    expect(await canRead(s.a.groupAdmin)).toBe(true);
  });
  it('an auditor with a valid grant reads it', async () => {
    expect(await count(auditor)).toBeGreaterThan(0);
    expect(await canRead(auditor)).toBe(true);
  });
  it('an auditor whose grant has ended does not', async () => {
    expect(await count(expiredAuditor)).toBe(0);
    expect(await canRead(expiredAuditor)).toBe(false);
  });
  it('ordinary staff, guardians and support do not (they see only events they authored)', async () => {
    for (const who of [s.a.bursarC1, s.a.teacherC2, s.a.guardian, s.a.support]) {
      expect(await count(who)).toBe(0);
      expect(await canRead(who)).toBe(false);
    }
  });
  it("another tenant's auditor-level admin sees none of tenant A's events", async () => {
    const n = await withTenant(app, { tenantId: s.b.tenantId, accountId: s.b.admin }, async (tx) =>
      (await tx.query<{ n: number }>(`select count(*)::int n from audit_event where action = 'test.event'`)).rows[0]!.n);
    expect(n).toBe(0);
  });
});
