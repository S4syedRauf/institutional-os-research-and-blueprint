import { afterAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { withTenant } from '../../packages/db/src/tenant.js';
import { APP_URL, OWNER_URL } from './env.js';

// No domain/person fixtures: settings need valid identifiers, not new records.
const a = { tenantId: '10000000-0000-4000-8000-000000000001', accountId: '20000000-0000-4000-8000-000000000001' };
const b = { tenantId: '10000000-0000-4000-8000-000000000002', accountId: '20000000-0000-4000-8000-000000000002' };
const pool = new pg.Pool({ connectionString: APP_URL, max: 1 });
const context = async (c: pg.PoolClient) => (await c.query<{ pid: number; tenant: string | null; actor: string | null }>(
  `select pg_backend_pid() as pid, current_setting('app.tenant_id', true) as tenant,
          current_setting('app.account_id', true) as actor`,
)).rows[0]!;
const cleanCheckout = async () => {
  const c = await pool.connect();
  try {
    const value = await context(c);
    expect(value.tenant == null || value.tenant === '').toBe(true);
    expect(value.actor == null || value.actor === '').toBe(true);
    return value;
  } finally { c.release(); }
};
afterAll(async () => { await pool.end(); });

describe('tenant transaction boundary (R0.2)', () => {
  it('clears both local settings after commit across checkouts of the same backend', async () => {
    const first = await withTenant(pool, a, context);
    expect(first).toMatchObject({ tenant: a.tenantId, actor: a.accountId });
    const empty = await cleanCheckout();
    expect(empty.pid).toBe(first.pid);
    const second = await withTenant(pool, b, context);
    expect(second).toEqual({ pid: first.pid, tenant: b.tenantId, actor: b.accountId });
    expect((await cleanCheckout()).pid).toBe(first.pid);
  });

  it('clears both local settings after rollback and preserves the callback refusal', async () => {
    let pid = 0;
    const refusal = new Error('synthetic callback refusal');
    await expect(withTenant(pool, a, async (tx) => {
      pid = (await context(tx)).pid;
      throw refusal;
    })).rejects.toBe(refusal);
    expect((await cleanCheckout()).pid).toBe(pid);
    expect(await withTenant(pool, b, context)).toEqual({ pid, tenant: b.tenantId, actor: b.accountId });
  });

  it('does not report success when a swallowed PG error makes COMMIT roll back', async () => {
    await expect(withTenant(pool, a, async (tx) => {
      // Deliberately swallow a real SQL error; PostgreSQL leaves this transaction aborted.
      await tx.query('select 1 / 0').catch(() => undefined);
      return { status: 'success' };
    })).rejects.toThrow('tenant transaction did not commit');
    await cleanCheckout();
  });

  it('allows a genuinely recovered savepoint transaction to commit', async () => {
    const result = await withTenant(pool, b, async (tx) => {
      await tx.query('savepoint recoverable');
      await tx.query('select 1 / 0').catch(() => undefined);
      await tx.query('rollback to savepoint recoverable');
      await tx.query('release savepoint recoverable');
      return context(tx);
    });
    expect(result).toMatchObject({ tenant: b.tenantId, actor: b.accountId });
    expect((await cleanCheckout()).pid).toBe(result.pid);
  });

  it.each(['tenantId', 'accountId'] as const)('rejects invalid %s before checkout or callback', async (field) => {
    const unused = new pg.Pool({ connectionString: APP_URL, max: 1 });
    let called = false;
    try {
      await expect(withTenant(unused, { ...a, [field]: 'not-a-uuid' }, async () => {
        called = true;
      })).rejects.toThrow('invalid tenant context');
      expect(called).toBe(false);
      expect(unused.totalCount).toBe(0);
    } finally { await unused.end(); }
  });

  it.each(['callback', 'commit'] as const)('preserves the %s error and discards the real client when rollback cleanup fails', async (phase) => {
    const doomed = await pool.connect();
    const oldPid = (await context(doomed)).pid;
    const refusal = new Error(`original ${phase} refusal`);
    const originalQuery = doomed.query.bind(doomed);
    // Fault only the selected I/O boundary; checkout/release/replacement remain real pg.
    const query = vi.spyOn(doomed, 'query').mockImplementation(((...args: unknown[]) => {
      if (args[0] === 'rollback') return Promise.reject(new Error('injected rollback transport failure'));
      if (phase === 'commit' && args[0] === 'commit') return Promise.reject(refusal);
      return Reflect.apply(originalQuery, doomed, args);
    }) as pg.PoolClient['query']);
    const release = vi.spyOn(doomed, 'release');
    const connect = vi.spyOn(pool, 'connect').mockResolvedValueOnce(doomed);
    try {
      await expect(withTenant(pool, a, async () => {
        if (phase === 'callback') throw refusal;
        return 'would be successful only after commit';
      })).rejects.toBe(refusal);
      expect(release).toHaveBeenCalledExactlyOnceWith(true);
      connect.mockRestore();
      const next = await cleanCheckout();
      expect(next.pid).not.toBe(oldPid);
      expect(await withTenant(pool, b, context)).toEqual({ pid: next.pid, tenant: b.tenantId, actor: b.accountId });
    } finally {
      connect.mockRestore();
      query.mockRestore();
      release.mockRestore();
      // Clean a surviving transaction during the deliberate no-discard negative control.
      const cleanup = await pool.connect();
      try { await cleanup.query('rollback'); } finally { cleanup.release(); }
    }
  });

  it('discards a terminated transaction client and a clean replacement remains usable', async () => {
    const control = new pg.Client({ connectionString: OWNER_URL });
    await control.connect();
    let oldPid = 0;
    let transportClient: pg.PoolClient | undefined;
    let acknowledge: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let observedTransportError = false;
    const onTransportError = () => { observedTransportError = true; acknowledge?.(); };
    try {
      await expect(withTenant(pool, a, async (tx) => {
        oldPid = (await context(tx)).pid;
        transportClient = tx;
        const disconnected = new Promise<void>((resolve, reject) => {
          acknowledge = resolve;
          timer = setTimeout(() => reject(new Error('expected transport error not observed')), 5_000);
        });
        // Keep the listener through release, not merely through the first transport event.
        tx.on('error', onTransportError);
        const ended = await control.query<{ ended: boolean }>('select pg_terminate_backend($1) as ended', [oldPid]);
        expect(ended.rows[0]?.ended).toBe(true);
        await disconnected;
        await tx.query('select 1');
      })).rejects.toThrow();
      // Neither an early wrapper refusal nor the transport timeout proves termination.
      expect(oldPid).toBeGreaterThan(0);
      expect(observedTransportError).toBe(true);
      const next = await cleanCheckout();
      expect(next.pid).not.toBe(oldPid);
      expect(await withTenant(pool, b, context)).toEqual({ pid: next.pid, tenant: b.tenantId, actor: b.accountId });
    } finally {
      if (timer) clearTimeout(timer);
      transportClient?.off('error', onTransportError);
      await control.end();
    }
  });
});
