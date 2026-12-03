import { afterAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import * as db from '../../packages/db/src/index.js';
import { APP_URL, OWNER_URL } from './env.js';

// No domain/person fixtures: settings need valid identifiers, not new records.
const a = { tenantId: '10000000-0000-4000-8000-000000000001', accountId: '20000000-0000-4000-8000-000000000001' };
const b = { tenantId: '10000000-0000-4000-8000-000000000002', accountId: '20000000-0000-4000-8000-000000000002' };
const pool = new pg.Pool({ connectionString: APP_URL, max: 1 });
const transaction = db.withTenantTx;
const context = async (c: pg.PoolClient) => (await c.query<{ pid: number; tenant: string; actor: string }>(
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

describe('canonical tenant transaction boundary', () => {
  it('exports withTenantTx while retaining the same withTenant implementation', () => {
    expect('withTenantTx' in db).toBe(true);
    expect((db as unknown as { withTenantTx: unknown }).withTenantTx).toBe(db.withTenant);
  });

  it('clears both local settings after commit across checkouts of the same backend', async () => {
    const first = await transaction(pool, a, context);
    expect(first).toMatchObject({ tenant: a.tenantId, actor: a.accountId });
    const empty = await cleanCheckout();
    expect(empty.pid).toBe(first.pid);
    const second = await transaction(pool, b, context);
    expect(second).toEqual({ pid: first.pid, tenant: b.tenantId, actor: b.accountId });
    expect((await cleanCheckout()).pid).toBe(first.pid);
  });

  it('clears both local settings after rollback and preserves the callback refusal', async () => {
    let pid = 0;
    const refusal = new Error('synthetic callback refusal');
    await expect(transaction(pool, a, async (tx) => {
      pid = (await context(tx)).pid;
      throw refusal;
    })).rejects.toBe(refusal);
    expect((await cleanCheckout()).pid).toBe(pid);
    expect(await transaction(pool, b, context)).toEqual({ pid, tenant: b.tenantId, actor: b.accountId });
  });

  it('does not report success when a swallowed PG error makes COMMIT roll back', async () => {
    await expect(transaction(pool, a, async (tx) => {
      await tx.query('select 1 / 0').catch(() => undefined);
      return { status: 'success' };
    })).rejects.toThrow('tenant transaction did not commit');
    await cleanCheckout();
  });

  it('allows a genuinely recovered savepoint transaction to commit', async () => {
    const result = await transaction(pool, b, async (tx) => {
      await tx.query('savepoint recoverable');
      await tx.query('select 1 / 0').catch(() => undefined);
      await tx.query('rollback to savepoint recoverable');
      await tx.query('release savepoint recoverable');
      return context(tx);
    });
    expect(result).toMatchObject({ tenant: b.tenantId, actor: b.accountId });
    expect((await cleanCheckout()).pid).toBe(result.pid);
  });

  it('rejects invalid context before checking out a connection or running a callback', async () => {
    const unused = new pg.Pool({ connectionString: APP_URL, max: 1 });
    let called = false;
    try {
      await expect(transaction(unused, { ...a, tenantId: 'not-a-uuid' }, async () => {
        called = true;
      })).rejects.toThrow('invalid tenant context');
      expect(called).toBe(false);
      expect(unused.totalCount).toBe(0);
    } finally { await unused.end(); }
  });

  it('preserves the causal error and discards the real client when rollback cleanup fails', async () => {
    const doomed = await pool.connect();
    const oldPid = (await context(doomed)).pid;
    const refusal = new Error('original callback refusal');
    const originalQuery = doomed.query.bind(doomed);
    // Fault only the rollback I/O boundary; checkout/release/replacement remain real pg.
    const query = vi.spyOn(doomed, 'query').mockImplementation(((...args: unknown[]) => {
      if (args[0] === 'rollback') return Promise.reject(new Error('injected rollback transport failure'));
      return Reflect.apply(originalQuery, doomed, args);
    }) as pg.PoolClient['query']);
    const release = vi.spyOn(doomed, 'release');
    const connect = vi.spyOn(pool, 'connect').mockResolvedValueOnce(doomed);
    try {
      await expect(transaction(pool, a, async () => { throw refusal; })).rejects.toBe(refusal);
      expect(release).toHaveBeenCalledExactlyOnceWith(true);
      connect.mockRestore();
      const next = await cleanCheckout();
      expect(next.pid).not.toBe(oldPid);
      expect(await transaction(pool, b, context)).toEqual({ pid: next.pid, tenant: b.tenantId, actor: b.accountId });
    } finally {
      connect.mockRestore();
      query.mockRestore();
      release.mockRestore();
      // Also clean a surviving connection when running the deliberate no-discard mutation.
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
    const onTransportError = () => { acknowledge?.(); };
    try {
      await expect(transaction(pool, a, async (tx) => {
        oldPid = (await context(tx)).pid;
        transportClient = tx;
        // Keep a listener through release, not just through the first transport event.
        const disconnected = new Promise<void>((resolve) => { acknowledge = resolve; });
        tx.on('error', onTransportError);
        const ended = await control.query<{ ended: boolean }>('select pg_terminate_backend($1) as ended', [oldPid]);
        expect(ended.rows[0]?.ended).toBe(true);
        await disconnected;
        await tx.query('select 1');
      })).rejects.toThrow();
      const next = await cleanCheckout();
      expect(next.pid).not.toBe(oldPid);
      expect(await transaction(pool, b, context)).toEqual({ pid: next.pid, tenant: b.tenantId, actor: b.accountId });
    } finally {
      transportClient?.off('error', onTransportError);
      await control.end();
    }
  });
});
