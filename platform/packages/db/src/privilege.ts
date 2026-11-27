import type pg from 'pg';

/**
 * Refuses to run as a role that could bypass row-level security.
 *
 * Lives in @ios/db (not the API) because it is a property of the DATABASE, and more than one thing must
 * check it: the API at start-up, and the restore drill against a restored database (T-1.3). A restore that
 * hands back a superuser or a table owner is not a successful restore.
 */
export async function assertLeastPrivilege(pool: pg.Pool): Promise<void> {
  const { rows } = await pool.query<{ rolsuper: boolean; rolbypassrls: boolean; owned: number }>(
    `select r.rolsuper, r.rolbypassrls,
            (select count(*)::int from pg_tables where tableowner = current_user) as owned
       from pg_roles r where r.rolname = current_user`);
  const r = rows[0];
  if (!r || r.rolsuper || r.rolbypassrls || r.owned > 0) {
    throw new Error('refusing to start: DATABASE_URL must use the ios_app role (not superuser, not BYPASSRLS, owns no tables)');
  }
}
