import { afterAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { createPool } from '../src/db/pool.js';

/**
 * T-1.2 (b) follow-up. `/health/ready` can only promise "503 within a stated bound" if acquiring a
 * connection is itself bounded: pg's default `connectionTimeoutMillis` is 0, which waits forever, so a
 * database that silently drops packets (a paused container, a dead NAT entry, a firewall) would leave
 * every request hanging instead of failing. These tests pin the setting and the behaviour.
 */
const pools: ReturnType<typeof createPool>[] = [];

afterAll(async () => {
  for (const p of pools) await p.end();
});

describe('the pool has an explicit connect timeout', () => {
  it('defaults to 5000 ms and is configurable within bounds', () => {
    const base = { DATABASE_URL: 'postgres://ios_app:pw@localhost:5432/ios' };
    expect(loadConfig(base).DB_CONNECT_TIMEOUT_MS).toBe(5_000);
    expect(loadConfig({ ...base, DB_CONNECT_TIMEOUT_MS: '1500' }).DB_CONNECT_TIMEOUT_MS).toBe(1_500);
    // 0 means "forever" in pg: exactly the state this setting exists to prevent.
    expect(() => loadConfig({ ...base, DB_CONNECT_TIMEOUT_MS: '0' })).toThrow(/DB_CONNECT_TIMEOUT_MS/);
    expect(() => loadConfig({ ...base, DB_CONNECT_TIMEOUT_MS: '60000' })).toThrow(/DB_CONNECT_TIMEOUT_MS/);
  });

  it('createPool passes it through to pg, not just to our own config object', () => {
    const pool = createPool({ DATABASE_URL: 'postgres://ios_app:pw@localhost:5432/ios', DB_POOL_MAX: 3, DB_CONNECT_TIMEOUT_MS: 250 });
    pools.push(pool);
    expect(pool.options.connectionTimeoutMillis).toBe(250);
    expect(pool.options.max).toBe(3);
  });

  it('a black-holed database rejects in about the timeout instead of hanging (TEST-NET-1, RFC 5737)', async () => {
    // 192.0.2.1 is reserved for documentation: never routed, so a connect attempt is either refused or
    // silently dropped. Either way it must settle, and it must settle near the bound we configured.
    const pool = createPool({ DATABASE_URL: 'postgres://ios_app:pw@192.0.2.1:5432/ios', DB_POOL_MAX: 1, DB_CONNECT_TIMEOUT_MS: 400 });
    pools.push(pool);
    const started = Date.now();
    await expect(pool.query('select 1')).rejects.toThrow();
    const elapsed = Date.now() - started;
    expect(elapsed).toBeLessThan(5_000); // generous: proves it is bounded, not that the kernel is fast
  }, 15_000);
});
