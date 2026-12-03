import pg from 'pg';

export interface DbContext {
  tenantId: string;
  accountId: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The ONLY way application code touches tenant data.
 *
 * Opens a transaction on a pooled connection, sets the request context with
 * set_config(..., is_local => true) — equivalent to SET LOCAL, so the values
 * vanish at COMMIT/ROLLBACK and a pooled connection can never carry one
 * tenant's context into the next request — then runs `fn`.
 * The pool must connect as ios_app (NOBYPASSRLS), so RLS always applies.
 * Rejects an aborted COMMIT and discards a client if rollback cleanup fails.
 */
export async function withTenantTx<T>(
  pool: pg.Pool,
  ctx: DbContext,
  fn: (tx: pg.PoolClient) => Promise<T>,
): Promise<T> {
  if (!UUID.test(ctx.tenantId) || !UUID.test(ctx.accountId)) {
    throw new Error('invalid tenant context');
  }
  const client = await pool.connect();
  let discard = false;
  try {
    await client.query('begin');
    await client.query(
      `select set_config('app.tenant_id', $1, true), set_config('app.account_id', $2, true)`,
      [ctx.tenantId, ctx.accountId],
    );
    const result = await fn(client);
    const committed = await client.query('commit');
    if (committed.command !== 'COMMIT') throw new Error('tenant transaction did not commit');
    return result;
  } catch (err) {
    try {
      await client.query('rollback');
    } catch {
      discard = true;
    }
    throw err;
  } finally {
    client.release(discard);
  }
}

/** Compatibility alias; all callers share the same transaction implementation. */
export const withTenant = withTenantTx;

/** Unauthenticated, context-free access as ios_app (used only for login lookup and health). */
export async function withoutTenant<T>(pool: pg.Pool, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}
