import { Global, Inject, Injectable, Module, type DynamicModule } from '@nestjs/common';
import type pg from 'pg';
import { withTenant } from '@ios/db';
import type { AccountKind, RequestContext } from '../identity/request-context.js';

const PG_POOL = Symbol('PG_POOL');

/**
 * The ONLY way a handler reaches tenant data. Wraps withTenant(): one transaction,
 * context set with SET LOCAL semantics, RLS applied because the pool connects as
 * ios_app. The pool itself is private to this module on purpose: nothing else can
 * be injected with a raw connection.
 */
@Injectable()
export class TenantDb {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}
  run<T>(ctx: RequestContext, fn: (tx: pg.PoolClient) => Promise<T>): Promise<T> {
    return withTenant(this.pool, { tenantId: ctx.tenantId, accountId: ctx.accountId }, fn);
  }
}

export interface ResolvedAccount { tenantId: string; accountId: string; kind: AccountKind }

/**
 * The few context-free lookups that must happen before a tenant context exists:
 * the issuer's audience, the (issuer, subject) -> account mapping, and a liveness
 * ping. Each is a narrow SECURITY DEFINER function or a constant query.
 */
@Injectable()
export class PreAuthDb {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async idpAudience(issuer: string): Promise<string | null> {
    const { rows } = await this.pool.query<{ audience: string | null }>('select app.idp_audience($1) as audience', [issuer]);
    return rows[0]?.audience ?? null;
  }

  async resolveAccount(issuer: string, subject: string): Promise<ResolvedAccount | null> {
    const { rows } = await this.pool.query<{ tenant_id: string; account_id: string; kind: AccountKind }>(
      'select tenant_id, account_id, kind from app.resolve_account($1, $2)', [issuer, subject]);
    const row = rows[0];
    return row ? { tenantId: row.tenant_id, accountId: row.account_id, kind: row.kind } : null;
  }

  async ping(): Promise<void> {
    await this.pool.query('select 1');
  }
  /** The migration ledger (name + checksum). ios_app may read it, never write it (see migrate.ts). */
  async appliedMigrations(): Promise<Array<{ name: string; checksum: string | null }>> {
    const { rows } = await this.pool.query<{ name: string; checksum: string | null }>('select name, checksum from schema_migrations order by name');
    return rows;
  }
}

/**
 * Refuses to run as a role that could bypass row-level security. The hard rule
 * "never connect the API as the table owner or a BYPASSRLS role" is enforced, not just documented.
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

@Global()
@Module({})
export class DatabaseModule {
  static forPool(pool: pg.Pool): DynamicModule {
    return {
      module: DatabaseModule,
      providers: [{ provide: PG_POOL, useValue: pool }, TenantDb, PreAuthDb],
      exports: [TenantDb, PreAuthDb], // PG_POOL deliberately not exported
    };
  }
}
