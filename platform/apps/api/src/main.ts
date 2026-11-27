import 'reflect-metadata';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { loadMigrationFiles } from '@ios/db';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { RemoteJwksProvider } from './identity/jwks.js';

async function bootstrap(): Promise<void> {
  const config = loadConfig(process.env);
  // Fail closed: a build that cannot read its own migration list must not report itself ready.
  const migrationsDir = config.MIGRATIONS_DIR ?? resolve(dirname(fileURLToPath(import.meta.url)), '../../../db/migrations');
  const expectedMigrations = (await loadMigrationFiles(migrationsDir)).map(({ name, checksum }) => ({ name, checksum }));
  const pool = new pg.Pool({ connectionString: config.DATABASE_URL, max: config.DB_POOL_MAX });
  const app = await createApp({
    pool,
    corsOrigins: config.CORS_ORIGINS,
    expectedMigrations,
    jwks: new RemoteJwksProvider({ allowInsecureHttp: config.OIDC_ALLOW_INSECURE_HTTP }),
  });

  const shutdown = async (): Promise<void> => {
    await app.close();
    await pool.end();
  };
  process.once('SIGTERM', () => void shutdown());
  process.once('SIGINT', () => void shutdown());

  await app.listen(config.PORT, config.HOST);
}

bootstrap().catch((err: unknown) => {
  // Message only: connection strings (with passwords) are never printed.
  console.error(err instanceof Error ? err.message : 'start-up failed');
  process.exit(1);
});
