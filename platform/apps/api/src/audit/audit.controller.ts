import { Controller, ForbiddenException, Get, Inject, Query } from '@nestjs/common';
import { z } from 'zod';
import { TenantDb } from '../db/database.module.js';
import { parse } from '../http/validation.js';
import { Ctx, type RequestContext } from '../identity/request-context.js';

/**
 * The tamper-evident ledger, read-only over HTTP. Row-level security (`audit_read`,
 * migration 0006) decides who sees what: your own events, or the whole tenant ledger
 * if you hold an admin or auditor grant. Hashes are lowercase hex.
 */
export interface AuditEventDto {
  seq: number; occurredAt: string; actorId: string | null; action: string; objectType: string; objectId: string | null;
  purpose: string | null; detail: Record<string, unknown>; prevHash: string | null; hash: string;
}
export interface ChainVerificationDto { ok: boolean; checked: number; brokenAtSeq: number | null; verifiedAt: string }

const Query_ = z.strictObject({
  limit: z.coerce.number().int().min(1).max(200).default(100),
  before: z.coerce.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional(),
});

@Controller('v1')
export class AuditController {
  constructor(@Inject(TenantDb) private readonly db: TenantDb) {}

  /** Newest first. `nextBefore` is the sequence number to pass as `before` for the next page. */
  @Get('audit-events')
  events(@Ctx() ctx: RequestContext, @Query() query: unknown): Promise<{ items: AuditEventDto[]; nextBefore: number | null }> {
    const q = parse(Query_, query);
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query<{
        seq: string; occurred_at: Date; actor_id: string | null; action: string; object_type: string; object_id: string | null;
        purpose: string | null; detail: Record<string, unknown>; prev_hash: string | null; hash: string;
      }>(
        `select seq, occurred_at, actor_id, action, object_type, object_id, purpose, detail,
                encode(prev_hash, 'hex') as prev_hash, encode(hash, 'hex') as hash
           from audit_event where ($1::bigint is null or seq < $1::bigint) order by seq desc limit $2`,
        [q.before ?? null, q.limit + 1]);
      const page = rows.slice(0, q.limit);
      const items = page.map((r) => ({
        seq: Number(r.seq), occurredAt: r.occurred_at.toISOString(), actorId: r.actor_id, action: r.action,
        objectType: r.object_type, objectId: r.object_id, purpose: r.purpose, detail: r.detail,
        prevHash: r.prev_hash, hash: r.hash,
      }));
      return { items, nextBefore: rows.length > q.limit ? (items.at(-1)?.seq ?? null) : null };
    });
  }

  /** Re-computes the tenant's hash chain in the database. Only for callers who may read the ledger. */
  @Get('audit/verification')
  verification(@Ctx() ctx: RequestContext): Promise<ChainVerificationDto> {
    return this.db.run(ctx, async (tx) => {
      const allowed = await tx.query<{ ok: boolean }>('select app.can_read_audit() as ok');
      if (!allowed.rows[0]?.ok) throw new ForbiddenException();
      const broken = await tx.query<{ broken: string | null }>('select app.verify_audit_chain(app.tenant_id()) as broken');
      const count = await tx.query<{ n: number }>('select count(*)::int as n from audit_event');
      const brokenAtSeq = broken.rows[0]?.broken == null ? null : Number(broken.rows[0].broken);
      const checked = count.rows[0]?.n ?? 0;
      // Verification is itself an audited action (after the count, so it never verifies itself).
      await tx.query(`select app.audit('audit.chain_verified', 'tenant', app.tenant_id()::text, null::text, $1::jsonb)`,
        [JSON.stringify({ ok: brokenAtSeq === null, brokenAtSeq })]);
      return { ok: brokenAtSeq === null, checked, brokenAtSeq, verifiedAt: new Date().toISOString() };
    });
  }
}
