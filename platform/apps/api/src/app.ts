import { type LoggerService, type LogLevel } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import type pg from 'pg';
import { AppModule } from './app.module.js';
import { assertLeastPrivilege } from './db/database.module.js';
import { registerCors } from './http/cors.js';
import type { ExpectedMigration } from './health/health.controller.js';
import type { JwksProvider } from './identity/jwks.js';

export interface AppOptions {
  pool: pg.Pool;
  jwks: JwksProvider;
  logger?: LoggerService | LogLevel[];
  /** Exact origins allowed to call the API from a browser. Default: none. */
  corsOrigins?: readonly string[];
  /** The migrations this build was released with; /health/ready fails until the database has them all. */
  expectedMigrations?: readonly ExpectedMigration[];
}

/** Baseline response headers for a JSON API (OWASP Secure Headers Project). */
const SECURITY_HEADERS: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'cache-control': 'no-store',
  'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
};

/**
 * The single place the HTTP application is assembled; main.ts and the tests both use it,
 * so the tests exercise exactly what runs in production.
 */
export async function createApp(opts: AppOptions): Promise<NestFastifyApplication> {
  guardPoolAgainstIdleClientErrors(opts.pool);
  await assertLeastPrivilege(opts.pool);
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule.register({ pool: opts.pool, jwks: opts.jwks, ...(opts.expectedMigrations ? { expectedMigrations: opts.expectedMigrations } : {}) }),
    new FastifyAdapter({ bodyLimit: 1_048_576, routerOptions: { maxParamLength: 200 } }),
    { logger: opts.logger ?? ['log', 'warn', 'error'], abortOnError: false },
  );
  registerCors(app.getHttpAdapter().getInstance(), opts.corsOrigins ?? []);
  app.getHttpAdapter().getInstance().addHook('onSend', async (_req, reply, payload) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) void reply.header(k, v);
    return payload;
  });
  return app;
}

const GUARDED_POOLS = new WeakSet<pg.Pool>();

/**
 * An idle client can be killed by the server at any moment: a database restart, a failover, a
 * `pg_terminate_backend`, a proxy timeout. `pg` reports that as an 'error' event on the POOL, and an
 * EventEmitter 'error' with no listener is an uncaught exception: the whole API process dies and every
 * tenant loses service because one idle socket closed. compose-e2e (T-1.2b) caught exactly that: with
 * postgres stopped, readiness answered 000 (port gone) instead of 503.
 *
 * So: absorb it and keep serving. Liveness stays up; readiness reports the truth (`database_unreachable`)
 * because the next ping fails. The pool discards the dead client and dials a new one on demand.
 * Idempotent, because createApp may be called more than once with the same pool (tests) and listeners must not stack.
 */
export function guardPoolAgainstIdleClientErrors(pool: pg.Pool): void {
  if (GUARDED_POOLS.has(pool)) return;
  GUARDED_POOLS.add(pool);
  pool.on('error', (err: Error) => {
    // Message only: a connection string never appears here.
    console.warn(`db: idle client error (${err.message}); readiness will report the database state`);
  });
}
