import pg from 'pg';

/** The pool settings that matter for behaviour, not for wiring. */
export interface PoolSettings {
  DATABASE_URL: string;
  DB_POOL_MAX: number;
  /** Bound on acquiring a connection. Without it (pg's default is 0 = forever) a black-holed database hangs every request instead of failing readiness. */
  DB_CONNECT_TIMEOUT_MS: number;
}

/**
 * The one place a pool is built, so main.ts and the tests cannot drift. `connectionTimeoutMillis` is set
 * explicitly: it is what makes "readiness reports 503 within a stated bound" a property of the code rather
 * than of how the kernel happens to fail a connect (refused instantly vs. silently dropped).
 */
export function createPool(settings: PoolSettings): pg.Pool {
  return new pg.Pool({
    connectionString: settings.DATABASE_URL,
    max: settings.DB_POOL_MAX,
    connectionTimeoutMillis: settings.DB_CONNECT_TIMEOUT_MS,
  });
}
