import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { withTenant } from '../../packages/db/src/tenant.js';
import { APP_URL, OWNER_URL } from './env.js';
import { seed, type Seed } from './seed.js';

let s: Seed;
const app = new pg.Pool({ connectionString: APP_URL, max: 2 });
beforeAll(async () => { s = await seed(); });
afterAll(async () => { await app.end(); });

const asAdminA = <T>(fn: (tx: pg.PoolClient) => Promise<T>) =>
  withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.groupAdmin }, fn);

describe('audit ledger', () => {
  it('records events with database-assigned tenant, actor, time and sequence', async () => {
    await asAdminA((tx) => tx.query(`select app.audit('person.read_restricted', 'person', $1, 'test', '{"f":"dob"}')`, [s.a.childC1]));
    await asAdminA((tx) => tx.query(`select app.audit('export.created', 'export', 'x1')`));
    // The ledger also holds one event per scoped row change (migration 0010, T-1.5). This test is about the
    // APPLICATION's events, so it filters them out rather than pretending the table is empty of anything else.
    const rows = await asAdminA(async (tx) => (await tx.query(
      "select seq, actor_id, tenant_id, prev_hash, hash from audit_event where action not like 'authz.row.%' order by seq")).rows);
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.actor_id === s.a.groupAdmin && r.tenant_id === s.a.tenantId)).toBe(true);
    expect(rows[1].prev_hash).toEqual(rows[0].hash);
    // Consecutive in the chain, whatever sequence the row-change events took in between.
    expect(Number(rows[1].seq)).toBe(Number(rows[0].seq) + 1);
  });

  it('a caller cannot spoof tenant or actor on insert', async () => {
    await withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.bursarC1 }, (tx) =>
      tx.query(`insert into audit_event (tenant_id, seq, occurred_at, actor_id, action, object_type, hash)
                values ($1, 999, '2000-01-01', $2, 'spoof.attempt', 'x', '\\x00')`, [s.b.tenantId, s.a.groupAdmin]));
    const row = await asAdminA(async (tx) => (await tx.query(`select * from audit_event where action = 'spoof.attempt'`)).rows[0]);
    expect(row.tenant_id).toBe(s.a.tenantId);
    expect(row.actor_id).toBe(s.a.bursarC1);
    expect(row.seq).not.toBe('999');
  });

  it('UPDATE and DELETE are blocked, even for the table owner', async () => {
    await expect(asAdminA((tx) => tx.query(`update audit_event set action = 'x.changed'`))).rejects.toThrow(/permission denied|append-only/);
    await expect(asAdminA((tx) => tx.query('delete from audit_event'))).rejects.toThrow(/permission denied|append-only/);
    const owner = new pg.Client({ connectionString: OWNER_URL });
    await owner.connect();
    await owner.query('set role ios_owner');
    // Layer 1: FORCE RLS + no UPDATE/DELETE policy => the owner matches zero rows.
    const upd = await owner.query(`update audit_event set action = 'x.changed'`);
    const del = await owner.query('delete from audit_event');
    expect([upd.rowCount, del.rowCount]).toEqual([0, 0]);
    // Layer 2: statement-level trigger blocks TRUNCATE (which bypasses RLS).
    await expect(owner.query('truncate audit_event')).rejects.toThrow(/append-only/);
    await owner.end();
    // Layer 3: the row trigger blocks UPDATE/DELETE for a session that sees rows (superuser).
    const su = new pg.Client({ connectionString: OWNER_URL });
    await su.connect();
    await expect(su.query(`update audit_event set action = 'x.changed'`)).rejects.toThrow(/append-only/);
    await expect(su.query('delete from audit_event')).rejects.toThrow(/append-only/);
    await su.end();
  });

  it('tenant B cannot read tenant A ledger', async () => {
    const n = await withTenant(app, { tenantId: s.b.tenantId, accountId: s.b.admin },
      async (tx) => (await tx.query('select count(*)::int n from audit_event where tenant_id = $1', [s.a.tenantId])).rows[0].n);
    expect(n).toBe(0);
  });

  it('the app cannot verify another tenant chain', async () => {
    await expect(withTenant(app, { tenantId: s.b.tenantId, accountId: s.b.admin },
      (tx) => tx.query('select app.verify_audit_chain($1)', [s.a.tenantId]))).rejects.toThrow(/another tenant/);
  });

  it('verify_audit_chain is intact, then detects superuser tampering', async () => {
    const intact = await asAdminA(async (tx) => (await tx.query('select app.verify_audit_chain($1) broken', [s.a.tenantId])).rows[0].broken);
    expect(intact).toBeNull();
    const su = new pg.Client({ connectionString: OWNER_URL });
    await su.connect();
    await su.query('alter table audit_event disable trigger audit_event_no_update');
    await su.query(`update audit_event set detail = '{"f":"tampered"}' where tenant_id = $1 and seq = 1`, [s.a.tenantId]);
    await su.query('alter table audit_event enable trigger audit_event_no_update');
    const broken = (await su.query('select app.verify_audit_chain($1) broken', [s.a.tenantId])).rows[0].broken;
    await su.end();
    expect(broken).toBe('1');
  });
});
