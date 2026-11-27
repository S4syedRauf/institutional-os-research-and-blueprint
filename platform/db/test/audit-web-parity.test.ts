import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { withTenant } from '../../packages/db/src/tenant.js';
import { hashAuditEvent, jsonbText, verifyChain } from '../../apps/web/src/data-access/audit-hash.js';
import type { AuditEvent } from '../../apps/web/src/data-access/types.js';
import { APP_URL } from './env.js';
import { seed, type Seed } from './seed.js';

/**
 * T-0.2: the web client's hash rule is the database's hash rule. The rows below
 * are written by app.audit() (so the database assigns time, seq, actor and hash);
 * the client function must reproduce every stored hash from the stored fields.
 */
let s: Seed;
const app = new pg.Pool({ connectionString: APP_URL, max: 2 });
beforeAll(async () => { s = await seed(); });
afterAll(async () => { await app.end(); });

const DETAILS = [
  '{}',
  '{"field":"date_of_birth"}',
  '{"zz":1,"a":true,"mmm":null,"bb":[1,"two",{"y":2,"x":1}],"k":{"nested":{"b":2,"a":1}}}',
  '{"unicode":"नमस्ते — café ✓","quote":"say \\"hi\\"","slash":"a\\\\b","ctl":"tab\\there"}',
  '{"len":10,"é":1,"ab":2,"b":3}',
  '[]',
];

describe('web hash rule === database hash rule (0003_audit.sql)', () => {
  it('reproduces the stored hash of every row the database wrote', async () => {
    for (const [i, d] of DETAILS.entries()) {
      await withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.groupAdmin }, (tx) =>
        tx.query(`select app.audit($1, 'person', $2, $3, $4::jsonb)`,
          [`parity.event_${i}`, i % 2 ? null : `obj-${i}`, i % 3 ? null : 'purpose.x', d]));
    }
    const rows = await withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.groupAdmin }, async (tx) =>
      (await tx.query(
        `select seq, to_char(occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as at,
                actor_id, action, object_type, object_id, purpose, detail,
                encode(prev_hash, 'hex') as prev_hash, encode(hash, 'hex') as hash
           from audit_event order by seq`)).rows);
    expect(rows.length).toBeGreaterThanOrEqual(DETAILS.length);
    for (const r of rows) {
      const ev = {
        seq: Number(r.seq), occurredAt: r.at as string, actorId: r.actor_id as string | null,
        action: r.action as string, objectType: r.object_type as string, objectId: r.object_id as string | null,
        purpose: r.purpose as string | null, detail: r.detail as Record<string, unknown>,
        prevHash: r.prev_hash as string | null,
      };
      expect(await hashAuditEvent(s.a.tenantId, ev), `seq ${r.seq}`).toBe(r.hash);
    }
    const events: AuditEvent[] = [];
    for (const r of rows) {
      events.push({
        seq: Number(r.seq), occurredAt: r.at, actorId: r.actor_id, action: r.action, objectType: r.object_type,
        objectId: r.object_id, purpose: r.purpose, detail: r.detail, prevHash: r.prev_hash, hash: r.hash,
      });
    }
    expect(await verifyChain(s.a.tenantId, events)).toMatchObject({ ok: true, checked: events.length });
  });

  it('jsonbText equals Postgres jsonb::text for every fixture', async () => {
    for (const d of DETAILS) {
      const { rows } = await app.query('select $1::jsonb::text as t', [d]);
      expect(jsonbText(JSON.parse(d)), d).toBe(rows[0].t);
    }
  });

  it('refuses non-integer numbers instead of risking a silent mismatch', () => {
    expect(() => jsonbText({ ratio: 0.1 })).toThrow(/integers/);
  });

  it('a changed field breaks the recomputed hash', async () => {
    const r = await withTenant(app, { tenantId: s.a.tenantId, accountId: s.a.groupAdmin }, async (tx) =>
      (await tx.query(
        `select seq, to_char(occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as at, actor_id, action,
                object_type, object_id, purpose, detail, encode(prev_hash,'hex') as prev_hash, encode(hash,'hex') as hash
           from audit_event order by seq limit 1`)).rows[0]);
    const ev = { seq: Number(r.seq), occurredAt: r.at, actorId: r.actor_id, action: r.action, objectType: r.object_type,
      objectId: r.object_id, purpose: r.purpose, detail: { ...r.detail, tampered: true }, prevHash: r.prev_hash };
    expect(await hashAuditEvent(s.a.tenantId, ev)).not.toBe(r.hash);
  });
});
