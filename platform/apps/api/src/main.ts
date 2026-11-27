import 'reflect-metadata';
import pg from 'pg';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { RemoteJwksProvider } from './identity/jwks.js';

async function bootstrap(): Promise<void> {
  const config = loadConfig(process.env);
  const pool = new pg.Pool({ connectionString: config.DATABASE_URL, max: config.DB_POOL_MAX });
  const app = await createApp({
    pool,
    corsOrigins: config.CORS_ORIGINS,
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
