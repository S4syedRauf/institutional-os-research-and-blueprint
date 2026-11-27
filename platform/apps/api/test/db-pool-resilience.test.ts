import { afterAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { createApp, guardPoolAgainstIdleClientErrors } from '../src/app.js';
import { APP_URL } from '../../../db/test/env.js';
import { StaticJwksProvider } from './helpers.js';

/**
 * T-1.2b regression. Found by compose-e2e, not by a unit test: stopping the postgres container killed the
 * API process outright (readiness answered 000, the port was gone) instead of answering 503. Cause: `pg`
 * emits an 'error' event on the POOL when an IDLE client's socket dies, and an unhandled 'error' event on an
 * EventEmitter is an uncaught exception. A database restart must degrade readiness, never take the service down.
 */
const pools: pg.Pool[] = [];
function newPool(): pg.Pool {
  const p = new pg.Pool({ connectionString: APP_URL, max: 1 });
  pools.push(p);
  return p;
}
const KILLED = new Error('terminating connection due to administrator command');

afterAll(async () => {
  for (const p of pools) await p.end();
});

describe('an idle pg client dying must not kill the process', () => {
  it('without the guard an idle-client error is an uncaught exception (the bug that took the API down)', () => {
    expect(() => newPool().emit('error', KILLED)).toThrow(/administrator command/);
  });

  it('with the guard the pool absorbs it and keeps serving queries', async () => {
    const pool = newPool();
    guardPoolAgainstIdleClientErrors(pool);
    expect(() => pool.emit('error', KILLED)).not.toThrow();
    const { rows } = await pool.query<{ one: number }>('select 1 as one');
    expect(rows[0]?.one).toBe(1);
  });

  it('is idempotent: attaching twice does not stack listeners', () => {
    const pool = newPool();
    guardPoolAgainstIdleClientErrors(pool);
    guardPoolAgainstIdleClientErrors(pool);
    expect(pool.listenerCount('error')).toBe(1);
  });

  it('the real app keeps answering: liveness 200 and readiness 200 after an idle client dies', async () => {
    const pool = newPool();
    const quiet = { log: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined, verbose: () => undefined };
    const app = await createApp({ pool, jwks: new StaticJwksProvider([]), logger: quiet });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    try {
      // createApp installed the guard, so this must not throw.
      expect(() => pool.emit('error', KILLED)).not.toThrow();
      expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(200);
      expect((await app.inject({ method: 'GET', url: '/health/ready' })).statusCode).toBe(200);
    } finally {
      await app.close();
    }
  });
});
