import { z } from 'zod';

// Environment is parsed once at start-up and fails fast with a readable message.
// Secrets (the DATABASE_URL password) never appear in the error text.
const Env = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  // Loopback by default (Fastify's default); set HOST=0.0.0.0 deliberately behind a proxy.
  HOST: z.string().min(1).default('127.0.0.1'),
  // Must connect as the ios_app role (NOBYPASSRLS, owns nothing); start-up verifies this.
  DATABASE_URL: z.url(),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
  // Bound on acquiring a connection from the pool. pg's default (0) waits forever, which turns an
  // unreachable database into hung requests instead of a 503 from /health/ready (T-1.2 b).
  DB_CONNECT_TIMEOUT_MS: z.coerce.number().int().min(100).max(30_000).default(5_000),
  // Only for local development against a plain-http IdP. Never in production.
  // Exact browser origins allowed to call the API (comma-separated). Default: none (no cross-origin access).
  CORS_ORIGINS: z.string().default('')
    .transform((v) => v.split(',').map((o) => o.trim()).filter(Boolean))
    .refine((list) => list.every((o) => /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/.test(o)), {
      message: 'must be exact origins like https://console.example (no wildcard, path or trailing slash)',
    }),
  // Directory of the SQL migrations this build was released with (the image ships /app/db/migrations).
  // Default: the repository's db/migrations. /health/ready fails until the database has every one of them.
  MIGRATIONS_DIR: z.string().min(1).optional(),
  OIDC_ALLOW_INSECURE_HTTP: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
});

export type AppConfig = z.infer<typeof Env>;

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const parsed = Env.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ');
    throw new Error(`invalid configuration: ${problems}`);
  }
  return parsed.data;
}
