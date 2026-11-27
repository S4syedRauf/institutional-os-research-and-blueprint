import { Controller, Get, Inject, UnauthorizedException } from '@nestjs/common';
import { TenantDb } from '../db/database.module.js';
import { Ctx, type RequestContext } from '../identity/request-context.js';

export interface MeResponse {
  tenant: { id: string; slug: string; name: string };
  account: { id: string; kind: string };
  /** The account's person name, or null when the account has no person (e.g. a service or admin-only account). */
  displayName: string | null;
  roles: Array<{ role: string; scopePath: string; validFrom: string; validTo: string | null }>;
}

@Controller('v1')
export class MeController {
  constructor(@Inject(TenantDb) private readonly db: TenantDb) {}

  /** The caller's own tenant, account and currently valid role grants, read under RLS. */
  @Get('me')
  me(@Ctx() ctx: RequestContext): Promise<MeResponse> {
    return this.db.run(ctx, async (tx) => {
      const tenant = await tx.query<{ id: string; slug: string; name: string }>('select id, slug, name from tenant');
      const account = await tx.query<{ id: string; kind: string }>('select id, kind from account where id = app.account_id()');
      const roles = await tx.query<{ role: string; scope_path: string; valid_from: Date; valid_to: Date | null }>(
        `select role, scope_path::text as scope_path, valid_from, valid_to
           from role_grant
          where account_id = app.account_id() and valid_from <= now() and (valid_to is null or valid_to > now())
          order by role, scope_path`);
      const person = await tx.query<{ given_name: string; family_name: string }>(
        'select p.given_name, p.family_name from account a join person p on p.id = a.person_id where a.id = app.account_id()');
      const t = tenant.rows[0];
      const a = account.rows[0];
      // The account vanished (or was disabled) between authentication and this read: fail closed.
      if (!t || !a) throw new UnauthorizedException();
      return {
        tenant: t,
        account: a,
        displayName: person.rows[0] ? `${person.rows[0].given_name} ${person.rows[0].family_name}`.trim() : null,
        roles: roles.rows.map((r) => ({
          role: r.role,
          scopePath: r.scope_path,
          validFrom: r.valid_from.toISOString(),
          validTo: r.valid_to ? r.valid_to.toISOString() : null,
        })),
      };
    });
  }
}
