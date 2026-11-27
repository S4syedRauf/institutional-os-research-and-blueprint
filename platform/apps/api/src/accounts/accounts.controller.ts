import { Controller, Get, Inject } from '@nestjs/common';
import { TenantDb } from '../db/database.module.js';
import { Ctx, type RequestContext } from '../identity/request-context.js';

/**
 * Accounts the caller may see. Row-level security decides: your own account, plus
 * accounts that hold a grant inside your admin reach. There is no email column in the
 * schema; contact details arrive with Gate 1 People & Households.
 */
export interface AccountDto {
  id: string; issuer: string; subject: string; kind: string; personId: string | null; disabled: boolean; createdAt: string;
}

@Controller('v1')
export class AccountsController {
  constructor(@Inject(TenantDb) private readonly db: TenantDb) {}

  @Get('accounts')
  list(@Ctx() ctx: RequestContext): Promise<{ items: AccountDto[] }> {
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query<{
        id: string; issuer: string; subject: string; kind: string; person_id: string | null; disabled: boolean; created_at: Date;
      }>('select id, issuer, subject, kind, person_id, disabled, created_at from account order by created_at, id limit 1000');
      return {
        items: rows.map((r) => ({
          id: r.id, issuer: r.issuer, subject: r.subject, kind: r.kind, personId: r.person_id,
          disabled: r.disabled, createdAt: r.created_at.toISOString(),
        })),
      };
    });
  }
}
