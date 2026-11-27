import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { migrate } from './migrate.js';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL (superuser/owner connection) is required');
  process.exit(1);
}
const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../../../db/migrations');
const applied = await migrate(url, dir);
console.log(applied.length ? `applied: ${applied.join(', ')}` : 'up to date');
