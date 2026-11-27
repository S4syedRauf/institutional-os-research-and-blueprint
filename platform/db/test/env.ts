// Test database connections. Override in CI with env vars.
export const ADMIN_URL = process.env.TEST_ADMIN_URL ?? 'postgres://postgres:postgres@localhost:5432/postgres';
export const TEST_DB = process.env.TEST_DB ?? 'ios_test';
export const APP_PASSWORD = process.env.APP_DB_PASSWORD ?? 'ios_app_test_only';

function withDb(url: string, db: string): string {
  const u = new URL(url);
  u.pathname = `/${db}`;
  return u.toString();
}
/** Superuser connection to the test DB (migrations, seeding, tampering). */
export const OWNER_URL = withDb(ADMIN_URL, TEST_DB);
/** The API's role: NOBYPASSRLS, owns nothing. */
export const APP_URL = (() => {
  const u = new URL(OWNER_URL);
  u.username = 'ios_app';
  u.password = APP_PASSWORD;
  return u.toString();
})();
