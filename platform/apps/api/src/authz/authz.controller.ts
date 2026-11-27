import { Body, Controller, Get, HttpCode, Inject, NotFoundException, Param, Post, Query } from '@nestjs/common';
import type pg from 'pg';
import { z } from 'zod';
import { TenantDb } from '../db/database.module.js';
import { parse } from '../http/validation.js';
import { Ctx, type RequestContext } from '../identity/request-context.js';
import { REL_COLUMNS, toRelationship, type RelationshipDto } from '../people/people.controller.js';

/**
 * Grants and relationships over HTTP (T5).
 *
 * Authorisation is NOT decided here. Row-level security decides who may grant
 * what (an admin only at or below their own scope, nobody above) and who may link
 * which people (the object must be in the caller's reach). A refusal surfaces as
 * a database error that the ErrorFilter maps to 403 / 422. Each write and its
 * audit row share one transaction, so a write without a trace cannot commit.
 */
export interface RoleGrantDto {
  id: string; accountId: string; role: string; scopePath: string;
  validFrom: string; validTo: string | null; createdAt: string;
}

const Uuid = z.uuid();
const Instant = z.iso.datetime({ offset: true });
// ltree labels are [A-Za-z0-9_]; keep paths short and the charset closed.
const ScopePath = z.string().max(255).regex(/^[A-Za-z0-9_]{1,63}(\.[A-Za-z0-9_]{1,63})*$/);
const ROLES = ['group_admin', 'institution_admin', 'campus_admin', 'it_admin', 'principal', 'bursar', 'teacher', 'office_staff', 'warden', 'auditor'] as const;
const RELATIONS = ['guardian_of', 'teacher_of', 'warden_of', 'mentor_of', 'designated_lead_for'] as const;
const window = (v: { validFrom?: string | undefined; validTo?: string | undefined }) =>
  !v.validFrom || !v.validTo || Date.parse(v.validTo) > Date.parse(v.validFrom);

const PageQuery = z.strictObject({ limit: z.coerce.number().int().min(1).max(100).default(50), cursor: Uuid.optional() });

const CreateGrant = z.strictObject({
  accountId: Uuid, role: z.enum(ROLES), scopePath: ScopePath,
  validFrom: Instant.optional(), validTo: Instant.optional(),
}).refine(window, { path: ['validTo'], message: 'validTo must be after validFrom' });

const CreateRelationship = z.strictObject({
  subjectPersonId: Uuid, relation: z.enum(RELATIONS), objectPersonId: Uuid,
  validFrom: Instant.optional(), validTo: Instant.optional(),
}).refine(window, { path: ['validTo'], message: 'validTo must be after validFrom' })
  .refine((v) => v.subjectPersonId !== v.objectPersonId, { path: ['objectPersonId'], message: 'a person cannot be related to themselves' });

interface GrantRow { id: string; account_id: string; role: string; scope_path: string; valid_from: Date; valid_to: Date | null; created_at: Date }
const GRANT_COLUMNS = 'id, account_id, role, scope_path::text as scope_path, valid_from, valid_to, created_at';
const toGrant = (r: GrantRow): RoleGrantDto => ({
  id: r.id, accountId: r.account_id, role: r.role, scopePath: r.scope_path,
  validFrom: r.valid_from.toISOString(), validTo: r.valid_to ? r.valid_to.toISOString() : null, createdAt: r.created_at.toISOString(),
});

const audit = (tx: pg.PoolClient, action: string, objectType: string, objectId: string, detail: Record<string, unknown>) =>
  tx.query('select app.audit($1, $2, $3, null::text, $4::jsonb)', [action, objectType, objectId, JSON.stringify(detail)]);

@Controller('v1')
export class AuthzController {
  constructor(@Inject(TenantDb) private readonly db: TenantDb) {}

  /** The caller's own grants plus every grant inside their admin reach. */
  @Get('role-grants')
  list(@Ctx() ctx: RequestContext): Promise<{ items: RoleGrantDto[] }> {
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query<GrantRow>(`select ${GRANT_COLUMNS} from role_grant order by created_at desc, id limit 500`);
      return { items: rows.map(toGrant) };
    });
  }

  @Post('role-grants')
  create(@Ctx() ctx: RequestContext, @Body() body: unknown): Promise<RoleGrantDto> {
    const b = parse(CreateGrant, body);
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query<GrantRow>(
        `insert into role_grant (tenant_id, account_id, role, scope_path, valid_from, valid_to)
         values (app.tenant_id(), $1, $2, $3::ltree, coalesce($4::timestamptz, now()), $5::timestamptz)
         returning ${GRANT_COLUMNS}`,
        [b.accountId, b.role, b.scopePath, b.validFrom ?? null, b.validTo ?? null]);
      const grant = toGrant(rows[0]!);
      await audit(tx, 'authz.grant.create', 'role_grant', grant.id, { accountId: grant.accountId, role: grant.role, scopePath: grant.scopePath });
      return grant;
    });
  }

  /** Ends a grant now. Grants are never deleted: history stays reconstructable. */
  @Post('role-grants/:id/revoke')
  @HttpCode(200)
  revoke(@Ctx() ctx: RequestContext, @Param('id') idParam: string): Promise<RoleGrantDto> {
    const id = parse(Uuid, idParam);
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query<GrantRow>(
        `update role_grant set valid_to = now()
          where id = $1 and (valid_to is null or valid_to > now())
          returning ${GRANT_COLUMNS}`, [id]);
      const row = rows[0];
      // Missing, already ended, another tenant's, or outside my admin reach: one answer.
      if (!row) throw new NotFoundException();
      const grant = toGrant(row);
      await audit(tx, 'authz.grant.revoke', 'role_grant', grant.id, { accountId: grant.accountId, role: grant.role, scopePath: grant.scopePath });
      return grant;
    });
  }

  /** Relationships the caller may see (RLS): staff see links onto people in reach; a guardian sees only their own. */
  @Get('relationships')
  listRelationships(@Ctx() ctx: RequestContext, @Query() query: unknown): Promise<{ items: RelationshipDto[]; nextCursor: string | null }> {
    const q = parse(PageQuery, query);
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query(
        `select ${REL_COLUMNS} from relationship where ($1::uuid is null or id > $1::uuid) order by id limit $2`,
        [q.cursor ?? null, q.limit + 1]);
      const page = rows.slice(0, q.limit);
      return { items: page.map(toRelationship), nextCursor: rows.length > q.limit ? (page.at(-1)?.id ?? null) : null };
    });
  }

  @Post('relationships')
  createRelationship(@Ctx() ctx: RequestContext, @Body() body: unknown): Promise<RelationshipDto> {
    const b = parse(CreateRelationship, body);
    return this.db.run(ctx, async (tx) => {
      const { rows } = await tx.query(
        `insert into relationship (tenant_id, subject_person_id, relation, object_person_id, valid_from, valid_to)
         values (app.tenant_id(), $1, $2, $3, coalesce($4::timestamptz, now()), $5::timestamptz)
         returning ${REL_COLUMNS}`,
        [b.subjectPersonId, b.relation, b.objectPersonId, b.validFrom ?? null, b.validTo ?? null]);
      const rel = toRelationship(rows[0]);
      await audit(tx, 'authz.relationship.create', 'relationship', rel.id,
        { subjectPersonId: rel.subjectPersonId, relation: rel.relation, objectPersonId: rel.objectPersonId });
      return rel;
    });
  }
}
