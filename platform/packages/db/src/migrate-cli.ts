import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { MigrationError, migrateDetailed } from './migrate.js';

// DATABASE_URL = owner/superuser connection. MIGRATIONS_DIR overrides the repo-relative default
// (the container image ships the SQL at /app/db/migrations).
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL (superuser/owner connection) is required');
  process.exit(1);
}
const dir = process.env.MIGRATIONS_DIR ?? resolve(dirname(fileURLToPath(import.meta.url)), '../../../db/migrations');
try {
  const { applied, backfilled } = await migrateDetailed(url, dir);
  if (backfilled.length) console.log(`stamped checksums on legacy ledger rows (trust-on-first-use): ${backfilled.join(', ')}`);
  console.log(applied.length ? `applied: ${applied.join(', ')}` : 'up to date');
} catch (err) {
  // Fail loudly: a non-zero exit stops `docker compose` dependants and the deploy.
  const code = err instanceof MigrationError ? ` [${err.code}]` : '';
  console.error(`MIGRATION FAILED${code}: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
