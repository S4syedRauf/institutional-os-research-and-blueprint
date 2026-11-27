import pg from 'pg';
import { resolve } from 'node:path';
import { migrate } from '../../packages/db/src/migrate.js';
import { ADMIN_URL, TEST_DB, OWNER_URL, APP_PASSWORD } from './env.js';

/** Fresh database per test run, migrated from zero (proves migrations apply cleanly). */
export default async function setup(): Promise<void> {
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`drop database if exists ${TEST_DB} with (force)`);
  await admin.query(`create database ${TEST_DB}`);
  await admin.end();
  process.env.APP_DB_PASSWORD = APP_PASSWORD;
  await migrate(OWNER_URL, resolve(import.meta.dirname, '../migrations'));
}
